'use client'

// Starter Current Draw — estimate battery drain and starter motor health from
// cranking voltage, rated current, and crank duration. All math runs locally
// in this tab; the last ten recorded measurements persist in this browser's
// local storage (kontivo-classic-car-starter-current-draw-v1), and nothing is
// ever sent anywhere.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { downloadBlob, safeFilename } from '@/lib/download'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  systemVoltage: '12',
  voltage: '',
  current: '',
  duration: ''
}

const STORAGE_KEY = 'kontivo-classic-car-starter-current-draw-v1'
const MAX_HISTORY = 10

interface HistoryEntry {
  voltage: number
  current: number
  duration: number
  watts: number
  ampHours: number
  healthy: boolean
}

// Read the measurements back: every entry must carry finite numbers for
// voltage, current, duration, watts and amp-hours within the ranges the form
// accepts, plus a real healthy flag, or it is dropped; the list is capped at
// the newest MAX_HISTORY entries. A book that is not an object with an
// entries array counts as absent.
function loadStored(): HistoryEntry[] | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed: unknown = JSON.parse(raw)
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return null
    const e = parsed as Record<string, unknown>
    if (!Array.isArray(e.entries)) return null
    const entries: HistoryEntry[] = []
    for (const v of e.entries.slice(0, MAX_HISTORY)) {
      if (typeof v !== 'object' || v === null || Array.isArray(v)) continue
      const r = v as Record<string, unknown>
      if (typeof r.voltage !== 'number' || !Number.isFinite(r.voltage) || r.voltage <= 0) continue
      if (typeof r.current !== 'number' || !Number.isFinite(r.current) || r.current <= 0) continue
      if (typeof r.duration !== 'number' || !Number.isFinite(r.duration) || r.duration < 0) continue
      if (typeof r.watts !== 'number' || !Number.isFinite(r.watts) || r.watts < 0) continue
      if (typeof r.ampHours !== 'number' || !Number.isFinite(r.ampHours) || r.ampHours < 0) continue
      if (typeof r.healthy !== 'boolean') continue
      entries.push({ voltage: r.voltage, current: r.current, duration: r.duration, watts: r.watts, ampHours: r.ampHours, healthy: r.healthy })
    }
    return entries
  } catch {
    return null
  }
}

export function ClassicCarStarterCurrentDrawTool() {
  const [settings, set] = useToolSettings('classic-car-starter-current-draw', DEFAULTS)
  const [history, setHistory] = useState<HistoryEntry[]>([])
  const [loaded, setLoaded] = useState(false)

  // Load once after mount, via the house deferred probe: the empty first
  // render keeps SSR and hydration identical, and measurements are only
  // restored when the key actually holds them.
  useEffect(() => {
    const t = window.setTimeout(() => {
      const stored = loadStored()
      if (stored) setHistory(stored)
      setLoaded(true)
    }, 0)
    return () => window.clearTimeout(t)
  }, [])

  useEffect(() => {
    if (!loaded) return
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ entries: history.slice(0, MAX_HISTORY) }))
    } catch {
      /* storage full or blocked, the tab still works, it just won't persist */
    }
  }, [history, loaded])

  const system = settings.systemVoltage === '6' ? 6 : 12
  const healthyMin = system === 6 ? 4.8 : 9.6
  const healthyMax = system === 6 ? 6.3 : 12.6

  const voltageNum = parseFloat(settings.voltage)
  const currentNum = parseFloat(settings.current)
  const durationNum = parseFloat(settings.duration)

  const parsed = useMemo(() => {
    const hasVoltage = Number.isFinite(voltageNum) && voltageNum > 0
    const hasCurrent = Number.isFinite(currentNum) && currentNum > 0
    const hasDuration = Number.isFinite(durationNum) && durationNum >= 0
    const complete = hasVoltage && hasCurrent && hasDuration
    const watts = complete ? voltageNum * currentNum : 0
    const ampHours = complete ? (currentNum * durationNum) / 3600 : 0
    const healthy = complete ? voltageNum >= healthyMin && voltageNum <= healthyMax : false
    return { complete, hasCurrent, watts, ampHours, healthy }
  }, [voltageNum, currentNum, durationNum, healthyMin, healthyMax])

  const run = useCallback(() => {
    if (!Number.isFinite(voltageNum) || voltageNum <= 0) {
      toast.error('Enter a cranking voltage above 0.')
      return
    }
    if (!Number.isFinite(currentNum) || currentNum <= 0) {
      toast.error('Enter a rated current above 0.')
      return
    }
    if (!Number.isFinite(durationNum) || durationNum < 0) {
      toast.error('Enter a crank duration of 0 or more seconds.')
      return
    }
    const entry = {
      voltage: voltageNum,
      current: currentNum,
      duration: durationNum,
      watts: parsed.watts,
      ampHours: parsed.ampHours,
      healthy: parsed.healthy
    }
    const next = [entry, ...history].slice(0, MAX_HISTORY)
    setHistory(next)
    toast.success('Measurement recorded.')
  }, [voltageNum, currentNum, durationNum, parsed, history])

  const downloadCsv = useCallback(() => {
    if (history.length === 0) {
      toast.error('No measurements to download yet.')
      return
    }
    const header = 'Voltage (V),Current (A),Duration (s),Power (W),Amp-hours,Healthy\n'
    const rows = history
      .map(h => `${h.voltage},${h.current},${h.duration},${h.watts.toFixed(1)},${h.ampHours.toFixed(3)},${h.healthy ? 'yes' : 'no'}`)
      .join('\n')
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8' })
    downloadBlob(blob, safeFilename('starter-current-draw-history.csv', 'starter-history.csv'))
  }, [history])

  const gaugePercent = parsed.complete
    ? Math.min(100, Math.max(0, ((voltageNum - healthyMin) / (healthyMax - healthyMin)) * 100))
    : 0

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All calculations happen in this tab. Your numbers never leave this device." />

      <div className="space-y-2">
        <Label htmlFor="system-voltage">System voltage</Label>
        <Select value={settings.systemVoltage} onValueChange={(v) => set({ systemVoltage: v })}>
          <SelectTrigger id="system-voltage" className="min-h-11 w-full">
            <SelectValue placeholder="Select system voltage" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="12">12V</SelectItem>
            <SelectItem value="6">6V</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="crank-voltage">Cranking voltage (V)</Label>
        <Input
          id="crank-voltage"
          type="number"
          step="0.1"
          min="0"
          placeholder="e.g. 10.2"
          value={settings.voltage}
          onChange={(e) => set({ voltage: e.target.value })}
          className="min-h-11"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="rated-current">Rated starter current (A)</Label>
        <Input
          id="rated-current"
          type="number"
          step="1"
          min="0"
          placeholder="e.g. 150"
          value={settings.current}
          onChange={(e) => set({ current: e.target.value })}
          className="min-h-11"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="crank-duration">Cranking duration (s)</Label>
        <Input
          id="crank-duration"
          type="number"
          step="0.1"
          min="0"
          placeholder="e.g. 2.5"
          value={settings.duration}
          onChange={(e) => set({ duration: e.target.value })}
          className="min-h-11"
        />
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <Button onClick={run} className="min-h-11 flex-1">
          Calculate & record
        </Button>
        <Button variant="outline" onClick={downloadCsv} className="min-h-11 flex-1">
          Download CSV ({history.length})
        </Button>
      </div>

      {parsed.complete && (
        <div className="rounded-md border bg-background p-4 space-y-3">
          <div className="flex flex-wrap gap-2">
            <Badge variant="secondary">Avg power: {parsed.watts.toFixed(1)} W</Badge>
            <Badge variant="secondary">Amp-hours/start: {parsed.ampHours.toFixed(3)} Ah</Badge>
            <Badge variant={parsed.healthy ? 'default' : 'destructive'}>
              {parsed.healthy ? 'Healthy range' : 'Outside healthy range'}
            </Badge>
          </div>
          <div className="space-y-1">
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>{healthyMin} V</span>
              <span>Healthy {system}V range</span>
              <span>{healthyMax} V</span>
            </div>
            <Progress value={gaugePercent} className="h-3" />
          </div>
        </div>
      )}

      {!parsed.hasCurrent && parsed.complete && (
        <p className="text-sm text-muted-foreground">
          Current is zero or missing — showing power but no amp-hour drain.
        </p>
      )}

      {history.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-sm font-medium">Last {Math.min(history.length, MAX_HISTORY)} measurements</h3>
          <div className="rounded-md border bg-background divide-y">
            {history.slice(0, 5).map((h, i) => (
              <div key={i} className="flex justify-between px-3 py-2 text-sm">
                <span>{h.voltage} V</span>
                <span>{h.current} A</span>
                <span>{h.duration} s</span>
                <span>{h.watts.toFixed(1)} W</span>
                <span>{h.ampHours.toFixed(3)} Ah</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
