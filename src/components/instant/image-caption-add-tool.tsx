'use client'

// Image Captioner — adds a caption bar below or over an image with text wrapping.
// Uses only Canvas API, fully on-device.

import { useCallback, useRef, useState } from 'react'
import { Download, Image as ImageIcon, X } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { DropZone, PrivacyStrip, downloadBlob, safeFilename } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function ImageCaptionAddTool() {
  const [image, setImage] = useState<HTMLImageElement | null>(null)
  const [caption, setCaption] = useState('')
  const [result, setResult] = useState<string | null>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  const settings = useToolSettings('image-caption-add-settings-v1', {
    position: 'below',
    fontSize: 28,
    barColor: '#000000',
    textColor: '#ffffff',
    barHeight: 80,
  })

  const wrapText = useCallback((ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] => {
    const words = text.split(/\s+/).filter(Boolean)
    const lines: string[] = []
    let currentLine = ''
    for (const word of words) {
      const testLine = currentLine ? `${currentLine} ${word}` : word
      if (ctx.measureText(testLine).width > maxWidth && currentLine) {
        lines.push(currentLine)
        currentLine = word
      } else {
        currentLine = testLine
      }
    }
    if (currentLine) lines.push(currentLine)
    return lines
  }, [])

  const renderCaption = useCallback(() => {
    if (!image) {
      toast.error('Add an image first.')
      return
    }
    if (!caption.trim()) {
      toast.error('Type a caption first.')
      return
    }
    const canvas = canvasRef.current
    if (!canvas) return

    const barHeight = settings.barHeight
    const isBelow = settings.position === 'below'
    const totalHeight = image.height + (isBelow ? barHeight : 0)
    const offsetY = isBelow ? 0 : barHeight

    canvas.width = image.width
    canvas.height = totalHeight
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    ctx.fillStyle = settings.barColor
    ctx.fillRect(0, offsetY, image.width, barHeight)
    ctx.drawImage(image, 0, offsetY)

    ctx.font = `${settings.fontSize}px sans-serif`
    ctx.fillStyle = settings.textColor
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'

    const maxWidth = Math.max(image.width - 40, 20)
    const lines = wrapText(ctx, caption, maxWidth)
    const lineHeight = settings.fontSize * 1.4
    const startY = offsetY + barHeight / 2 - ((lines.length - 1) * lineHeight) / 2
    lines.forEach((line, i) => {
      ctx.fillText(line, image.width / 2, startY + i * lineHeight)
    })

    setResult(canvas.toDataURL('image/png'))
  }, [image, caption, settings, wrapText])

  const handleImage = useCallback((file: File) => {
    if (!file.type.startsWith('image/')) {
      toast.error('Please choose an image file.')
      return
    }
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      setImage(img)
      setResult(null)
      URL.revokeObjectURL(url)
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      toast.error('Could not load that image.')
    }
    img.src = url
  }, [])

  const handleDownload = useCallback(() => {
    if (!result) return
    const blob = (() => {
      try {
        return (await fetch(result)).blob()
      } catch {
        return null
      }
    })()
    if (!blob) {
      toast.error('Could not prepare the download.')
      return
    }
    downloadBlob(blob, safeFilename('captioned-image.png'))
  }, [result])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab — your image never leaves your device." />

      {!image ? (
        <DropZone onFile={handleImage} accept="image/*" label="Drop an image here or click to browse" />
      ) : (
        <div className="relative">
          <img src={image.src} alt="Uploaded preview" className="max-h-80 w-full rounded-md object-contain border border-border" />
          <Button
            variant="outline"
            size="sm"
            className="absolute top-2 right-2 min-h-11 min-w-11"
            onClick={() => { setImage(null); setResult(null) }}
            aria-label="Remove image"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      )}

      <div className="space-y-2">
        <Label htmlFor="caption">Caption</Label>
        <Input
          id="caption"
          value={caption}
          onChange={(e) => setCaption(e.target.value)}
          placeholder="Type your caption…"
          className="min-h-11"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="position">Position</Label>
          <Select
            value={settings.position}
            onValueChange={(v) => settings.set({ position: v as 'below' | 'over' })}
          >
            <SelectTrigger id="position" className="min-h-11">
              <SelectValue placeholder="Position" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="below">Below image</SelectItem>
              <SelectItem value="over">Over image</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="font-size">Font size: {settings.fontSize}px</Label>
          <Slider
            id="font-size"
            min={12}
            max={64}
            step={2}
            value={[settings.fontSize]}
            onValueChange={([v]) => settings.set({ fontSize: v })}
            className="py-3"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="bar-color">Bar color</Label>
          <Input
            id="bar-color"
            type="color"
            value={settings.barColor}
            onChange={(e) => settings.set({ barColor: e.target.value })}
            className="min-h-11 h-11 p-1"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="text-color">Text color</Label>
          <Input
            id="text-color"
            type="color"
            value={settings.textColor}
            onChange={(e) => settings.set({ textColor: e.target.value })}
            className="min-h-11 h-11 p-1"
          />
        </div>
      </div>

      <div className="flex items-center justify-between gap-4">
        <Label htmlFor="bar-height">Bar height: {settings.barHeight}px</Label>
        <div className="flex-1">
          <Slider
            id="bar-height"
            min={40}
            max={200}
            step={8}
            value={[settings.barHeight]}
            onValueChange={([v]) => settings.set({ barHeight: v })}
            className="py-3"
          />
        </div>
      </div>

      <Button onClick={renderCaption} className="min-h-11 w-full sm:w-auto" disabled={!image || !caption.trim()}>
        <ImageIcon className="mr-2 h-4 w-4" />
        Add Caption
      </Button>

      {result && (
        <div className="space-y-3">
          <img src={result} alt="Captioned result" className="max-h-96 rounded-md border border-border" />
          <Button onClick={handleDownload} variant="outline" className="min-h-11 w-full sm:w-auto">
            <Download className="mr-2 h-4 w-4" />
            Download PNG
          </Button>
        </div>
      )}

      <canvas ref={canvasRef} className="hidden" />
    </div>
  )
}
