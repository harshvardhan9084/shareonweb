'use client'

// Bookmark Design Studio — creates a printable bookmark PNG entirely in the browser.
// Uses Canvas API; nothing leaves the device.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { DownloadAllButton, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { safeFilename } from '@/lib/download'

const DEFAULTS = {
  width: 2,
  height: 6,
  bgType: 'gradient',
  bgStart: '#f59e0b',
  bgEnd: '#ef4444',
  quote: '',
  fontFamily: 'Georgia',
  textColor: '#ffffff',
  borderThickness: 4,
  pattern: 'none',
}

const FONTS = ['Georgia', 'Arial', 'Courier New', 'Times New Roman', 'Verdana']
const PATTERNS = ['none', 'dots', 'stripes']

export function BookmarkDesignStudioTool() {
  const [settings, set] = useToolSettings('bookmark-design-studio', DEFAULTS)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [blob, setBlob] = useState<Blob | null>(null)
  const [fileName, setFileName] = useState('bookmark.png')

  const renderBookmark = useCallback(() => {
    const widthPx = settings.width * 300
    const heightPx = settings.height * 300
    const canvas = document.createElement('canvas')
    canvas.width = widthPx
    canvas.height = heightPx
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    // Background
    if (settings.bgType === 'gradient') {
      const grad = ctx.createLinearGradient(0, 0, widthPx, heightPx)
      grad.addColorStop(0, settings.bgStart)
      grad.addColorStop(1, settings.bgEnd)
      ctx.fillStyle = grad
    } else {
      ctx.fillStyle = settings.bgStart
    }
    ctx.fillRect(0, 0, widthPx, heightPx)

    // Pattern overlay
    if (settings.pattern === 'dots') {
      ctx.fillStyle = 'rgba(255,255,255,0.15)'
      const r = 6
      for (let y = 0; y < heightPx; y += 40) {
        for (let x = 0; x < widthPx; x += 40) {
          ctx.beginPath()
          ctx.arc(x, y, r, 0, Math.PI * 2)
          ctx.fill()
        }
      }
    } else if (settings.pattern === 'stripes') {
      ctx.fillStyle = 'rgba(255,255,255,0.1)'
      for (let y = 0; y < heightPx; y += 20) {
        ctx.fillRect(0, y, widthPx, 4)
      }
    }

    // Border
    if (settings.borderThickness > 0) {
      ctx.strokeStyle = settings.textColor
      ctx.lineWidth = settings.borderThickness * 4
      ctx.strokeRect(settings.borderThickness * 2, settings.borderThickness * 2, widthPx - settings.borderThickness * 4, heightPx - settings.borderThickness * 4)
    }

    // Quote
    if (settings.quote.trim()) {
      ctx.fillStyle = settings.textColor
      ctx.font = `bold 24px ${settings.fontFamily}`
      const maxWidth = widthPx - 80
      const lines = wrapText(ctx, settings.quote, maxWidth)
      const lineHeight = 40
      const totalHeight = lines.length * lineHeight
      const startY = (heightPx - totalHeight) / 2 + lineHeight / 2
      lines.forEach((line, i) => {
        const textWidth = ctx.measureText(line).width
        ctx.fillText(line, (widthPx - textWidth) / 2, startY + i * lineHeight)
      })
    }

    canvas.toBlob((b) => {
      if (!b) return
      setBlob(b)
      setPreviewUrl(URL.createObjectURL(b))
      setFileName(safeFilename(`bookmark-${settings.width}x${settings.height}.png`, 'bookmark.png'))
    }, 'image/png')
  }, [settings])

  const wrapText = (ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] => {
    const words = text.split(' ')
    const lines: string[] = []
    let line = ''
    for (const word of words) {
      const testLine = line ? line + ' ' + word : word
      if (ctx.measureText(testLine).width > maxWidth && line) {
        lines.push(line)
        line = word
      } else {
        line = testLine
      }
    }
    if (line) lines.push(line)
    return lines
  }

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Your text and design are processed locally in this tab. Nothing is uploaded." />

      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-2">
            <div>
              <Label htmlFor="width">Width (in)</Label>
              <Input id="width" type="number" min={1} max={6} step={0.5} value={settings.width} onChange={(e) => set({ width: parseFloat(e.target.value) || 2 })} className="min-h-11" />
            </div>
            <div>
              <Label htmlFor="height">Height (in)</Label>
              <Input id="height" type="number" min={2} max={12} step={0.5} value={settings.height} onChange={(e) => set({ height: parseFloat(e.target.value) || 6 })} className="min-h-11" />
            </div>
          </div>

          <div className="space-y-2">
            <Label>Background</Label>
            <div className="flex gap-2">
              <Button variant={settings.bgType === 'solid' ? 'default' : 'outline'} onClick={() => set({ bgType: 'solid' })} className="min-h-11">Solid</Button>
              <Button variant={settings.bgType === 'gradient' ? 'default' : 'outline'} onClick={() => set({ bgType: 'gradient' })} className="min-h-11">Gradient</Button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <Label htmlFor="bgStart">Start</Label>
                <Input id="bgStart" type="color" value={settings.bgStart} onChange={(e) => set({ bgStart: e.target.value })} className="h-11 w-full" />
              </div>
              {settings.bgType === 'gradient' && (
                <div>
                  <Label htmlFor="bgEnd">End</Label>
                  <Input id="bgEnd" type="color" value={settings.bgEnd} onChange={(e) => set({ bgEnd: e.target.value })} className="h-11 w-full" />
                </div>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="quote">Quote</Label>
            <textarea id="quote" value={settings.quote} onChange={(e) => set({ quote: e.target.value })} rows={3} className="min-h-11 w-full rounded-md border bg-background p-3 text-sm" placeholder="Your favorite reading quote…" />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <Label htmlFor="font">Font</Label>
              <Select value={settings.fontFamily} onValueChange={(v) => set({ fontFamily: v })}>
                <SelectTrigger id="font" className="min-h-11">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {FONTS.map((f) => (
                    <SelectItem key={f} value={f}>{f}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="textColor">Text color</Label>
              <Input id="textColor" type="color" value={settings.textColor} onChange={(e) => set({ textColor: e.target.value })} className="h-11 w-full" />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="border">Border thickness</Label>
            <Slider id="border" min={0} max={10} step={1} value={[settings.borderThickness]} onValueChange={(v) => set({ borderThickness: v[0] })} className="min-h-11" />
          </div>

          <div className="space-y-2">
            <Label>Pattern</Label>
            <div className="flex gap-2">
              {PATTERNS.map((p) => (
                <Button key={p} variant={settings.pattern === p ? 'default' : 'outline'} onClick={() => set({ pattern: p })} className="min-h-11 capitalize">{p}</Button>
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <Button onClick={renderBookmark} className="min-h-11 w-full">Generate bookmark</Button>
          {previewUrl && (
            <div className="space-y-4">
              <div className="flex justify-center rounded-lg border bg-muted p-4">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={previewUrl} alt="Bookmark preview" className="max-h-96 rounded shadow-lg" />
              </div>
              <div className="flex gap-2">
                {blob && (
                  <DownloadAllButton
                    files={[{ name: fileName, blob }]}
                    archiveName="bookmark.zip"
                  />
                )}
                <Button variant="outline" className="min-h-11 flex-1" onClick={() => window.print()}>
                  Print
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
