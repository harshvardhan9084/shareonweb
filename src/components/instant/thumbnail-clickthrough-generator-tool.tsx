'use client'

// Thumbnail Click-Through Generator — style a video frame with popular
// thumbnail templates, add text, and run a mock click-through test.
// All image processing happens in this tab with the Canvas API.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { useFilePick, DropZone, DownloadAllButton, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = { template: 'plain', text: '', fontSize: 48, textColor: '#ffffff', impressions: 1000 }

const TEMPLATES = {
  plain: { stroke: 'transparent', emoji: null },
  border: { stroke: '#ffffff', emoji: null },
  emoji: { stroke: 'transparent', emoji: '🔥' },
  callout: { stroke: '#fbbf24', emoji: '👉' }
}

const SIZES = [
  { w: 1280, h: 720 },
  { w: 640, h: 360 },
  { w: 320, h: 180 }
]

export function ThumbnailClickthroughGeneratorTool() {
  const [image, setImage] = useState<string | null>(null)
  const [url, setUrl] = useState('')
  const [result, setResult] = useState<{ name: string; blob: Blob }[]>([])
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [settings, set] = useToolSettings('thumbnail-clickthrough-generator', DEFAULTS)

  const { pick, input } = useFilePick('image/*', false, false, (files) => {
    const file = files[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = (e) => setImage(e.target?.result as string)
    reader.readAsDataURL(file)
  })

  const renderThumbnail = useCallback((img: HTMLImageElement, w: number, h: number) => {
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d')
    if (!ctx) return null
    ctx.drawImage(img, 0, 0, w, h)
    const t = TEMPLATES[settings.template as keyof typeof TEMPLATES]
    if (t.stroke !== 'transparent') {
      ctx.strokeStyle = t.stroke
      ctx.lineWidth = w * 0.02
      ctx.strokeRect(0, 0, w, h)
    }
    if (t.emoji) {
      ctx.font = `${Math.floor(w * 0.15)}px serif`
      ctx.textAlign = 'right'
      ctx.fillText(t.emoji, w - 20, h - 20)
    }
    if (settings.text) {
      ctx.font = `${settings.fontSize}px Arial`
      ctx.fillStyle = settings.textColor
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(settings.text, w / 2, h / 2)
    }
    return canvas
  }, [settings])

  const run = useCallback(() => {
    if (!image) {
      toast.error('Upload a frame first.')
      return
    }
    const img = new Image()
    img.onload = () => {
      const blobs: { name: string; blob: Blob }[] = []
      SIZES.forEach((size) => {
        const canvas = renderThumbnail(img, size.w, size.h)
        if (!canvas) return
        canvas.toBlob((blob) => {
          if (blob) blobs.push({ name: `thumbnail-${size.w}x${size.h}.png`, blob })
          if (blobs.length === SIZES.length) {
            setResult(blobs)
            toast.success('Thumbnails ready.')
          }
        }, 'image/png')
      })
    }
    img.src = image
  }, [image, renderThumbnail])

  const clicks = settings.impressions ? Math.round(settings.impressions * 0.05) : 0
  const ctr = settings.impressions ? ((clicks / settings.impressions) * 100).toFixed(1) : '0.0'

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your frame is processed in this tab with the Canvas API. Nothing is uploaded." />
      {!image ? (
        <DropZone onFiles={(files) => {
          const file = files[0]
          if (!file) return
          const reader = new FileReader()
          reader.onload = (e) => setImage(e.target?.result as string)
          reader.readAsDataURL(file)
        }} title="Upload a frame" hint="PNG or JPG from your video" accept="image/*" multiple={false} />
      ) : (
        <div className="space-y-4">
          <img src={image} alt="Uploaded frame" className="max-h-48 w-full rounded-md border object-contain" />
          <div className="flex gap-2">
            <Button variant="outline" size="sm" className="min-h-11" onClick={() => setImage(null)}>Change frame</Button>
          </div>
        </div>
      )}
      <div className="space-y-2">
        <Label htmlFor="template">Template</Label>
        <Select value={settings.template} onValueChange={(v) => set({ template: v })}>
          <SelectTrigger id="template" className="w-full">
            <span>{settings.template}</span>
          </SelectTrigger>
        </Select>
      </div>
      <div className="space-y-2">
        <Label htmlFor="text">Text</Label>
        <Input id="text" value={settings.text} onChange={(e) => set({ text: e.target.value })} placeholder="Add callout text" className="min-h-11" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="fontSize">Font size ({settings.fontSize}px)</Label>
        <Slider id="fontSize" min={12} max={120} step={2} value={[settings.fontSize]} onValueChange={([v]) => set({ fontSize: v })} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="textColor">Text color</Label>
        <Input id="textColor" type="color" value={settings.textColor} onChange={(e) => set({ textColor: e.target.value })} className="h-11 w-full" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="url">URL for mock test</Label>
        <Input id="url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://example.com/video" className="min-h-11" />
      </div>
      <div className="space-y-2">
        <Label>Impressions ({settings.impressions})</Label>
        <Slider min={100} max={10000} step={100} value={[settings.impressions]} onValueChange={([v]) => set({ impressions: v })} />
      </div>
      {url && (
        <div className="rounded-md border p-3 text-sm">
          <p className="font-medium">Mock click-through test</p>
          <p>URL: {url}</p>
          <p>Clicks: {clicks}</p>
          <p>CTR: {ctr}%</p>
        </div>
      )}
      <Button onClick={run} className="min-h-11 w-full sm:w-auto">Generate thumbnails</Button>
      {result.length > 0 && (
        <div className="space-y-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {result.map((r) => (
              <div key={r.name} className="space-y-2 rounded-md border p-2">
                <img src={URL.createObjectURL(r.blob)} alt={r.name} className="w-full rounded" />
                <p className="text-xs text-muted-foreground">{r.name}</p>
                <Button variant="outline" size="sm" className="min-h-11 w-full" onClick={() => downloadBlob(r.blob, r.name)}>Download</Button>
              </div>
            ))}
          </div>
          <DownloadAllButton files={result} archiveName="thumbnails.zip" />
        </div>
      )}
      {input}
    </div>
  )
}
