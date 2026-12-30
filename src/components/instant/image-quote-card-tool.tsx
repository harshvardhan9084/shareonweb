'use client'

// Quote Card Maker — renders a quote over a gradient card for social sharing.
// All rendering happens on a canvas in this tab; nothing is uploaded.

import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { copyWithFeedback, downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  gradient: 'sunset',
  fontSize: 28,
  align: 'center'
}

const GRADIENTS = {
  sunset: ['#ff7e5f', '#feb47b'],
  ocean: ['#2193b0', '#6dd5ed'],
  forest: ['#134e5e', '#71b280'],
  royal: ['#141e30', '#243b55'],
  candy: ['#ee9ca7', '#ffdde1']
}

export function ImageQuoteCardTool() {
  const [quote, setQuote] = useState('')
  const [author, setAuthor] = useState('')
  const [settings, set] = useToolSettings('image-quote-card', DEFAULTS)
  const [previewUrl, setPreviewUrl] = useState('')

  const renderCard = useCallback((): HTMLCanvasElement | null => {
    const canvas = document.createElement('canvas')
    canvas.width = 1080
    canvas.height = 1080
    const ctx = canvas.getContext('2d')
    if (!ctx) return null

    const [c1, c2] = GRADIENTS[settings.gradient as keyof typeof GRADIENTS]
    const grad = ctx.createLinearGradient(0, 0, 1080, 1080)
    grad.addColorStop(0, c1)
    grad.addColorStop(1, c2)
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, 1080, 1080)

    ctx.fillStyle = 'rgba(0,0,0,0.25)'
    ctx.fillRect(0, 0, 1080, 1080)

    ctx.fillStyle = '#ffffff'
    ctx.textAlign = settings.align as CanvasTextAlign
    ctx.font = `600 ${settings.fontSize}px Georgia, serif`

    const maxWidth = 860
    const words = quote.trim().split(/\s+/)
    const lines: string[] = []
    let current = ''
    for (const word of words) {
      const test = current ? current + ' ' + word : word
      if (ctx.measureText(test).width > maxWidth && current) {
        lines.push(current)
        current = word
      } else {
        current = test
      }
    }
    if (current) lines.push(current)

    const lineHeight = settings.fontSize * 1.4
    const startY = 480 - (lines.length * lineHeight) / 2
    lines.forEach((line, i) => {
      ctx.fillText(line, 540, startY + i * lineHeight)
    })

    if (author.trim()) {
      ctx.font = `400 28px Georgia, serif`
      ctx.fillStyle = 'rgba(255,255,255,0.85)'
      ctx.fillText('— ' + author.trim(), 540, startY + lines.length * lineHeight + 60)
    }

    return canvas
  }, [quote, author, settings.gradient, settings.fontSize, settings.align])

  useEffect(() => {
    const t = setTimeout(() => {
      const canvas = quote.trim() ? renderCard() : null
      setPreviewUrl(canvas ? canvas.toDataURL() : '')
    }, 0)
    return () => clearTimeout(t)
  }, [quote, renderCard])

  const download = useCallback(() => {
    const canvas = renderCard()
    if (!canvas) {
      toast.error('Could not render the card.')
      return
    }
    canvas.toBlob((blob) => {
      if (blob) downloadBlob(blob, 'quote-card.png')
    }, 'image/png')
  }, [renderCard])

  const copy = useCallback(async () => {
    const canvas = renderCard()
    if (!canvas) {
      toast.error('Could not render the card.')
      return
    }
    try {
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
      if (!blob) {
        toast.error('Could not create the image.')
        return
      }
      const ok = await copyWithFeedback(URL.createObjectURL(blob))
      if (!ok) toast.error('Copy failed. Try downloading instead.')
    } catch {
      toast.error('Copy failed. Try downloading instead.')
    }
  }, [renderCard])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your text never leaves your device." />
      <div className="space-y-2">
        <Label htmlFor="quote">Quote</Label>
        <Textarea
          id="quote"
          value={quote}
          onChange={(e) => setQuote(e.target.value)}
          placeholder="Type your quote here…"
          className="min-h-11"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="author">Author</Label>
        <Input
          id="author"
          value={author}
          onChange={(e) => setAuthor(e.target.value)}
          placeholder="Optional"
          className="min-h-11"
        />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="gradient">Gradient</Label>
          <Select value={settings.gradient} onValueChange={(v) => set({ gradient: v })}>
            <SelectTrigger id="gradient" className="min-h-11">
              <SelectValue placeholder="Pick a gradient" />
            </SelectTrigger>
            <SelectContent>
              {Object.keys(GRADIENTS).map((g) => (
                <SelectItem key={g} value={g}>{g}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="font-size">Font size</Label>
          <Slider
            id="font-size"
            value={[settings.fontSize]}
            onValueChange={(v) => set({ fontSize: v[0] })}
            min={16}
            max={48}
            step={2}
            className="mt-6"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="align">Align</Label>
          <Select value={settings.align} onValueChange={(v) => set({ align: v })}>
            <SelectTrigger id="align" className="min-h-11">
              <SelectValue placeholder="Align" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="left">Left</SelectItem>
              <SelectItem value="center">Center</SelectItem>
              <SelectItem value="right">Right</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={download} className="min-h-11 flex-1" disabled={!quote.trim()}>
          Download PNG
        </Button>
        <Button onClick={copy} variant="outline" className="min-h-11 flex-1" disabled={!quote.trim()}>
          Copy Image
        </Button>
      </div>
      {quote.trim() && (
        <div className="rounded-md border bg-background p-3">
          <p className="mb-2 text-sm text-muted-foreground">Preview</p>
          <div className="flex justify-center">
            <img
              src={previewUrl || undefined}
              alt="Quote card preview"
              className="max-h-72 rounded-md shadow"
            />
          </div>
        </div>
      )}
    </div>
  )
}
