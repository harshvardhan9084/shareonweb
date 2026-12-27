'use client'

// Screenshot Frame — wraps a screenshot in a browser or device chrome frame.
// Renders the frame with the Canvas API; the image never leaves this device.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { DownloadAllButton, DropZone, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { safeFilename } from '@/lib/download'

const DEFAULTS = {
  style: 'browser',
  accent: '#111827',
  title: 'My Screenshot',
}

const FRAME_W = 960
const CHROME_H = 72
const PAD = 48

export function ScreenshotFrameTool() {
  const [settings, set] = useToolSettings('screenshot-frame', DEFAULTS)
  const [img, setImg] = useState<HTMLImageElement | null>(null)
  const [srcName, setSrcName] = useState('screenshot.png')
  const [output, setOutput] = useState<{ name: string; blob: Blob } | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  const renderFrame = useCallback((image: HTMLImageElement) => {
    const canvas = canvasRef.current
    if (!canvas) return
    const w = FRAME_W
    const h = CHROME_H + PAD * 2 + (image.height / image.width) * (w - PAD * 2)
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, w, h)

    // Chrome bar
    ctx.fillStyle = settings.accent
    ctx.fillRect(0, 0, w, CHROME_H)
    ctx.fillStyle = '#ffffff'
    ctx.font = '500 16px system-ui, sans-serif'
    ctx.textBaseline = 'middle'
    ctx.fillText(settings.title || 'screenshot', 24, CHROME_H / 2)

    // Three dots on the left
    ctx.fillStyle = '#ffffff'
    for (let i = 0; i < 3; i++) {
      ctx.beginPath()
      ctx.arc(w - 30 - i * 20, CHROME_H / 2, 5, 0, Math.PI * 2)
      ctx.fill()
    }

    // Image area
    const imgW = w - PAD * 2
    const imgH = (image.height / image.width) * imgW
    ctx.drawImage(image, PAD, CHROME_H + PAD, imgW, imgH)

    ctx.strokeStyle = '#e5e7eb'
    ctx.strokeRect(PAD + 0.5, CHROME_H + PAD + 0.5, imgW, imgH)
  }, [settings.accent, settings.title])

  const handleFiles = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) {
      toast.error('No file selected.')
      return
    }
    if (!file.type.startsWith('image/')) {
      toast.error('Please choose an image file.')
      return
    }
    const url = URL.createObjectURL(file)
    const image = new Image()
    image.onload = () => {
      setImg(image)
      setSrcName(safeFilename(file.name, 'screenshot.png'))
      setOutput(null)
      renderFrame(image)
      URL.revokeObjectURL(url)
    }
    image.onerror = () => {
      URL.revokeObjectURL(url)
      toast.error('Could not read that image.')
    }
    image.src = url
  }, [renderFrame])

  const handleDownload = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    canvas.toBlob((blob) => {
      if (blob) {
        const base = srcName.replace(/\.png$/i, '')
        setOutput({ name: `${base}-framed.png`, blob })
      } else {
        toast.error('Could not create the image.')
      }
    }, 'image/png')
  }, [srcName])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Your screenshot is processed in this tab with the Canvas API — nothing is uploaded." />

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="frame-style">Frame style</Label>
          <Select value={settings.style} onValueChange={(v) => set({ style: v })}>
            <SelectTrigger id="frame-style" className="min-h-11">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="browser">Browser</SelectItem>
              <SelectItem value="phone">Phone</SelectItem>
              <SelectItem value="tablet">Tablet</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="accent">Accent color</Label>
          <Input
            id="accent"
            type="color"
            value={settings.accent}
            onChange={(e) => set({ accent: e.target.value })}
            className="min-h-11 h-11 w-full cursor-pointer p-1"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="frame-title">Title</Label>
          <Input
            id="frame-title"
            value={settings.title}
            onChange={(e) => set({ title: e.target.value })}
            placeholder="My Screenshot"
            className="min-h-11"
          />
        </div>
      </div>

      {!img ? (
        <DropZone
          onFiles={handleFiles}
          title="Drop your screenshot here"
          hint="PNG or JPG — processed entirely on this device"
          accept="image/*"
          multiple={false}
        />
      ) : (
        <div className="space-y-4">
          <canvas ref={canvasRef} className="w-full rounded-lg border border-border" />
          <div className="flex flex-wrap gap-2 sm:justify-end">
            <Button variant="outline" className="min-h-11" onClick={() => { setImg(null); setOutput(null); }}>
              Choose another
            </Button>
            <Button onClick={handleDownload} className="min-h-11">
              Generate PNG
            </Button>
          </div>
          {output && (
            <DownloadAllButton files={[output]} archiveName="screenshot-frame.zip" />
          )}
        </div>
      )}
    </div>
  )
}
