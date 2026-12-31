'use client'

// Practice Log Heatmap — turns daily practice minutes into a green heatmap,
// bar chart, streaks, totals, and a month planner. All on-device.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { PrivacyStrip, downloadBlob } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { view: 'heatmap' }

const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']

interface DayEntry { date: string; minutes: number }

function parseCSV(text: string): DayEntry[] {
  const lines = text.trim().split(/\r?\n/).filter(Boolean)
  const entries: DayEntry[] = []
  for (const line of lines) {
    const parts = line.split(',').map(s => s.trim())
    if (parts.length < 2) continue
    const date = parts[0]
    const minutes = Number(parts[1])
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(minutes) || minutes < 0) continue
    entries.push({ date, minutes })
  }
  return entries
}

function dateKey(d: Date): string {
  return d.toISOString().slice(0,10)
}

function isValidDate(s: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(new Date(s).getTime())
}

export function PracticeLogVisualizerTool() {
  const [entries, setEntries] = useState<DayEntry[]>([])
  const [dateInput, setDateInput] = useState('')
  const [minutesInput, setMinutesInput] = useState('')
  const [csvText, setCsvText] = useState('')
  const [settings, set] = useToolSettings('practice-log-visualizer', DEFAULTS)

  const addEntry = useCallback(() => {
    if (!isValidDate(dateInput)) { toast.error('Enter a valid date (YYYY-MM-DD).'); return }
    const m = Number(minutesInput)
    if (!Number.isFinite(m) || m < 0) { toast.error('Minutes must be a non-negative number.'); return }
    setEntries(prev => {
      const existing = prev.findIndex(e => e.date === dateInput)
      if (existing >= 0) {
        const next = [...prev]
        next[existing] = { date: dateInput, minutes: m }
        return next
      }
      return [...prev, { date: dateInput, minutes: m }].sort((a,b) => a.date.localeCompare(b.date))
    })
    setDateInput(''); setMinutesInput('')
  }, [dateInput, minutesInput])

  const importCSV = useCallback(() => {
    const parsed = parseCSV(csvText)
    if (!parsed.length) { toast.error('No valid rows found. Format: date,minutes'); return }
    setEntries(prev => {
      const merged = new Map(prev.map(e => [e.date, e]))
      for (const e of parsed) merged.set(e.date, e)
      return Array.from(merged.values()).sort((a,b) => a.date.localeCompare(b.date))
    })
    setCsvText('')
    toast.success(`Imported ${parsed.length} entries.`)
  }, [csvText])

  const stats = useMemo(() => {
    const totalMinutes = entries.reduce((s,e) => s + e.minutes, 0)
    const totalHours = totalMinutes / 60
    let streak = 0
    if (entries.length) {
      const dates = entries.map(e => new Date(e.date)).sort((a,b) => b.getTime() - a.getTime())
      const today = new Date(); today.setHours(0,0,0,0)
      let cursor = today
      const map = new Map(entries.map(e => [e.date, e.minutes]))
      while (true) {
        const key = dateKey(cursor)
        if (map.has(key) && map.get(key)! > 0) { streak++; cursor.setDate(cursor.getDate()-1) }
        else break
      }
    }
    return { totalMinutes, totalHours, streak }
  }, [entries])

  const heatmapData = useMemo(() => {
    if (!entries.length) return []
    const minDate = new Date(entries[0].date)
    const maxDate = new Date(entries[entries.length-1].date)
    const days: { date: string; minutes: number }[] = []
    const cursor = new Date(minDate)
    while (cursor <= maxDate) {
      const key = dateKey(cursor)
      const found = entries.find(e => e.date === key)
      days.push({ date: key, minutes: found ? found.minutes : 0 })
      cursor.setDate(cursor.getDate()+1)
    }
    return days
  }, [entries])

  const maxMinutes = Math.max(1, ...heatmapData.map(d => d.minutes))

  const monthPlan = useMemo(() => {
    const now = new Date()
    const year = now.getFullYear(), month = now.getMonth()
    const first = new Date(year, month, 1)
    const daysInMonth = new Date(year, month+1, 0).getDate()
    const cells: { day: number; minutes: number }[] = []
    for (let d=1; d<=daysInMonth; d++) {
      const key = dateKey(new Date(year, month, d))
      const found = entries.find(e => e.date === key)
      cells.push({ day: d, minutes: found ? found.minutes : 0 })
    }
    return { firstDay: first.getDay(), cells }
  }, [entries])

  const exportPNG = useCallback(() => {
    const canvas = document.getElementById('heatmap-canvas') as HTMLCanvasElement | null
    if (!canvas) { toast.error('Canvas not ready.'); return }
    canvas.toBlob(blob => {
      if (blob) downloadBlob(blob, 'practice-heatmap.png')
      else toast.error('Failed to export PNG.')
    }, 'image/png')
  }, [])

  const exportCSV = useCallback(() => {
    if (!entries.length) { toast.error('No data to export.'); return }
    const rows = ['date,minutes', ...entries.map(e => `${e.date},${e.minutes}`)]
    const blob = new Blob([rows.join('\n')], { type: 'text/csv' })
    downloadBlob(blob, 'practice-log.csv')
  }, [entries])

  const clearAll = useCallback(() => {
    setEntries([]); setCsvText(''); setDateInput(''); setMinutesInput('')
    toast.success('Cleared all data.')
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your practice data never leaves your device." />

      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="date-input">Date</Label>
          <Input id="date-input" type="date" value={dateInput} onChange={e => setDateInput(e.target.value)} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="minutes-input">Minutes</Label>
          <Input id="minutes-input" type="number" min={0} value={minutesInput} onChange={e => setMinutesInput(e.target.value)} placeholder="e.g. 45" className="min-h-11" />
        </div>
      </div>
      <Button onClick={addEntry} className="min-h-11 w-full sm:w-auto">Add Entry</Button>

      <div className="space-y-2">
        <Label htmlFor="csv-input">Or import CSV (date,minutes per line)</Label>
        <Textarea id="csv-input" value={csvText} onChange={e => setCsvText(e.target.value)} placeholder="2024-01-01,30\n2024-01-02,45" rows={3} />
        <Button variant="outline" onClick={importCSV} className="min-h-11 w-full sm:w-auto">Import CSV</Button>
      </div>

      <div className="flex flex-wrap gap-2">
        <Select value={settings.view} onValueChange={v => set({ view: v })}>
          <SelectTrigger className="w-44 min-h-11"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="heatmap">Heatmap</SelectItem>
            <SelectItem value="bars">Bar Chart</SelectItem>
            <SelectItem value="month">Month Planner</SelectItem>
          </SelectContent>
        </Select>
        <TwoStepClear
          question="Clear all practice data?"
          onErase={clearAll}
        />
      </div>

      {entries.length > 0 && (
        <div className="rounded-lg border p-4 space-y-3">
          <div className="flex flex-wrap gap-4 text-sm">
            <span className="font-medium">Total: {stats.totalHours.toFixed(1)} hrs</span>
            <span className="font-medium">Streak: {stats.streak} day{stats.streak === 1 ? '' : 's'}</span>
            <span className="font-medium">Entries: {entries.length}</span>
          </div>

          {settings.view === 'heatmap' && (
            <div className="overflow-x-auto">
              <canvas id="heatmap-canvas" width={900} height={200} className="min-w-[600px]" />
            </div>
          )}

          {settings.view === 'bars' && (
            <div className="flex items-end gap-1 h-40 overflow-x-auto">
              {heatmapData.map(d => (
                <div key={d.date} className="flex flex-col items-center justify-end flex-shrink-0" title={`${d.date}: ${d.minutes} min`}>
                  <div className="w-3 bg-green-500 rounded-t" style={{ height: `${(d.minutes / maxMinutes) * 100}%`, minHeight: d.minutes > 0 ? 4 : 2, opacity: d.minutes > 0 ? 0.4 + 0.6 * (d.minutes / maxMinutes) : 0.1 }} />
                  <span className="text-[10px] text-muted-foreground mt-1">{d.date.slice(5)}</span>
                </div>
              ))}
            </div>
          )}

          {settings.view === 'month' && (
            <div className="grid grid-cols-7 gap-1">
              {['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(d => <div key={d} className="text-center text-xs text-muted-foreground font-medium">{d}</div>)}
              {Array.from({ length: monthPlan.firstDay }).map((_, i) => <div key={`empty-${i}`} />)}
              {monthPlan.cells.map(c => (
                <div key={c.day} className="text-center p-1 rounded border" title={`Day ${c.day}: ${c.minutes} min`} style={{ backgroundColor: c.minutes > 0 ? `rgba(34,197,94,${0.2 + 0.6 * (c.minutes / maxMinutes)})` : undefined }}>
                  <div className="text-sm font-medium">{c.day}</div>
                  <div className="text-[10px] text-muted-foreground">{c.minutes > 0 ? `${c.minutes}m` : '—'}</div>
                </div>
              ))}
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={exportPNG} className="min-h-11">Export PNG</Button>
            <Button variant="outline" onClick={exportCSV} className="min-h-11">Export CSV</Button>
          </div>
        </div>
      )}
    </div>
  )
}