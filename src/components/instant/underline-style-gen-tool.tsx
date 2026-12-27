'use client'

// Fancy Underline Generator — hand-drawn and highlight underline styles.
// Pure client-side Canvas rendering; nothing ever leaves this device.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { copyWithFeedback, PrivacyStrip, DownloadAllButton } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  style: 'squiggle',
  thickness: 3,
  color: '#ef4444',
}

const STYLES = [
  { value: 'solid', label: 'Solid' },
  { value: 'double', label: 'Double' },
  { value: 'squiggle', label: 'Squiggle' },
  { value: 'wave', label: 'Wave' },
  { value: 'highlight', label: 'Highlight' },
  { value: 'marker', label: 'Marker' },
]

function drawUnderline(ctx: CanvasRenderingContext2D, width: number, height: number, style: string, color: string, thickness: number) {
  const y = height * 0.85
  ctx.strokeStyle = color
  ctx.fillStyle = color
  ctx.lineWidth = thickness
  ctx.lineCap = 'round'

  if (style === 'solid') {
    ctx.beginPath()
    ctx.moveTo(0, y)
    ctx.lineTo(width, y)
    ctx.stroke()
  } else if (style === 'double') {
    ctx.beginPath()
    ctx.moveTo(0, y - thickness)
    ctx.lineTo(width, y - thickness)
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(0, y + thickness)
    ctx.lineTo(width, y + thickness)
    ctx.stroke()
  } else if (style === 'squiggle') {
    ctx.beginPath()
    ctx.moveTo(0, y)
    const seg = 8
    for (let x = 0; x < width; x += seg) {
      ctx.quadraticCurveTo(x + seg / 2, y - thickness * 2, x + seg, y)
    }
    ctx.stroke()
  } else if (style === 'wave') {
    ctx.beginPath()
    ctx.moveTo(0, y)
    const freq = width / 12
    for (let x = 0; x <= width; x += 2) {
      ctx.lineTo(x, y + Math.sin(x / freq) * thickness * 1.5)
    }
    ctx.stroke()
  } else if (style === 'highlight') {
    ctx.globalAlpha = 0.4
    ctx.fillRect(0, y - thickness * 2, width, thickness * 4)
    ctx.globalAlpha = 1
    ctx.fillRect(0, y - thickness, width, thickness * 2)
  } else if (style === 'marker') {
    ctx.globalAlpha = 0.25
    ctx.fillRect(0, y - thickness * 3, width, thickness * 6)
    ctx.globalAlpha = 1
    ctx.beginPath()
    ctx.moveTo(0, y)
    ctx.lineTo(width, y)
    ctx.stroke()
  }
}

function styleToCss(style: string, thickness: number, color: string) {
  switch (style) {
    case 'solid':
      return `text-decoration: underline; text-decoration-thickness: ${thickness}px; text-decoration-color: ${color};`
    case 'double':
      return `text-decoration: underline double; text-decoration-thickness: ${thickness}px; text-decoration-color: ${color};`
    case 'squiggle':
      return `text-decoration: underline wavy; text-decoration-thickness: ${thickness}px; text-decoration-color: ${color};`
    case 'wave':
      return `text-decoration: underline wavy; text-decoration-thickness: ${thickness}px; text-decoration-color: ${color}; text-underline-offset: ${thickness * 2}px;`
    case 'highlight':
      return `background: linear-gradient(transparent 60%, ${color} 60%);`
    case 'marker':
      return `background: linear-gradient(transparent 55%, ${color} 55%);`
    default:
      return ''
  }
}

export function UnderlineStyleGenTool() {
  const [text, setText] = useState('Your text here')
  const [settings, set] = useToolSettings('underline-style-gen', DEFAULTS)
  const [previewUrl, setPreviewUrl] = useState('')

  const renderPreview = useCallback(() => {
    const trimmed = text.trim()
    if (!trimmed) {
      toast.error('Type some text first to see a preview.')
      return
    }
    const canvas = document.createElement('canvas')
    canvas.width = 600
    canvas.height = 120
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    ctx.font = '28px sans-serif'
    ctx.fillStyle = '#09090b'
    ctx.textBaseline = 'middle'
    ctx.fillText(trimmed, 12, 60)
    const metrics = ctx.measureText(trimmed)
    const startX = 12
    const endX = startX + metrics.width
    ctx.save()
    ctx.beginPath()
    ctx.rect(startX - 4, 70, endX - startX + 8, 40)
    ctx.clip()
    drawUnderline(ctx, endX - startX + 8, 40, settings.style, settings.color, settings.thickness)
    ctx.restore()
    setPreviewUrl(canvas.toDataURL('image/png'))
  }, [text, settings])

  const downloadSvg = useCallback(() => {
    const width = 600
    const height = 100
    const y = 70
    const color = settings.color
    const t = settings.thickness
    let inner = ''
    if (settings.style === 'solid') {
      inner = `<line x1="0" y1="${y}" x2="${width}" y2="${y}" stroke="${color}" stroke-width="${t}" stroke-linecap="round"/>`
    } else if (settings.style === 'double') {
      inner = `<line x1="0" y1="${y - t}" x2="${width}" y2="${y - t}" stroke="${color}" stroke-width="${t}" stroke-linecap="round"/><line x1="0" y1="${y + t}" x2="${width}" y2="${y + t}" stroke="${color}" stroke-width="${t}" stroke-linecap="round"/>`
    } else if (settings.style === 'squiggle') {
      let path = `M 0 ${y}`
      const seg = 8
      for (let x = 0; x < width; x += seg) {
        path += ` Q ${x + seg / 2} ${y - t * 2} ${x + seg} ${y}`
      }
      inner = `<path d="${path}" fill="none" stroke="${color}" stroke-width="${t}" stroke-linecap="round"/>`
    } else if (settings.style === 'wave') {
      let path = `M 0 ${y}`
      const freq = width / 12
      for (let x = 0; x <= width; x += 2) {
        path += ` L ${x} ${y + Math.sin(x / freq) * t * 1.5}`
      }
      inner = `<path d="${path}" fill="none" stroke="${color}" stroke-width="${t}" stroke-linecap="round"/>`
    } else if (settings.style === 'highlight') {
      inner = `<rect x="0" y="${y - t * 2}" width="${width}" height="${t * 4}" fill="${color}" opacity="0.4"/><rect x="0" y="${y - t}" width="${width}" height="${t * 2}" fill="${color}"/>`
    } else if (settings.style === 'marker') {
      inner = `<rect x="0" y="${y - t * 3}" width="${width}" height="${t * 6}" fill="${color}" opacity="0.25"/><line x1="0" y1="${y}" x2="${width}" y2="${y}" stroke="${color}" stroke-width="${t}" stroke-linecap="round"/>`
    }
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${inner}</svg>`
    const blob = new Blob([svg], { type: 'image/svg+xml' })
    return blob
  }, [settings])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Your text and styles are rendered on this device with the Canvas API — nothing is sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="underline-text">Your text</Label>
        <Input
          id="underline-text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          className="min-h-11"
          placeholder="Type something to preview"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="underline-style">Style</Label>
          <Select value={settings.style} onValueChange={(v) => set({ style: v })}>
            <SelectTrigger id="underline-style" className="min-h-11 w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {STYLES.map((s) => (
                <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="underline-color">Color</Label>
          <Input
            id="underline-color"
            type="color"
            value={settings.color}
            onChange={(e) => set({ color: e.target.value })}
            className="min-h-11 w-full"
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="underline-thickness">Thickness: {settings.thickness}px</Label>
        <Slider
          id="underline-thickness"
          min={1}
          max={8}
          step={1}
          value={[settings.thickness]}
          onValueChange={(v) => set({ thickness: v[0] })}
          className="py-4"
        />
      </div>

      <Button onClick={renderPreview} className="min-h-11 w-full sm:w-auto">
        Preview
      </Button>

      {previewUrl && (
        <div className="space-y-3 rounded-lg border bg-background p-4">
          <p className="text-sm font-medium text-muted-foreground">Live preview</p>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={previewUrl} alt="Underline style preview" className="w-full rounded-md border" />
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              className="min-h-11"
              onClick={() => copyWithFeedback(styleToCss(settings.style, settings.thickness, settings.color))}
            >
              Copy CSS
            </Button>
            <DownloadAllButton
              files={[{ name: 'underline.svg', blob: downloadSvg() }]}
              archiveName="underline-style.svg"
            />
          </div>
        </div>
      )}
    </div>
  )
}
