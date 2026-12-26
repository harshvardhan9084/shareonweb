'use client'

// Meme Maker — draws top/bottom captions onto an image using Canvas.
// All processing stays in this browser tab; no uploads.

import { useCallback, useState } from 'react'
import { Check, Copy, Download } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { copyWithFeedback, downloadBlob, safeFilename, DropZone, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function MemeMakerTool() {
  const [image, setImage] = useState<HTMLImageElement | null>(null)
  const [topText, setTopText] = useState('')
  const [bottomText, setBottomText] = useState('')
  const settings = useToolSettings('sow-meme-maker-settings-v1', { fontSize: 48, strokeWidth: 4 })

  const loadImage = useCallback((file: File) => {
    const reader = new FileReader()
    reader.onload = () => {
      const img = new Image()
      img.onload = () => setImage(img)
      img.src = reader.result as string
    }
    reader.readAsDataURL(file)
  }, [])

  const drawMeme = useCallback((): HTMLCanvasElement | null => {
    if (!image) return null
    const canvas = document.createElement('canvas')
    canvas.width = image.naturalWidth
    canvas.height = image.naturalHeight
    const ctx = canvas.getContext('2d')
    if (!ctx) return null
    ctx.drawImage(image, 0, 0)

    const drawCaption = (text: string, y: number) => {
      if (!text.trim()) return
      ctx.font = `bold ${settings.fontSize}px Arial, sans-serif`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'top'
      ctx.lineWidth = settings.strokeWidth
      ctx.strokeStyle = 'black'
      ctx.fillStyle = 'white'
      ctx.lineJoin = 'round'
      ctx.strokeText(text, canvas.width / 2, y)
      ctx.fillText(text, canvas.width / 2, y)
    }

    drawCaption(topText, 16)
    drawCaption(bottomText, canvas.height - settings.fontSize - 16)
    return canvas
  }, [image, topText, bottomText, settings.fontSize, settings.strokeWidth])

  const download = useCallback(() => {
    const canvas = drawMeme()
    if (!canvas) {
      toast.error('Add an image first.')
      return
    }
    canvas.toBlob((blob) => {
      if (!blob) return
      const base = safeFilename(image?.alt || 'meme')
      downloadBlob(blob, `${base}-meme.png`)
    }, 'image/png')
  }, [drawMeme, image])

  const copy = useCallback(() => {
    const canvas = drawMeme()
    if (!canvas) {
      toast.error('Add an image first.')
      return
    }
    canvas.toBlob(async (blob) => {
      if (!blob) return
      try {
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })])
        toast.success('Copied to clipboard.')
      } catch {
        toast.error('Clipboard not available.')
      }
    }, 'image/png')
  }, [drawMeme])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. No uploads, no servers." />
      {!image && (
        <DropZone
          accept="image/*"
          onFile={loadImage}
          className="min-h-44"
        />
      )}
      {image && (
        <div className="flex flex-wrap gap-3">
          <Button variant="outline" className="min-h-11" onClick={() => setImage(null)}>
            Change image
          </Button>
          <Button className="min-h-11" onClick={download}>
            <Download className="mr-2 h-4 w-4" /> Download
          </Button>
          <Button variant="outline" className="min-h-11" onClick={copy}>
            <Copy className="mr-2 h-4 w-4" /> Copy
          </Button>
        </div>
      )}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="top-text">Top caption</Label>
          <Input id="top-text" value={topText} onChange={(e) => setTopText(e.target.value)} placeholder="Top text" className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="bottom-text">Bottom caption</Label>
          <Input id="bottom-text" value={bottomText} onChange={(e) => setBottomText(e.target.value)} placeholder="Bottom text" className="min-h-11" />
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="font-size">Font size: {settings.fontSize}px</Label>
        <Slider id="font-size" min={16} max={120} step={2} value={[settings.fontSize]} onValueChange={(v) => settings.set({ fontSize: v[0] })} className="min-h-11" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="stroke-width">Stroke width: {settings.strokeWidth}px</Label>
        <Slider id="stroke-width" min={0} max={12} step={1} value={[settings.strokeWidth]} onValueChange={(v) => settings.set({ strokeWidth: v[0] })} className="min-h-11" />
      </div>
      {image && (
        <div className="rounded-md border bg-muted p-2">
          <img src={image.src} alt="Meme preview" className="mx-auto max-h-96 rounded object-contain" />
        </div>
      )}
    </div>
  )
}