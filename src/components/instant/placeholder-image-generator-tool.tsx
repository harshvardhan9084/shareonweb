'use client'

// Placeholder Image Generator — creates sized placeholder images with custom
// text for design mockups. Renders on a canvas in this tab; nothing is uploaded.

import { useCallback, useEffect, useState } from 'react'
import { Download, Image as ImageIcon } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function PlaceholderImageGeneratorTool() {
  const settings = useToolSettings('placeholder-image-generator-settings-v1', {
    width: 800,
    height: 600,
    text: '800 × 600',
  })

  const [width, setWidth] = useState(settings.width)
  const [height, setHeight] = useState(settings.height)
  const [text, setText] = useState(settings.text)
  const [previewUrl, setPreviewUrl] = useState('')

  const render = useCallback((w: number, h: number, t: string) => {
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d')
    if (!ctx) return ''

    ctx.fillStyle = '#e2e8f0'
    ctx.fillRect(0, 0, w, h)

    ctx.strokeStyle = '#94a3b8'
    ctx.lineWidth = Math.max(1, Math.round(Math.min(w, h) / 100))
    ctx.strokeRect(ctx.lineWidth / 2, ctx.lineWidth / 2, w - ctx.lineWidth, h - ctx.lineWidth)

    const fontSize = Math.max(12, Math.round(Math.min(w, h) / 8))
    ctx.font = `600 ${fontSize}px system-ui, sans-serif`
    ctx.fillStyle = '#64748b'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(t || '', w / 2, h / 2)

    return canvas.toDataURL('image/png')
  }, [])

  useEffect(() => {
    const cleanW = Math.max(1, Math.min(4000, Number(width) || 1))
    const cleanH = Math.max(1, Math.min(4000, Number(height) || 1))
    setPreviewUrl(render(cleanW, cleanH, text))
  }, [width, height, text, render])

  const download = useCallback(() => {
    if (!previewUrl) return
    const cleanW = Math.max(1, Math.min(4000, Number(width) || 1))
    const cleanH = Math.max(1, Math.min(4000, Number(height) || 1))
    const label = text.trim() ? text.trim().replace(/[^a-z0-9]+/gi, '-') : `${cleanW}x${cleanH}`
    const filename = safeFilename(`placeholder-${label}-${cleanW}x${cleanH}.png`)
    fetch(previewUrl)
      .then((res) => res.blob())
      .then((blob) => downloadBlob(blob, filename))
      .catch(() => toast.error('Could not download the image.'))
  }, [previewUrl, width, height, text])

  const copyImage = useCallback(() => {
    if (!previewUrl) return
    fetch(previewUrl)
      .then((res) => res.blob())
      .then((blob) => copyWithFeedback(blob))
      .catch(() => toast.error('Could not copy the image.'))
  }, [previewUrl])

  const handleWidth = (e: React.ChangeEvent<HTMLInputElement>) => {
    const v = Number(e.target.value)
    setWidth(v)
    settings.set({ width: v })
    if (!v || v < 1) toast.error('Width must be at least 1px.')
    if (v > 4000) toast.error('Width is capped at 4000px.')
  }

  const handleHeight = (e: React.ChangeEvent<HTMLInputElement>) => {
    const v = Number(e.target.value)
    setHeight(v)
    settings.set({ height: v })
    if (!v || v < 1) toast.error('Height must be at least 1px.')
    if (v > 4000) toast.error('Height is capped at 4000px.')
  }

  const handleText = (e: React.ChangeEvent<HTMLInputElement>) => {
    setText(e.target.value)
    settings.set({ text: e.target.value })
  }

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="Everything runs in this tab. Your image never leaves this device." />

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="ph-width">Width (px)</Label>
          <Input
            id="ph-width"
            type="number"
            min={1}
            max={4000}
            value={width}
            onChange={handleWidth}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="ph-height">Height (px)</Label>
          <Input
            id="ph-height"
            type="number"
            min={1}
            max={4000}
            value={height}
            onChange={handleHeight}
            className="min-h-11"
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="ph-text">Text on image</Label>
        <Input
          id="ph-text"
          type="text"
          value={text}
          onChange={handleText}
          placeholder="e.g. 800 × 600"
          className="min-h-11"
        />
      </div>

      {previewUrl && (
        <div className="space-y-3">
          <div className="flex items-center justify-center rounded-md border border-border bg-background p-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={previewUrl}
              alt={`Placeholder image ${width} by ${height} pixels with text ${text || 'empty'}`}
              className="max-h-96 max-w-full rounded-sm object-contain"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <Button onClick={download} className="min-h-11">
              <Download className="mr-2 h-4 w-4" />
              Download PNG
            </Button>
            <Button variant="outline" onClick={copyImage} className="min-h-11">
              <ImageIcon className="mr-2 h-4 w-4" />
              Copy image
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
