'use client'

// Cash Flow Forecaster — projects daily cash balance for 90 days and flags
// negative days. All math happens in the browser; nothing leaves this device.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip, safeFilename } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'
import { TwoStepClear } from '@/components/instant/two-step-clear'

const DEFAULTS = { startDate: '', events: '' }

interface Event { date: string; amount: number }

function parseEvents(text: string): Event[] {
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const parts = line.split(',').map((p) => p.trim())
      if (parts.length < 2) return null
      const date = parts[0]
      const amount = parseFloat(parts[1])
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(amount)) return null
      return { date, amount }
    })
    .filter((e): e is Event => e !== null)
}

function ymd(d: Date): string {
  return d.toISOString().slice(0, 10)
}

function addDays(d: Date, n: number): Date {
  const nd = new Date(d)
  nd.setDate(nd.getDate() + n)
  return nd
}

function formatMoney(n: number): string {
  return n.toLocaleString('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 0, maximumFractionDigits: 0 })
}

function buildChartSVG(dates: string[], balances: number[], negatives: boolean[]): string {
  const w = 600, h = 220, pad = 30
  const min = Math.min(...balances, 0) - 10
  const max = Math.max(...balances, 10) + 10
  const span = max - min || 1
  const x = (i: number) => pad + (i * (w - pad * 2)) / Math.max(dates.length - 1, 1)
  const y = (v: number) => h - pad - ((v - min) / span) * (h - pad * 2)
  const pts = balances.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ')
  const zeroY = y(0)
  const negPoly = negatives
    .map((n, i) => (n ? `${x(i).toFixed(1)},${y(0).toFixed(1)}` : null))
    .filter(Boolean)
    .join(' ')
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
  <line x1="${pad}" y1="${zeroY.toFixed(1)}" x2="${w - pad}" y2="${zeroY.toFixed(1)}" stroke="#888" stroke-width="1" stroke-dasharray="4,4"/>
  <polyline points="${pts}" fill="none" stroke="#3b82f6" stroke-width="2"/>
  ${negPoly ? `<polygon points="${negPoly}" fill="rgba(239,68,68,0.15)"/>` : ''}
  <text x="${pad}" y="${h - 8}" font-size="10" fill="#888">${dates[0] || ''}</text>
  <text x="${w - pad - 80}" y="${h - 8}" font-size="10" fill="#888">${dates[dates.length - 1] || ''}</text>
</svg>`
}

export function CashFlowForecastTool() {
  const [settings, set] = useToolSettings('cash-flow-forecast', DEFAULTS)
  const [balance, setBalance] = useState('10000')
  const [lowPoints, setLowPoints] = useState<{ date: string; balance: number }[]>([])
  const [chartSVG, setChartSVG] = useState('')
  const [hasRun, setHasRun] = useState(false)

  const run = useCallback(() => {
    const start = parseFloat(balance)
    if (Number.isNaN(start)) {
      toast.error('Enter a valid starting balance.')
      return
    }
    if (!settings.startDate) {
      toast.error('Pick a starting date.')
      return
    }
    const events = parseEvents(settings.events)
    if (settings.events.trim() && events.length === 0) {
      toast.error('Events must be one per line: YYYY-MM-DD,amount')
      return
    }
    const startDate = new Date(settings.startDate + 'T00:00:00Z')
    const dates: string[] = []
    const balances: number[] = []
    const negatives: boolean[] = []
    const lows: { date: string; balance: number }[] = []
    let running = start
    for (let i = 0; i < 90; i++) {
      const d = addDays(startDate, i)
      const ds = ymd(d)
      const dayEvents = events.filter((e) => e.date === ds)
      for (const ev of dayEvents) running += ev.amount
      dates.push(ds)
      balances.push(running)
      const isNeg = running < 0
      negatives.push(isNeg)
      if (isNeg) lows.push({ date: ds, balance: running })
    }
    setLowPoints(lows)
    setChartSVG(buildChartSVG(dates, balances, negatives))
    setHasRun(true)
  }, [balance, settings.startDate, settings.events])

  const chartBlob = useMemo(() => {
    if (!chartSVG) return null
    return new Blob([chartSVG], { type: 'image/svg+xml' })
  }, [chartSVG])

  const csvBlob = useMemo(() => {
    if (!hasRun) return null
    const rows = lowPoints.map((l) => `${l.date},${l.balance.toFixed(2)}`).join('\n')
    return new Blob(['date,balance\n' + rows], { type: 'text/csv' })
  }, [lowPoints, hasRun])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All projections are computed in this tab. No data ever leaves your device." />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="balance">Starting Balance</Label>
          <Input id="balance" type="number" value={balance} onChange={(e) => setBalance(e.target.value)} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="start-date">Starting Date</Label>
          <Input id="start-date" type="date" value={settings.startDate} onChange={(e) => set({ startDate: e.target.value })} className="min-h-11" />
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="events">Cash Events (one per line: YYYY-MM-DD,amount — positive in, negative out)</Label>
        <textarea
          id="events"
          value={settings.events}
          onChange={(e) => set({ events: e.target.value })}
          placeholder="2025-01-15,5000\n2025-01-20,-1200\n2025-02-01,3000"
          className="min-h-32 w-full rounded-md border border-border bg-background p-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
        />
      </div>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <Button onClick={run} className="min-h-11 w-full sm:w-auto">Forecast 90 Days</Button>
        <TwoStepClear 
          question="Clear all forecast data?" 
          onErase={() => { set({ startDate: '', events: '' }); setBalance(''); setLowPoints([]); setChartSVG(''); setHasRun(false) }} 
        />
      </div>
      {hasRun && (
        <div className="space-y-4">
          {chartSVG && (
            <div className="rounded-md border border-border bg-background p-3">
              <div dangerouslySetInnerHTML={{ __html: chartSVG }} className="w-full" />
              <div className="mt-2 flex flex-wrap gap-2">
                {chartBlob && <Button variant="outline" size="sm" className="min-h-11" onClick={() => downloadBlob(chartBlob, 'cash-flow-chart.svg')}>Download chart</Button>}
                {chartBlob && <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(chartSVG)}>Copy SVG</Button>}
              </div>
            </div>
          )}
          <div className="rounded-md border border-border bg-background p-3">
            <h3 className="mb-2 text-sm font-medium">Projected Low Points</h3>
            {lowPoints.length === 0 ? (
              <p className="text-sm text-muted-foreground">No negative balance days in the next 90 days.</p>
            ) : (
              <ul className="space-y-1">
                {lowPoints.slice(0, 10).map((l) => (
                  <li key={l.date} className="flex items-center justify-between text-sm">
                    <span>{l.date}</span>
                    <span className="font-medium text-red-600">{formatMoney(l.balance)}</span>
                  </li>
                ))}
                {lowPoints.length > 10 && <li className="text-xs text-muted-foreground">+{lowPoints.length - 10} more days</li>}
              </ul>
            )}
            {csvBlob && <Button variant="outline" size="sm" className="mt-2 min-h-11" onClick={() => downloadBlob(csvBlob, 'low-points.csv')}>Download CSV</Button>}
          </div>
        </div>
      )}
    </div>
  )
}