'use client'

// Multi-Output Dashboard — aggregates stream metrics from manual log entries,
// stores them in localStorage, and renders trend charts plus CSV export.
// Everything runs in this tab; no data ever leaves the device.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { Trash2, Download, Plus } from 'lucide-react'

const DEFAULTS = { range: '7' as '7' | '30' }

type MetricType = 'viewers' | 'followers' | 'subs'
type Entry = { date: string; metric: MetricType; value: number }

const METRICS: { value: MetricType; label: string; color: string }[] = [
  { value: 'viewers', label: 'Viewers', color: '#3b82f6' },
  { value: 'followers', label: 'Followers', color: '#10b981' },
  { value: 'subs', label: 'Subs', color: '#f59e0b' },
]

function loadEntries(): Entry[] {
  try {
    const raw = localStorage.getItem('stream-multi-output-dashboard-entries')
    if (!raw) return []
    const parsed = JSON.parse(raw) as Entry[]
    return parsed.filter((e) => e && typeof e.date === 'string' && METRICS.some((m) => m.value === e.metric) && typeof e.value === 'number' && e.value >= 0)
  } catch {
    return []
  }
}

function saveEntries(entries: Entry[]) {
  localStorage.setItem('stream-multi-output-dashboard-entries', JSON.stringify(entries))
}

export function StreamMultiOutputDashboardTool() {
  const [entries, setEntries] = useState<Entry[]>(loadEntries)
  const [date, setDate] = useState('')
  const [metric, setMetric] = useState<MetricType>('viewers')
  const [value, setValue] = useState('')
  const [settings, set] = useToolSettings('stream-multi-output-dashboard', DEFAULTS)

  const today = useMemo(() => new Date().toISOString().slice(0, 10), [])

  const addEntry = useCallback(() => {
    if (!date) {
      toast.error('Pick a date first.')
      return
    }
    const num = Number(value)
    if (value.trim() === '' || Number.isNaN(num) || num < 0) {
      toast.error('Enter a non-negative number.')
      return
    }
    const next = [...entries.filter((e) => !(e.date === date && e.metric === metric)), { date, metric, value: num }]
    setEntries(next)
    saveEntries(next)
    setValue('')
    toast.success('Logged.')
  }, [date, metric, value, entries])

  const clearAll = useCallback(() => {
    setEntries([])
    saveEntries([])
    toast.success('All entries cleared.')
  }, [])

  const deleteEntry = useCallback((date: string, metric: MetricType) => {
    const next = entries.filter((e) => !(e.date === date && e.metric === metric))
    setEntries(next)
    saveEntries(next)
  }, [entries])

  const exportCsv = useCallback(() => {
    if (entries.length === 0) {
      toast.error('Nothing to export yet.')
      return
    }
    const header = 'date,metric,value\n'
    const rows = entries.map((e) => `${e.date},${e.metric},${e.value}`).join('\n')
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8' })
    downloadBlob(blob, 'stream-metrics.csv')
  }, [entries])

  const chartData = useMemo(() => {
    const days = settings.range === '7' ? 7 : 30
    const result: { date: string; viewers: number; followers: number; subs: number }[] = []
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date()
      d.setDate(d.getDate() - i)
      const key = d.toISOString().slice(0, 10)
      const dayEntries = entries.filter((e) => e.date === key)
      result.push({
        date: key.slice(5),
        viewers: dayEntries.find((e) => e.metric === 'viewers')?.value ?? 0,
        followers: dayEntries.find((e) => e.metric === 'followers')?.value ?? 0,
        subs: dayEntries.find((e) => e.metric === 'subs')?.value ?? 0,
      })
    }
    return result
  }, [entries, settings.range])

  const canvasRef = useCallback((canvas: HTMLCanvasElement | null) => {
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const dpr = window.devicePixelRatio || 1
    const width = canvas.clientWidth
    const height = canvas.clientHeight
    canvas.width = width * dpr
    canvas.height = height * dpr
    ctx.scale(dpr, dpr)
    ctx.clearRect(0, 0, width, height)
    if (chartData.length === 0) return
    const maxVal = Math.max(1, ...chartData.flatMap((d) => [d.viewers, d.followers, d.subs]))
    const pad = { top: 10, right: 10, bottom: 20, left: 30 }
    const plotW = width - pad.left - pad.right
    const plotH = height - pad.top - pad.bottom
    const stepX = plotW / (chartData.length - 1 || 1)
    METRICS.forEach((m) => {
      ctx.strokeStyle = m.color
      ctx.lineWidth = 2
      ctx.beginPath()
      chartData.forEach((d, i) => {
        const x = pad.left + i * stepX
        const y = pad.top + plotH - (d[m.value] / maxVal) * plotH
        if (i === 0) ctx.moveTo(x, y)
        else ctx.lineTo(x, y)
      })
      ctx.stroke()
    })
    ctx.fillStyle = '#6b7280'
    ctx.font = '10px sans-serif'
    chartData.forEach((d, i) => {
      const x = pad.left + i * stepX
      ctx.fillText(d.date, x - 14, height - 5)
    })
    ctx.fillStyle = '#9ca3af'
    ctx.fillText(String(maxVal), 2, pad.top + 10)
  }, [chartData])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All metrics are stored in your browser's localStorage. Nothing is sent anywhere." />

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Log Entry</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-2">
              <Label htmlFor="metric-date">Date</Label>
              <Input id="metric-date" type="date" value={date} max={today} onChange={(e) => setDate(e.target.value)} className="min-h-11" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="metric-type">Metric</Label>
              <Select value={metric} onValueChange={(v) => setMetric(v as MetricType)}>
                <SelectTrigger id="metric-type" className="min-h-11">
                  <SelectValue placeholder="Metric" />
                </SelectTrigger>
                <SelectContent>
                  {METRICS.map((m) => (
                    <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="metric-value">Value</Label>
              <Input id="metric-value" type="number" min="0" step="1" placeholder="0" value={value} onChange={(e) => setValue(e.target.value)} className="min-h-11" />
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button onClick={addEntry} className="min-h-11"><Plus className="mr-2 h-4 w-4" />Add</Button>
            <Button variant="outline" onClick={exportCsv} className="min-h-11"><Download className="mr-2 h-4 w-4" />Export CSV</Button>
            <TwoStepClear question="Clear all entries?" onErase={clearAll} className="min-h-11" />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0">
          <CardTitle className="text-base">Trends</CardTitle>
          <Select value={settings.range} onValueChange={(v) => set({ range: v as '7' | '30' })}>
            <SelectTrigger className="w-28 min-h-11" aria-label="Chart range">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="7">7 days</SelectItem>
              <SelectItem value="30">30 days</SelectItem>
            </SelectContent>
          </Select>
        </CardHeader>
        <CardContent>
          <canvas ref={canvasRef} className="h-48 w-full" aria-label="Stream metrics trend chart" />
          <div className="mt-3 flex flex-wrap gap-4">
            {METRICS.map((m) => (
              <div key={m.value} className="flex items-center gap-1.5 text-sm text-muted-foreground">
                <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: m.color }} />
                {m.label}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Log Entries ({entries.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {entries.length === 0 ? (
            <p className="text-sm text-muted-foreground">No entries yet. Add your first metric above.</p>
          ) : (
            <div className="max-h-64 overflow-y-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-muted-foreground">
                    <th className="pb-2 pr-4 font-normal">Date</th>
                    <th className="pb-2 pr-4 font-normal">Metric</th>
                    <th className="pb-2 pr-4 font-normal">Value</th>
                    <th className="pb-2 font-normal"></th>
                  </tr>
                </thead>
                <tbody>
                  {[...entries].sort((a, b) => b.date.localeCompare(a.date)).map((e) => (
                    <tr key={`${e.date}-${e.metric}`} className="border-b last:border-0">
                      <td className="py-2 pr-4">{e.date}</td>
                      <td className="py-2 pr-4">
                        <Badge variant="secondary">{METRICS.find((m) => m.value === e.metric)?.label}</Badge>
                      </td>
                      <td className="py-2 pr-4 font-medium">{e.value}</td>
                      <td className="py-2 text-right">
                        <Button variant="ghost" size="sm" className="min-h-11 h-9 w-9 p-0" onClick={() => deleteEntry(e.date, e.metric)} aria-label={`Delete ${e.metric} entry for ${e.date}`}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <Separator className="my-3" />
          <p className="text-xs text-muted-foreground">
            {new Blob([JSON.stringify(entries)]).size} bytes stored locally. Duplicate date+metric entries overwrite.
          </p>
        </CardContent>
      </Card>
    </div>
  )
}