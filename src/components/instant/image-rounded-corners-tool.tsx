'use client'

// Rounded Corners — rounds the corners of an image with an adjustable radius
// and exports a PNG with a transparent background. All processing happens in
// this tab using the Canvas API; the image never leaves the device.

import { useCallback, useEffect, useState } from 'react'
import { Download, ImagePlus } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { DropZone, PrivacyStrip, downloadBlob, safeFilename, useFilePick } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function ImageRoundedCornersTool() {
  const [source, setSource] = useState<string | null>(null)
  const [radius, setRadius] = useState(20)
  const [preview, setPreview] = useState<string | null>(null)
  const [settings, setSettings] = useToolSettings('image-rounded-corners', { radius: 20 })

  useEffect(() => {
    setRadius(settings.radius)
  }, [settings.radius])

  const pickFile = useFilePick((file) => {
    const reader = new FileReader()
    reader.onload = () => setSource(String(reader.result))
    reader.onerror = () => toast.error('Could not read that file.')
    reader.readAsDataURL(file)
  })

  const process = useCallback(async () => {
    if (!source) {
      toast.error('Drop an image first.')
      return
    }
    const img = new Image()
    img.onload = async () => {
      const size = Math.min(img.width, img.height)
      const r = Math.round((radius / 100) * size)
      const canvas = document.createElement('canvas')
      canvas.width = img.width
      canvas.height = img.height
      const ctx = canvas.getContext('2d')
      if (!ctx) {
        toast.error('Canvas is not available here.')
        return
      }
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      ctx.beginPath()
      ctx.moveTo(r, 0)
      ctx.lineTo(canvas.width - r, 0)
      ctx.quadraticCurveTo(canvas.width, 0, canvas.width, r)
      ctx.lineTo(canvas.width, canvas.height - r)
      ctx.quadraticCurveTo(canvas.width, canvas.height, canvas.width - r, canvas.height)
      ctx.lineTo(r, canvas.height)
      ctx.quadraticCurveTo(0, canvas.height, 0, canvas.height - r)
      ctx.lineTo(0, r)
      ctx.quadraticCurveTo(0, 0, r, 0)
      ctx.closePath()
      ctx.clip()
      ctx.drawImage(img, 0, 0)
      const url = canvas.toDataURL('image/png')
      setPreview(url)
      const blob = await (await fetch(url)).blob()
      setSettings({ radius })
      downloadBlob(blob, safeFilename('rounded-corners.png'))
    }
    img.onerror = () => toast.error('That image could not be loaded.')
    img.src = source
  }, [source, radius, settings])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your image is never sent anywhere." />
      {!source ? (
        <DropZone onFile={pickFile} accept="image/*" />
      ) : (
        <div className="space-y-4">
          <div className="relative overflow-hidden rounded-xl border">
            <img src={source} alt="Source" className="max-h-80 w-full object-contain" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="radius">Corner radius: {radius}%</Label>
            <Slider
              id="radius"
              min={0}
              max={50}
              step={1}
              value={[radius]}
              onValueChange={(v) => setRadius(v[0])}
              className="min-h-11"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <Button onClick={process} className="min-h-11">
              <Download className="mr-2 h-4 w-4" /> Download PNG
            </Button>
            <Button variant="outline" onClick={() => { setSource(null); setPreview(null) }} className="min-h-11">
              <ImagePlus className="mr-2 h-4 w-4" /> New image
            </Button>
          </div>
          {preview && (
            <div className="space-y-2">
              <Label>Preview</Label>
              <div className="rounded-xl border bg-checkerboard p-4">
                <img src={preview} alt="Rounded preview" className="mx-auto max-h-64" />
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
