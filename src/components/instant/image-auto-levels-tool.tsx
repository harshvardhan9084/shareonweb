'use client'

// Auto Levels — auto-correct tonal range with one click plus manual black/white
// point sliders. Runs 100% on-device via the Canvas API.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { DropZone, downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { black: 0, white: 255 }

export function ImageAutoLevelsTool() {
  const [settings, set] = useToolSettings('image-auto-levels', DEFAULTS)
  const [srcImg, setSrcImg] = useState<HTMLImageElement | null>(null)
  const [origName, setOrigName] = useState('')
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  const applyLevels = useCallback(() => {
    if (!srcImg || !canvasRef.current) return
    const canvas = canvasRef.current
    canvas.width = srcImg.naturalWidth
    canvas.height = srcImg.naturalHeight
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.drawImage(srcImg, 0, 0)
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height)
    const data = imageData.data
    const black = settings.black
    const white = settings.white
    const span = white - black || 1
    for (let i = 0; i < data.length; i += 4) {
      for (let c = 0; c < 3; c++) {
        const v = data[i + c]
        data[i + c] = Math.max(0, Math.min(255, ((v - black) / span) * 255))
      }
    }
    ctx.putImageData(imageData, 0, 0)
  }, [srcImg, settings.black, settings.white])

  const handleFiles = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      toast.error('Please choose an image file.')
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      const img = new Image()
      img.onload = () => {
        setSrcImg(img)
        setOrigName(file.name)
        const canvas = document.createElement('canvas')
        canvas.width = img.naturalWidth
        canvas.height = img.naturalHeight
        const ctx = canvas.getContext('2d')
        if (!ctx) return
        ctx.drawImage(img, 0, 0)
        const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data
        let min = 255
        let max = 0
        for (let i = 0; i < data.length; i += 4) {
          const lum = (data[i] + data[i + 1] + data[i + 2]) / 3
          if (lum < min) min = lum
          if (lum > max) max = lum
        }
        set({ black: Math.floor(min), white: Math.ceil(max) })
      }
      img.src = reader.result as string
    }
    reader.readAsDataURL(file)
  }, [set])

  const handleDownload = useCallback(() => {
    if (!canvasRef.current) return
    canvasRef.current.toBlob((blob) => {
      if (!blob) {
        toast.error('Could not generate the image.')
        return
      }
      const name = origName ? origName.replace(/\.[^.]+$/, '') + '-levels.png' : 'auto-levels.png'
      downloadBlob(blob, name)
    }, 'image/png')
  }, [origName])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your image is processed entirely in this tab with the Canvas API. Nothing is uploaded." />
      {!srcImg ? (
        <DropZone
          onFiles={handleFiles}
          title="Drop an image here"
          hint="PNG, JPG, WebP — processed on your device"
          accept="image/*"
          multiple={false}
        />
      ) : (
        <>
          <div className="space-y-2">
            <Label htmlFor="black-point">Black point — {settings.black}</Label>
            <Slider
              id="black-point"
              min={0}
              max={255}
              step={1}
              value={[settings.black]}
              onValueChange={(v) => set({ black: v[0] })}
              className="min-h-11"
            />
            <Label htmlFor="white-point">White point — {settings.white}</Label>
            <Slider
              id="white-point"
              min={0}
              max={255}
              step={1}
              value={[settings.white]}
              onValueChange={(v) => set({ white: v[0] })}
              className="min-h-11"
            />
          </div>
          <canvas ref={canvasRef} className="max-h-96 w-full rounded-md border border-border object-contain" />
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button onClick={applyLevels} className="min-h-11 flex-1">
              Apply levels
            </Button>
            <Button onClick={handleDownload} variant="outline" className="min-h-11 flex-1">
              Download PNG
            </Button>
            <Button
              onClick={() => {
                setSrcImg(null)
                setOrigName('')
                set({ black: 0, white: 255 })
              }}
              variant="ghost"
              className="min-h-11 flex-1"
            >
              New image
            </Button>
          </div>
        </>
      )}
    </div>
  )
}
