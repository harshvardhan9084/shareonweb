'use client'

// Thumbnail Set — create 16:9, 1:1, and 4:3 thumbnails from one image.
// All processing happens on-device with the Canvas API; no uploads.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { DownloadAllButton, PrivacyStrip, useFilePick } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { Label } from '@/components/ui/label'

const DEFAULTS = { size: 512 }

const RATIOS = [
  { key: '16x9', label: '16:9', w: 16, h: 9 },
  { key: '1x1', label: '1:1', w: 1, h: 1 },
  { key: '4x3', label: '4:3', w: 4, h: 3 },
]

export function ImageThumbnailSetTool() {
  const [settings, set] = useToolSettings('image-thumbnail-set', DEFAULTS)
  const [source, setSource] = useState<string | null>(null)
  const [outputs, setOutputs] = useState<{ name: string; blob: Blob }[]>([])
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  const generate = useCallback(
    (file: File) => {
      if (!file.type.startsWith('image/')) {
        toast.error('That file is not an image.')
        return
      }
      const reader = new FileReader()
      reader.onload = () => {
        const img = new Image()
        img.onload = () => {
          const canvas = document.createElement('canvas')
          const ctx = canvas.getContext('2d')
          if (!ctx) {
            toast.error('Canvas is not available.')
            return
          }
          const size = settings.size
          const blobs: { name: string; blob: Blob }[] = []
          let pending = 0
          for (const r of RATIOS) {
            const targetW = size * r.w
            const targetH = size * r.h
            const scale = Math.max(targetW / img.width, targetH / img.height)
            const sw = targetW / scale
            const sh = targetH / scale
            const sx = (img.width - sw) / 2
            const sy = (img.height - sh) / 2
            canvas.width = targetW
            canvas.height = targetH
            ctx.drawImage(img, sx, sy, sw, sh, 0, 0, targetW, targetH)
            pending++
            canvas.toBlob((blob) => {
              pending--
              if (blob) {
                const safe = file.name.replace(/[^a-zA-Z0-9-_]/g, '-').replace(/\.([^.]+)$/, '') || 'image'
                const name = `${safe}-${r.key}.png`
                blobs.push({ name, blob })
              }
              if (pending === 0) {
                if (blobs.length === RATIOS.length) {
                  setOutputs(blobs)
                  toast.success('Thumbnails ready.')
                } else {
                  toast.error('Could not generate all thumbnails.')
                }
              }
            }, 'image/png')
          }
          setSource(reader.result as string)
        }
        img.onerror = () => toast.error('Could not load that image.')
        img.src = reader.result as string
      }
      reader.onerror = () => toast.error('Could not read that file.')
      reader.readAsDataURL(file)
    },
    [settings.size]
  )

  const { pick, input } = useFilePick('image/*', false, false, (files) => {
    if (files.length) generate(files[0])
  })

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Every pixel is processed in this tab — nothing is uploaded." />
      <div className="space-y-2">
        <Label htmlFor="thumb-size">Longest edge (px)</Label>
        <input
          id="thumb-size"
          type="number"
          min={128}
          max={2048}
          step={64}
          value={settings.size}
          onChange={(e) => set({ size: Math.min(2048, Math.max(128, Number(e.target.value) || 512)) })}
          className="min-h-11 w-full rounded-md border bg-background px-3 text-sm"
        />
      </div>
      <Button onClick={pick} className="min-h-11 w-full sm:w-auto">
        Choose image
      </Button>
      {input}
      {source && (
        <div className="space-y-4">
          <div className="rounded-lg border bg-background p-2">
            <img src={source} alt="Original" className="max-h-48 w-full rounded-md object-contain" />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {outputs.map((out) => (
              <div key={out.name} className="space-y-2">
                <div className="rounded-lg border bg-background p-2">
                  <img src={URL.createObjectURL(out.blob)} alt={out.name} className="w-full rounded-md" />
                </div>
                <p className="text-center text-xs text-muted-foreground">{out.name}</p>
                <Button
                  variant="outline"
                  size="sm"
                  className="min-h-11 w-full"
                  onClick={() => {
                    const a = document.createElement('a')
                    a.href = URL.createObjectURL(out.blob)
                    a.download = out.name
                    a.click()
                    URL.revokeObjectURL(a.href)
                  }}
                >
                  Download
                </Button>
              </div>
            ))}
          </div>
          {outputs.length === 3 && <DownloadAllButton files={outputs} archiveName="thumbnails.zip" />}
        </div>
      )}
      <canvas ref={canvasRef} className="hidden" />
    </div>
  )
}
