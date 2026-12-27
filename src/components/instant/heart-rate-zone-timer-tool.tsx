'use client'

// Heart Rate Zone Timer — computes target BPM range per zone and runs interval
// sets with a countdown timer. All logic and audio stay on this device.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger
} from '@/components/ui/select'
import { Timer, Play, Square, Download, Plus, Trash2 } from 'lucide-react'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = {
  maxHr: 180,
  zone: 'fat-burn',
  intervals: [
    { work: 60, rest: 30 },
    { work: 60, rest: 30 },
    { work: 60, rest: 30 }
  ]
}

const ZONES = {
  'fat-burn': { label: 'Fat Burn', min: 0.6, max: 0.7 },
  aerobic: { label: 'Aerobic', min: 0.7, max: 0.8 },
  threshold: { label: 'Threshold', min: 0.8, max: 0.9 }
}

export function HeartRateZoneTimerTool() {
  const [settings, set] = useToolSettings('heart-rate-zone-timer', DEFAULTS)
  const [remaining, setRemaining] = useState(0)
  const [isRunning, setIsRunning] = useState(false)
  const [phase, setPhase] = useState('work')
  const [intervalIndex, setIntervalIndex] = useState(0)
  const [log, setLog] = useState<string[]>([])
  const timerRef = useRef<number | null>(null)
  const audioRef = useRef<AudioContext | null>(null)

  const zone = ZONES[settings.zone as keyof typeof ZONES]
  const minBpm = Math.round(settings.maxHr * zone.min)
  const maxBpm = Math.round(settings.maxHr * zone.max)

  const totalSeconds = useMemo(() => {
    return settings.intervals.reduce((sum, iv) => sum + iv.work + iv.rest, 0)
  }, [settings.intervals])

  const stopTimer = useCallback(() => {
    if (timerRef.current) window.clearInterval(timerRef.current)
    timerRef.current = null
    setIsRunning(false)
    setRemaining(0)
  }, [])

  const playAlarm = useCallback(() => {
    try {
      if (!audioRef.current) audioRef.current = new AudioContext()
      const ctx = audioRef.current
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.frequency.value = 880
      gain.gain.setValueAtTime(0.3, ctx.currentTime)
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3)
      osc.start()
      osc.stop(ctx.currentTime + 0.3)
    } catch {
      // audio not available
    }
  }, [])

  const startTimer = useCallback(() => {
    const intervals = settings.intervals
    if (intervals.length === 0) {
      toast.error('Add at least one interval.')
      return
    }
    let idx = 0
    let currentPhase: 'work' | 'rest' = 'work'
    let seconds = intervals[0].work
    setIntervalIndex(0)
    setPhase('work')
    setRemaining(seconds)
    setIsRunning(true)

    timerRef.current = window.setInterval(() => {
      seconds -= 1
      if (seconds <= 0) {
        playAlarm()
        const now = new Date().toLocaleTimeString()
        if (currentPhase === 'work') {
          setLog((prev) => [...prev, `${now} — Interval ${idx + 1} work done`])
          seconds = intervals[idx].rest
          currentPhase = 'rest'
          setPhase('rest')
        } else {
          setLog((prev) => [...prev, `${now} — Interval ${idx + 1} rest done`])
          idx += 1
          if (idx >= intervals.length) {
            setLog((prev) => [...prev, `${new Date().toLocaleTimeString()} — Session complete`])
            stopTimer()
            toast.success('Session complete!')
            return
          }
          seconds = intervals[idx].work
          currentPhase = 'work'
          setPhase('work')
          setIntervalIndex(idx)
        }
      }
      setRemaining(seconds)
    }, 1000)
  }, [settings.intervals, playAlarm, stopTimer])

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current)
    }
  }, [])

  const updateInterval = (index: number, field: 'work' | 'rest', value: number) => {
    const intervals = [...settings.intervals]
    intervals[index] = { ...intervals[index], [field]: Math.max(1, value) }
    set({ intervals })
  }

  const addInterval = () => {
    if (settings.intervals.length >= 10) {
      toast.error('Maximum 10 intervals.')
      return
    }
    set({ intervals: [...settings.intervals, { work: 60, rest: 30 }] })
  }

  const removeInterval = (index: number) => {
    if (settings.intervals.length === 1) {
      toast.error('At least one interval is required.')
      return
    }
    set({ intervals: settings.intervals.filter((_, i) => i !== index) })
  }

  const downloadLog = () => {
    if (log.length === 0) {
      toast.error('Run a session first to generate a log.')
      return
    }
    const content = `Heart Rate Zone Timer Log\nZone: ${zone.label}\nTarget BPM: ${minBpm}-${maxBpm}\nTotal: ${totalSeconds}s\n\n${log.join('\n')}`
    downloadBlob(new Blob([content], { type: 'text/plain' }), 'heart-rate-interval-log.txt')
  }

  const formatTime = (s: number) => {
    const m = Math.floor(s / 60)
    const sec = s % 60
    return `${m}:${sec.toString().padStart(2, '0')}`
  }

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Your heart rate data and timer settings never leave this device." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="max-hr">Max Heart Rate</Label>
          <Input
            id="max-hr"
            type="number"
            min={1}
            value={settings.maxHr}
            onChange={(e) => set({ maxHr: Number(e.target.value) || 0 })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="zone-select">Training Zone</Label>
          <Select value={settings.zone} onValueChange={(v) => set({ zone: v })}>
            <SelectTrigger id="zone-select" className="min-h-11 w-full">
              <span>{zone.label}</span>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="fat-burn">Fat Burn</SelectItem>
              <SelectItem value="aerobic">Aerobic</SelectItem>
              <SelectItem value="threshold">Threshold</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="rounded-lg border bg-card p-4 text-center">
        <div className="text-sm text-muted-foreground">Target Zone</div>
        <div className="text-3xl font-bold">{minBpm}–{maxBpm} BPM</div>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <Label>Intervals</Label>
          <Button variant="outline" size="sm" className="min-h-11" onClick={addInterval}>
            <Plus className="mr-1 h-4 w-4" /> Add
          </Button>
        </div>
        {settings.intervals.map((iv, i) => (
          <div key={i} className="flex items-center gap-2">
            <span className="w-8 text-sm text-muted-foreground">{i + 1}</span>
            <Input
              type="number"
              min={1}
              value={iv.work}
              onChange={(e) => updateInterval(i, 'work', Number(e.target.value))}
              aria-label={`Interval ${i + 1} work seconds`}
              className="min-h-11"
            />
            <span className="text-sm text-muted-foreground">work</span>
            <Input
              type="number"
              min={1}
              value={iv.rest}
              onChange={(e) => updateInterval(i, 'rest', Number(e.target.value))}
              aria-label={`Interval ${i + 1} rest seconds`}
              className="min-h-11"
            />
            <span className="text-sm text-muted-foreground">rest</span>
            <Button
              variant="ghost"
              size="icon"
              className="min-h-11 min-w-11"
              onClick={() => removeInterval(i)}
              aria-label={`Remove interval ${i + 1}`}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        ))}
      </div>

      <div className="rounded-lg border bg-card p-6 text-center">
        <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
          <Timer className="h-4 w-4" />
          {isRunning ? `${phase === 'work' ? 'Work' : 'Rest'} — Interval ${intervalIndex + 1}` : 'Ready'}
        </div>
        <div className="mt-2 text-5xl font-bold tabular-nums">{formatTime(remaining)}</div>
        <div className="mt-4 flex justify-center gap-2">
          {!isRunning ? (
            <Button className="min-h-11" onClick={startTimer}>
              <Play className="mr-1 h-4 w-4" /> Start
            </Button>
          ) : (
            <Button variant="outline" className="min-h-11" onClick={stopTimer}>
              <Square className="mr-1 h-4 w-4" /> Stop
            </Button>
          )}
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button variant="outline" className="min-h-11" onClick={downloadLog} disabled={log.length === 0}>
          <Download className="mr-1 h-4 w-4" /> Download Log
        </Button>
      </div>

      {log.length > 0 && (
        <div className="max-h-40 overflow-y-auto rounded-md border bg-background p-3 text-xs">
          {log.map((line, i) => (
            <div key={i} className="py-0.5">{line}</div>
          ))}
        </div>
      )}
    </div>
  )
}