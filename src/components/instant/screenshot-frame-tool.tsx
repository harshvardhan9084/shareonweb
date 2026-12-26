'use client'

// Screenshot Frame — wraps a screenshot in a browser or phone chrome frame
// using the Canvas API. Everything is painted locally in this tab; the image
// never leaves the device.

import { useCallback, useRef, useState } from 'react'
import { Download, Frame, Monitor, Smartphone } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import {
  DropZone,
  PrivacyStrip,
  downloadBlob,
  safeFilename,
  useFilePick,
} from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

type FrameStyle = 'browser' | 'phone'

export function ScreenshotFrameTool() {
  const [image, setImage] = useState<HTMLImageElement | null>(null)
  const [fileName, setFileName] = useState('')
  const canvasRef = useRef<HTMLCanvasElement>(null)

  const settings = useToolSettings('screenshot-frame-settings-v1', {
    style: 'browser' as FrameStyle,
    color: '#1e293b',
    padding: 40,
    background: '#f1f5f9',
  })

  const pickFile = useFilePick()

  const loadImage = useCallback(
    (file: File) => {
      const url = URL.createObjectURL(file)
      const img = new Image()
      img.onload = () => {
        setImage(img)
        setFileName(file.name)
        URL.revokeObjectURL(url)
      }
      img.onerror = () => {
        URL.revokeObjectURL(url)
        toast.error('Could not read that image. Try a PNG or JPG.')
      }
      img.src = url
    },
    []
  )

  const drawFrame = useCallback(() => {
    if (!image || !canvasRef.current) return

    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const pad = settings.padding
    const imgW = image.naturalWidth
    const imgH = image.naturalHeight

    if (!imgW || !imgH) {
      toast.error('That image has no valid dimensions.')
      return
    }

    const isPhone = settings.style === 'phone'
    const chromeW = isPhone ? 40 : 24
    const chromeH = isPhone ? 80 : 44
    const cornerR = isPhone ? 36 : 12

    const totalW = imgW + pad * 2 + chromeW * 2
    const totalH = imgH + pad * 2 + chromeH + (isPhone ? chromeW : chromeW / 2)

    canvas.width = totalW
    canvas.height = totalH

    // background
    ctx.fillStyle = settings.background
    ctx.fillRect(0, 0, totalW, totalH)

    // frame body
    ctx.fillStyle = settings.color
    if (isPhone) {
      ctx.beginPath()
      ctx.roundRect(0, 0, totalW, totalH, cornerR)
      ctx.fill()
    } else {
      ctx.fillRect(0, 0, totalW, totalH)
    }

    // screen area
    const screenX = chromeW
    const screenY = isPhone ? chromeW : chromeH
    const screenW = imgW + pad * 2
    const screenH = imgH + pad * 2
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(screenX, screenY, screenW, screenH)

    // image
    ctx.drawImage(image, screenX + pad, screenY + pad, imgW, imgH)

    if (isPhone) {
      // notch
      ctx.fillStyle = settings.color
      ctx.beginPath()
      ctx.roundRect(
        totalW / 2 - 45,
        12,
        90,
        18,
        9
      )
      ctx.fill()
    } else {
      // traffic lights
      const colors = ['#ef4444', '#f59e0b', '#22c55e']
      colors.forEach((c, i) => {
        ctx.beginPath()
        ctx.arc(24 + i * 26, 22, 7, 0, Math.PI * 2)
        ctx.fillStyle = c
        ctx.fill()
      })
      // address bar
      ctx.fillStyle = '#ffffff'
      ctx.beginPath()
      ctx.roundRect(120, 14, totalW - 150, 16, 8)
      ctx.fill()
    }
  }, [image, settings])

  const download = useCallback(() => {
    if (!image) {
      toast.error('Drop a screenshot first.')
      return
    }
    drawFrame()
    const canvas = canvasRef.current
    if (!canvas) return
    canvas.toBlob((blob) => {
      if (!blob) {
        toast.error('Could not generate the image.')
        return
      }
      const base = fileName ? safeFilename(fileName.replace(/\.[^.]+$/, '')) : 'screenshot'
      downloadBlob(blob, `${base}-framed.png`)
    }, 'image/png')
  }, [image, fileName, drawFrame])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="This tool paints the frame with the Canvas API right in your tab. No image data leaves your device." />

      <div className="space-y-2">
        <Label>Frame style</Label>
        <div className="flex gap-2">
          <Button
            variant={settings.style === 'browser' ? 'default' : 'outline'}
            className="min-h-11 flex-1 sm:flex-none"
            onClick={() => settings.set('style', 'browser')}
          >
            <Monitor className="mr-2 h-4 w-4" />
            Browser
          </Button>
          <Button
            variant={settings.style === 'phone' ? 'default' : 'outline'}
            className="min-h-11 flex-1 sm:flex-none"
            onClick={() => settings.set('style', 'phone')}
          >
            <Smartphone className="mr-2 h-4 w-4" />
            Phone
          </Button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="frame-color">Frame color</Label>
          <Input
            id="frame-color"
            type="color"
            value={settings.color}
            onChange={(e) => settings.set('color', e.target.value)}
            className="min-h-11 h-11 p-1"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="bg-color">Background color</Label>
          <Input
            id="bg-color"
            type="color"
            value={settings.background}
            onChange={(e) => settings.set('background', e.target.value)}
            className="min-h-11 h-11 p-1"
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="padding">Screen padding: {settings.padding}px</Label>
        <Input
          id="padding"
          type="range"
          min="0"
          max="120"
          step="4"
          value={settings.padding}
          onChange={(e) => settings.set('padding', Number(e.target.value))}
          className="min-h-11"
        />
      </div>

      {!image ? (
        <DropZone
          onFiles={(files) => {
            const f = files[0]
            if (f) loadImage(f)
          }}
          onPick={() => pickFile(loadImage)}
          accept="image/*"
          label="Drop a screenshot here or pick one"
        />
      ) : (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Frame className="h-4 w-4" />
              <span className="truncate">{fileName}</span>
            </div>
            <Button
              variant="outline"
              size="sm"
              className="min-h-11"
              onClick={() => {
                setImage(null)
                setFileName('')
              }}
            >
              Remove
            </Button>
          </div>

          <canvas ref={canvasRef} className="hidden" />

          <div className="flex items-center justify-center rounded-lg border bg-background p-4">
            <img
              src={image.src}
              alt="Screenshot preview"
              className="max-h-64 rounded border object-contain shadow-sm"
            />
          </div>

          <Button onClick={download} className="min-h-11 w-full sm:w-auto">
            <Download className="mr-2 h-4 w-4" />
            Download framed image
          </Button>
        </div>
      )}
    </div>
  )
}
