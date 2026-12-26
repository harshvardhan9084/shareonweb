'use client'

// Study Session Timer — track study time per subject with daily totals.
// All logic and storage are local to this device; nothing leaves the tab.

import { useCallback, useEffect, useRef, useState } from 'react'
import { Play, Pause, Square, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const SUBJECTS = ['Math', 'Science', 'History', 'Language', 'Other']
const STORAGE_KEY = 'sow-study-timer-sessions-v1'

interface Session {
  subject: string
  seconds: number
  date: string // YYYY-MM-DD
}

function formatDuration(totalSeconds: number): string {
  const h = Math.floor(totalSeconds / 3600)
  const m = Math.floor((totalSeconds % 3600) / 60)
  const s = totalSeconds % 60
  if (h > 0) return `${h}h ${m}m`
  if (m > 0) return `${m}m ${s}s`
  return `${s}s`
}

export function StudyTimerTool() {
  const settings = useToolSettings('sow-study-timer-settings-v1', {
    subject: SUBJECTS[0],
    customSubject: '',
  })

  const [sessions, setSessions] = useState<Session[]>([])
  const [running, setRunning] = useState(false)
  const [elapsed, setElapsed] = useState(0)
  const [pausedAt, setPausedAt] = useState(0)
  const timerRef = useRef<number | null>(null)

  const activeSubject = settings.customSubject.trim() || settings.subject

  // Load sessions on mount
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (raw) setSessions(JSON.parse(raw) as Session[])
    } catch {
      // Corrupt storage — start fresh
    }
  }, [])

  // Persist sessions whenever they change
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions))
  }, [sessions])

  // Timer tick
  useEffect(() => {
    if (!running) return
    const start = Date.now() - elapsed * 1000
    timerRef.current = window.setInterval(() => {
      setElapsed(Math.floor((Date.now() - start) / 1000))
    }, 250)
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current)
    }
  }, [running, elapsed])

  const startTimer = useCallback(() => {
    if (!activeSubject) {
      toast.error('Pick or type a subject first.')
      return
    }
    setRunning(true)
    setPausedAt(0)
  }, [activeSubject])

  const pauseTimer = useCallback(() => {
    setRunning(false)
    setPausedAt(elapsed)
  }, [elapsed])

  const stopTimer = useCallback(() => {
    if (elapsed < 5) {
      toast.error('Session too short — it needs at least 5 seconds.')
      setElapsed(0)
      setRunning(false)
      return
    }
    const today = new Date().toISOString().slice(0, 10)
    setSessions((prev) => [...prev, { subject: activeSubject, seconds: elapsed, date: today }])
    setElapsed(0)
    setRunning(false)
    setPausedAt(0)
    toast.success(`Saved ${formatDuration(elapsed)} for ${activeSubject}.`)
  }, [elapsed, activeSubject])

  const removeSession = useCallback((index: number) => {
    setSessions((prev) => prev.filter((_, i) => i !== index))
  }, [])

  const todayKey = new Date().toISOString().slice(0, 10)
  const todaySessions = sessions.filter((s) => s.date === todayKey)
  const todayTotal = todaySessions.reduce((sum, s) => sum + s.seconds, 0)

  const subjectTotals = todaySessions.reduce<Record<string, number>>((acc, s) => {
    acc[s.subject] = (acc[s.subject] || 0) + s.seconds
    return acc
  }, {})

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Sessions are stored only in this browser. Nothing is sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="subject-select">Subject</Label>
        <div className="flex flex-wrap gap-2">
          {SUBJECTS.map((s) => (
            <Button
              key={s}
              type="button"
              variant={activeSubject === s && !settings.customSubject.trim() ? 'default' : 'outline'}
              size="sm"
              className="min-h-11"
              onClick={() => {
                settings.subject = s
                settings.customSubject = ''
              }}
            >
              {s}
            </Button>
          ))}
        </div>
        <div className="flex gap-2">
          <Input
            id="custom-subject"
            placeholder="Or type a custom subject…"
            value={settings.customSubject}
            onChange={(e) => {
              settings.customSubject = e.target.value
              if (e.target.value.trim()) settings.subject = ''
            }}
            className="min-h-11 flex-1"
          />
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="min-h-11 min-w-11"
            onClick={() => {
              settings.customSubject = ''
              settings.subject = SUBJECTS[0]
            }}
            aria-label="Clear custom subject"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <Card>
        <CardContent className="flex flex-col items-center gap-4 py-6">
          <div className="text-5xl font-bold tabular-nums">{formatDuration(elapsed)}</div>
          <Badge variant="secondary" className="text-sm">{activeSubject || 'No subject'}</Badge>
          <div className="flex gap-2">
            {!running ? (
              <Button onClick={startTimer} className="min-h-11 min-w-32">
                <Play className="mr-2 h-4 w-4" /> Start
              </Button>
            ) : (
              <Button onClick={pauseTimer} variant="outline" className="min-h-11 min-w-32">
                <Pause className="mr-2 h-4 w-4" /> Pause
              </Button>
            )}
            <Button onClick={stopTimer} variant="destructive" className="min-h-11 min-w-32">
              <Square className="mr-2 h-4 w-4" /> Stop
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Today's Totals</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">Total study time</span>
            <span className="text-lg font-semibold">{formatDuration(todayTotal)}</span>
          </div>
          {Object.entries(subjectTotals).length > 0 && (
            <div className="space-y-2">
              {Object.entries(subjectTotals).map(([subject, seconds]) => (
                <div key={subject} className="flex items-center justify-between rounded-md border px-3 py-2">
                  <span className="text-sm">{subject}</span>
                  <span className="text-sm font-medium tabular-nums">{formatDuration(seconds)}</span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Recent Sessions</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {sessions.length === 0 ? (
            <p className="text-sm text-muted-foreground">No sessions yet. Start your first one above.</p>
          ) : (
            sessions.slice(-5).reverse().map((s, idx) => {
              const globalIndex = sessions.length - 1 - idx
              return (
                <div key={globalIndex} className="flex items-center justify-between gap-2 rounded-md border px-3 py-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{s.subject}</p>
                    <p className="text-xs text-muted-foreground">{s.date}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm tabular-nums">{formatDuration(s.seconds)}</span>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-9 w-9"
                      onClick={() => removeSession(globalIndex)}
                      aria-label={`Delete ${s.subject} session`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              )
            })
          )}
        </CardContent>
      </Card>
    </div>
  )
}
