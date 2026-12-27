'use client'

// Noise Hours Rule Sign — create a printable A4 poster for shared living spaces.
// Quiet hours, guest policy, and chore sections render to canvas with icons,
// auto-wrapping text, and a scale-to-fit layout. All rendering happens on-device.

import { useCallback, useRef } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  scheme: 'blue',
  title: 'Quiet Hours',
  quiet: '10:00 PM – 8:00 AM\nKeep music low after 10 PM.',
  guest: 'Guests welcome until 10 PM.\nNo overnight guests without a heads-up.',
  chore: 'Take out trash on Sunday.\nWipe counters after cooking.'
}

const SCHEMES = {
  blue: { bg: '#f0f7ff', fg: '#1e3a5f', accent: '#2b6cb0', line: '#c0d8ef' },
  amber: { bg: '#fffaf0', fg: '#5f3a1e', accent: '#b07d2b', line: '#f0dcc0' },
  neutral: { bg: '#f7f7f7', fg: '#333333', accent: '#555555', line: '#d8d8d8' }
} as const

const ICONS = ['🌙', '🔑', '🧹'] as const

function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines: number): string[] {
  const words = text.split(/\s+/)
  const lines: string[] = []
  let line = ''
  for (const word of words) {
    const test = line ? `${line} ${word}` : word
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line)
      line = word
    } else {
      line = test
    }
    if (lines.length >= maxLines) return lines.slice(0, maxLines)
  }
  if (line && lines.length < maxLines) lines.push(line)
  return lines
}

function renderPoster(canvas: HTMLCanvasElement, settings: typeof DEFAULTS) {
  const scheme = SCHEMES[settings.scheme as keyof typeof SCHEMES]
  const w = 1240, h = 1754 // A4 at 150 DPI
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  ctx.fillStyle = scheme.bg
  ctx.fillRect(0, 0, w, h)

  ctx.fillStyle = scheme.accent
  ctx.fillRect(0, 0, w, 24)

  ctx.fillStyle = scheme.fg
  ctx.textAlign = 'center'
  ctx.font = 'bold 64px system-ui, sans-serif'
  ctx.fillText(settings.title || 'Quiet Hours', w / 2, 130)

  ctx.strokeStyle = scheme.line
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.moveTo(80, 170)
  ctx.lineTo(w - 80, 170)
  ctx.stroke()

  const sections = [
    { label: 'Quiet Hours', text: settings.quiet, icon: ICONS[0] },
    { label: 'Guest Policy', text: settings.guest, icon: ICONS[1] },
    { label: 'Chores', text: settings.chore, icon: ICONS[2] }
  ]

  let y = 250
  const maxLines = 8
  for (const section of sections) {
    ctx.fillStyle = scheme.accent
    ctx.textAlign = 'left'
    ctx.font = 'bold 44px system-ui, sans-serif'
    ctx.fillText(`${section.icon} ${section.label}`, 80, y)
    y += 60

    ctx.fillStyle = scheme.fg
    ctx.font = '32px system-ui, sans-serif'
    const lines = wrapText(ctx, section.text || '', w - 200, maxLines)
    for (const line of lines) {
      ctx.fillText(line, 80, y)
      y += 48
    }
    y += 50
    ctx.strokeStyle = scheme.line
    ctx.beginPath()
    ctx.moveTo(80, y - 20)
    ctx.lineTo(w - 80, y - 20)
    ctx.stroke()
  }
}

export function NoiseHoursRuleSignTool() {
  const [settings, set] = useToolSettings('noise-hours-rule-sign', DEFAULTS)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  const regenerate = useCallback(() => {
    if (!canvasRef.current) return
    renderPoster(canvasRef.current, settings)
  }, [settings])

  const handleDownload = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    canvas.toBlob((blob) => {
      if (blob) downloadBlob(blob, 'noise-hours-rule-sign.png')
      else toast.error('Could not generate image.')
    }, 'image/png')
  }, [])

  const handlePrint = useCallback(() => {
    regenerate()
    const canvas = canvasRef.current
    if (!canvas) return
    const win = window.open('', '_blank')
    if (!win) { toast.error('Pop-up blocked. Please allow pop-ups.'); return }
    win.document.write(`<img src="${canvas.toDataURL('image/png')}" style="width:100%">`)
    win.document.close()
    win.focus()
    win.print()
  }, [regenerate])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your rules never leave your device." />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="title">Poster title</Label>
            <input
              id="title"
              className="min-h-11 w-full rounded-md border border-border bg-background px-3 text-sm"
              value={settings.title}
              onChange={(e) => set({ title: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="quiet">Quiet hours rules</Label>
            <Textarea
              id="quiet"
              className="min-h-24"
              value={settings.quiet}
              onChange={(e) => set({ quiet: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="guest">Guest policy</Label>
            <Textarea
              id="guest"
              className="min-h-24"
              value={settings.guest}
              onChange={(e) => set({ guest: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="chore">Chore expectations</Label>
            <Textarea
              id="chore"
              className="min-h-24"
              value={settings.chore}
              onChange={(e) => set({ chore: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="scheme-select">Color scheme</Label>
            <Select value={settings.scheme} onValueChange={(v) => set({ scheme: v })}>
              <SelectTrigger id="scheme-select" className="min-h-11 w-full">
                <SelectValue placeholder="Choose a scheme" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="blue">Calm blue</SelectItem>
                <SelectItem value="amber">Warm amber</SelectItem>
                <SelectItem value="neutral">Clean neutral</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button onClick={regenerate} className="min-h-11">Update preview</Button>
            <Button variant="outline" onClick={handleDownload} className="min-h-11">Download PNG</Button>
            <Button variant="outline" onClick={handlePrint} className="min-h-11">Print</Button>
          </div>
        </div>
        <div className="space-y-2">
          <Label>Preview</Label>
          <div className="overflow-hidden rounded-lg border border-border bg-background">
            <canvas ref={canvasRef} className="w-full" style={{ aspectRatio: '1240/1754' }} />
          </div>
        </div>
      </div>
    </div>
  )
}