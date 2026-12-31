'use client'

// Sermon Timer — a preaching timer with a color-coded progress bar and section cues.
// Everything runs in this tab using the browser clock; nothing is sent anywhere.

import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Progress } from '@/components/ui/progress'
import { Badge } from '@/components/ui/badge'
import { Trash2, Play, Pause, RotateCcw, Flag } from 'lucide-react'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { target: 30, cues: [{ id: 'intro', label: 'Introduction', time: 5 }] }

export function SermonTimerTool() {
  const [settings, set] = useToolSettings('sermon-timer', DEFAULTS)
  const [elapsed, setElapsed] = useState(0)
  const [running, setRunning] = useState(false)
  const [log, setLog] = useState<{ label: string; at: number }[]>([])
  const [cueLabel, setCueLabel] = useState('')
  const [cueTime, setCueTime] = useState('')

  useEffect(() => {
    if (!running) return
    const id = setInterval(() => {
      setElapsed((prev) => prev + 1)
    }, 1000)
    return () => clearInterval(id)
  }, [running])

  const targetSec = Math.max(1, settings.target) * 60
  const remaining = Math.max(0, targetSec - elapsed)
  const pct = Math.min(100, (elapsed / targetSec) * 100)
  const color = elapsed <= targetSec * 0.85 ? 'bg-green-500' : elapsed <= targetSec ? 'bg-yellow-500' : 'bg-red-500'

  const addCue = useCallback(() => {
    const t = Number(cueTime)
    if (!cueLabel.trim() || !cueTime.trim() || isNaN(t) || t <= 0) {
      toast.error('Enter a cue label and a positive time.')
      return
    }
    set({ cues: [...settings.cues, { id: Date.now().toString(), label: cueLabel.trim(), time: Math.min(999, t) }] })
    setCueLabel('')
    setCueTime('')
  }, [cueLabel, cueTime, settings.cues, set])

  const removeCue = useCallback((id: string) => {
    set({ cues: settings.cues.filter((c) => c.id !== id) })
  }, [settings.cues, set])

  const markSection = useCallback((label: string) => {
    setLog((prev) => [...prev, { label, at: elapsed }])
    toast.success(`${label} marked`)
  }, [elapsed])

  const reset = useCallback(() => {
    setRunning(false)
    setElapsed(0)
    setLog([])
  }, [])

  const fmt = (s: number) => {
    const m = Math.floor(s / 60).toString().padStart(2, '0')
    const sec = (s % 60).toString().padStart(2, '0')
    return `${m}:${sec}`
  }

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your target and cues stay in this tab. The timer runs on this device." />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="target">Target length (minutes)</Label>
          <Input id="target" type="number" min={1} max={999} value={settings.target} onChange={(e) => set({ target: Math.min(999, Math.max(1, Number(e.target.value) || 1)) })} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label>Cue times</Label>
          <div className="flex gap-2">
            <Input placeholder="Label" value={cueLabel} onChange={(e) => setCueLabel(e.target.value)} className="min-h-11 flex-1" />
            <Input placeholder="Min" type="number" min={1} max={999} value={cueTime} onChange={(e) => setCueTime(e.target.value)} className="min-h-11 w-20" />
            <Button onClick={addCue} className="min-h-11" size="sm">Add</Button>
          </div>
        </div>
      </div>

      {settings.cues.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {settings.cues.map((c) => (
            <Badge key={c.id} variant="secondary" className="gap-1 pr-1 text-sm">
              {c.label} @ {c.time}m
              <button aria-label={`Remove ${c.label}`} onClick={() => removeCue(c.id)} className="ml-1 rounded-full p-0.5 hover:bg-muted">
                <Trash2 className="h-3 w-3" />
              </button>
            </Badge>
          ))}
        </div>
      )}

      <div className="rounded-lg border bg-card p-6 text-center">
        <div className="font-mono text-6xl font-bold tracking-tight sm:text-7xl">{fmt(elapsed)}</div>
        <div className="mt-2 text-sm text-muted-foreground">Elapsed</div>
        <div className="mt-4 text-xl font-semibold">Remaining: {fmt(remaining)}</div>
        <Progress value={pct} className="mt-4 h-4" />
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          {!running ? (
            <Button onClick={() => setRunning(true)} className="min-h-11"><Play className="mr-2 h-4 w-4" /> Start</Button>
          ) : (
            <Button onClick={() => setRunning(false)} className="min-h-11" variant="secondary"><Pause className="mr-2 h-4 w-4" /> Pause</Button>
          )}
          <Button onClick={reset} variant="outline" className="min-h-11"><RotateCcw className="mr-2 h-4 w-4" /> Reset</Button>
        </div>
      </div>

      <div className="space-y-2">
        <h3 className="text-sm font-medium">Section markers</h3>
        <div className="flex flex-wrap gap-2">
          {settings.cues.map((c) => (
            <Button key={c.id} size="sm" variant="outline" className="min-h-11" disabled={!running} onClick={() => markSection(c.label)}>
              <Flag className="mr-1 h-3 w-3" /> {c.label}
            </Button>
          ))}
        </div>
        {log.length > 0 && (
          <div className="rounded-md border p-3 text-sm">
            {log.map((l, i) => (
              <div key={i} className="flex justify-between border-b py-1 last:border-0">
                <span>{l.label}</span>
                <span className="font-mono">{fmt(l.at)}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      <TwoStepClear
        question="Erase all timer data and reset cues?"
        onErase={() => {
          reset()
          set({ cues: DEFAULTS.cues })
        }}
      />
    </div>
  )
}
