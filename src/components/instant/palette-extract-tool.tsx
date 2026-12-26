'use client'

// Palette Extractor — pulls dominant colors from an image using Canvas
// pixel analysis. 100% on-device; nothing is uploaded.

import { useCallback, useRef, useState } from 'react'
import { Check, Copy, Download, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import {
  DropZone,
  PrivacyStrip,
  copyWithFeedback,
  downloadBlob,
  safeFilename,
  useFilePick,
} from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

interface Swatch {
  hex: string
  count: number
}

export function PaletteExtractTool() {
  const [swatches, setSwatches] = useState<Swatch[]>([])
  const [copied, setCopied] = useState('')
  const [imgSrc, setImgSrc] = useState('')
  const [busy, setBusy] = useState(false)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [settings, setSettings] = useToolSettings('palette-extract', { size: 5 })
  const { pickFile } = useFilePick()

  const extractPalette = useCallback(
    async (file: File) => {
      if (!file.type.startsWith('image/')) {
        toast.error('That file is not an image.')
        return
      }
      setBusy(true)
      try {
        const src = URL.createObjectURL(file)
        const img = new Image()
        await new Promise((resolve, reject) => {
          img.onload = resolve
          img.onerror = reject
          img.src = src
        })
        const canvas = canvasRef.current
        if (!canvas) return
        const maxDim = 200
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height))
        canvas.width = Math.max(1, Math.round(img.width * scale))
        canvas.height = Math.max(1, Math.round(img.height * scale))
        const ctx = canvas.getContext('2d', { willReadFrequently: true })
        if (!ctx) return
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
        URL.revokeObjectURL(src)
        setImgSrc(canvas.toDataURL())

        const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height)
        const buckets = new Map<string, { r: number; g: number; b: number; count: number }>()
        const step = 8
        for (let i = 0; i < data.length; i += 4) {
          const r = data[i]
          const g = data[i + 1]
          const b = data[i + 2]
          const key = `${r >> 3},${g >> 3},${b >> 3}`
          const bucket = buckets.get(key)
          if (bucket) {
            bucket.r += r
            bucket.g += g
            bucket.b += b
            bucket.count++
          } else {
            buckets.set(key, { r, g, b, count: 1 })
          }
        }

        const sorted = [...buckets.values()].sort((a, b) => b.count - a.count)
        const top = sorted.slice(0, settings.size)
        const result = top.map((b) => {
          const n = b.count
          const r = Math.round(b.r / n)
          const g = Math.round(b.g / n)
          const bl = Math.round(b.b / n)
          const hex = `#${((1 << 24) | (r << 16) | (g << 8) | bl).toString(16).slice(1)}`
          return { hex, count: n }
        })
        setSwatches(result)
      } catch {
        toast.error('Could not read that image.')
      } finally {
        setBusy(false)
      }
    },
    [settings.size],
  )

  const handleDrop = useCallback(
    (files: File[]) => {
      const file = files[0]
      if (file) extractPalette(file)
    },
    [extractPalette],
  )

  const handlePick = useCallback(async () => {
    const file = await pickFile({ accept: 'image/*' })
    if (file) extractPalette(file)
  }, [pickFile, extractPalette])

  const downloadPalette = useCallback(() => {
    if (!swatches.length) return
    const text = swatches.map((s) => s.hex).join('\n') + '\n'
    const blob = new Blob([text], { type: 'text/plain' })
    downloadBlob(blob, safeFilename('palette.txt', 'txt'))
  }, [swatches])

  const clear = useCallback(() => {
    setSwatches([])
    setImgSrc('')
    setCopied('')
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your image is never uploaded." />
      <canvas ref={canvasRef} className="hidden" />
      <DropZone
        onFiles={handleDrop}
        accept="image/*"
        label="Drop an image here or click to browse"
      />
      <Button
        variant="outline"
        className="min-h-11 w-full sm:w-auto"
        onClick={handlePick}
        disabled={busy}
      >
        {busy ? 'Extracting…' : 'Choose image'}
      </Button>
      {imgSrc && (
        <div className="flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={imgSrc}
            alt="Preview"
            className="h-16 w-16 rounded-md border border-border object-cover"
          />
          <div>
            <Label htmlFor="size-select">Palette size</Label>
            <select
              id="size-select"
              className="min-h-11 rounded-md border border-border bg-background px-3 text-sm"
              value={settings.size}
              onChange={(e) => setSettings({ size: Number(e.target.value) })}
            >
              {[3, 4, 5, 6, 8, 10].map((n) => (
                <option key={n} value={n}>
                  {n} colors
                </option>
              ))}
            </select>
          </div>
        </div>
      )}
      {swatches.length > 0 && (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
            {swatches.map((s) => (
              <button
                key={s.hex}
                type="button"
                className="group rounded-lg border border-border p-2 text-left transition hover:border-foreground/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                onClick={() => {
                  copyWithFeedback(s.hex)
                  setCopied(s.hex)
                }}
              >
                <span
                  className="block h-14 w-full rounded-md"
                  style={{ backgroundColor: s.hex }}
                />
                <span className="mt-2 flex items-center justify-between gap-1">
                  <code className="text-xs font-medium">{s.hex}</code>
                  {copied === s.hex ? (
                    <Check className="h-3.5 w-3.5 text-green-600" />
                  ) : (
                    <Copy className="h-3.5 w-3.5 text-muted-foreground opacity-0 transition group-hover:opacity-100" />
                  )}
                </span>
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              className="min-h-11"
              onClick={downloadPalette}
            >
              <Download className="mr-2 h-4 w-4" />
              Download palette
            </Button>
            <Button
              variant="ghost"
              className="min-h-11"
              onClick={clear}
            >
              <Trash2 className="mr-2 h-4 w-4" />
              Clear
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
