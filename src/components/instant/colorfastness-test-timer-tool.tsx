'use client'

// Fabric Colorfastness Timer — guides a colorfastness test using a wet fabric
// swatch pressed on white cloth. Computes a recommended test duration from
// fabric type and water temperature, runs a countdown with check-in reminders,
// and outputs a printable result log. All logic runs in this browser tab.

import { useCallback, useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { Progress } from '@/components/ui/progress'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { downloadBlob, copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  fabric: 'cotton',
  water: 'hot',
  notes: '',
}

const DURATIONS: Record<string, Record<string, number>> = {
  cotton: { hot: 30, cold: 60 },
  silk: { hot: 20, cold: 40 },
  wool: { hot: 15, cold: 30 },
}

const CHECKPOINTS = [0.33, 0.66]

function fmt(sec: number) {
  const m = Math.floor(sec / 60)
  const s = sec % 60
  return `${m}:${String(s).padStart(2, '0')}`
}

function formatBytes(bytes: number) {
  if (bytes === 0) return '0 B'
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`
}

export function ColorfastnessTestTimerTool() {
  const [settings, set] = useToolSettings('colorfastness-test-timer', DEFAULTS)
  const [remaining, setRemaining] = useState(0)
  const [total, setTotal] = useState(0)
  const [running, setRunning] = useState(false)
  const [finished, setFinished] = useState(false)
  const [checks, setChecks] = useState<boolean[]>([])

  const duration = useMemo(() => DURATIONS[settings.fabric]?.[settings.water] ?? 30, [settings.fabric, settings.water])

  const start = useCallback(() => {
    const seconds = duration * 60
    setTotal(seconds)
    setRemaining(seconds)
    setRunning(true)
    setFinished(false)
    setChecks([false, false])
  }, [duration])

  const stop = useCallback(() => {
    setRunning(false)
  }, [])

  const reset = useCallback(() => {
    setRunning(false)
    setFinished(false)
    setRemaining(0)
    setTotal(0)
    setChecks([])
  }, [])

  useEffect(() => {
    if (!running) return
    if (remaining <= 0) {
      const t = window.setTimeout(() => {
        setRunning(false)
        setFinished(true)
        toast.success('Test complete — check for dye transfer.')
      }, 0)
      return () => window.clearTimeout(t)
    }
    const id = window.setTimeout(() => setRemaining((r) => r - 1), 1000)
    return () => window.clearTimeout(id)
  }, [running, remaining])

  useEffect(() => {
    if (!running || total === 0) return
    const elapsed = total - remaining
    CHECKPOINTS.forEach((frac, i) => {
      if (!checks[i] && elapsed >= total * frac) {
        setChecks((c) => {
          const next = [...c]
          next[i] = true
          return next
        })
        toast.info(`Check the swatch now — ${Math.round((1 - frac) * 100)}% time left.`)
      }
    })
  }, [running, remaining, total, checks])

  const downloadLog = useCallback(() => {
    if (!finished) {
      toast.error('Finish the test before downloading the log.')
      return
    }
    const now = new Date()
    const stamp = now.toLocaleString()
    const fabricLabel = settings.fabric.charAt(0).toUpperCase() + settings.fabric.slice(1)
    const waterLabel = settings.water === 'hot' ? 'Hot' : 'Cold'
    const log = `Fabric Colorfastness Test Log\n============================\nDate: ${stamp}\nFabric: ${fabricLabel}\nWater: ${waterLabel}\nDuration: ${duration} minutes\nChecks completed: ${checks.filter(Boolean).length} of 2\nNotes: ${settings.notes || '(none)'}\nResult: ${settings.notes ? 'See notes.' : 'No notes recorded.'}\n`
    const blob = new Blob([log], { type: 'text/plain' })
    downloadBlob(blob, 'colorfastness-log.txt')
  }, [finished, settings, duration, checks])

  const progress = total > 0 ? ((total - remaining) / total) * 100 : 0

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything stays on this device — no fabric data is uploaded." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label>Fabric type</Label>
          <Select value={settings.fabric} onValueChange={(v) => set({ fabric: v })}>
            <SelectTrigger id="fabric-select" className="min-h-11">
              <SelectValue placeholder="Select fabric" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="cotton">Cotton</SelectItem>
              <SelectItem value="silk">Silk</SelectItem>
              <SelectItem value="wool">Wool</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label>Water temperature</Label>
          <Select value={settings.water} onValueChange={(v) => set({ water: v })}>
            <SelectTrigger id="water-select" className="min-h-11">
              <SelectValue placeholder="Select temperature" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="hot">Hot</SelectItem>
              <SelectItem value="cold">Cold</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <Badge variant="secondary" className="text-sm">Recommended duration: {duration} min</Badge>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-2xl font-mono font-semibold">{fmt(remaining)}</span>
          <span className="text-sm text-muted-foreground">of {fmt(total)}</span>
        </div>
        <Progress value={progress} className="h-2" />
      </div>

      <div className="flex flex-wrap gap-2">
        {!running && !finished && (
          <Button onClick={start} className="min-h-11">Start test</Button>
        )}
        {running && (
          <Button onClick={stop} variant="outline" className="min-h-11">Pause</Button>
        )}
        {(running || finished) && (
          <Button onClick={reset} variant="ghost" className="min-h-11">Reset</Button>
        )}
        <Button onClick={downloadLog} variant="outline" className="min-h-11" disabled={!finished}>
          Download log
        </Button>
      </div>

      {finished && (
        <div className="space-y-3 rounded-lg border p-4">
          <div className="flex items-center justify-between">
            <h3 className="font-medium">Test results</h3>
            <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(`Colorfastness test finished — ${duration} min, ${settings.water} water, ${settings.fabric}.`)}>
              Copy summary
            </Button>
          </div>
          <Separator />
          <div className="space-y-2">
            <Label htmlFor="notes">Notes on dye transfer</Label>
            <Textarea
              id="notes"
              placeholder="Describe any color bleeding or transfer on the white cloth…"
              value={settings.notes}
              onChange={(e) => set({ notes: e.target.value })}
              className="min-h-24"
            />
          </div>
          <p className="text-sm text-muted-foreground">Log size: {formatBytes(new Blob([settings.notes]).size)}</p>
        </div>
      )}
    </div>
  )
}
