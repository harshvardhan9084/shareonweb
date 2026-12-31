'use client'

// Image Duotone Map — maps image luminance onto a two-color gradient.
// Fully on-device using Canvas API; no uploads.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function ImageDuotoneMapTool() {
  const [image, setImage] = useState<HTMLImageElement | null>(null)
  const [previewUrl, setPreviewUrl] = useState('')
  const [curve, setCurve] = useState('linear')
  const [strength, setStrength] = useState(100)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [settings, set] = useToolSettings('image-duotone-map', {
    highlight: '#ffffff',
    shadow: '#000000',
  })

  const applyDuotone = useCallback(
    (img: HTMLImageElement) => {
      const canvas = canvasRef.current
      if (!canvas) return
      const ctx = canvas.getContext('2d')
      if (!ctx) return

      canvas.width = img.naturalWidth
      canvas.height = img.naturalHeight
      ctx.drawImage(img, 0, 0)

      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height)
      const data = imageData.data
      const hl = settings.highlight
      const sh = settings.shadow

      const hlR = parseInt(hl.slice(1, 3), 16)
      const hlG = parseInt(hl.slice(3, 5), 16)
      const hlB = parseInt(hl.slice(5, 7), 16)
      const shR = parseInt(sh.slice(1, 3), 16)
      const shG = parseInt(sh.slice(3, 5), 16)
      const shB = parseInt(sh.slice(5, 7), 16)

      for (let i = 0; i < data.length; i += 4) {
        const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]
        let t = lum / 255

        if (curve === 'steep') {
          t = t * t
        } else if (curve === 'inverted') {
          t = 1 - t
        }

        t = t * (strength / 100) + (lum / 255) * (1 - strength / 100)

        data[i] = shR + (hlR - shR) * t
        data[i + 1] = shG + (hlG - shG) * t
        data[i + 2] = shB + (hlB - shB) * t
      }

      ctx.putImageData(imageData, 0, 0)
    },
    [settings, curve, strength]
  )

  const handleFile = useCallback(
    (file: File) => {
      const reader = new FileReader()
      reader.onload = (e) => {
        const img = new Image()
        img.onload = () => {
          setImage(img)
          setPreviewUrl(URL.createObjectURL(file))
          requestAnimationFrame(() => applyDuotone(img))
        }
        img.src = e.target?.result as string
      }
      reader.readAsDataURL(file)
    },
    [applyDuotone]
  )

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault()
      const file = e.dataTransfer.files?.[0]
      if (file) handleFile(file)
    },
    [handleFile]
  )

  const handleInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0]
      if (file) handleFile(file)
    },
    [handleFile]
  )

  const exportPng = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) {
      toast.error('No image loaded yet.')
      return
    }
    canvas.toBlob((blob) => {
      if (blob) {
        const a = document.createElement('a')
        a.href = URL.createObjectURL(blob)
        a.download = 'duotone.png'
        a.click()
      }
    }, 'image/png')
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your photo is processed in this tab and never uploaded." />

      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="image-upload">Image</Label>
          <input
            id="image-upload"
            type="file"
            accept="image/*"
            className="min-h-11 w-full cursor-pointer rounded-md border border-border bg-background p-2 text-sm"
            onChange={handleInputChange}
          />
          <div
            onDrop={handleDrop}
            onDragOver={(e) => e.preventDefault()}
            className="flex min-h-40 items-center justify-center rounded-md border-2 border-dashed border-border p-4 text-center text-sm text-muted-foreground"
          >
            {previewUrl ? (
              <img src={previewUrl} alt="Preview" className="max-h-60 max-w-full rounded-md object-contain" />
            ) : (
              'Drop an image here or click to browse'
            )}
          </div>
        </div>

        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="highlight-color">Highlight</Label>
              <input
                id="highlight-color"
                type="color"
                value={settings.highlight}
                onChange={(e) => set({ highlight: e.target.value })}
                className="h-11 w-full cursor-pointer rounded-md border border-border bg-background"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="shadow-color">Shadow</Label>
              <input
                id="shadow-color"
                type="color"
                value={settings.shadow}
                onChange={(e) => set({ shadow: e.target.value })}
                className="h-11 w-full cursor-pointer rounded-md border border-border bg-background"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="curve-select">Blend curve</Label>
            <Select value={curve} onValueChange={setCurve}>
              <SelectTrigger id="curve-select" className="min-h-11 w-full">
                <SelectValue placeholder="Select curve" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="linear">Linear</SelectItem>
                <SelectItem value="steep">Steep</SelectItem>
                <SelectItem value="inverted">Inverted</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="strength-slider">Strength</Label>
            <Slider
              id="strength-slider"
              min={0}
              max={100}
              step={1}
              value={[strength]}
              onValueChange={([v]) => setStrength(v)}
              className="py-2"
            />
            <p className="text-xs text-muted-foreground">{strength}%</p>
          </div>

          <Button onClick={exportPng} className="min-h-11 w-full" disabled={!image}>
            Export PNG
          </Button>
        </div>
      </div>

      <canvas ref={canvasRef} className="hidden" />
    </div>
  )
}
