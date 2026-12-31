'use client'

// Weather Window Finder — turns pasted forecast tables into a GO/NO-GO itinerary.
// Everything runs on this device: parsing, scoring, and export all use plain browser APIs.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { copyWithFeedback, PrivacyStrip, DownloadAllButton, formatBytes } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = { maxRain: 40, minTemp: 10, maxTemp: 30 }

interface DayRow { date: string; condition: string; high: number | null; low: number | null; rain: number | null }
interface CityData { name: string; days: DayRow[] }
interface ScoredDay extends DayRow { go: boolean | null; window: boolean }
interface CityResult { name: string; days: ScoredDay[]; bestStart: number; bestEnd: number }

function parseForecast(raw: string): { city: string; days: DayRow[] } {
  const lines = raw.split(/\r?\n/).map(l => l.trim()).filter(Boolean)
  const city = lines[0]?.replace(/^#\s*/, '') || 'Destination'
  const days: DayRow[] = []
  for (let i = 1; i < lines.length; i++) {
    const parts = lines[i].split(/[\t,|;]+/).map(p => p.trim())
    if (parts.length < 4) continue
    const [date, condition, highStr, lowStr] = parts
    const rain = parts.length > 4 ? parseFloat(parts[4].replace('%', '')) : null
    days.push({ date, condition, high: parseFloat(highStr) || null, low: parseFloat(lowStr) || null, rain })
  }
  return { city, days }
}

function scoreDay(d: DayRow, s: typeof DEFAULTS): boolean | null {
  if (d.high === null || d.low === null || d.rain === null) return null
  if (d.rain > s.maxRain) return false
  if (d.high > s.maxTemp || d.low < s.minTemp) return false
  return true
}

function findBestWindow(days: ScoredDay[]): { start: number; end: number } {
  let best = { start: -1, end: -1 }
  let bestCount = 0
  for (let i = 0; i <= days.length - 3; i++) {
    const slice = days.slice(i, i + 3)
    const count = slice.filter(d => d.go === true).length
    if (count > bestCount) { bestCount = count; best = { start: i, end: i + 2 } }
  }
  return best
}

function buildCsv(results: CityResult[]): string {
  const rows = ['Destination,Date,Condition,High,Low,Rain %,Status,Window']
  for (const r of results) {
    for (const d of r.days) {
      const status = d.go === null ? 'no data' : d.go ? 'GO' : 'NO-GO'
      rows.push([r.name, d.date, d.condition, d.high ?? '', d.low ?? '', d.rain ?? '', status, d.window ? 'YES' : ''].join(','))
    }
  }
  return rows.join('\n')
}

export function ItineraryWeatherWindowTool() {
  const [raw, setRaw] = useState('')
  const [results, setResults] = useState<CityResult[]>([])
  const [settings, set] = useToolSettings('itinerary-weather-window', DEFAULTS)

  const run = useCallback(() => {
    if (!raw.trim()) { toast.error('Paste a forecast table first.'); return }
    const blocks = raw.split(/\n\s*\n/).map(b => b.trim()).filter(Boolean)
    const parsed = blocks.map(parseForecast)
    const scored: CityResult[] = parsed.map(p => {
      const days: ScoredDay[] = p.days.map(d => ({ ...d, go: scoreDay(d, settings), window: false }))
      const { start, end } = findBestWindow(days)
      if (start >= 0) for (let i = start; i <= end; i++) days[i].window = true
      return { name: p.city, days, bestStart: start, bestEnd: end }
    })
    if (!scored.some(r => r.days.length > 0)) { toast.error('No valid rows found — expected date, condition, high, low.'); return }
    setResults(scored)
    toast.success(`Scored ${scored.length} destination${scored.length > 1 ? 's' : ''}.`)
  }, [raw, settings])

  const csv = useMemo(() => buildCsv(results), [results])
  const files = useMemo(() => [{ name: 'weather-windows.csv', blob: new Blob([csv], { type: 'text/csv' }) }], [csv])

  const download = useCallback(() => {
    if (!results.length) { toast.error('Run the tool first.'); return }
    downloadBlob(files[0].blob, files[0].name)
  }, [results, files])

  const copyCsv = useCallback(() => {
    if (!results.length) { toast.error('Run the tool first.'); return }
    copyWithFeedback(csv)
  }, [results, csv])

  const clearAll = useCallback(() => { setRaw(''); setResults([]); toast.success('Cleared.') }, [])

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="Forecast data is parsed and scored in this tab — nothing is sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="forecast">Forecast table per city (one block per city)</Label>
        <Textarea
          id="forecast"
          value={raw}
          onChange={e => setRaw(e.target.value)}
          placeholder={"# Seattle\n2025-06-01, Sunny, 22, 12, 10%\n2025-06-02, Rain, 18, 10, 70%\n2025-06-03, Cloudy, 20, 11, 30%\n2025-06-04, Sunny, 24, 13, 5%\n2025-06-05, Sunny, 25, 14, 0%\n2025-06-06, Partly cloudy, 23, 13, 20%"}
          className="min-h-44 font-mono text-sm"
        />
        <p className="text-xs text-muted-foreground">Format: date, condition, high, low, rain% (rain optional). Separate cities with a blank line.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-2">
          <Label htmlFor="maxRain">Max rain chance (%)</Label>
          <Input id="maxRain" type="number" min={0} max={100} value={settings.maxRain} onChange={e => set({ maxRain: Number(e.target.value) })} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="minTemp">Min temp (°C)</Label>
          <Input id="minTemp" type="number" value={settings.minTemp} onChange={e => set({ minTemp: Number(e.target.value) })} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="maxTemp">Max temp (°C)</Label>
          <Input id="maxTemp" type="number" value={settings.maxTemp} onChange={e => set({ maxTemp: Number(e.target.value) })} className="min-h-11" />
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={run} className="min-h-11">Find windows</Button>
        <TwoStepClear
          question="Clear all input and results?"
          onErase={clearAll}
          trigger={<Button variant="outline" className="min-h-11">Clear all</Button>}
        />
        <Button variant="outline" onClick={copyCsv} className="min-h-11" disabled={!results.length}>Copy CSV</Button>
        <Button variant="outline" onClick={download} className="min-h-11" disabled={!results.length}>Download CSV</Button>
      </div>

      {results.length > 0 && (
        <div className="space-y-6">
          {results.map(r => (
            <div key={r.name} className="rounded-lg border p-4">
              <h3 className="mb-3 font-semibold">{r.name}</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b text-left text-muted-foreground">
                      <th className="py-2 pr-3 font-medium">Date</th>
                      <th className="py-2 pr-3 font-medium">Condition</th>
                      <th className="py-2 pr-3 font-medium">High</th>
                      <th className="py-2 pr-3 font-medium">Low</th>
                      <th className="py-2 pr-3 font-medium">Rain</th>
                      <th className="py-2 pr-3 font-medium">Status</th>
                      <th className="py-2 font-medium">Window</th>
                    </tr>
                  </thead>
                  <tbody>
                    {r.days.map((d, i) => (
                      <tr key={i} className={d.window ? 'bg-primary/5' : ''}>
                        <td className="py-2 pr-3">{d.date}</td>
                        <td className="py-2 pr-3">{d.condition}</td>
                        <td className="py-2 pr-3">{d.high ?? '—'}</td>
                        <td className="py-2 pr-3">{d.low ?? '—'}</td>
                        <td className="py-2 pr-3">{d.rain !== null ? `${d.rain}%` : '—'}</td>
                        <td className="py-2 pr-3">
                          <Badge variant={d.go === null ? 'secondary' : d.go ? 'default' : 'destructive'}>
                            {d.go === null ? 'no data' : d.go ? 'GO' : 'NO-GO'}
                          </Badge>
                        </td>
                        <td className="py-2">{d.window ? '★' : ''}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
          <div className="flex items-center justify-between">
            <p className="text-xs text-muted-foreground">CSV size: {formatBytes(csv.length)}</p>
            <DownloadAllButton files={files} archiveName="weather-windows.zip" />
          </div>
        </div>
      )}
    </div>
  )
}