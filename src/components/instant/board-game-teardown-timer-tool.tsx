'use client'

// Board Game Teardown Timer — a stopwatch with preset phases for tearing down
// a board game. Rings a chime when each phase ends and saves session history
// to this browser's local storage (kontivo-board-game-teardown-timer-v1); the
// running timer itself is transient, only finished sessions persist. All
// logic runs on this device.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob, safeFilename } from '@/lib/download'

const DEFAULTS = {
  preset: 'standard',
  sortTokens: 4,
  shuffleCards: 2,
  packBox: 3,
}

const PRESETS = {
  standard: { sortTokens: 4, shuffleCards: 2, packBox: 3, label: 'Standard' },
  quick: { sortTokens: 2, shuffleCards: 1, packBox: 2, label: 'Quick' },
  deluxe: { sortTokens: 6, shuffleCards: 3, packBox: 4, label: 'Deluxe' },
}

interface Phase {
  name: string
  seconds: number
}

interface Session {
  game: string
  date: string
  phases: Phase[]
  totalSeconds: number
}

const STORAGE_KEY = 'kontivo-board-game-teardown-timer-v1'
const MAX_SESSIONS = 20

// Read the history back: every session must carry a non-empty game name and
// date string, phase rows of name plus finite seconds, and a finite total;
// sessions that fail are dropped and the list is capped at the newest
// MAX_SESSIONS entries. A book that is not an object with a sessions array
// counts as absent.
function loadStored(): Session[] | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed: unknown = JSON.parse(raw)
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return null
    const e = parsed as Record<string, unknown>
    if (!Array.isArray(e.sessions)) return null
    const sessions: Session[] = []
    for (const v of e.sessions.slice(-MAX_SESSIONS)) {
      if (typeof v !== 'object' || v === null || Array.isArray(v)) continue
      const r = v as Record<string, unknown>
      if (typeof r.game !== 'string' || r.game.length === 0 || typeof r.date !== 'string' || r.date.length === 0) continue
      if (typeof r.totalSeconds !== 'number' || !Number.isFinite(r.totalSeconds) || r.totalSeconds < 0) continue
      if (!Array.isArray(r.phases)) continue
      const phases: Phase[] = []
      let ok = true
      for (const p of r.phases.slice(0, 12)) {
        if (typeof p !== 'object' || p === null || Array.isArray(p)) { ok = false; break }
        const pr = p as Record<string, unknown>
        if (typeof pr.name !== 'string' || pr.name.length === 0 || typeof pr.seconds !== 'number' || !Number.isFinite(pr.seconds) || pr.seconds < 0) { ok = false; break }
        phases.push({ name: pr.name.slice(0, 60), seconds: pr.seconds })
      }
      if (!ok || phases.length === 0) continue
      sessions.push({ game: r.game.slice(0, 120), date: r.date.slice(0, 80), phases, totalSeconds: r.totalSeconds })
    }
    return sessions
  } catch {
    return null
  }
}

function chime() {
  const ctx = new AudioContext()
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = 'sine'
  osc.frequency.value = 880
  gain.gain.setValueAtTime(0.3, ctx.currentTime)
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.8)
  osc.connect(gain)
  gain.connect(ctx.destination)
  osc.start()
  osc.stop(ctx.currentTime + 0.8)
}

export function BoardGameTeardownTimerTool() {
  const [settings, set] = useToolSettings('board-game-teardown-timer', DEFAULTS)
  const [game, setGame] = useState('')
  const [running, setRunning] = useState(false)
  const [currentPhase, setCurrentPhase] = useState(0)
  const [elapsed, setElapsed] = useState(0)
  const [sessions, setSessions] = useState<Session[]>([])
  const [loaded, setLoaded] = useState(false)
  const [lastSession, setLastSession] = useState<Session | null>(null)
  // Armed by the history clear: the save effect skips one round so the wiped
  // key stays dead instead of being immediately rewritten with an empty list.
  const skipSaveRef = useRef(false)

  // Load once after mount, via the house deferred probe: the empty first
  // render keeps SSR and hydration identical, and history is only restored
  // when the key actually holds it.
  useEffect(() => {
    const t = window.setTimeout(() => {
      const stored = loadStored()
      if (stored) setSessions(stored)
      setLoaded(true)
    }, 0)
    return () => window.clearTimeout(t)
  }, [])

  useEffect(() => {
    if (!loaded) return
    if (skipSaveRef.current) {
      skipSaveRef.current = false
      return
    }
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ sessions: sessions.slice(-MAX_SESSIONS) }))
    } catch {
      /* storage full or blocked, the tab still works, it just won't persist */
    }
  }, [sessions, loaded])

  const phases = useMemo(() => {
    const p = PRESETS[settings.preset as keyof typeof PRESETS] ?? PRESETS.standard
    return [
      { name: 'Sort tokens', minutes: settings.sortTokens || p.sortTokens },
      { name: 'Shuffle cards', minutes: settings.shuffleCards || p.shuffleCards },
      { name: 'Pack box', minutes: settings.packBox || p.packBox },
    ]
  }, [settings])

  const phaseSeconds = useMemo(() => phases.map((p) => p.minutes * 60), [phases])
  const totalSeconds = useMemo(() => phaseSeconds.reduce((a, b) => a + b, 0), [phaseSeconds])

  const start = useCallback(() => {
    if (!game.trim()) {
      toast.error('Enter a game name first.')
      return
    }
    setRunning(true)
    setCurrentPhase(0)
    setElapsed(0)
    setLastSession(null)
  }, [game])

  const tick = useCallback(() => {
    if (!running) return
    setElapsed((prev) => {
      const next = prev + 1
      if (next >= phaseSeconds[currentPhase]) {
        chime()
        if (currentPhase < phases.length - 1) {
          toast.success(`${phases[currentPhase].name} done — moving on!`)
          setCurrentPhase((p) => p + 1)
          return 0
        } else {
          const session: Session = {
            game: game.trim(),
            date: new Date().toLocaleString(),
            phases: phases.map((p, i) => ({ name: p.name, seconds: phaseSeconds[i] })),
            totalSeconds: totalSeconds,
          }
          setRunning(false)
          setLastSession(session)
          setSessions((prev) => [...prev, session])
          toast.success('Teardown complete!')
          return 0
        }
      }
      return next
    })
  }, [running, currentPhase, phaseSeconds, phases, totalSeconds, game])

  useEffect(() => {
    if (!running) return
    const id = setInterval(tick, 1000)
    return () => clearInterval(id)
  }, [running, tick])

  const formatTime = (s: number) => {
    const m = Math.floor(s / 60)
    const sec = s % 60
    return `${m}:${sec.toString().padStart(2, '0')}`
  }

  const summaryText = useCallback(() => {
    if (!lastSession) return ''
    const lines = [
      `Board Game Teardown — ${lastSession.game}`,
      `Date: ${lastSession.date}`,
      '',
      ...lastSession.phases.map((p) => `${p.name}: ${formatTime(p.seconds)}`),
      '',
      `Total time: ${formatTime(lastSession.totalSeconds)}`,
    ]
    return lines.join('\n')
  }, [lastSession])

  const copySummary = useCallback(() => {
    const text = summaryText()
    if (!text) {
      toast.error('Finish a session first to copy a summary.')
      return
    }
    copyWithFeedback(text)
  }, [summaryText])

  const downloadSummary = useCallback(() => {
    const text = summaryText()
    if (!text) {
      toast.error('Finish a session first to download a summary.')
      return
    }
    downloadBlob(new Blob([text], { type: 'text/plain' }), `teardown-${safeFilename(lastSession!.game)}.txt`)
  }, [summaryText, lastSession])

  const clearHistory = useCallback(() => {
    skipSaveRef.current = true
    try {
      window.localStorage.removeItem(STORAGE_KEY)
    } catch {
      /* blocked, the state still clears */
    }
    setSessions([])
    toast.success('History cleared.')
  }, [])

  const progress = running ? (elapsed / phaseSeconds[currentPhase]) * 100 : 0

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your game names, phase times, and history stay entirely on this device." />

      <div className="space-y-2">
        <Label htmlFor="game">Game name</Label>
        <Input
          id="game"
          value={game}
          onChange={(e) => setGame(e.target.value)}
          placeholder="e.g. Settlers of Catan"
          className="min-h-11"
          disabled={running}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="preset">Preset</Label>
        <Select value={settings.preset} onValueChange={(v) => set({ preset: v })} disabled={running}>
          <SelectTrigger id="preset" className="min-h-11 w-full">
            <SelectValue placeholder="Select preset" />
          </SelectTrigger>
          <SelectContent>
            {Object.entries(PRESETS).map(([key, p]) => (
              <SelectItem key={key} value={key}>{p.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {phases.map((p, i) => (
          <div key={p.name} className="space-y-2">
            <Label htmlFor={`phase-${i}`}>{p.name} (minutes)</Label>
            <Input
              id={`phase-${i}`}
              type="number"
              min={1}
              max={60}
              value={i === 0 ? settings.sortTokens : i === 1 ? settings.shuffleCards : settings.packBox}
              onChange={(e) => {
                const v = Math.max(1, Math.min(60, Number(e.target.value) || 1))
                if (i === 0) set({ sortTokens: v })
                else if (i === 1) set({ shuffleCards: v })
                else set({ packBox: v })
              }}
              className="min-h-11"
              disabled={running}
            />
          </div>
        ))}
      </div>

      {running ? (
        <Card>
          <CardContent className="space-y-3 pt-6">
            <div className="flex items-center justify-between">
              <Badge>{phases[currentPhase].name}</Badge>
              <span className="font-mono text-2xl">{formatTime(elapsed)} / {formatTime(phaseSeconds[currentPhase])}</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
              <div className="h-full bg-primary transition-all" style={{ width: `${progress}%` }} />
            </div>
            <Button variant="outline" className="min-h-11 w-full" onClick={() => setRunning(false)}>
              Stop
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Button onClick={start} className="min-h-11 w-full sm:w-auto">
          Start teardown
        </Button>
      )}

      {lastSession && (
        <Card>
          <CardContent className="space-y-3 pt-6">
            <h3 className="font-semibold">Session complete — {lastSession.game}</h3>
            <div className="space-y-1 text-sm">
              {lastSession.phases.map((p) => (
                <div key={p.name} className="flex justify-between">
                  <span>{p.name}</span>
                  <span className="font-mono">{formatTime(p.seconds)}</span>
                </div>
              ))}
              <Separator />
              <div className="flex justify-between font-semibold">
                <span>Total</span>
                <span className="font-mono">{formatTime(lastSession.totalSeconds)}</span>
              </div>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button onClick={copySummary} className="min-h-11 flex-1">Copy summary</Button>
              <Button variant="outline" onClick={downloadSummary} className="min-h-11 flex-1">Download .txt</Button>
            </div>
          </CardContent>
        </Card>
      )}

      {sessions.length > 0 && (
        <Card>
          <CardContent className="space-y-3 pt-6">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold">History ({sessions.length})</h3>
              <TwoStepClear
                question="Clear all session history?"
                onErase={clearHistory}
                confirmLabel="Clear"
                keepLabel="Cancel"
              />
            </div>
            <div className="max-h-48 space-y-2 overflow-y-auto">
              {sessions.slice().reverse().map((s, i) => (
                <div key={i} className="rounded-md border p-3 text-sm">
                  <div className="flex justify-between font-medium">
                    <span>{s.game}</span>
                    <span className="text-muted-foreground">{s.date}</span>
                  </div>
                  <div className="mt-1 text-muted-foreground">
                    Total {formatTime(s.totalSeconds)} — {s.phases.map((p) => `${p.name} ${formatTime(p.seconds)}`).join(' · ')}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}