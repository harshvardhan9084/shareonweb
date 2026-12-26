'use client'

// Pad To Square — pads any image into a perfect square with blurred or solid
// background fill. Everything is processed locally with the Canvas API.

import { useCallback, useState } from 'react'
import { Download, ImagePlus } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Input } from '@/components/ui/input'
import { DropZone, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function ImagePadSquareTool() {
  const [image, setImage] = useState<HTMLImageElement | null>(null)
  const [fileName, setFileName] = useState('')
  const [preview, setPreview] = useState('')
  const [settings, setSettings] = useToolSettings('image-pad-square', {
    mode: 'blur',
    color: '#000000',
  })

  const handleFile = useCallback((file: File) => {
    if (!file.type.startsWith('image/')) {
      toast.error('That file is not an image.')
      return
    }
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      setImage(img)
      setFileName(file.name)
      setPreview(url)
    }
    img.onerror = () => {
      toast.error('Could not read that image.')
      URL.revokeObjectURL(url)
    }
    img.src = url
  }, [])

  const renderSquare = useCallback(() => {
    if (!image) return
    const size = Math.max(image.width, image.height)
    const canvas = document.createElement('canvas')
    canvas.width = size
    canvas.height = size
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    if (settings.mode === 'blur') {
      ctx.filter = 'blur(24px)'
      ctx.drawImage(image, 0, 0, size, size)
      ctx.filter = 'none'
    } else {
      ctx.fillStyle = settings.color
      ctx.fillRect(0, 0, size, size)
    }

    const offsetX = Math.floor((size - image.width) / 2)
    const offsetY = Math.floor((size - image.height) / 2)
    ctx.drawImage(image, offsetX, offsetY)
    return canvas
  }, [image, settings.mode, settings.color])

  const download = useCallback(() => {
    const canvas = renderSquare()
    if (!canvas) {
      toast.error('Add an image first.')
      return
    }
    canvas.toBlob((blob) => {
      if (!blob) {
        toast.error('Could not create the file.')
        return
      }
      const base = safeFilename(fileName.replace(/\.[^.]+$/, '') || 'image')
      downloadBlob(blob, `${base}-square.png`)
    }, 'image/png')
  }, [renderSquare, fileName])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Image processing runs entirely on this device. Nothing is uploaded." />
      <DropZone onFile={handleFile} accept="image/*" label="Drop an image here or click to browse" />
      {preview && (
        <div className="space-y-4">
          <div className="overflow-hidden rounded-lg border">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={preview} alt="Original preview" className="max-h-64 w-full object-contain" />
          </div>
          <div className="space-y-2">
            <Label>Background fill</Label>
            <RadioGroup
              value={settings.mode}
              onValueChange={(v) => setSettings({ mode: v as 'blur' | 'solid' })}
            >
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="blur" id="blur" />
                <Label htmlFor="blur">Blurred</Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="solid" id="solid" />
                <Label htmlFor="solid">Solid color</Label>
              </div>
            </RadioGroup>
          </div>
          {settings.mode === 'solid' && (
            <div className="space-y-2">
              <Label htmlFor="color">Color</Label>
              <Input
                id="color"
                type="color"
                value={settings.color}
                onChange={(e) => setSettings({ color: e.target.value })}
                className="min-h-11 w-24"
              />
            </div>
          )}
          <Button onClick={download} className="min-h-11 w-full sm:w-auto">
            <Download className="mr-2 h-4 w-4" />
            Download Square PNG
          </Button>
        </div>
      )}
      {!preview && (
        <div className="flex items-center justify-center py-8 text-muted-foreground">
          <ImagePlus className="mr-2 h-5 w-5" />
          <span>Your square image will appear here</span>
        </div>
      )}
    </div>
  )
}
