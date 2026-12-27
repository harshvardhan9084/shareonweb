'use client'

// Rubber Stamp Generator — paints a vintage ink stamp on a canvas using
// monospace text, a date, shape options, and irregular edge texture.
// All rendering happens in this tab with the Canvas API; nothing is uploaded.

import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { Switch } from '@/components/ui/switch'
import { downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  shape: 'circle',
  ink: '#8b1a1a',
  lineWeight: 3,
  rotation: 0,
  resolution: 512,
  dateText: 'JAN 15, 2026',
  showDate: true,
}

export function RubberStampGeneratorTool() {
  const [settings, set] = useToolSettings('rubber-stamp-generator', DEFAULTS)
  const [text, setText] = useState('APPROVED')
  const canvasRef = useRef<HTMLCanvasElement>(null)

  const drawStamp = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const size = 512
    canvas.width = size
    canvas.height = size
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    ctx.clearRect(0, 0, size, size)
    ctx.save()
    ctx.translate(size / 2, size / 2)
    ctx.rotate((settings.rotation * Math.PI) / 180)

    const radius = size * 0.38
    const lineW = settings.lineWeight * 2
    ctx.strokeStyle = settings.ink
    ctx.fillStyle = settings.ink
    ctx.lineWidth = lineW

    const drawPath = () => {
      ctx.beginPath()
      const points = 120
      for (let i = 0; i <= points; i++) {
        const angle = (i / points) * Math.PI * 2
        const wobble = Math.sin(angle * 13 + 7) * 2 + Math.cos(angle * 17 + 3) * 2
        const r = radius + wobble
        const x = Math.cos(angle) * r
        const y = Math.sin(angle) * r
        if (i === 0) ctx.moveTo(x, y)
        else ctx.lineTo(x, y)
      }
      ctx.closePath()
    }

    if (settings.shape === 'circle') {
      drawPath()
    } else if (settings.shape === 'square') {
      const half = radius * 0.85
      ctx.beginPath()
      for (let i = 0; i <= 4; i++) {
        const corner = i % 4
        const x = corner === 0 || corner === 3 ? -half : half
        const y = corner < 2 ? -half : half
        const wobble = Math.sin(i * 23 + 5) * 3 + Math.cos(i * 11 + 9) * 2
        ctx.lineTo(x + wobble, y + wobble)
      }
      ctx.closePath()
    } else {
      ctx.beginPath()
      for (let i = 0; i <= 6; i++) {
        const angle = (i / 6) * Math.PI * 2 - Math.PI / 2
        const r = radius * 0.95
        const wobble = Math.sin(angle * 19 + 4) * 3
        const x = Math.cos(angle) * (r + wobble)
        const y = Math.sin(angle) * (r + wobble)
        if (i === 0) ctx.moveTo(x, y)
        else ctx.lineTo(x, y)
      }
      ctx.closePath()
    }

    ctx.stroke()

    // Inner texture: random specks and rings for a worn look
    ctx.save()
    ctx.clip()
    for (let i = 0; i < 60; i++) {
      const x = (Math.random() - 0.5) * radius * 1.4
      const y = (Math.random() - 0.5) * radius * 1.4
      const r = Math.random() * 2 + 0.5
      ctx.globalAlpha = 0.15 + Math.random() * 0.2
      ctx.beginPath()
      ctx.arc(x, y, r, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.restore()

    const displayText = text.trim() || 'STAMP'
    const maxLen = settings.shape === 'circle' ? 12 : 10
    const truncated = displayText.length > maxLen ? displayText.slice(0, maxLen) + '…' : displayText

    const fontSize = settings.shape === 'circle' ? 34 : 28
    ctx.font = `bold ${fontSize}px monospace`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = settings.ink
    ctx.fillText(truncated, 0, -14)

    if (settings.showDate && settings.dateText.trim()) {
      const dateText = settings.dateText.trim()
      const maxDateLen = 14
      const truncatedDate = dateText.length > maxDateLen ? dateText.slice(0, maxDateLen) + '…' : dateText
      ctx.font = `16px monospace`
      ctx.fillText(truncatedDate, 0, 30)
    }

    ctx.restore()
  }, [settings, text])

  useEffect(() => {
    drawStamp()
  }, [drawStamp])

  const handleDownload = useCallback(() => {
    if (!text.trim()) {
      toast.error('Type some wording first.')
      return
    }
    const canvas = canvasRef.current
    if (!canvas) return
    const scale = settings.resolution / 512
    const exportCanvas = document.createElement('canvas')
    exportCanvas.width = settings.resolution
    exportCanvas.height = settings.resolution
    const ctx = exportCanvas.getContext('2d')
    if (!ctx) return
    ctx.scale(scale, scale)
    ctx.drawImage(canvas, 0, 0)
    exportCanvas.toBlob((blob) => {
      if (blob) {
        const safe = text.trim().replace(/[^a-z0-9]+/gi, '-').toLowerCase().slice(0, 30) || 'stamp'
        downloadBlob(blob, `${safe}-stamp.png`)
      }
    }, 'image/png')
  }, [text, settings.resolution])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything runs in this tab. No text or image ever leaves your device." />
      <div className="grid gap-6 md:grid-cols-2">
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="stamp-text">Stamp wording</Label>
            <Input
              id="stamp-text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="e.g. APPROVED"
              className="min-h-11"
            />
            {!text.trim() && (
              <p className="text-sm text-destructive">Wording is required to export.</p>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="stamp-date">Date text</Label>
            <Input
              id="stamp-date"
              value={settings.dateText}
              onChange={(e) => set({ dateText: e.target.value })}
              placeholder="JAN 15, 2026"
              className="min-h-11"
            />
          </div>
          <div className="flex items-center gap-2">
            <Switch
              id="show-date"
              checked={settings.showDate}
              onCheckedChange={(v) => set({ showDate: v })}
            />
            <Label htmlFor="show-date">Show date</Label>
          </div>
          <div className="space-y-2">
            <Label htmlFor="stamp-shape">Shape</Label>
            <Select
              value={settings.shape}
              onValueChange={(v) => set({ shape: v })}
            >
              <SelectTrigger id="stamp-shape" className="min-h-11">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="circle">Circle</SelectItem>
                <SelectItem value="square">Square</SelectItem>
                <SelectItem value="hexagon">Hexagon</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="stamp-ink">Ink color</Label>
            <Input
              id="stamp-ink"
              type="color"
              value={settings.ink}
              onChange={(e) => set({ ink: e.target.value })}
              className="h-11 w-full"
            />
          </div>
          <div className="space-y-2">
            <Label>Line weight — {settings.lineWeight}</Label>
            <Slider
              min={1}
              max={8}
              step={1}
              value={[settings.lineWeight]}
              onValueChange={([v]) => set({ lineWeight: v })}
            />
          </div>
          <div className="space-y-2">
            <Label>Rotation — {settings.rotation}°</Label>
            <Slider
              min={-45}
              max={45}
              step={1}
              value={[settings.rotation]}
              onValueChange={([v]) => set({ rotation: v })}
            />
          </div>
          <div className="space-y-2">
            <Label>Export resolution — {settings.resolution}px</Label>
            <Slider
              min={256}
              max={2048}
              step={128}
              value={[settings.resolution]}
              onValueChange={([v]) => set({ resolution: v })}
            />
          </div>
          <Button
            onClick={handleDownload}
            disabled={!text.trim()}
            className="min-h-11 w-full"
          >
            Download PNG
          </Button>
        </div>
        <div className="flex items-center justify-center rounded-lg border bg-background p-6">
          <canvas
            ref={canvasRef}
            className="max-w-full rounded-md"
            aria-label="Rubber stamp preview"
          />
        </div>
      </div>
    </div>
  )
}
