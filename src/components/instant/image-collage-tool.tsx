'use client'

// Photo Collage — combines multiple images into a grid collage.
// All processing happens locally via Canvas, so nothing leaves the device.

import { useCallback, useState } from 'react'
import { Download, ImagePlus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { DropZone, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function ImageCollageTool() {
  const [images, setImages] = useState<HTMLImageElement[]>([])
  const [preview, setPreview] = useState<string>('')
  const settings = useToolSettings('sow-image-collage-settings-v1', {
    columns: 3,
    spacing: 12,
    borderWidth: 4,
    borderColor: '#ffffff',
    background: '#f8f8f8',
  })

  const handleFiles = useCallback((files: File[]) => {
    const validFiles = files.filter((f) => f.type.startsWith('image/'))
    if (validFiles.length === 0) {
      toast.error('No valid images selected.')
      return
    }
    const loaded: HTMLImageElement[] = []
    let pending = validFiles.length
    validFiles.forEach((file) => {
      const url = URL.createObjectURL(file)
      const img = new Image()
      img.onload = () => {
        loaded.push(img)
        pending -= 1
        if (pending === 0) {
          setImages((prev) => [...prev, ...loaded])
          toast.success(`${loaded.length} image(s) added.`)
        }
      }
      img.onerror = () => {
        pending -= 1
        URL.revokeObjectURL(url)
        if (pending === 0) {
          toast.error('Could not read one of the images.')
        }
      }
      img.src = url
    })
  }, [])

  const buildCollage = useCallback((): string | null => {
    if (images.length === 0) {
      toast.error('Add at least one image first.')
      return null
    }
    const cols = Math.min(settings.columns, images.length)
    const rows = Math.ceil(images.length / cols)
    const cellW = 400
    const cellH = 300
    const canvas = document.createElement('canvas')
    canvas.width = cols * (cellW + settings.spacing + settings.borderWidth * 2) - settings.spacing
    canvas.height = rows * (cellH + settings.spacing + settings.borderWidth * 2) - settings.spacing
    const ctx = canvas.getContext('2d')
    if (!ctx) {
      toast.error('Canvas not supported in this browser.')
      return null
    }
    ctx.fillStyle = settings.background
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    images.forEach((img, i) => {
      const col = i % cols
      const row = Math.floor(i / cols)
      const x = col * (cellW + settings.spacing + settings.borderWidth * 2) + settings.borderWidth
      const y = row * (cellH + settings.spacing + settings.borderWidth * 2) + settings.borderWidth
      ctx.fillStyle = settings.borderColor
      ctx.fillRect(x - settings.borderWidth, y - settings.borderWidth, cellW + settings.borderWidth * 2, cellH + settings.borderWidth * 2)
      const scale = Math.min(cellW / img.width, cellH / img.height)
      const w = img.width * scale
      const h = img.height * scale
      const dx = x + (cellW - w) / 2
      const dy = y + (cellH - h) / 2
      ctx.drawImage(img, dx, dy, w, h)
    })
    const dataUrl = canvas.toDataURL('image/png')
    setPreview(dataUrl)
    return dataUrl
  }, [images, settings])

  const downloadCollage = useCallback(() => {
    const dataUrl = buildCollage()
    if (!dataUrl) return
    const blob = dataUrlToBlob(dataUrl)
    const name = safeFilename(`collage-${Date.now()}.png`)
    downloadBlob(blob, name)
    toast.success('Collage downloaded.')
  }, [buildCollage])

  const dataUrlToBlob = (dataUrl: string): Blob => {
    const arr = dataUrl.split(',')
    const mime = arr[0].match(/:(.*?);/)?.[1] || 'image/png'
    const bstr = atob(arr[1])
    const u8 = new Uint8Array(bstr.length)
    for (let i = 0; i < bstr.length; i++) u8[i] = bstr.charCodeAt(i)
    return new Blob([u8], { type: mime })
  }

  const clearAll = useCallback(() => {
    setImages([])
    setPreview('')
    toast.success('Cleared all images.')
  }, [])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything runs in this tab. Your images never leave your device." />
      <DropZone onFiles={handleFiles} accept="image/*" multiple label="Drop images here or click to browse" />
      {images.length > 0 && (
        <div className="space-y-4">
          <div className="flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-center">
            <div className="space-y-2">
              <Label htmlFor="columns">Columns: {settings.columns}</Label>
              <Slider
                id="columns"
                min={2}
                max={5}
                step={1}
                value={[settings.columns]}
                onValueChange={(v) => settings.update({ columns: v[0] })}
                className="w-full sm:w-40"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="spacing">Spacing: {settings.spacing}px</Label>
              <Slider
                id="spacing"
                min={0}
                max={40}
                step={2}
                value={[settings.spacing]}
                onValueChange={(v) => settings.update({ spacing: v[0] })}
                className="w-full sm:w-40"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="borderWidth">Border: {settings.borderWidth}px</Label>
              <Slider
                id="borderWidth"
                min={0}
                max={20}
                step={2}
                value={[settings.borderWidth]}
                onValueChange={(v) => settings.update({ borderWidth: v[0] })}
                className="w-full sm:w-40"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="borderColor">Border color</Label>
              <Input
                id="borderColor"
                type="color"
                value={settings.borderColor}
                onChange={(e) => settings.update({ borderColor: e.target.value })}
                className="min-h-11 w-full sm:w-20"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="background">Background</Label>
              <Input
                id="background"
                type="color"
                value={settings.background}
                onChange={(e) => settings.update({ background: e.target.value })}
                className="min-h-11 w-full sm:w-20"
              />
            </div>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <Button onClick={buildCollage} className="min-h-11">
              <ImagePlus className="mr-2 h-4 w-4" /> Preview
            </Button>
            <Button onClick={downloadCollage} className="min-h-11" variant="outline">
              <Download className="mr-2 h-4 w-4" /> Download PNG
            </Button>
            <Button onClick={clearAll} className="min-h-11" variant="destructive">
              <Trash2 className="mr-2 h-4 w-4" /> Clear
            </Button>
          </div>
        </div>
      )}
      {preview && (
        <div className="rounded-md border border-border p-3">
          <img src={preview} alt="Collage preview" className="w-full rounded" />
        </div>
      )}
    </div>
  )
}
