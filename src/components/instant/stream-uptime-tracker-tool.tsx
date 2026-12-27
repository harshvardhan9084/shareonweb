'use client'

// Stream Uptime Tracker — tracks elapsed stream time from a start timestamp,
// with start/stop/reset, optional end-time estimate, and localStorage session stats.
// All timing uses Date.now() timestamps so it stays accurate in background tabs.

import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { TwoStepClear } from '@/components/instant/two-step-clear'

const DEFAULTS = {
  targetMin: 60,
  useTarget: false,
}

const STORAGE_KEY = 'stream-uptime-stats'

interface SessionStats {
  sessions: number
  totalMs: number
}

function loadStats(): SessionStats {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as SessionStats
      if (typeof parsed.sessions === 'number' && typeof parsed.totalMs === 'number') {
        return parsed
      }
    }
  } catch {
    // ignore corrupt storage
  }
  return { sessions: 0, totalMs: 0 }
}

function saveStats(stats: SessionStats) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(stats))
  } catch {
    // storage full or unavailable — ignore
  }
}

function formatDuration(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000))
  const h = Math.floor(totalSec / 3600)
  const m = Math.floor((totalSec % 3600) / 60)
  const s = totalSec % 60
  return [h, m, s].map((n) => String(n).padStart(2, '0')).join(':')
}

function formatEndTime(startMs: number, targetMin: number): string {
  const endMs = startMs + targetMin * 60000
  const d = new Date(endMs)
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

export function StreamUptimeTrackerTool() {
  const [settings, set] = useToolSettings('stream-uptime-tracker', DEFAULTS)
  const [running, setRunning] = useState(false)
  const [startMs, setStartMs] = useState<number | null>(null)
  const [elapsedMs, setElapsedMs] = useState(0)
  const [stats, setStats] = useState<SessionStats>(() => loadStats())
  const [startInput, setStartInput] = useState('')
  const intervalRef = useRef<number | null>(null)
  const startMsRef = useRef<number | null>(null)

  const tick = useCallback(() => {
    if (startMsRef.current !== null) {
      setElapsedMs(Date.now() - startMsRef.current)
    }
  }, [])

  const stopTimer = useCallback(() => {
    if (intervalRef.current !== null) {
      window.clearInterval(intervalRef.current)
      intervalRef.current = null
    }
  }, [])

  useEffect(() => {
    return () => stopTimer()
  }, [stopTimer])

  const handleStart = useCallback(() => {
    let start: number
    if (startInput.trim()) {
      const parsed = new Date(startInput)
      if (isNaN(parsed.getTime())) {
        toast.error('Enter a valid start time (e.g. 2025-01-01T14:30).')
        return
      }
      start = parsed.getTime()
    } else {
      start = Date.now()
    }
    startMsRef.current = start
    setStartMs(start)
    setElapsedMs(0)
    setRunning(true)
    stopTimer()
    intervalRef.current = window.setInterval(tick, 1000)
    tick()
  }, [startInput, stopTimer, tick])

  const handleStop = useCallback(() => {
    if (!running || startMsRef.current === null) return
    const finalMs = Date.now() - startMsRef.current
    stopTimer()
    const updated = {
      sessions: stats.sessions + 1,
      totalMs: stats.totalMs + finalMs,
    }
    setStats(updated)
    saveStats(updated)
    setRunning(false)
    setStartMs(null)
    setElapsedMs(0)
    startMsRef.current = null
    toast.success('Session logged.')
  }, [running, stats, stopTimer])

  const handleReset = useCallback(() => {
    stopTimer()
    setRunning(false)
    setStartMs(null)
    setElapsedMs(0)
    startMsRef.current = null
    setStartInput('')
  }, [stopTimer])

  const handleClearStats = useCallback(() => {
    setStats({ sessions: 0, totalMs: 0 })
    saveStats({ sessions: 0, totalMs: 0 })
    toast.success('Stats cleared.')
  }, [])

  const targetMs = settings.useTarget ? settings.targetMin * 60000 : 0
  const hasTarget = settings.useTarget && targetMs > 0
  const endTime = hasTarget && startMs !== null ? formatEndTime(startMs, settings.targetMin) : null
  const progressPct = hasTarget && startMs !== null ? Math.min(100, (elapsedMs / targetMs) * 100) : 0

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="All timing and session stats stay in this browser tab." />

      <div className="rounded-lg border bg-background p-4 text-center">
        <div className="font-mono text-4xl font-bold tabular-nums sm:text-5xl" aria-live="polite">
          {formatDuration(elapsedMs)}
        </div>
        <p className="mt-1 text-sm text-muted-foreground">
          {running ? 'Live now' : 'Not running'}
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="start-time">Start time (optional)</Label>
          <Input
            id="start-time"
            type="datetime-local"
            value={startInput}
            onChange={(e) => setStartInput(e.target.value)}
            disabled={running}
            className="min-h-11"
          />
          <p className="text-xs text-muted-foreground">Leave empty to use the current time.</p>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <Label htmlFor="use-target">Set target duration</Label>
            <Switch
              id="use-target"
              checked={settings.useTarget}
              onCheckedChange={(v) => set({ useTarget: v })}
            />
          </div>
          <Input
            id="target-min"
            type="number"
            min={1}
            value={settings.targetMin}
            onChange={(e) => set({ targetMin: Number(e.target.value) })}
            disabled={!settings.useTarget}
            className="min-h-11"
            aria-label="Target duration in minutes"
          />
          {endTime && (
            <p className="text-xs text-muted-foreground">
              Estimated end: <span className="font-medium text-foreground">{endTime}</span>
            </p>
          )}
        </div>
      </div>

      {hasTarget && startMs !== null && (
        <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
          <div
            className="h-full bg-primary transition-all duration-1000"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {!running ? (
          <Button onClick={handleStart} className="min-h-11 flex-1 sm:flex-none">
            Start
          </Button>
        ) : (
          <Button onClick={handleStop} variant="destructive" className="min-h-11 flex-1 sm:flex-none">
            Stop
          </Button>
        )}
        <Button onClick={handleReset} variant="outline" className="min-h-11 flex-1 sm:flex-none">
          Reset
        </Button>
      </div>

      <div className="rounded-lg border p-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-medium">Session stats</h3>
          <TwoStepClear
            question="Clear all session stats?"
            onErase={handleClearStats}
          />
        </div>
        <div className="mt-2 grid grid-cols-2 gap-2 text-sm">
          <div className="rounded-md bg-muted p-3">
            <p className="text-muted-foreground">Sessions</p>
            <p className="text-lg font-semibold">{stats.sessions}</p>
          </div>
          <div className="rounded-md bg-muted p-3">
            <p className="text-muted-foreground">Total time</p>
            <p className="text-lg font-semibold">{formatDuration(stats.totalMs)}</p>
          </div>
        </div>
      </div>
    </div>
  )
}