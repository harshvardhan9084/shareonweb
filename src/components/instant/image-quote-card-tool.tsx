'use client'

// Quote Card Maker — renders a quote over a gradient card image using the Canvas API.
// Everything runs on-device: no server, no uploads, just your browser's canvas.

import { useCallback, useState } from 'react'
import { Download, Copy, Image as ImageIcon } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const GRADIENTS = {
  sunset: ['#FF6B6B', '#FFD93D'],
  ocean: ['#4A90D9', '#50E3C2'],
  grape: ['#8E44AD', '#F1C40F'],
  custom: ['#6366F1', '#8B5CF6'],
} as const

export function ImageQuoteCardTool() {
  const [quote, setQuote] = useState('')
  const [gradientKey, setGradientKey] = useState<string>('sunset')
  const [customColors, setCustomColors] = useState({ from: '#6366F1', to: '#8B5CF6' })
  const [textColor, setTextColor] = useState('#FFFFFF')
  const [cardWidth, setCardWidth] = useState(1080)
  const [cardHeight, setCardHeight] = useState(1080)
  const [previewUrl, setPreviewUrl] = useState('')

  const settings = useToolSettings('sow-image-quote-card-settings-v1', {
    gradientKey: 'sunset',
    textColor: '#FFFFFF',
    cardWidth: 1080,
    cardHeight: 1080,
  })

  const renderCard = useCallback(() => {
    const trimmed = quote.trim()
    if (!trimmed) {
      toast.error('Write a quote first — it is the star of the card.')
      return
    }

    const canvas = document.createElement('canvas')
    const scale = 2
    canvas.width = cardWidth * scale
    canvas.height = cardHeight * scale
    const ctx = canvas.getContext('2d')
    if (!ctx) {
      toast.error('Your browser could not create the image. Try another browser.')
      return
    }

    const colors = gradientKey === 'custom' ? [customColors.from, customColors.to] : GRADIENTS[gradientKey as keyof typeof GRADIENTS]
    const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height)
    grad.addColorStop(0, colors[0])
    grad.addColorStop(1, colors[1])
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, canvas.width, canvas.height)

    const fontSize = Math.floor((canvas.width / 12) * 0.9)
    ctx.font = `700 ${fontSize}px Georgia, serif`
    ctx.fillStyle = textColor
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'

    const maxWidth = canvas.width * 0.8
    const words = trimmed.split(/\s+/)
    let line = ''
    const lines: string[] = []
    for (const word of words) {
      const test = line ? `${line} ${word}` : word
      if (ctx.measureText(test).width > maxWidth && line) {
        lines.push(line)
        line = word
      } else {
        line = test
      }
    }
    if (line) lines.push(line)

    const lineHeight = fontSize * 1.4
    const totalHeight = lines.length * lineHeight
    const availableHeight = canvas.height * 0.85
    const scaleFactor = totalHeight > availableHeight ? availableHeight / totalHeight : 1
    const adjustedFontSize = fontSize * scaleFactor
    ctx.font = `700 ${adjustedFontSize}px Georgia, serif`
    const adjustedLineHeight = adjustedFontSize * 1.4
    const adjustedTotalHeight = lines.length * adjustedLineHeight
    let y = (canvas.height - adjustedTotalHeight) / 2 + adjustedLineHeight / 2
    for (const l of lines) {
      ctx.fillText(l, canvas.width / 2, y)
      y += adjustedLineHeight
    }

    setPreviewUrl(canvas.toDataURL('image/png'))
  }, [quote, gradientKey, customColors, textColor, cardWidth, cardHeight])

  const downloadCard = useCallback(() => {
    if (!previewUrl) {
      toast.error('Generate the card first, then you can download it.')
      return
    }
    const link = document.createElement('a')
    link.href = previewUrl
    link.download = safeFilename('quote-card.png')
    link.click()
  }, [previewUrl])

  const copyCard = useCallback(async () => {
    if (!previewUrl) {
      toast.error('Generate the card first, then you can copy it.')
      return
    }
    try {
      const blob = await (await fetch(previewUrl)).blob()
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })])
      toast.success('Card copied to clipboard.')
    } catch {
      toast.error('Your browser blocked clipboard access for images.')
    }
  }, [previewUrl])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your quote never leaves this tab. The card is drawn by your browser's canvas." />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="quote">Your quote</Label>
            <Textarea
              id="quote"
              placeholder="The only way to do great work is to love what you do. — Steve Jobs"
              value={quote}
              onChange={(e) => setQuote(e.target.value)}
              className="min-h-28"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="gradient">Gradient</Label>
            <Select value={gradientKey} onValueChange={(v) => { setGradientKey(v); settings.gradientKey = v }}>
              <SelectTrigger id="gradient" className="min-h-11">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="sunset">Sunset</SelectItem>
                <SelectItem value="ocean">Ocean</SelectItem>
                <SelectItem value="grape">Grape</SelectItem>
                <SelectItem value="custom">Custom</SelectItem>
              </SelectContent>
            </Select>
          </div>
          {gradientKey === 'custom' && (
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label htmlFor="from-color">From</Label>
                <Input
                  id="from-color"
                  type="color"
                  value={customColors.from}
                  onChange={(e) => setCustomColors({ ...customColors, from: e.target.value })}
                  className="min-h-11 p-1"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="to-color">To</Label>
                <Input
                  id="to-color"
                  type="color"
                  value={customColors.to}
                  onChange={(e) => setCustomColors({ ...customColors, to: e.target.value })}
                  className="min-h-11 p-1"
                />
              </div>
            </div>
          )}
          <div className="space-y-2">
            <Label htmlFor="text-color">Text color</Label>
            <Input
              id="text-color"
              type="color"
              value={textColor}
              onChange={(e) => { setTextColor(e.target.value); settings.textColor = e.target.value }}
              className="min-h-11 p-1"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="card-width">Width (px)</Label>
              <Input
                id="card-width"
                type="number"
                min={320}
                max={2160}
                step={10}
                value={cardWidth}
                onChange={(e) => setCardWidth(Math.min(2160, Math.max(320, Number(e.target.value) || 1080)))}
                className="min-h-11"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="card-height">Height (px)</Label>
              <Input
                id="card-height"
                type="number"
                min={320}
                max={2160}
                step={10}
                value={cardHeight}
                onChange={(e) => setCardHeight(Math.min(2160, Math.max(320, Number(e.target.value) || 1080)))}
                className="min-h-11"
              />
            </div>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button onClick={renderCard} className="min-h-11 flex-1 sm:flex-none">Generate card</Button>
            <Button variant="outline" onClick={downloadCard} disabled={!previewUrl} className="min-h-11">
              <Download className="mr-2 h-4 w-4" /> Download
            </Button>
            <Button variant="outline" onClick={copyCard} disabled={!previewUrl} className="min-h-11">
              <Copy className="mr-2 h-4 w-4" /> Copy
            </Button>
          </div>
        </div>
        <div className="flex flex-col items-center justify-center rounded-xl border border-border bg-background p-4">
          {previewUrl ? (
            <img
              src={previewUrl}
              alt="Generated quote card preview"
              className="max-h-96 w-auto rounded-lg shadow-lg"
            />
          ) : (
            <div className="flex flex-col items-center gap-2 text-muted-foreground">
              <ImageIcon className="h-8 w-8" />
              <p className="text-sm">Your card preview will appear here.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
