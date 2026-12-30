'use client'

// Image Color Picker — pick exact colors from any pixel in an image using a
// zoomed magnifier, all locally in the browser with the Canvas API.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { DropZone, copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { zoom: 8 }

export function ImageColorPickerTool() {
  const [image, setImage] = useState<string | null>(null)
  const [magnifier, setMagnifier] = useState<{ x: number; y: number; r: number; g: number; b: number } | null>(null)
  const [locked, setLocked] = useState<{ hex: string; rgb: string; hsl: string } | null>(null)
  const [imgSize, setImgSize] = useState({ w: 0, h: 0 })
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const imgRef = useRef<HTMLImageElement | null>(null)
  const [settings, set] = useToolSettings('image-color-picker', DEFAULTS)

  const loadImage = useCallback((file: File) => {
    const reader = new FileReader()
    reader.onload = () => {
      const img = new Image()
      img.onload = () => {
        setImage(reader.result as string)
        setLocked(null)
        setMagnifier(null)
        requestAnimationFrame(() => {
          const canvas = canvasRef.current
          if (!canvas) return
          canvas.width = img.naturalWidth
          canvas.height = img.naturalHeight
          const ctx = canvas.getContext('2d')
          if (!ctx) return
          ctx.drawImage(img, 0, 0)
          imgRef.current = img
          setImgSize({ w: img.naturalWidth, h: img.naturalHeight })
        })
      }
      img.src = reader.result as string
    }
    reader.readAsDataURL(file)
  }, [])

  const handleMove = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    const canvas = canvasRef.current
    if (!canvas) return
    const rect = canvas.getBoundingClientRect()
    const x = Math.floor((e.clientX - rect.left) * (canvas.width / rect.width))
    const y = Math.floor((e.clientY - rect.top) * (canvas.height / rect.height))
    if (x < 0 || y < 0 || x >= canvas.width || y >= canvas.height) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const pixel = ctx.getImageData(x, y, 1, 1).data
    setMagnifier({ x, y, r: pixel[0], g: pixel[1], b: pixel[2] })
  }, [])

  const handleClick = useCallback(() => {
    if (!magnifier) return
    const { r, g, b } = magnifier
    const hex = '#' + [r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('').toUpperCase()
    const rgb = `rgb(${r}, ${g}, ${b})`
    const max = Math.max(r, g, b) / 255
    const min = Math.min(r, g, b) / 255
    const l = (max + min) / 2
    let h = 0, s = 0
    if (max !== min) {
      const d = max - min
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
      if (max === r / 255) h = ((g / 255 - b / 255) / d + (g < b ? 6 : 0)) * 60
      else if (max === g / 255) h = ((b / 255 - r / 255) / d + 2) * 60
      else h = ((r / 255 - g / 255) / d + 4) * 60
    }
    const hsl = `hsl(${Math.round(h)}, ${Math.round(s * 100)}%, ${Math.round(l * 100)}%)`
    setLocked({ hex, rgb, hsl })
  }, [magnifier])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your image is read locally with the Canvas API and never leaves this device." />
      {!image ? (
        <DropZone
          onFiles={(files) => {
            if (files[0]) loadImage(files[0])
            else toast.error('Please choose an image file.')
          }}
          title="Drop an image here"
          hint="or click to browse — PNG, JPG, WebP"
          accept="image/*"
          multiple={false}
        />
      ) : (
        <>
          <div
            className="relative cursor-crosshair touch-none select-none overflow-hidden rounded-lg border border-border"
            onMouseMove={handleMove}
            onClick={handleClick}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                handleClick()
              }
            }}
            role="button"
            tabIndex={0}
            aria-label="Image canvas — move to preview colors, click to lock a color"
          >
            <img src={image} alt="Uploaded image" className="block max-h-96 w-full object-contain" />
            <canvas ref={canvasRef} className="hidden" />
            {magnifier && (
              <div
                className="pointer-events-none absolute h-24 w-24 rounded-full border-2 border-white shadow-lg"
                style={{
                  left: magnifier.x,
                  top: magnifier.y,
                  transform: 'translate(-50%, -50%)',
                  backgroundImage: `url(${image})`,
                  backgroundSize: `${imgSize.w * settings.zoom}px ${imgSize.h * settings.zoom}px`,
                  backgroundPosition: `-${magnifier.x * settings.zoom - 48}px -${magnifier.y * settings.zoom - 48}px`,
                }}
              />
            )}
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <Label htmlFor="zoom" className="text-sm">Zoom</Label>
              <input
                id="zoom"
                type="range"
                min={4}
                max={16}
                step={2}
                value={settings.zoom}
                onChange={(e) => set({ zoom: Number(e.target.value) })}
                className="w-32"
              />
              <span className="text-sm text-muted-foreground">{settings.zoom}x</span>
            </div>
            <Button variant="outline" size="sm" className="min-h-11" onClick={() => { setImage(null); setLocked(null); setMagnifier(null) }}>
              New image
            </Button>
          </div>
          {locked && (
            <div className="grid gap-2 sm:grid-cols-3">
              {[{ label: 'Hex', value: locked.hex }, { label: 'RGB', value: locked.rgb }, { label: 'HSL', value: locked.hsl }].map((item) => (
                <div key={item.label} className="flex items-center gap-2 rounded-md border border-border p-3">
                  <div>
                    <Label className="text-xs text-muted-foreground">{item.label}</Label>
                    <code className="block break-all text-sm">{item.value}</code>
                  </div>
                  <Button variant="outline" size="sm" className="ml-auto min-h-11" onClick={() => copyWithFeedback(item.value)}>
                    Copy
                  </Button>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  )
}
