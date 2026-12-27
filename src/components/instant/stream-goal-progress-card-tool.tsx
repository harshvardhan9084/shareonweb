'use client'

// Stream Goal Progress Card — builds a shareable progress card image for stream
// goals (subscribers, donations, etc.) using the Canvas API. Everything stays on
// this device; no data ever leaves the tab.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { downloadBlob } from '@/lib/download'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { format: 'png', color: '#22c55e' }

const FORMATS = ['png', 'webp'] as const

export function StreamGoalProgressCardTool() {
  const [current, setCurrent] = useState('')
  const [target, setTarget] = useState('')
  const [label, setLabel] = useState('')
  const [settings, set] = useToolSettings('stream-goal-progress-card', DEFAULTS)

  const isValidNumber = (v: string) => v.trim() !== '' && !Number.isNaN(Number(v)) && Number(v) >= 0

  const buildCard = useCallback(() => {
    if (!isValidNumber(current) || !isValidNumber(target)) {
      toast.error('Enter valid non-negative numbers for current and target.')
      return null
    }
    const cur = Number(current)
    const tgt = Number(target)
    if (tgt === 0) {
      toast.error('Target must be greater than zero.')
      return null
    }
    const pct = Math.min(100, Math.round((cur / tgt) * 100))
    const complete = cur >= tgt
    const labelText = label.trim() || 'Goal'

    const canvas = document.createElement('canvas')
    canvas.width = 800
    canvas.height = 400
    const ctx = canvas.getContext('2d')
    if (!ctx) return null

    // Background
    const bg = ctx.createLinearGradient(0, 0, 800, 400)
    bg.addColorStop(0, '#0f172a')
    bg.addColorStop(1, '#1e293b')
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, 800, 400)

    // Label
    ctx.fillStyle = '#e2e8f0'
    ctx.font = 'bold 48px system-ui, sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText(labelText, 400, 90)

    // Progress bar
    const barX = 100
    const barY = 180
    const barW = 600
    const barH = 40
    ctx.fillStyle = '#334155'
    ctx.beginPath()
    ctx.roundRect(barX, barY, barW, barH, 20)
    ctx.fill()

    ctx.fillStyle = settings.color
    ctx.beginPath()
    ctx.roundRect(barX, barY, Math.max(0, (pct / 100) * barW), barH, 20)
    ctx.fill()

    // Percentage text
    ctx.fillStyle = '#f1f5f9'
    ctx.font = 'bold 36px system-ui, sans-serif'
    ctx.fillText(`${pct}%`, 400, 290)

    // Amounts
    ctx.font = '28px system-ui, sans-serif'
    ctx.fillStyle = '#94a3b8'
    ctx.fillText(`${cur} / ${tgt}`, 400, 340)

    // Goal Complete badge
    if (complete) {
      ctx.fillStyle = settings.color
      ctx.beginPath()
      ctx.roundRect(300, 60, 200, 50, 25)
      ctx.fill()
      ctx.fillStyle = '#0f172a'
      ctx.font = 'bold 24px system-ui, sans-serif'
      ctx.fillText('Goal Complete!', 400, 93)
    }

    return canvas
  }, [current, target, label, settings.color])

  const handleDownload = useCallback(() => {
    const canvas = buildCard()
    if (!canvas) return
    const mime = settings.format === 'webp' ? 'image/webp' : 'image/png'
    const ext = settings.format === 'webp' ? 'webp' : 'png'
    canvas.toBlob((blob) => {
      if (!blob) {
        toast.error('Could not create the image.')
        return
      }
      downloadBlob(blob, `stream-goal-progress.${ext}`)
    }, mime)
  }, [buildCard, settings.format])

  const handleCopy = useCallback(() => {
    const canvas = buildCard()
    if (!canvas) return
    canvas.toBlob(async (blob) => {
      if (!blob) {
        toast.error('Could not create the image.')
        return
      }
      const ok = await copyWithFeedback(URL.createObjectURL(blob))
      if (!ok) toast.error('Copy failed.')
    }, 'image/png')
  }, [buildCard])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything runs in this tab. Your numbers never leave your device." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="current">Current amount</Label>
          <Input
            id="current"
            type="number"
            min="0"
            placeholder="0"
            value={current}
            onChange={(e) => setCurrent(e.target.value)}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="target">Target amount</Label>
          <Input
            id="target"
            type="number"
            min="1"
            placeholder="100"
            value={target}
            onChange={(e) => setTarget(e.target.value)}
            className="min-h-11"
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="label">Goal label</Label>
        <Input
          id="label"
            type="text"
            placeholder="Subscribers"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            className="min-h-11"
          />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="color">Accent color</Label>
          <Input
            id="color"
            type="color"
            value={settings.color}
            onChange={(e) => set({ color: e.target.value })}
            className="min-h-11 h-11 w-full cursor-pointer"
          />
        </div>
        <div className="space-y-2">
          <Label>Format</Label>
          <Select value={settings.format} onValueChange={(v) => set({ format: v })}>
            <SelectTrigger id="format" className="min-h-11 w-full">
              <SelectValue placeholder="Format" />
            </SelectTrigger>
            <SelectContent>
              {FORMATS.map((f) => (
                <SelectItem key={f} value={f}>
                  {f.toUpperCase()}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        <Button onClick={handleDownload} className="min-h-11">
          Download {settings.format.toUpperCase()}
        </Button>
        <Button variant="outline" onClick={handleCopy} className="min-h-11">
          Copy PNG
        </Button>
      </div>

      <div className="rounded-xl border bg-background p-4">
        <p className="mb-3 text-sm font-medium text-muted-foreground">Preview</p>
        <div className="flex justify-center">
          <canvas
            ref={(el) => {
              if (!el) return
              const canvas = buildCard()
              if (canvas) {
                const ctx = el.getContext('2d')
                if (ctx) {
                  el.width = 800
                  el.height = 400
                  ctx.drawImage(canvas, 0, 0)
                }
              }
            }}
            className="max-w-full rounded-lg border"
            aria-label="Progress card preview"
          />
        </div>
      </div>
    </div>
  )
}
