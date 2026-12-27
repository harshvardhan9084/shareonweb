'use client'

// Game Timer Bundle — up to 8 independent countdown timers with start, pause,
// add-time, reset, audible alerts, and savable presets. All logic runs in this
// tab using the browser's timer and audio APIs; nothing is sent anywhere.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { Plus, Play, Pause, RotateCcw, Clock, Save, X } from 'lucide-react'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const MAX_TIMERS = 8
const DEFAULTS = {
  seconds: 300,
  timers: Array.from({ length: 3 }, (_, i) => ({
    id: `t${i}`,
    label: `Timer ${i + 1}`,
    seconds: 300,
    remaining: 300,
    running: false,
    done: false,
  })),
  presets: {} as Record<string, { label: string; seconds: number }[]>,
}

type TimerState = {
  id: string
  label: string
  seconds: number
  remaining: number
  running: boolean
  done: boolean
}

export function GameTimerBundleTool() {
  const [settings, set] = useToolSettings('game-timer-bundle', DEFAULTS)
  const [timers, setTimers] = useState<TimerState[]>(settings.timers)
  const [newSeconds, setNewSeconds] = useState(300)
  const [presetName, setPresetName] = useState('')
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const beep = useCallback(() => {
    try {
      const ctx = new AudioContext()
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.frequency.value = 880
      gain.gain.value = 0.3
      osc.start()
      setTimeout(() => {
        osc.stop()
        ctx.close()
      }, 300)
    } catch {
      // audio not available — silently skip
    }
  }, [])

  const tick = useCallback(() => {
    setTimers((prev) =>
      prev.map((t) => {
        if (!t.running || t.done) return t
        const remaining = t.remaining - 0.1
        if (remaining <= 0) {
          beep()
          return { ...t, remaining: 0, running: false, done: true }
        }
        return { ...t, remaining }
      }),
    )
  }, [beep])

  const startAll = useCallback(() => {
    if (!intervalRef.current) intervalRef.current = setInterval(tick, 100)
    setTimers((prev) => prev.map((t) => (t.remaining > 0 ? { ...t, running: true } : t)))
  }, [tick])

  const pauseAll = useCallback(() => {
    setTimers((prev) => prev.map((t) => ({ ...t, running: false })))
  }, [])

  const resetAll = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current)
      intervalRef.current = null
    }
    setTimers((prev) => prev.map((t) => ({ ...t, remaining: t.seconds, running: false, done: false })))
  }, [])

  const addTimer = useCallback(() => {
    if (timers.length >= MAX_TIMERS) {
      toast.error(`Maximum of ${MAX_TIMERS} timers.`)
      return
    }
    if (!newSeconds || newSeconds <= 0 || newSeconds > 86400) {
      toast.error('Enter a time between 1 and 86400 seconds.')
      return
    }
    const id = `t${Date.now()}`
    setTimers((prev) => [
      ...prev,
      { id, label: `Timer ${prev.length + 1}`, seconds: newSeconds, remaining: newSeconds, running: false, done: false },
    ])
    setNewSeconds(300)
  }, [timers.length, newSeconds])

  const updateTimer = useCallback((id: string, patch: Partial<TimerState>) => {
    setTimers((prev) => prev.map((t) => (t.id === id ? { ...t, ...patch } : t)))
  }, [])

  const removeTimer = useCallback((id: string) => {
    setTimers((prev) => prev.filter((t) => t.id !== id))
  }, [])

  const savePreset = useCallback(() => {
    const name = presetName.trim()
    if (!name) {
      toast.error('Give the preset a name.')
      return
    }
    if (timers.length === 0) {
      toast.error('Add at least one timer first.')
      return
    }
    const data = timers.map((t) => ({ label: t.label, seconds: t.seconds }))
    set({ presets: { ...settings.presets, [name]: data } })
    setPresetName('')
    toast.success(`Preset "${name}" saved.`)
  }, [presetName, timers, settings.presets, set])

  const loadPreset = useCallback((name: string) => {
    const data = settings.presets[name]
    if (!data) return
    const loaded = data.map((t, i) => ({
      id: `t${Date.now()}-${i}`,
      label: t.label,
      seconds: t.seconds,
      remaining: t.seconds,
      running: false,
      done: false,
    }))
    setTimers(loaded)
    toast.success(`Preset "${name}" loaded.`)
  }, [settings.presets])

  const formatTime = useCallback((s: number) => {
    const secs = Math.max(0, Math.ceil(s))
    const h = Math.floor(secs / 3600)
    const m = Math.floor((secs % 3600) / 60)
    const ss = secs % 60
    return h > 0
      ? `${h}:${String(m).padStart(2, '0')}:${String(ss).padStart(2, '0')}`
      : `${m}:${String(ss).padStart(2, '0')}`
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All timers and presets live in this tab and your browser's local storage." />

      <div className="flex flex-wrap items-end gap-3">
        <div className="space-y-2">
          <Label htmlFor="new-seconds">Seconds</Label>
          <Input
            id="new-seconds"
            type="number"
            min={1}
            max={86400}
            value={newSeconds}
            onChange={(e) => setNewSeconds(Number(e.target.value))}
            className="min-h-11 w-28"
          />
        </div>
        <Button onClick={addTimer} className="min-h-11">
          <Plus className="mr-2 h-4 w-4" /> Add Timer
        </Button>
        <Button variant="outline" onClick={startAll} className="min-h-11">
          <Play className="mr-2 h-4 w-4" /> Start All
        </Button>
        <Button variant="outline" onClick={pauseAll} className="min-h-11">
          <Pause className="mr-2 h-4 w-4" /> Pause All
        </Button>
        <Button variant="outline" onClick={resetAll} className="min-h-11">
          <RotateCcw className="mr-2 h-4 w-4" /> Reset All
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {timers.map((t) => (
          <div
            key={t.id}
            className={`rounded-lg border p-3 ${
              t.done ? 'border-red-500 bg-red-50' : t.running ? 'border-green-500 bg-green-50' : 'border-border bg-background'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <Input
                value={t.label}
                onChange={(e) => updateTimer(t.id, { label: e.target.value })}
                className="min-h-11 w-full border-0 bg-transparent font-semibold"
                aria-label={`Label for ${t.id}`}
              />
              <Button variant="ghost" size="sm" onClick={() => removeTimer(t.id)} className="min-h-11 shrink-0" aria-label={`Remove ${t.label}`}>
                <X className="h-4 w-4" />
              </Button>
            </div>
            <div className={`text-center font-mono text-3xl ${t.done ? 'text-red-600' : ''}`}>
              {formatTime(t.remaining)}
            </div>
            <div className="mt-2 flex items-center justify-center gap-2">
              <Button
                size="sm"
                variant={t.running ? 'outline' : 'default'}
                onClick={() => updateTimer(t.id, { running: !t.running, done: false })}
                className="min-h-11"
              >
                {t.running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              </Button>
              <Button size="sm" variant="outline" onClick={() => updateTimer(t.id, { remaining: t.remaining + 30 })} className="min-h-11">
                +30s
              </Button>
              <Button size="sm" variant="outline" onClick={() => updateTimer(t.id, { remaining: t.seconds, running: false, done: false })} className="min-h-11">
                <RotateCcw className="h-4 w-4" />
              </Button>
            </div>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-end gap-3 border-t pt-4">
        <div className="space-y-2">
          <Label htmlFor="preset-name">Preset name</Label>
          <Input
            id="preset-name"
            value={presetName}
            onChange={(e) => setPresetName(e.target.value)}
            placeholder="e.g. Catan night"
            className="min-h-11 w-48"
          />
        </div>
        <Button onClick={savePreset} className="min-h-11">
          <Save className="mr-2 h-4 w-4" /> Save Preset
        </Button>
        {Object.keys(settings.presets).length > 0 && (
          <div className="space-y-2">
            <Label htmlFor="preset-select">Load preset</Label>
            <Select
              value=""
              onValueChange={(v) => {
                if (v) loadPreset(v)
              }}
            >
              <SelectTrigger id="preset-select" className="min-h-11 w-48">
                <Clock className="mr-2 h-4 w-4" /> Choose…
              </SelectTrigger>
              <SelectContent>
                {Object.keys(settings.presets).map((name) => (
                  <SelectItem key={name} value={name}>
                    {name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}
      </div>
    </div>
  )
}
