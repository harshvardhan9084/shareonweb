'use client'

// Invert Colors — inverts image colors fully or per RGB channel.
// Everything runs on-device via the Canvas API; no uploads.

import { useCallback, useRef, useState } from 'react'
import { Download, ImagePlus } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { DropZone, PrivacyStrip, downloadBlob, safeFilename, useFilePick } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function ImageInvertTool() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [fileName, setFileName] = useState('')
  const settings = useToolSettings('image-invert-settings-v1', {
    invertAll: true,
    invertRed: false,
    invertGreen: false,
    invertBlue: false,
  })

  const processImage = useCallback((file: File) => {
    if (!file.type.startsWith('image/')) { toast.error('That is not an image file.'); return }
    const reader = new FileReader()
    reader.onload = () => {
      const img = new Image()
      img.onload = () => {
        if (img.naturalWidth === 0 || img.naturalHeight === 0) { toast.error('That image could not be read.'); return }
        const canvas = document.createElement('canvas')
        canvas.width = img.naturalWidth
        canvas.height = img.naturalHeight
        const ctx = canvas.getContext('2d')
        if (!ctx) { toast.error('Could not read image.'); return }
        ctx.drawImage(img, 0, 0)
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height)
        const data = imageData.data
        for (let i = 0; i < data.length; i += 4) {
          if (settings.invertAll) {
            data[i] = 255 - data[i]
            data[i + 1] = 255 - data[i + 1]
            data[i + 2] = 255 - data[i + 2]
          } else {
            if (settings.invertRed) data[i] = 255 - data[i]
            if (settings.invertGreen) data[i + 1] = 255 - data[i + 1]
            if (settings.invertBlue) data[i + 2] = 255 - data[i + 2]
          }
        }
        ctx.putImageData(imageData, 0, 0)
        canvasRef.current = canvas
        setPreview(canvas.toDataURL('image/png'))
        setFileName(file.name)
      }
      img.onerror = () => toast.error('Could not load that image.')
      img.src = reader.result as string
    }
    reader.onerror = () => toast.error('Could not read the file.')
    reader.readAsDataURL(file)
  }, [settings.invertAll, settings.invertRed, settings.invertGreen, settings.invertBlue])

  const handleDrop = useCallback((file: File) => {
    processImage(file)
  }, [processImage])

  const pickFile = useFilePick(handleDrop)

  const download = useCallback(() => {
    if (!canvasRef.current || !preview) { toast.error('No processed image yet.'); return }
    const base = safeFilename(fileName.replace(/\.[^.]+$/, '') || 'image')
    canvasRef.current.toBlob((blob) => {
      if (blob) downloadBlob(blob, `${base}-inverted.png`)
      else toast.error('Could not create the download.')
    }, 'image/png')
  }, [preview, fileName])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. No image is ever uploaded." />
      <DropZone onFile={handleDrop} accept="image/*" label="Drop an image here or click to browse" />
      {!preview && (
        <Button variant="outline" className="min-h-11 w-full" onClick={pickFile}>
          <ImagePlus className="mr-2 h-4 w-4" /> Pick image
        </Button>
      )}
      {preview && (
        <>
          <div className="space-y-4 rounded-md border bg-background p-4">
            <div className="flex items-center justify-between gap-4">
              <Label htmlFor="all" className="text-sm font-medium">Invert all colors</Label>
              <Switch id="all" checked={settings.invertAll} onCheckedChange={(v) => settings.set({ invertAll: v })} />
            </div>
            {!settings.invertAll && (
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-4">
                  <Label htmlFor="red" className="text-sm font-medium">Invert red</Label>
                  <Switch id="red" checked={settings.invertRed} onCheckedChange={(v) => settings.set({ invertRed: v })} />
                </div>
                <div className="flex items-center justify-between gap-4">
                  <Label htmlFor="green" className="text-sm font-medium">Invert green</Label>
                  <Switch id="green" checked={settings.invertGreen} onCheckedChange={(v) => settings.set({ invertGreen: v })} />
                </div>
                <div className="flex items-center justify-between gap-4">
                  <Label htmlFor="blue" className="text-sm font-medium">Invert blue</Label>
                  <Switch id="blue" checked={settings.invertBlue} onCheckedChange={(v) => settings.set({ invertBlue: v })} />
                </div>
              </div>
            )}
          </div>
          <div className="space-y-2">
            <Label>Preview</Label>
            <div className="overflow-hidden rounded-md border bg-background">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={preview} alt="Inverted preview" className="h-auto w-full" />
            </div>
          </div>
          <Button onClick={download} className="min-h-11 w-full sm:w-auto">
            <Download className="mr-2 h-4 w-4" /> Download PNG
          </Button>
        </>
      )}
    </div>
  )
}
