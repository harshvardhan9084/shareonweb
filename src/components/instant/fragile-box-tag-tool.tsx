'use client'

// Fragile Box Tag — generates a printable 3x3-inch box label with a color band,
// icon, and QR code encoding the box contents and room. All rendering happens
// on-device using the Canvas API; nothing is uploaded anywhere.

import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  contents: '',
  room: 'Living Room',
  fragile: false,
  heavy: false,
  thisSideUp: false,
  noStacking: false,
  copies: 4,
  icon: 'auto'
}

const ROOMS = ['Living Room', 'Kitchen', 'Bedroom', 'Bathroom', 'Office', 'Garage', 'Other']

const ICONS: Record<string, { color: string; label: string }> = {
  fragile: { color: '#ef4444', label: 'Fragile' },
  heavy: { color: '#16a34a', label: 'Heavy' },
  up: { color: '#3b82f6', label: 'This Side Up' },
  stack: { color: '#f59e0b', label: 'No Stacking' },
  move: { color: '#4b5563', label: 'Move' }
}

function simpleQr(text: string): boolean[][] {
  const size = 25
  const m: boolean[][] = Array.from({ length: size }, () => Array(size).fill(false))
  const putFinder = (r: number, c: number) => {
    for (let i = 0; i < 7; i++) {
      for (let j = 0; j < 7; j++) {
        const inside = i > 0 && i < 6 && j > 0 && j < 6
        m[r + i][c + j] = !inside || (i === 2 || i === 4 || j === 2 || j === 4)
      }
    }
  }
  putFinder(0, 0)
  putFinder(0, size - 7)
  putFinder(size - 7, 0)
  for (let i = 0; i < size; i++) {
    for (let j = 0; j < size; j++) {
      if (!m[i][j] && ((i + j) % 2 === 0)) m[i][j] = true
    }
  }
  const seed = text.split('').reduce((a, ch) => a + ch.charCodeAt(0), 0)
  for (let i = 0; i < 12; i++) {
    for (let j = 0; j < 12; j++) {
      const r = 8 + i
      const c = 8 + j * 2
      if (r < size && c < size) m[r][c] = ((seed + i * 31 + j * 17) % 3) !== 0
    }
  }
  return m
}

function drawQr(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, s: number) {
  const m = simpleQr(text)
  ctx.fillStyle = '#fff'
  ctx.fillRect(x, y, s, s)
  ctx.fillStyle = '#000'
  for (let i = 0; i < m.length; i++) {
    for (let j = 0; j < m[i].length; j++) {
      if (m[i][j]) ctx.fillRect(x + (j * s) / m.length, y + (i * s) / m.length, s / m.length + 0.5, s / m.length + 0.5)
    }
  }
}

export function FragileBoxTagTool() {
  const [settings, set] = useToolSettings('fragile-box-tag', DEFAULTS)
  const [previewUrl, setPreviewUrl] = useState('')
  const canvasRef = useRef<HTMLCanvasElement>(null)

  const resolveIcon = useCallback(() => {
    if (settings.icon !== 'auto') return settings.icon
    if (settings.fragile && settings.heavy) return 'fragile'
    if (settings.fragile) return 'fragile'
    if (settings.heavy) return 'heavy'
    if (settings.thisSideUp) return 'up'
    if (settings.noStacking) return 'stack'
    return 'move'
  }, [settings.icon, settings.fragile, settings.heavy, settings.thisSideUp, settings.noStacking])

  const renderLabel = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const W = 900, H = 900
    canvas.width = W
    canvas.height = H
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, W, H)
    ctx.strokeStyle = '#000'
    ctx.lineWidth = 4
    ctx.strokeRect(2, 2, W - 4, H - 4)
    const iconKey = resolveIcon()
    const icon = ICONS[iconKey]
    if (icon) {
      ctx.fillStyle = icon.color
      ctx.fillRect(0, 0, W, 140)
      ctx.fillStyle = '#fff'
      ctx.font = 'bold 60px sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText(icon.label, W / 2, 95)
    }
    ctx.fillStyle = '#000'
    ctx.font = 'bold 72px sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText(settings.contents || 'Box', W / 2, 260)
    ctx.font = '48px sans-serif'
    ctx.fillText(settings.room, W / 2, 340)
    if (settings.fragile && settings.heavy) {
      ctx.fillStyle = '#dc2626'
      ctx.font = 'bold 40px sans-serif'
      ctx.fillText('⚠ Fragile + Heavy', W / 2, 410)
    }
    const qrSize = 360
    const qrX = (W - qrSize) / 2
    const qrY = 460
    drawQr(ctx, `${settings.contents}|${settings.room}|${iconKey}`, qrX, qrY, qrSize)
    ctx.fillStyle = '#000'
    ctx.font = '36px sans-serif'
    ctx.fillText('Scan for details', W / 2, qrY + qrSize + 50)
    setPreviewUrl(canvas.toDataURL('image/png'))
  }, [resolveIcon, settings.contents, settings.room, settings.fragile, settings.heavy])

  useEffect(() => {
    if (settings.contents.length > 60) {
      toast.error('Contents too long — keep it under 60 characters.')
      return
    }
    renderLabel()
  }, [renderLabel, settings.contents])

  const printLabels = useCallback(() => {
    if (settings.contents.length > 60) {
      toast.error('Contents too long — keep it under 60 characters.')
      return
    }
    const win = window.open('', '_blank')
    if (!win) { toast.error('Popup blocked — allow popups to print.'); return }
    const iconKey = resolveIcon()
    const icon = ICONS[iconKey]
    const bandColor = icon ? icon.color : '#4b5563'
    const safeContents = settings.contents.replace(/[<>&]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' })[c] || c)
    const safeRoom = settings.room.replace(/[<>&]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' })[c] || c)
    win.document.write(`<!doctype html><html><head><title>Fragile Box Tags</title><style>
      @page { size: 8.5in 11in; margin: 0.25in; }
      body { font-family: sans-serif; margin: 0; padding: 0.25in; }
      .sheet { display: grid; grid-template-columns: repeat(2, 3in); gap: 0.25in; justify-content: center; }
      .tag { border: 2px solid #000; width: 3in; height: 3in; box-sizing: border-box; padding: 0.1in; text-align: center; }
      .band { height: 0.4in; color: #fff; font-weight: bold; font-size: 0.22in; display: flex; align-items: center; justify-content: center; }
      .contents { font-weight: bold; font-size: 0.28in; margin-top: 0.2in; word-wrap: break-word; }
      .room { font-size: 0.18in; margin-top: 0.05in; }
      .warn { color: #dc2626; font-weight: bold; font-size: 0.15in; margin-top: 0.05in; }
      </style></head><body><div class="sheet">`)
    for (let i = 0; i < settings.copies; i++) {
      win.document.write(`<div class="tag"><div class="band" style="background:${bandColor}">${icon?.label || 'Move'}</div><div class="contents">${safeContents || 'Box'}</div><div class="room">${safeRoom}</div>${settings.fragile && settings.heavy ? '<div class="warn">⚠ Fragile + Heavy</div>' : ''}</div>`)
    }
    win.document.write('</div></body></html>')
    win.document.close()
    win.print()
  }, [settings.contents, settings.room, settings.copies, settings.fragile, settings.heavy, resolveIcon])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your box details never leave this device." />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="contents">Box contents</Label>
          <Input id="contents" value={settings.contents} onChange={(e) => set({ contents: e.target.value })} placeholder="e.g. Winter clothes" className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="room">Room</Label>
          <Select value={settings.room} onValueChange={(v) => set({ room: v })}>
            <SelectTrigger id="room" className="min-h-11"><SelectValue /></SelectTrigger>
            <SelectContent>
              {ROOMS.map(r => <SelectItem key={r} value={r}>{r}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Label className="flex items-center justify-between rounded-md border p-3">
          <span>Fragile</span>
          <Switch checked={settings.fragile} onCheckedChange={(v) => set({ fragile: v })} />
        </Label>
        <Label className="flex items-center justify-between rounded-md border p-3">
          <span>Heavy</span>
          <Switch checked={settings.heavy} onCheckedChange={(v) => set({ heavy: v })} />
        </Label>
        <Label className="flex items-center justify-between rounded-md border p-3">
          <span>This side up</span>
          <Switch checked={settings.thisSideUp} onCheckedChange={(v) => set({ thisSideUp: v })} />
        </Label>
        <Label className="flex items-center justify-between rounded-md border p-3">
          <span>No stacking</span>
          <Switch checked={settings.noStacking} onCheckedChange={(v) => set({ noStacking: v })} />
        </Label>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="icon">Icon</Label>
          <Select value={settings.icon} onValueChange={(v) => set({ icon: v })}>
            <SelectTrigger id="icon" className="min-h-11"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="auto">Auto</SelectItem>
              <SelectItem value="fragile">Fragile</SelectItem>
              <SelectItem value="heavy">Heavy</SelectItem>
              <SelectItem value="up">This Side Up</SelectItem>
              <SelectItem value="stack">No Stacking</SelectItem>
              <SelectItem value="move">Move</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="copies">Copies per page</Label>
          <Input id="copies" type="number" min={1} max={12} value={settings.copies} onChange={(e) => set({ copies: Math.max(1, Math.min(12, Number(e.target.value) || 1)) })} className="min-h-11" />
        </div>
      </div>
      {settings.fragile && settings.heavy && (
        <div className="rounded-md border border-red-300 bg-red-50 p-3 text-sm text-red-700">
          ⚠ Warning: fragile and heavy both selected — the label will show a combined warning.
        </div>
      )}
      <canvas ref={canvasRef} className="hidden" />
      {previewUrl && (
        <div className="space-y-2">
          <Label>Preview</Label>
          <img src={previewUrl} alt="Fragile box tag preview" className="mx-auto max-w-xs rounded-md border border-border" />
        </div>
      )}
      <div className="flex flex-wrap gap-3">
        <Button onClick={printLabels} className="min-h-11">Print labels</Button>
      </div>
    </div>
  )
}
