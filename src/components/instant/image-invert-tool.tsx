'use client'

// Invert Colors — inverts image colors fully or per RGB channel using the
// Canvas API. All pixel processing happens on this device; nothing is sent
// anywhere.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { DropZone, downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  red: true,
  green: true,
  blue: true,
}

export function ImageInvertTool() {
  const [img, setImg] = useState<HTMLImageElement | null>(null)
  const [fileName, setFileName] = useState('')
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [settings, set] = useToolSettings('image-invert', DEFAULTS)

  const renderInverted = useCallback(
    (image: HTMLImageElement) => {
      const canvas = canvasRef.current
      if (!canvas) return
      canvas.width = image.naturalWidth
      canvas.height = image.naturalHeight
      const ctx = canvas.getContext('2d')
      if (!ctx) return
      ctx.drawImage(image, 0, 0)
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height)
      const data = imageData.data
      for (let i = 0; i < data.length; i += 4) {
        if (settings.red) data[i] = 255 - data[i]
        if (settings.green) data[i + 1] = 255 - data[i + 1]
        if (settings.blue) data[i + 2] = 255 - data[i + 2]
      }
      ctx.putImageData(imageData, 0, 0)
    },
    [settings]
  )

  const handleFiles = useCallback(
    (files: File[]) => {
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
        setFileName(file.name)
        renderInverted(image)
        URL.revokeObjectURL(url)
      }
      image.onerror = () => {
        URL.revokeObjectURL(url)
        toast.error('Could not read that image.')
      }
      image.src = url
    },
    [renderInverted]
  )

  const handleDownload = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    canvas.toBlob((blob) => {
      if (!blob) {
        toast.error('Could not generate the image.')
        return
      }
      const base = fileName.replace(/\.[^.]+$/, '') || 'inverted'
      downloadBlob(blob, `${base}-inverted.png`)
    }, 'image/png')
  }, [fileName])

  const toggleChannel = useCallback(
    (channel: 'red' | 'green' | 'blue') => {
      set({ [channel]: !settings[channel] })
      if (img) {
        requestAnimationFrame(() => renderInverted(img))
      }
    },
    [img, settings, set, renderInverted]
  )

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your image is processed entirely in this tab with the Canvas API — nothing is uploaded." />
      <DropZone
        onFiles={handleFiles}
        title="Drop an image here"
        hint="or click to browse — JPG, PNG, WebP, BMP"
        accept="image/*"
        multiple={false}
      />
      {img && (
        <>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="flex items-center justify-between gap-2 rounded-md border p-3">
              <Label htmlFor="red-channel" className="text-sm">Red</Label>
              <Switch
                id="red-channel"
                checked={settings.red}
                onCheckedChange={() => toggleChannel('red')}
              />
            </div>
            <div className="flex items-center justify-between gap-2 rounded-md border p-3">
              <Label htmlFor="green-channel" className="text-sm">Green</Label>
              <Switch
                id="green-channel"
                checked={settings.green}
                onCheckedChange={() => toggleChannel('green')}
              />
            </div>
            <div className="flex items-center justify-between gap-2 rounded-md border p-3">
              <Label htmlFor="blue-channel" className="text-sm">Blue</Label>
              <Switch
                id="blue-channel"
                checked={settings.blue}
                onCheckedChange={() => toggleChannel('blue')}
              />
            </div>
          </div>
          <div className="overflow-hidden rounded-lg border">
            <canvas ref={canvasRef} className="block h-auto w-full" />
          </div>
          <Button onClick={handleDownload} className="min-h-11 w-full sm:w-auto">
            Download PNG
          </Button>
        </>
      )}
    </div>
  )
}
