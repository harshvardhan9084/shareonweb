'use client'

// Polaroid Frame — wraps an image in a classic white polaroid border with a
// caption area below. Renders on a canvas entirely in this tab.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { DropZone, downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { caption: '', style: 'classic' }

const STYLES = {
  classic: { pad: 28, captionH: 56, font: '32px Georgia, serif' },
  minimal: { pad: 16, captionH: 40, font: '24px Arial, sans-serif' },
  bold: { pad: 20, captionH: 64, font: '36px "Courier New", monospace' },
} as const

export function PolaroidFrameTool() {
  const [settings, set] = useToolSettings('polaroid-frame', DEFAULTS)
  const [src, setSrc] = useState<string | null>(null)
  const imgRef = useRef<HTMLImageElement | null>(null)

  const onFiles = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      toast.error('Please choose an image file.')
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      const img = new Image()
      img.onload = () => {
        imgRef.current = img
        setSrc(reader.result as string)
      }
      img.src = reader.result as string
    }
    reader.readAsDataURL(file)
  }, [])

  const render = useCallback(() => {
    const img = imgRef.current
    if (!img) {
      toast.error('Drop an image first.')
      return null
    }
    const style = STYLES[settings.style as keyof typeof STYLES] ?? STYLES.classic
    const maxW = 900
    const maxH = 900
    const scale = Math.min(1, maxW / img.naturalWidth, maxH / img.naturalHeight)
    const photoW = Math.round(img.naturalWidth * scale)
    const photoH = Math.round(img.naturalHeight * scale)
    const canvasW = photoW + style.pad * 2
    const canvasH = photoH + style.pad * 2 + style.captionH
    const canvas = document.createElement('canvas')
    canvas.width = canvasW
    canvas.height = canvasH
    const ctx = canvas.getContext('2d')
    if (!ctx) return null

    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, canvasW, canvasH)
    ctx.drawImage(img, style.pad, style.pad, photoW, photoH)
    ctx.fillStyle = '#333333'
    ctx.font = style.font
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    const caption = settings.caption.trim()
    ctx.fillText(caption || 'Your caption here', canvasW / 2, style.pad + photoH + style.captionH / 2)
    return canvas
  }, [settings.caption, settings.style])

  const download = useCallback(() => {
    const canvas = render()
    if (!canvas) return
    canvas.toBlob((blob) => {
      if (!blob) {
        toast.error('Could not create image.')
        return
      }
      downloadBlob(blob, 'polaroid.png')
    }, 'image/png')
  }, [render])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Your photo and caption are processed on this device — nothing is uploaded." />
      {!src ? (
        <DropZone onFiles={onFiles} title="Drop your photo here" hint="PNG or JPG, processed locally" accept="image/*" multiple={false} />
      ) : (
        <>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="space-y-2 flex-1">
              <Label htmlFor="caption">Caption</Label>
              <Input id="caption" value={settings.caption} onChange={(e) => set({ caption: e.target.value })} placeholder="Type a caption…" className="min-h-11" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="style">Style</Label>
              <Select value={settings.style} onValueChange={(v) => set({ style: v })}>
                <SelectTrigger id="style" className="min-h-11 w-full sm:w-40"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="classic">Classic</SelectItem>
                  <SelectItem value="minimal">Minimal</SelectItem>
                  <SelectItem value="bold">Bold</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="flex items-center justify-center rounded-lg border border-border bg-background p-6">
            {src && <img src={src} alt="Your photo" className="max-h-80 max-w-full rounded object-contain" />}
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Button onClick={download} className="min-h-11 flex-1">Download PNG</Button>
            <Button variant="outline" className="min-h-11 flex-1" onClick={() => { setSrc(null); imgRef.current = null; set({ caption: '' }) }}>Choose another</Button>
          </div>
        </>
      )}
    </div>
  )
}
