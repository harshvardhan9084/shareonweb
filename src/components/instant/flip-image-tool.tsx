'use client'

// Flip Image — mirrors an image horizontally or vertically with a live
// before/after preview. All processing happens in this tab via the Canvas API.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { DownloadAllButton, DropZone, PrivacyStrip, formatBytes, useFilePick } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = {
  direction: 'horizontal' as 'horizontal' | 'vertical',
  format: 'png' as 'png' | 'jpg',
}

export function FlipImageTool() {
  const [settings, set] = useToolSettings('flip-image', DEFAULTS)
  const [original, setOriginal] = useState<HTMLImageElement | null>(null)
  const [originalName, setOriginalName] = useState('')
  const [previewUrl, setPreviewUrl] = useState('')
  const [originalUrl, setOriginalUrl] = useState('')
  const [isFlipped, setIsFlipped] = useState(false)

  const { pick, input } = useFilePick('image/*', false, false, (files) => {
    const file = files[0]
    if (!file) return
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      setOriginal(img)
      setOriginalName(file.name)
      setOriginalUrl(url)
      setPreviewUrl(url)
      setIsFlipped(false)
    }
    img.onerror = () => {
      toast.error('Could not read that image file.')
      URL.revokeObjectURL(url)
    }
    img.src = url
  })

  const handleFile = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) return
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      setOriginal(img)
      setOriginalName(file.name)
      setOriginalUrl(url)
      setPreviewUrl(url)
      setIsFlipped(false)
    }
    img.onerror = () => {
      toast.error('Could not read that image file.')
      URL.revokeObjectURL(url)
    }
    img.src = url
  }, [])

  const applyFlip = useCallback(() => {
    if (!original) return
    const canvas = document.createElement('canvas')
    canvas.width = original.naturalWidth
    canvas.height = original.naturalHeight
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    if (settings.direction === 'horizontal') {
      ctx.translate(canvas.width, 0)
      ctx.scale(-1, 1)
    } else {
      ctx.translate(0, canvas.height)
      ctx.scale(1, -1)
    }
    ctx.drawImage(original, 0, 0)
    const mime = settings.format === 'jpg' ? 'image/jpeg' : 'image/png'
    canvas.toBlob((blob) => {
      if (!blob) {
        toast.error('Could not create the flipped image.')
        return
      }
      if (previewUrl && previewUrl !== originalUrl) URL.revokeObjectURL(previewUrl)
      setPreviewUrl(URL.createObjectURL(blob))
      setIsFlipped(true)
    }, mime, 0.92)
  }, [original, settings.direction, settings.format, previewUrl, originalUrl])

  const handleDownload = useCallback(() => {
    if (!previewUrl) return
    const ext = settings.format === 'jpg' ? 'jpg' : 'png'
    const base = originalName.replace(/\.[^.]*$/, '') || 'image'
    const filename = `${base}-flipped-${settings.direction}.${ext}`
    fetch(previewUrl)
      .then((r) => r.blob())
      .then((blob) => downloadBlob(blob, filename))
      .catch(() => toast.error('Could not download the image.'))
  }, [previewUrl, settings.format, settings.direction, originalName])

  const reset = useCallback(() => {
    if (previewUrl && previewUrl !== originalUrl) URL.revokeObjectURL(previewUrl)
    setPreviewUrl(originalUrl)
    setIsFlipped(false)
  }, [previewUrl, originalUrl])

  const clearAll = useCallback(() => {
    if (originalUrl) URL.revokeObjectURL(originalUrl)
    if (previewUrl && previewUrl !== originalUrl) URL.revokeObjectURL(previewUrl)
    setOriginal(null)
    setOriginalName('')
    setOriginalUrl('')
    setPreviewUrl('')
    setIsFlipped(false)
  }, [originalUrl, previewUrl])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your image never leaves your device." />
      {input}
      {!original ? (
        <DropZone
          onFiles={handleFile}
          title="Drop an image here"
          hint="or click to browse — JPG, PNG, WebP, GIF"
          accept="image/*"
          multiple={false}
        />
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-muted-foreground break-all">
              {originalName} · {formatBytes(original.naturalWidth * original.naturalHeight * 4)}
            </p>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" className="min-h-11" onClick={reset} disabled={!isFlipped}>
                Reset
              </Button>
              <Button variant="outline" size="sm" className="min-h-11" onClick={clearAll}>
                New image
              </Button>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Before</Label>
              <div className="overflow-hidden rounded-md border border-border bg-background">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={originalUrl} alt="Original image" className="h-auto w-full object-contain" />
              </div>
            </div>
            <div className="space-y-2">
              <Label>After</Label>
              <div className="overflow-hidden rounded-md border border-border bg-background">
                {previewUrl ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img src={previewUrl} alt="Flipped image preview" className="h-auto w-full object-contain" />
                ) : (
                  <div className="flex h-40 items-center justify-center text-sm text-muted-foreground">
                    Flip to see preview
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-2">
              <Label htmlFor="flip-direction">Direction</Label>
              <Select value={settings.direction} onValueChange={(v) => set({ direction: v as 'horizontal' | 'vertical' })}>
                <SelectTrigger id="flip-direction" className="min-h-11 w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="horizontal">Horizontal (left ↔ right)</SelectItem>
                  <SelectItem value="vertical">Vertical (top ↔ bottom)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="flip-format">Format</Label>
              <Select value={settings.format} onValueChange={(v) => set({ format: v as 'png' | 'jpg' })}>
                <SelectTrigger id="flip-format" className="min-h-11 w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="png">PNG</SelectItem>
                  <SelectItem value="jpg">JPG</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-end gap-2">
              <Button onClick={applyFlip} className="min-h-11 flex-1">
                Flip {settings.direction === 'horizontal' ? 'horizontally' : 'vertically'}
              </Button>
              <Button variant="outline" className="min-h-11 flex-1" onClick={handleDownload} disabled={!isFlipped}>
                Download
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
