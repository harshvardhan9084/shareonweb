'use client'

// Favicon Maker — generate a favicon.ico plus PNG set from any image or emoji.
// All rendering happens locally with the Canvas API; nothing is uploaded.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { PrivacyStrip, formatBytes, downloadBlob, DropZone } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import JSZip from 'jszip'

export function FaviconMakerTool() {
  const [source, setSource] = useState<'image' | 'emoji'>('image')
  const [emoji, setEmoji] = useState('🚀')
  const [image, setImage] = useState<HTMLImageElement | null>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [zipBlob, setZipBlob] = useState<Blob | null>(null)
  const [zipSize, setZipSize] = useState(0)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  const SIZES = [16, 32, 48, 64, 128, 180]
  const DEFAULTS = { size: 64 as number }
  const [settings, set] = useToolSettings('favicon-maker', DEFAULTS)

  const renderIcons = useCallback(async (sourceImg: CanvasImageSource, size: number) => {
    const canvas = document.createElement('canvas')
    canvas.width = size
    canvas.height = size
    const ctx = canvas.getContext('2d')!
    ctx.clearRect(0, 0, size, size)
    ctx.imageSmoothingEnabled = true
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(sourceImg, 0, 0, size, size)
    setPreview(canvas.toDataURL('image/png'))
    canvasRef.current = canvas
  }, [])

  const handleImage = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      toast.error('Please choose an image file.')
      return
    }
    const img = new Image()
    const url = URL.createObjectURL(file)
    img.onload = () => {
      setImage(img)
      renderIcons(img, settings.size)
      URL.revokeObjectURL(url)
    }
    img.onerror = () => {
      toast.error('Could not read that image.')
      URL.revokeObjectURL(url)
    }
    img.src = url
  }, [renderIcons, settings.size])

  const handleEmoji = useCallback(() => {
    const trimmed = emoji.trim()
    if (!trimmed) {
      toast.error('Type an emoji first.')
      return
    }
    const canvas = document.createElement('canvas')
    const size = settings.size
    canvas.width = size
    canvas.height = size
    const ctx = canvas.getContext('2d')!
    ctx.font = `${Math.floor(size * 0.8)}px serif`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(trimmed, size / 2, size / 2)
    setPreview(canvas.toDataURL('image/png'))
    canvasRef.current = canvas
  }, [emoji, settings.size])

  const generateZip = useCallback(async () => {
    const canvas = canvasRef.current
    if (!canvas) {
      toast.error('Pick a source first.')
      return
    }
    const zip = new JSZip()

    // ICO file (single 32x32 icon)
    const icoCanvas = document.createElement('canvas')
    icoCanvas.width = 32
    icoCanvas.height = 32
    const icoCtx = icoCanvas.getContext('2d')!
    icoCtx.drawImage(canvas, 0, 0, 32, 32)
    const icoBlob = await new Promise<Blob>((resolve) =>
      icoCanvas.toBlob((b) => resolve(b!), 'image/png')
    )
    const icoBuffer = await icoBlob.arrayBuffer()
    const icoBytes = new Uint8Array(icoBuffer)
    const header = new Uint8Array(6)
    header[0] = 0
    header[1] = 1
    header[2] = 0
    header[3] = 1
    header[4] = 1
    header[5] = 0
    const dir = new Uint8Array(16)
    dir[0] = 32
    dir[1] = 32
    dir[2] = 0
    dir[3] = 0
    dir[4] = 1
    dir[5] = 0
    dir[6] = 32
    dir[7] = 0
    const offset = 22
    const len = icoBytes.length
    const data = new Uint8Array(offset + len)
    data.set(header)
    data.set(dir, 6)
    data[14] = len & 0xff
    data[15] = (len >> 8) & 0xff
    data[16] = (len >> 16) & 0xff
    data[17] = (len >> 24) & 0xff
    data[18] = offset & 0xff
    data[19] = (offset >> 8) & 0xff
    data[20] = (offset >> 16) & 0xff
    data[21] = (offset >> 24) & 0xff
    data.set(icoBytes, offset)
    zip.file('favicon.ico', data)

    // PNG sizes
    for (const s of SIZES) {
      const c = document.createElement('canvas')
      c.width = s
      c.height = s
      const ctx = c.getContext('2d')!
      ctx.drawImage(canvas, 0, 0, s, s)
      const blob = await new Promise<Blob>((resolve) =>
        c.toBlob((b) => resolve(b!), 'image/png')
      )
      const name = s === 180 ? 'apple-touch-icon.png' : `favicon-${s}x${s}.png`
      zip.file(name, blob)
    }

    const blob = await zip.generateAsync({ type: 'blob' })
    setZipBlob(blob)
    setZipSize(blob.size)
    toast.success('Favicon package ready!')
  }, [SIZES])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your image never leaves your device." />
      <Tabs value={source} onValueChange={(v) => setSource(v as 'image' | 'emoji')}>
        <TabsList className="w-full">
          <TabsTrigger value="image" className="flex-1 min-h-11">Image</TabsTrigger>
          <TabsTrigger value="emoji" className="flex-1 min-h-11">Emoji</TabsTrigger>
        </TabsList>
        <TabsContent value="image" className="space-y-4 pt-4">
          <DropZone
            onFiles={handleImage}
            title="Drop an image here"
            hint="PNG, JPG, SVG, GIF — any image works"
            accept="image/*"
            multiple={false}
          />
        </TabsContent>
        <TabsContent value="emoji" className="space-y-4 pt-4">
          <div className="space-y-2">
            <Label htmlFor="emoji-input">Emoji</Label>
            <Input
              id="emoji-input"
              value={emoji}
              onChange={(e) => setEmoji(e.target.value)}
              className="min-h-11 text-2xl"
              maxLength={4}
            />
          </div>
          <Button onClick={handleEmoji} className="min-h-11 w-full sm:w-auto">
            Render Emoji
          </Button>
        </TabsContent>
      </Tabs>

      {preview && (
        <div className="rounded-lg border border-border bg-background p-4 space-y-4">
          <div className="flex items-center gap-4">
            <img
              src={preview}
              alt="Favicon preview"
              className="h-16 w-16 rounded-md border border-border"
            />
            <div className="text-sm text-muted-foreground">
              <p>Preview at {settings.size}px</p>
              <p>{SIZES.length + 1} files in the set</p>
            </div>
          </div>
          <Button onClick={generateZip} className="min-h-11 w-full sm:w-auto">
            Download Favicon Package
          </Button>
          {zipBlob && (
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground">{formatBytes(zipSize)}</span>
              <Button
                variant="outline"
                className="min-h-11"
                onClick={() => downloadBlob(zipBlob, 'favicons.zip')}
              >
                Save Again
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
