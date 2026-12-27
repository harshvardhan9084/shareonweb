'use client'

// Colorize Grayscale — tint grayscale photos with adjustable color layers.
// Pixels are processed with the Canvas API in this tab; nothing leaves the device.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { DropZone, DownloadAllButton, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = {
  shadowHue: 220,
  shadowSat: 60,
  shadowStrength: 40,
  midHue: 0,
  midSat: 0,
  midStrength: 20,
  highlightHue: 40,
  highlightSat: 70,
  highlightStrength: 30,
}

function blendChannel(base: number, color: number, strength: number) {
  return Math.round(base + (color - base) * (strength / 100))
}

function tintPixel(
  r: number, g: number, b: number,
  hue: number, sat: number, strength: number,
) {
  const luma = 0.2126 * r + 0.7152 * g + 0.0722 * b
  const h = (hue / 360) * 2 * Math.PI
  const s = sat / 100
  const c = s * luma
  const h2 = h / (Math.PI / 3)
  const x = c * (1 - Math.abs((h2 % 2) - 1))
  let r2 = 0, g2 = 0, b2 = 0
  if (h2 < 1) { r2 = c; g2 = x }
  else if (h2 < 2) { r2 = x; g2 = c }
  else if (h2 < 3) { g2 = c; b2 = x }
  else if (h2 < 4) { g2 = x; b2 = c }
  else if (h2 < 5) { r2 = x; b2 = c }
  else { r2 = c; b2 = x }
  const m = luma - c
  return {
    r: Math.max(0, Math.min(255, blendChannel(r, r2 + m, strength))),
    g: Math.max(0, Math.min(255, blendChannel(g, g2 + m, strength))),
    b: Math.max(0, Math.min(255, blendChannel(b, b2 + m, strength))),
  }
}

export function ImageColorizeBwTool() {
  const [settings, set] = useToolSettings('image-colorize-bw', DEFAULTS)
  const [image, setImage] = useState<HTMLImageElement | null>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [blob, setBlob] = useState<Blob | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  const process = useCallback((img: HTMLImageElement) => {
    const canvas = document.createElement('canvas')
    canvas.width = img.naturalWidth
    canvas.height = img.naturalHeight
    const ctx = canvas.getContext('2d')
    if (!ctx) { toast.error('Canvas not supported in this browser.'); return }
    ctx.drawImage(img, 0, 0)
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height)
    const data = imageData.data
    for (let i = 0; i < data.length; i += 4) {
      const luma = 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2]
      let tint: { r: number; g: number; b: number }
      if (luma < 85) {
        tint = tintPixel(data[i], data[i + 1], data[i + 2], settings.shadowHue, settings.shadowSat, settings.shadowStrength)
      } else if (luma < 170) {
        tint = tintPixel(data[i], data[i + 1], data[i + 2], settings.midHue, settings.midSat, settings.midStrength)
      } else {
        tint = tintPixel(data[i], data[i + 1], data[i + 2], settings.highlightHue, settings.highlightSat, settings.highlightStrength)
      }
      data[i] = tint.r
      data[i + 1] = tint.g
      data[i + 2] = tint.b
    }
    ctx.putImageData(imageData, 0, 0)
    canvasRef.current = canvas
    setPreview(canvas.toDataURL('image/png'))
    canvas.toBlob((b) => { if (b) setBlob(b) }, 'image/png')
  }, [settings])

  const onFiles = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) { toast.error('No file selected.'); return }
    if (!file.type.startsWith('image/')) { toast.error('Please choose an image file.'); return }
    const reader = new FileReader()
    reader.onload = () => {
      const img = new Image()
      img.onload = () => { setImage(img); process(img) }
      img.onerror = () => toast.error('Could not read that image.')
      img.src = reader.result as string
    }
    reader.readAsDataURL(file)
  }, [process])

  const run = useCallback(() => {
    if (!image) { toast.error('Drop a grayscale photo first.'); return }
    process(image)
  }, [image, process])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your photo never leaves this device." />
      <DropZone onFiles={onFiles} title="Drop a grayscale photo" hint="PNG, JPEG, or WebP" accept="image/*" multiple={false} />
      {image && (
        <div className="space-y-4">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label>Shadow color</Label>
              <span className="text-sm text-muted-foreground">{settings.shadowStrength}%</span>
            </div>
            <div className="flex items-center gap-3">
              <input type="color" value={`hsl(${settings.shadowHue}, ${settings.shadowSat}%, 50%)`} onChange={(e) => {
                const m = e.target.value.match(/hsl\((\d+), (\d+)%, 50%\)/)
                if (m) set({ shadowHue: Number(m[1]), shadowSat: Number(m[2]) })
              }} className="h-11 w-14 cursor-pointer rounded-md border" aria-label="Shadow color picker" />
              <Slider value={[settings.shadowStrength]} min={0} max={100} step={1} onValueChange={([v]) => set({ shadowStrength: v })} className="flex-1" />
            </div>
          </div>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label>Midtone color</Label>
              <span className="text-sm text-muted-foreground">{settings.midStrength}%</span>
            </div>
            <div className="flex items-center gap-3">
              <input type="color" value={`hsl(${settings.midHue}, ${settings.midSat}%, 50%)`} onChange={(e) => {
                const m = e.target.value.match(/hsl\((\d+), (\d+)%, 50%\)/)
                if (m) set({ midHue: Number(m[1]), midSat: Number(m[2]) })
              }} className="h-11 w-14 cursor-pointer rounded-md border" aria-label="Midtone color picker" />
              <Slider value={[settings.midStrength]} min={0} max={100} step={1} onValueChange={([v]) => set({ midStrength: v })} className="flex-1" />
            </div>
          </div>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label>Highlight color</Label>
              <span className="text-sm text-muted-foreground">{settings.highlightStrength}%</span>
            </div>
            <div className="flex items-center gap-3">
              <input type="color" value={`hsl(${settings.highlightHue}, ${settings.highlightSat}%, 50%)`} onChange={(e) => {
                const m = e.target.value.match(/hsl\((\d+), (\d+)%, 50%\)/)
                if (m) set({ highlightHue: Number(m[1]), highlightSat: Number(m[2]) })
              }} className="h-11 w-14 cursor-pointer rounded-md border" aria-label="Highlight color picker" />
              <Slider value={[settings.highlightStrength]} min={0} max={100} step={1} onValueChange={([v]) => set({ highlightStrength: v })} className="flex-1" />
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button onClick={run} className="min-h-11">Re-tint</Button>
            {blob && (
              <DownloadAllButton files={[{ name: 'colorized.png', blob }]} archiveName="colorized.png" />
            )}
          </div>
          {preview && (
            <div className="space-y-2">
              <Label>Preview</Label>
              <img src={preview} alt="Colorized preview" className="max-h-96 w-full rounded-md border object-contain" />
            </div>
          )}
        </div>
      )}
    </div>
  )
}
