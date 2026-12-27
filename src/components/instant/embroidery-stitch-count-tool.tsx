'use client'

// Embroidery Stitch Count — estimates stitch count and thread length from a
// design image by sampling pixel density per 10x10px tile. Everything runs
// in this tab using the Canvas API; the image never leaves the device.

import { useCallback, useState, useRef } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { DropZone, PrivacyStrip, downloadBlob, safeFilename } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { stitchType: 'cross' }

const STITCH_FACTORS: Record<string, number> = {
  running: 1.0,
  satin: 1.4,
  cross: 2.1,
}

const TILE = 10
const MAX_DIM = 2000

export function EmbroideryStitchCountTool() {
  const [settings, set] = useToolSettings('embroidery-stitch-count', DEFAULTS)
  const [image, setImage] = useState<HTMLImageElement | null>(null)
  const [fileName, setFileName] = useState('')
  const [sizeLabel, setSizeLabel] = useState('')
  const [colors, setColors] = useState<{ hex: string; count: number; meters: number }[]>([])
  const [totalStitches, setTotalStitches] = useState(0)
  const [totalMeters, setTotalMeters] = useState(0)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  const analyze = useCallback((img: HTMLImageElement, name: string) => {
    let w = img.naturalWidth
    let h = img.naturalHeight
    if (w > MAX_DIM || h > MAX_DIM) {
      const scale = Math.min(MAX_DIM / w, MAX_DIM / h)
      w = Math.round(w * scale)
      h = Math.round(h * scale)
    }
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    if (!ctx) { toast.error('Canvas not supported in this browser.'); return }
    ctx.drawImage(img, 0, 0, w, h)
    const data = ctx.getImageData(0, 0, w, h).data
    const colorMap = new Map<string, number>()
    for (let y = 0; y < h; y += TILE) {
      for (let x = 0; x < w; x += TILE) {
        let r = 0, g = 0, b = 0, count = 0
        for (let ty = y; ty < Math.min(y + TILE, h); ty++) {
          for (let tx = x; tx < Math.min(x + TILE, w); tx++) {
            const i = (ty * w + tx) * 4
            r += data[i]; g += data[i + 1]; b += data[i + 2]; count++
          }
        }
        if (count === 0) continue
        const hex = '#' + [r, g, b].map(v => Math.round(v / count).toString(16).padStart(2, '0')).join('')
        colorMap.set(hex, (colorMap.get(hex) || 0) + 1)
      }
    }
    const factor = STITCH_FACTORS[settings.stitchType] || 1
    const entries = Array.from(colorMap.entries()).sort((a, b) => b[1] - a[1])
    const totalTiles = entries.reduce((s, e) => s + e[1], 0)
    const stitches = totalTiles * factor
    const meters = totalTiles * (TILE / 100) * factor
    const colorRows = entries.map(([hex, count]) => ({
      hex,
      count,
      meters: count * (TILE / 100) * factor,
    }))
    setColors(colorRows)
    setTotalStitches(Math.round(stitches))
    setTotalMeters(meters)
    setImage(img)
    setFileName(name)
    setSizeLabel(`${w} × ${h}px`)
    canvasRef.current = canvas
  }, [settings.stitchType])

  const onFiles = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) return
    if (!file.type.startsWith('image/')) { toast.error('Please choose a PNG image.'); return }
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => { analyze(img, file.name); URL.revokeObjectURL(url) }
    img.onerror = () => { toast.error('Could not read that image.'); URL.revokeObjectURL(url) }
    img.src = url
  }, [analyze])

  const onPaste = useCallback((text: string) => {
    const trimmed = text.trim()
    if (!trimmed) { toast.error('Paste an image first.'); return }
    const img = new Image()
    img.onload = () => analyze(img, 'pasted-design.png')
    img.onerror = () => toast.error('That paste is not a valid image.')
    img.src = trimmed
  }, [analyze])

  const downloadCsv = useCallback(() => {
    if (colors.length === 0) { toast.error('Analyze an image first.'); return }
    const header = 'Color,Stitches,Thread meters\n'
    const rows = colors.map(c => `${c.hex},${Math.round(c.count * STITCH_FACTORS[settings.stitchType])},${c.meters.toFixed(2)}`).join('\n')
    const blob = new Blob([header + rows], { type: 'text/csv' })
    downloadBlob(blob, safeFilename(fileName || 'design', 'stitch-count') + '.csv')
  }, [colors, fileName, settings.stitchType])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your image is processed in this tab with the Canvas API and never leaves your device." />
      <DropZone
        onFiles={onFiles}
        title="Drop your embroidery design here"
        hint="PNG or image paste — images over 2000×2000px are auto-resized"
        accept="image/png,image/*"
        multiple={false}
      />
      <div className="space-y-2">
        <Label htmlFor="stitch-type">Stitch type</Label>
        <Select value={settings.stitchType} onValueChange={(v) => set({ stitchType: v })}>
          <SelectTrigger id="stitch-type" className="min-h-11 w-full sm:w-56">
            <SelectValue placeholder="Choose stitch type" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="running">Running stitch</SelectItem>
            <SelectItem value="satin">Satin stitch</SelectItem>
            <SelectItem value="cross">Cross stitch</SelectItem>
          </SelectContent>
        </Select>
      </div>
      {image && (
        <div className="space-y-4">
          <div className="rounded-md border border-border bg-background p-3">
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <span className="font-medium">{fileName}</span>
              <span className="text-muted-foreground">{sizeLabel}</span>
            </div>
            <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
              <div className="rounded-md bg-muted p-2 text-center">
                <p className="text-xs text-muted-foreground">Total stitches</p>
                <p className="text-lg font-semibold">{totalStitches.toLocaleString()}</p>
              </div>
              <div className="rounded-md bg-muted p-2 text-center">
                <p className="text-xs text-muted-foreground">Thread length</p>
                <p className="text-lg font-semibold">{totalMeters.toFixed(1)} m</p>
              </div>
            </div>
          </div>
          <div className="space-y-2">
            <h3 className="text-sm font-medium">Thread usage per color</h3>
            <div className="space-y-1.5">
              {colors.map((c) => (
                <div key={c.hex} className="flex items-center gap-2 rounded-md border border-border px-2 py-1.5">
                  <span className="h-4 w-4 shrink-0 rounded-sm border border-border" style={{ backgroundColor: c.hex }} />
                  <code className="text-xs">{c.hex}</code>
                  <span className="ml-auto text-xs text-muted-foreground">{c.count} tiles</span>
                  <span className="w-20 text-right text-xs">{c.meters.toFixed(2)} m</span>
                </div>
              ))}
            </div>
          </div>
          <Button onClick={downloadCsv} className="min-h-11 w-full sm:w-auto">
            Download CSV
          </Button>
        </div>
      )}
      <canvas ref={canvasRef} className="hidden" />
    </div>
  )
}
