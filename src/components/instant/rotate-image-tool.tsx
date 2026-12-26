'use client'

// RotateImageTool — rotates images by 90-degree steps or any arbitrary angle,
// with background fill options (solid color, checkerboard, transparent).
// Everything runs in the browser using Canvas and FileReader; no uploads.

import { useCallback, useRef, useState } from 'react'
import { Download, RotateCcw, RotateCw, Upload } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import {
  DropZone,
  PrivacyStrip,
  downloadBlob,
  safeFilename,
  useFilePick,
} from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function RotateImageTool() {
  const [src, setSrc] = useState<string | null>(null)
  const [angle, setAngle] = useState(0)
  const [bg, setBg] = useState('checker')
  const [color, setColor] = useState('#ffffff')
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const imgRef = useRef<HTMLImageElement | null>(null)

  const settings = useToolSettings('sow-rotate-image-settings-v1', {
    bg: 'checker',
    color: '#ffffff',
  })

  const handleFile = useCallback((file: File) => {
    const reader = new FileReader()
    reader.onload = () => {
      const img = new Image()
      img.onload = () => {
        imgRef.current = img
        setSrc(reader.result as string)
        setAngle(0)
      }
      img.src = reader.result as string
    }
    reader.readAsDataURL(file)
  }, [])

  const { openPicker } = useFilePick(handleFile)

  const draw = useCallback(() => {
    const canvas = canvasRef.current
    const img = imgRef.current
    if (!canvas || !img) return

    const rad = (angle * Math.PI) / 180
    const cos = Math.abs(Math.cos(rad))
    const sin = Math.abs(Math.sin(rad))
    const w = Math.round(img.width * cos + img.height * sin)
    const h = Math.round(img.width * sin + img.height * cos)

    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    ctx.clearRect(0, 0, w, h)

    if (bg === 'solid') {
      ctx.fillStyle = color
      ctx.fillRect(0, 0, w, h)
    } else if (bg === 'checker') {
      const size = 16
      for (let y = 0; y < h; y += size) {
        for (let x = 0; x < w; x += size) {
          ctx.fillStyle = (x / size + y / size) % 2 === 0 ? '#e5e7eb' : '#ffffff'
          ctx.fillRect(x, y, size, size)
        }
      }
    }

    ctx.save()
    ctx.translate(w / 2, h / 2)
    ctx.rotate(rad)
    ctx.drawImage(img, -img.width / 2, -img.height / 2)
    ctx.restore()
  }, [angle, bg, color])

  const handleDownload = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    canvas.toBlob((blob) => {
      if (!blob) {
        toast.error('Could not generate the image.')
        return
      }
      const name = safeFilename('rotated-image.png')
      downloadBlob(blob, name)
    }, 'image/png')
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab using Canvas. Your image never leaves this device." />

      {!src ? (
        <div className="space-y-3">
          <DropZone onFile={handleFile} label="Drop an image here" />
          <Button onClick={openPicker} className="min-h-11 w-full">
            <Upload className="mr-2 h-4 w-4" /> Choose an image
          </Button>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              className="min-h-11"
              onClick={() => setAngle((a) => a - 90)}
            >
              <RotateCcw className="mr-2 h-4 w-4" /> -90°
            </Button>
            <Button
              variant="outline"
              className="min-h-11"
              onClick={() => setAngle((a) => a + 90)}
            >
              <RotateCw className="mr-2 h-4 w-4" /> +90°
            </Button>
            <Button variant="ghost" className="min-h-11" onClick={() => setAngle(0)}>
              Reset
            </Button>
          </div>

          <div className="space-y-2">
            <Label htmlFor="angle">Angle: {angle}°</Label>
            <Slider
              id="angle"
              min={-180}
              max={180}
              step={1}
              value={[angle]}
              onValueChange={(v) => setAngle(v[0])}
            />
          </div>

          <div className="space-y-2">
            <Label>Background fill</Label>
            <div className="flex flex-wrap gap-2">
              {[
                { value: 'checker', label: 'Checkerboard' },
                { value: 'solid', label: 'Solid color' },
                { value: 'transparent', label: 'Transparent' },
              ].map((opt) => (
                <Button
                  key={opt.value}
                  variant={bg === opt.value ? 'default' : 'outline'}
                  className="min-h-11"
                  onClick={() => {
                    setBg(opt.value)
                    settings.bg = opt.value
                  }}
                >
                  {opt.label}
                </Button>
              ))}
            </div>
            {bg === 'solid' && (
              <div className="flex items-center gap-2">
                <Label htmlFor="bg-color" className="sr-only">Background color</Label>
                <Input
                  id="bg-color"
                  type="color"
                  value={color}
                  onChange={(e) => {
                    setColor(e.target.value)
                    settings.color = e.target.value
                  }}
                  className="min-h-11 w-20"
                />
                <span className="text-sm text-muted-foreground">{color}</span>
              </div>
            )}
          </div>

          <canvas ref={canvasRef} className="max-w-full rounded-md border bg-background" />

          <Button onClick={handleDownload} className="min-h-11 w-full sm:w-auto">
            <Download className="mr-2 h-4 w-4" /> Download PNG
          </Button>
        </div>
      )}
    </div>
  )
}
