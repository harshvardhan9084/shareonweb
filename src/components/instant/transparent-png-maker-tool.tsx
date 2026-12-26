'use client'

// Transparent PNG Maker — removes solid-color backgrounds (like white) using
// a tolerance slider. Uses the Canvas API to read pixels and make matching
// ones transparent. Everything happens locally in this tab.

import { useCallback, useEffect, useRef, useState } from 'react'
import { Download, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { DropZone, PrivacyStrip, downloadBlob, safeFilename } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function TransparentPngMakerTool() {
  const settings = useToolSettings('sow-transparent-png-maker-settings-v1', { tolerance: 40 })
  const [tolerance, setTolerance] = useState(settings.tolerance)
  const [image, setImage] = useState<HTMLImageElement | null>(null)
  const [fileName, setFileName] = useState('')
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const previewRef = useRef<HTMLCanvasElement>(null)
  const [targetColor, setTargetColor] = useState('#ffffff')

  const applyTransparency = useCallback(() => {
    const source = canvasRef.current
    const preview = previewRef.current
    if (!source || !preview || !image) return

    const ctx = source.getContext('2d')
    const pctx = preview.getContext('2d')
    if (!ctx || !pctx) return

    // Draw original image onto source canvas
    source.width = image.naturalWidth
    source.height = image.naturalHeight
    ctx.drawImage(image, 0, 0)

    // Get pixel data
    const imageData = ctx.getImageData(0, 0, source.width, source.height)
    const data = imageData.data

    // Parse target color
    const r = parseInt(targetColor.slice(1, 3), 16)
    const g = parseInt(targetColor.slice(3, 5), 16)
    const b = parseInt(targetColor.slice(5, 7), 16)
    const tol = tolerance

    // Make matching pixels transparent
    for (let i = 0; i < data.length; i += 4) {
      const dr = data[i] - r
      const dg = data[i + 1] - g
      const db = data[i + 2] - b
      if (Math.abs(dr) <= tol && Math.abs(dg) <= tol && Math.abs(db) <= tol) {
        data[i + 3] = 0
      }
    }

    ctx.putImageData(imageData, 0, 0)

    // Draw preview with checkerboard-ish background
    preview.width = source.width
    preview.height = source.height
    pctx.fillStyle = '#e5e7eb'
    pctx.fillRect(0, 0, preview.width, preview.height)
    pctx.drawImage(source, 0, 0)
  }, [image, tolerance, targetColor])

  useEffect(() => {
    applyTransparency()
  }, [applyTransparency])

  const handleFile = useCallback((file: File) => {
    if (!file) {
      toast.error('No file selected.')
      return
    }
    if (!file.type.startsWith('image/')) {
      toast.error('Please choose an image file.')
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      const img = new Image()
      img.onload = () => {
        setImage(img)
        setFileName(file.name)
      }
      img.onerror = () => toast.error('Could not read that image.')
      img.src = reader.result as string
    }
    reader.onerror = () => toast.error('Could not read that file.')
    reader.readAsDataURL(file)
  }, [])

  const download = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    canvas.toBlob((blob) => {
      if (!blob) {
        toast.error('Could not generate the image.')
        return
      }
      const base = safeFilename(fileName.replace(/\.[^.]+$/, '') || 'image')
      downloadBlob(blob, `${base}-transparent.png`)
    }, 'image/png')
  }, [fileName])

  const clear = useCallback(() => {
    setImage(null)
    setFileName('')
    setTolerance(settings.tolerance)
  }, [settings.tolerance])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All processing happens on your device. Nothing is uploaded." />

      {!image ? (
        <DropZone
          accept="image/*"
          onFile={handleFile}
          label="Drop an image here or click to browse"
          className="min-h-44"
        />
      ) : (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm text-muted-foreground truncate">{fileName}</p>
            <Button variant="ghost" size="sm" className="min-h-11" onClick={clear}>
              <Trash2 className="h-4 w-4 mr-1" />
              Reset
            </Button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <canvas ref={canvasRef} className="hidden" />
            <div className="space-y-2">
              <Label>Preview</Label>
              <canvas
                ref={previewRef}
                className="w-full rounded-lg border bg-background"
                style={{ maxHeight: 320, objectFit: 'contain' }}
              />
            </div>

            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="target-color">Color to remove</Label>
                <div className="flex items-center gap-2">
                  <input
                    id="target-color"
                    type="color"
                    value={targetColor}
                    onChange={(e) => setTargetColor(e.target.value)}
                    className="h-11 w-16 cursor-pointer rounded-md border bg-background"
                  />
                  <span className="text-sm font-mono">{targetColor}</span>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="tolerance">Tolerance: {tolerance}</Label>
                <Slider
                  id="tolerance"
                  min={0}
                  max={128}
                  step={1}
                  value={[tolerance]}
                  onValueChange={(v) => setTolerance(v[0])}
                  className="min-h-11"
                />
              </div>

              <Button onClick={download} className="min-h-11 w-full">
                <Download className="h-4 w-4 mr-2" />
                Download PNG
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}