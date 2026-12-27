'use client'

// Game Night Budgeter — plans the full budget for a hosted board game night.
// Runs 100% on-device: all math and chart drawing use plain browser APIs.

import { useCallback, useMemo } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip, downloadBlob } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  guests: '8',
  foodPerGuest: '15',
  prizePool: '0',
  venueCost: '0',
  split: 'split',
}

function drawPie(canvas: HTMLCanvasElement, data: { label: string; value: number; color: string }[]) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const dpr = window.devicePixelRatio || 1
  const w = canvas.clientWidth
  const h = canvas.clientHeight
  canvas.width = w * dpr
  canvas.height = h * dpr
  ctx.scale(dpr, dpr)
  ctx.clearRect(0, 0, w, h)
  const total = data.reduce((s, d) => s + d.value, 0)
  if (total <= 0) return
  const cx = w / 2
  const cy = h / 2
  const r = Math.min(w, h) / 2 - 8
  let angle = -Math.PI / 2
  data.forEach((d) => {
    const slice = (d.value / total) * Math.PI * 2
    ctx.beginPath()
    ctx.moveTo(cx, cy)
    ctx.arc(cx, cy, r, angle, angle + slice)
    ctx.closePath()
    ctx.fillStyle = d.color
    ctx.fill()
    angle += slice
  })
}

export function BoardGameEventBudgeterTool() {
  const [settings, set] = useToolSettings('board-game-event-budgeter', DEFAULTS)

  const numGuests = parseInt(settings.guests, 10)
  const foodPerGuest = parseFloat(settings.foodPerGuest)
  const prizePool = parseFloat(settings.prizePool)
  const venueCost = parseFloat(settings.venueCost)

  const zeroGuests = settings.guests.trim() === '' || Number.isNaN(numGuests) || numGuests <= 0
  const effectiveGuests = zeroGuests ? 4 : numGuests

  const foodTotal = (Number.isNaN(foodPerGuest) ? 0 : foodPerGuest) * effectiveGuests
  const prize = Number.isNaN(prizePool) ? 0 : prizePool
  const venue = Number.isNaN(venueCost) ? 0 : venueCost
  const total = foodTotal + prize + venue
  const perAttendee = total / effectiveGuests
  const contribution = settings.split === 'split' ? perAttendee : total

  const categories = useMemo(
    () => [
      { label: 'Food & drinks', value: foodTotal, color: '#f59e0b' },
      { label: 'Prize pool', value: prize, color: '#8b5cf6' },
      { label: 'Venue', value: venue, color: '#10b981' },
    ],
    [foodTotal, prize, venue]
  )

  const canvasRef = useCallback((node: HTMLCanvasElement | null) => {
    if (node) drawPie(node, categories)
  }, [categories])

  const run = useCallback(() => {
    if (settings.guests.trim() !== '' && (Number.isNaN(numGuests) || numGuests <= 0)) {
      toast.error('Guests must be a positive number.')
      return
    }
    const values = [settings.guests, settings.foodPerGuest, settings.prizePool, settings.venueCost]
    if (values.some((v) => v.trim() !== '' && Number.isNaN(parseFloat(v)))) {
      toast.error('Enter valid numbers for all fields.')
      return
    }
    if (zeroGuests) {
      toast('Guests was 0 — using 4 as a default.', { description: 'You can change it anytime.' })
    }
  }, [settings, zeroGuests, numGuests])

  const download = useCallback(() => {
    if (total <= 0) {
      toast.error('Nothing to download yet — fill in your costs first.')
      return
    }
    const lines = [
      'Game Night Budget',
      '----------------',
      `Guests: ${effectiveGuests}`,
      `Food & drinks: $${foodTotal.toFixed(2)}`,
      `Prize pool: $${prize.toFixed(2)}`,
      `Venue: $${venue.toFixed(2)}`,
      `Total: $${total.toFixed(2)}`,
      `Per attendee: $${perAttendee.toFixed(2)}`,
      `Suggested contribution per person: $${contribution.toFixed(2)}`,
    ]
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, 'game-night-budget.txt')
  }, [total, effectiveGuests, foodTotal, prize, venue, perAttendee, contribution])

  const summaryText = `Game Night Budget — Guests: ${effectiveGuests}, Total: $${total.toFixed(2)}, Per attendee: $${perAttendee.toFixed(2)}, Suggested contribution: $${contribution.toFixed(2)}`

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything runs in this tab. No data leaves your device." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="guests">Number of guests</Label>
          <Input
            id="guests"
            type="number"
            min="1"
            placeholder="8"
            value={settings.guests}
            onChange={(e) => set({ guests: e.target.value })}
            className="min-h-11"
          />
          {zeroGuests && (
            <p className="text-xs text-muted-foreground">Zero guests — using 4 as default.</p>
          )}
        </div>
        <div className="space-y-2">
          <Label htmlFor="foodPerGuest">Cost per guest (food &amp; drinks)</Label>
          <Input
            id="foodPerGuest"
            type="number"
            min="0"
            step="0.01"
            placeholder="15"
            value={settings.foodPerGuest}
            onChange={(e) => set({ foodPerGuest: e.target.value })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="prizePool">Prize pool (optional)</Label>
          <Input
            id="prizePool"
            type="number"
            min="0"
            step="0.01"
            placeholder="0"
            value={settings.prizePool}
            onChange={(e) => set({ prizePool: e.target.value })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="venueCost">Venue cost (optional)</Label>
          <Input
            id="venueCost"
            type="number"
            min="0"
            step="0.01"
            placeholder="0"
            value={settings.venueCost}
            onChange={(e) => set({ venueCost: e.target.value })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="split">Split method</Label>
          <Select value={settings.split} onValueChange={(v) => set({ split: v })}>
            <SelectTrigger id="split" className="min-h-11 w-full">
              <SelectValue placeholder="How to split" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="split">Split evenly per person</SelectItem>
              <SelectItem value="total">One host pays all</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={run} className="min-h-11">Calculate</Button>
        <TwoStepClear
          question="Clear all budget fields?"
          onErase={() => set({ guests: DEFAULTS.guests, foodPerGuest: DEFAULTS.foodPerGuest, prizePool: DEFAULTS.prizePool, venueCost: DEFAULTS.venueCost, split: DEFAULTS.split })}
        />
        <Button variant="outline" className="min-h-11" onClick={download}>Download</Button>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-lg border bg-background p-4 space-y-3">
          <h3 className="text-sm font-medium">Budget summary</h3>
          <div className="grid grid-cols-2 gap-2 text-sm">
            <span className="text-muted-foreground">Total cost</span>
            <span className="font-semibold text-right">${total.toFixed(2)}</span>
            <span className="text-muted-foreground">Per attendee</span>
            <span className="font-semibold text-right">${perAttendee.toFixed(2)}</span>
            <span className="text-muted-foreground">Suggested contribution</span>
            <span className="font-semibold text-right">${contribution.toFixed(2)}</span>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="outline" className="min-h-11" onClick={() => copyWithFeedback(summaryText)}>Copy summary</Button>
          </div>
        </div>
        <div className="rounded-lg border bg-background p-4 space-y-3">
          <h3 className="text-sm font-medium">Expense breakdown</h3>
          <canvas ref={canvasRef} className="h-40 w-full" aria-label="Pie chart of expense categories" />
          <div className="flex flex-wrap gap-3 text-xs">
            {categories.map((c) => (
              <div key={c.label} className="flex items-center gap-1">
                <span className="inline-block h-2 w-2 rounded-full" style={{ backgroundColor: c.color }} />
                <span className="text-muted-foreground">{c.label}</span>
                <span className="font-medium">${c.value.toFixed(2)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}