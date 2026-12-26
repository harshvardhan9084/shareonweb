'use client'

// Image Border — adds a solid or gradient border around an image using the
// Canvas API. Everything runs in this tab; the image never leaves the device.

import { useCallback, useRef, useState } from 'react'
import { Download, ImagePlus } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { DropZone, downloadBlob, safeFilename, PrivacyStrip, useFilePick } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function ImageBorderTool() {
  const settings = useToolSettings('sow-image-border-settings-v1', {
    style: 'solid',
    width: 24,
    color1: '#ffffff',
    color2: '#000000',
  })

  const [image, setImage] = useState<HTMLImageElement | null>(null)
  const [src, setSrc] = useState('')
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const pickFile = useFilePick()

  const handleFile = useCallback(
    async (file: File) => {
      if (!file.type.startsWith('image/')) {
        toast.error('Please choose an image file.')
        return
      }
      const url = URL.createObjectURL(file)
      const img = new Image()
      img.onload = () => {
        setImage(img)
        setSrc(url)
      }
      img.onerror = () => {
        URL.revokeObjectURL(url)
        toast.error('Could not read that image file.')
      }
      img.src = url
    },
    [],
  )

  const renderBordered = useCallback(() => {
    if (!image || !canvasRef.current) return
    const canvas = canvasRef.current
    const w = image.naturalWidth + settings.width * 2
    const h = image.naturalHeight + settings.width * 2
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    if (settings.style === 'solid') {
      ctx.fillStyle = settings.color1
      ctx.fillRect(0, 0, w, h)
    } else {
      const grad = ctx.createLinearGradient(0, 0, w, h)
      grad.addColorStop(0, settings.color1)
      grad.addColorStop(1, settings.color2)
      ctx.fillStyle = grad
      ctx.fillRect(0, 0, w, h)
    }

    ctx.drawImage(image, settings.width, settings.width)
  }, [image, settings])

  const handleDownload = useCallback(() => {
    if (!canvasRef.current || !image) {
      toast.error('Add an image first.')
      return
    }
    renderBordered()
    canvasRef.current.toBlob((blob) => {
      if (blob) {
        const name = safeFilename('bordered-image.png')
        downloadBlob(blob, name)
        toast.success('Image downloaded.')
      }
    }, 'image/png')
  }, [image, renderBordered])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything runs in this tab. Your image never leaves this device." />

      <DropZone
        onFile={handleFile}
        title="Drop an image here"
        subtitle="PNG, JPG, WebP — anything your browser can read"
      />

      {!image && (
        <Button
          variant="outline"
          className="min-h-11 w-full sm:w-auto"
          onClick={() => pickFile(handleFile)}
        >
          <ImagePlus className="mr-2 h-4 w-4" />
          Pick an image
        </Button>
      )}

      {image && (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Border style</Label>
              <Tabs
                value={settings.style}
                onValueChange={(v) => settings.set({ style: v })}
              >
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="solid" className="min-h-11">Solid</TabsTrigger>
                  <TabsTrigger value="gradient" className="min-h-11">Gradient</TabsTrigger>
                </TabsList>
              </Tabs>
            </div>

            <div className="space-y-2">
              <Label htmlFor="border-width">Border width: {settings.width}px</Label>
              <Slider
                id="border-width"
                min={1}
                max={200}
                step={1}
                value={[settings.width]}
                onValueChange={(v) => settings.set({ width: v[0] })}
                className="py-3"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="color1">
                {settings.style === 'solid' ? 'Border color' : 'First color'}
              </Label>
              <div className="flex items-center gap-2">
                <Input
                  id="color1"
                  type="color"
                  value={settings.color1}
                  onChange={(e) => settings.set({ color1: e.target.value })}
                  className="h-11 w-16 p-1"
                />
                <code className="rounded-md border bg-background px-2 py-1 text-xs">
                  {settings.color1}
                </code>
              </div>
            </div>

            {settings.style === 'gradient' && (
              <div className="space-y-2">
                <Label htmlFor="color2">Second color</Label>
                <div className="flex items-center gap-2">
                  <Input
                    id="color2"
                    type="color"
                    value={settings.color2}
                    onChange={(e) => settings.set({ color2: e.target.value })}
                    className="h-11 w-16 p-1"
                  />
                  <code className="rounded-md border bg-background px-2 py-1 text-xs">
                    {settings.color2}
                  </code>
                </div>
              </div>
            )}
          </div>

          <div className="space-y-2">
            <Label>Preview</Label>
            <div className="flex justify-center rounded-lg border bg-muted p-4">
              <canvas
                ref={canvasRef}
                className="max-w-full rounded shadow-sm"
                style={{ maxHeight: '320px' }}
              />
            </div>
          </div>

          <Button onClick={handleDownload} className="min-h-11 w-full sm:w-auto">
            <Download className="mr-2 h-4 w-4" />
            Download PNG
          </Button>
        </>
      )}

      {image && src && (
        <img src={src} alt="Original upload" className="hidden" />
      )}
    </div>
  )
}
