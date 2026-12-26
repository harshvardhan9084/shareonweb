'use client'

// Flip Image — flips an image horizontally or vertically on this device.
// Uses the Canvas API to mirror pixels; nothing leaves the tab.

import { useCallback, useRef, useState } from 'react'
import { Download, ImagePlus } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { DropZone, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

type FlipDirection = 'horizontal' | 'vertical'

export function FlipImageTool() {
  const [sourceUrl, setSourceUrl] = useState<string | null>(null)
  const [sourceName, setSourceName] = useState('')
  const [flippedUrl, setFlippedUrl] = useState<string | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const settings = useToolSettings<{ direction: FlipDirection }>('sow-flip-image-settings-v1', { direction: 'horizontal' })

  const flip = useCallback(
    (file: File) => {
      const url = URL.createObjectURL(file)
      const img = new Image()
      img.onload = () => {
        const canvas = document.createElement('canvas')
        canvas.width = img.naturalWidth
        canvas.height = img.naturalHeight
        const ctx = canvas.getContext('2d')
        if (!ctx) {
          toast.error('Could not prepare the image canvas.')
          return
        }
        ctx.translate(settings.direction === 'horizontal' ? canvas.width : 0, settings.direction === 'vertical' ? canvas.height : 0)
        ctx.scale(settings.direction === 'horizontal' ? -1 : 1, settings.direction === 'vertical' ? -1 : 1)
        ctx.drawImage(img, 0, 0)
        setFlippedUrl(canvas.toDataURL('image/png'))
        canvasRef.current = canvas
        setSourceUrl(url)
        setSourceName(file.name)
      }
      img.onerror = () => {
        URL.revokeObjectURL(url)
        toast.error('That file does not look like a readable image.')
      }
      img.src = url
    },
    [settings.direction]
  )

  const handleDirectionChange = useCallback(
    (value: string) => {
      const direction = value as FlipDirection
      settings.set(direction)
      if (sourceUrl) {
        const img = new Image()
        img.onload = () => {
          const canvas = document.createElement('canvas')
          canvas.width = img.naturalWidth
          canvas.height = img.naturalHeight
          const ctx = canvas.getContext('2d')
          if (!ctx) return
          ctx.translate(direction === 'horizontal' ? canvas.width : 0, direction === 'vertical' ? canvas.height : 0)
          ctx.scale(direction === 'horizontal' ? -1 : 1, direction === 'vertical' ? -1 : 1)
          ctx.drawImage(img, 0, 0)
          setFlippedUrl(canvas.toDataURL('image/png'))
          canvasRef.current = canvas
        }
        img.onerror = () => toast.error('Could not re-flip the image.')
        img.src = sourceUrl
      }
    },
    [sourceUrl, settings]
  )

  const handleDownload = useCallback(() => {
    if (!flippedUrl) {
      toast.error('Flip an image first.')
      return
    }
    const base = safeFilename(sourceName || 'flipped-image')
    const name = base.replace(/\.[^.]+$/, '') + '-flipped.png'
    downloadBlob(flippedUrl, name)
  }, [flippedUrl, sourceName])

  const handleReset = useCallback(() => {
    if (sourceUrl) URL.revokeObjectURL(sourceUrl)
    setSourceUrl(null)
    setFlippedUrl(null)
    setSourceName('')
    canvasRef.current = null
  }, [sourceUrl])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />
      <div className="space-y-2">
        <Label>Flip direction</Label>
        <RadioGroup value={settings.direction} onValueChange={handleDirectionChange} className="flex flex-col gap-2 sm:flex-row sm:gap-4">
          <div className="flex items-center gap-2">
            <RadioGroupItem value="horizontal" id="flip-horizontal" className="min-h-11 min-w-11" />
            <Label htmlFor="flip-horizontal" className="cursor-pointer text-sm">Horizontal (mirror)</Label>
          </div>
          <div className="flex items-center gap-2">
            <RadioGroupItem value="vertical" id="flip-vertical" className="min-h-11 min-w-11" />
            <Label htmlFor="flip-vertical" className="cursor-pointer text-sm">Vertical</Label>
          </div>
        </RadioGroup>
      </div>

      <DropZone onFile={flip} accept="image/*" label="Drop an image here or click to browse" />

      {sourceUrl && flippedUrl && (
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label>Before</Label>
            <div className="overflow-hidden rounded-lg border border-border bg-background">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={sourceUrl} alt="Original image" className="h-auto max-h-80 w-full object-contain" />
            </div>
          </div>
          <div className="space-y-2">
            <Label>After</Label>
            <div className="overflow-hidden rounded-lg border border-border bg-background">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={flippedUrl} alt="Flipped image" className="h-auto max-h-80 w-full object-contain" />
            </div>
          </div>
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        <Button onClick={handleDownload} disabled={!flippedUrl} className="min-h-11">
          <Download className="mr-2 h-4 w-4" />
          Download PNG
        </Button>
        <Button variant="outline" onClick={handleReset} className="min-h-11">
          <ImagePlus className="mr-2 h-4 w-4" />
          New image
        </Button>
      </div>
    </div>
  )
}
