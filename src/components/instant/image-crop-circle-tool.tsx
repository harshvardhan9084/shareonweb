'use client'

// Circle Crop — crops an image into a perfect circle or ring with transparent
// corners using the Canvas API. Everything runs locally in this tab.

import { useCallback, useRef, useState } from 'react'
import { Download, ImagePlus } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Switch } from '@/components/ui/switch'
import { DropZone, PrivacyStrip, downloadBlob, safeFilename, useFilePick, formatBytes } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function ImageCropCircleTool() {
  const [image, setImage] = useState<HTMLImageElement | null>(null)
  const [fileName, setFileName] = useState('')
  const [fileSize, setFileSize] = useState(0)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [imageUrl, setImageUrl] = useState('')

  const settings = useToolSettings('sow-image-crop-circle-settings-v1', {
    ringMode: false,
    thickness: 20,
    background: 'transparent',
  })

  const handleFile = useCallback((file: File) => {
    if (!file.type.startsWith('image/')) {
      toast.error('Please choose an image file.')
      return
    }
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      setImage(img)
      setFileName(file.name)
      setFileSize(file.size)
      setImageUrl(url)
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      toast.error('Could not read that image. Try a different file.')
    }
    img.src = url
  }, [])

  const draw = useCallback(() => {
    if (!image || !canvasRef.current) return
    const canvas = canvasRef.current
    const size = Math.min(image.width, image.height)
    if (size === 0) return
    const scale = 512 / size
    canvas.width = 512
    canvas.height = 512
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    ctx.clearRect(0, 0, 512, 512)
    ctx.save()
    ctx.beginPath()
    ctx.arc(256, 256, 256, 0, Math.PI * 2)
    ctx.clip()
    if (settings.background !== 'transparent') {
      ctx.fillStyle = settings.background
      ctx.fillRect(0, 0, 512, 512)
    }
    ctx.drawImage(image, (512 - image.width * scale) / 2, (512 - image.height * scale) / 2, image.width * scale, image.height * scale)
    ctx.restore()

    if (settings.ringMode) {
      ctx.beginPath()
      ctx.arc(256, 256, 256, 0, Math.PI * 2)
      ctx.arc(256, 256, Math.max(256 - settings.thickness, 1), 0, Math.PI * 2, true)
      ctx.fillStyle = settings.background === 'transparent' ? 'rgba(255,255,255,0)' : settings.background
      ctx.fill()
    }
  }, [image, settings.ringMode, settings.thickness, settings.background])

  const handleDownload = useCallback(() => {
    if (!canvasRef.current) return
    canvasRef.current.toBlob((blob) => {
      if (!blob) {
        toast.error('Could not generate the image.')
        return
      }
      downloadBlob(blob, safeFilename(fileName || 'circle-crop', 'png'))
      toast.success('Circle crop downloaded.')
    }, 'image/png')
  }, [fileName])

  const { openPicker } = useFilePick({ accept: 'image/*', onPick: handleFile })

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your image never leaves your device." />
      {!image ? (
        <DropZone onFile={handleFile} accept="image/*" />
      ) : (
        <>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <span className="text-sm text-muted-foreground">{fileName} ({formatBytes(fileSize)})</span>
            <Button variant="outline" size="sm" className="min-h-11" onClick={openPicker}>
              <ImagePlus className="mr-2 h-4 w-4" /> Replace
            </Button>
          </div>
          <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-start">
            <canvas ref={canvasRef} className="h-48 w-48 rounded-full border border-border" />
            <div className="w-full space-y-4 sm:max-w-xs">
              <div className="flex items-center justify-between">
                <Label htmlFor="ring-mode">Ring mode</Label>
                <Switch id="ring-mode" checked={settings.ringMode} onCheckedChange={(v) => settings.set('ringMode', v)} />
              </div>
              {settings.ringMode && (
                <div className="space-y-2">
                  <Label htmlFor="thickness">Thickness: {settings.thickness}px</Label>
                  <Slider id="thickness" min={5} max={100} step={1} value={[settings.thickness]} onValueChange={([v]) => settings.set('thickness', v)} />
                </div>
              )}
              <div className="space-y-2">
                <Label htmlFor="background">Background</Label>
                <select id="background" value={settings.background} onChange={(e) => settings.set('background', e.target.value)} className="min-h-11 w-full rounded-md border border-border bg-background px-3 text-sm">
                  <option value="transparent">Transparent</option>
                  <option value="#ffffff">White</option>
                  <option value="#000000">Black</option>
                  <option value="#ff0000">Red</option>
                  <option value="#00ff00">Green</option>
                  <option value="#0000ff">Blue</option>
                </select>
              </div>
            </div>
          </div>
          <Button onClick={handleDownload} className="min-h-11 w-full sm:w-auto">
            <Download className="mr-2 h-4 w-4" /> Download PNG
          </Button>
        </>
      )}
    </div>
  )
}
