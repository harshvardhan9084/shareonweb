'use client'

// Polaroid Frame — add a classic polaroid frame with a caption area.
// Everything runs in this tab with the Canvas API; no image ever leaves the device.

import { useCallback, useRef, useState } from 'react'
import { Download, ImagePlus, X } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { DropZone, PrivacyStrip, downloadBlob, safeFilename } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function PolaroidFrameTool() {
  const [image, setImage] = useState<HTMLImageElement | null>(null)
  const [fileName, setFileName] = useState('')
  const [caption, setCaption] = useState('')
  const [bgColor, setBgColor] = useState('#ffffff')
  const [previewUrl, setPreviewUrl] = useState('')
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [settings, setSettings] = useToolSettings('polaroid-frame', { bgColor: '#ffffff' })

  const drawPolaroid = useCallback((img: HTMLImageElement, cap: string, bg: string) => {
    const canvas = canvasRef.current
    if (!canvas) return
    const pad = 24
    const capH = cap ? 56 : 32
    const maxW = 480
    const scale = Math.min(1, maxW / img.width)
    const imgW = Math.round(img.width * scale)
    const imgH = Math.round(img.height * scale)
    const w = imgW + pad * 2
    const h = imgH + pad * 2 + capH
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(pad, pad, imgW, imgH)
    ctx.drawImage(img, pad, pad, imgW, imgH)
    if (cap) {
      ctx.fillStyle = '#1a1a1a'
      ctx.font = 'italic 16px Georgia, serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      const textY = pad + imgH + capH / 2
      const maxTextW = imgW - 16
      let displayText = cap
      while (ctx.measureText(displayText).width > maxTextW && displayText.length > 1) {
        displayText = displayText.slice(0, -1)
      }
      ctx.fillText(displayText, w / 2, textY)
    }
    setPreviewUrl(canvas.toDataURL('image/png'))
  }, [])

  const handleFile = useCallback((file: File) => {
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
        drawPolaroid(img, caption, settings.bgColor)
      }
      img.onerror = () => toast.error('Could not load that image.')
      img.src = reader.result as string
    }
    reader.readAsDataURL(file)
  }, [caption, settings.bgColor, drawPolaroid])

  const clearAll = useCallback(() => {
    setImage(null)
    setFileName('')
    setCaption('')
    setPreviewUrl('')
    const canvas = canvasRef.current
    if (canvas) {
      canvas.width = 0
      canvas.height = 0
    }
  }, [])

  const handleDownload = useCallback(() => {
    if (!previewUrl || !fileName) {
      toast.error('Add an image first.')
      return
    }
    const base = safeFilename(fileName.replace(/\.\w+$/, ''))
    downloadBlob(new Blob([previewUrl], { type: 'image/png' }), `${base}-polaroid.png`)
  }, [previewUrl, fileName])

  const onCaptionChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const v = e.target.value
    setCaption(v)
    if (image) drawPolaroid(image, v, bgColor)
  }, [image, bgColor, drawPolaroid])

  const onBgChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const v = e.target.value
    setBgColor(v)
    settings.bgColor = v
    if (image) drawPolaroid(image, caption, v)
  }, [image, caption, drawPolaroid, settings])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your photo never leaves your device." />
      {!image ? (
        <DropZone onFile={handleFile} accept="image/*" label="Drop an image here or click to browse" />
      ) : (
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <ImagePlus className="h-4 w-4" />
            <span className="truncate">{fileName}</span>
            <Button variant="ghost" size="sm" className="min-h-11 ml-auto" onClick={clearAll} aria-label="Remove image">
              <X className="h-4 w-4" />
            </Button>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="caption">Caption</Label>
              <Input id="caption" value={caption} onChange={onCaptionChange} placeholder="Type a caption…" className="min-h-11" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="bg">Frame color</Label>
              <div className="flex items-center gap-2">
                <Input id="bg" type="color" value={bgColor} onChange={onBgChange} className="h-11 w-16 p-1" />
                <span className="text-sm text-muted-foreground">{bgColor}</span>
              </div>
            </div>
          </div>
          <div className="flex justify-center rounded-lg border bg-background p-4">
            <canvas ref={canvasRef} className="max-w-full h-auto shadow-md" />
          </div>
          {previewUrl && (
            <Button onClick={handleDownload} className="min-h-11 w-full sm:w-auto">
              <Download className="h-4 w-4" />
              Download PNG
            </Button>
          )}
        </div>
      )}
    </div>
  )
}
