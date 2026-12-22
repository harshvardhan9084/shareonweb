'use client'

// Breathing Guide: the named breath patterns paced on performance.now()
// timestamps inside a requestAnimationFrame loop — the same throttle-proof
// discipline Timer Studio runs, because an interval-counter timer drifts
// exactly when a phone locks its screen, which is when someone is most likely
// to be mid-breath. A disc scales with the phase; an optional soft WebAudio
// tone marks each change; nothing is stored and nothing is medical advice.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { PrivacyStrip } from '@/components/instant/instant-kit'

interface Pattern {
  id: string
  label: string
  /** The four phases in order; 0 skips the phase. */
  inhale: number
  hold: number
  exhale: number
  holdAfter: number
  note: string
}

const PATTERNS: Pattern[] = [
  {
    id: 'box',
    label: 'Box 4-4-4-4',
    inhale: 4,
    hold: 4,
    exhale: 4,
    holdAfter: 4,
    note: 'the seal pattern: four equal walls, in, hold, out, hold',
  },
  {
    id: '478',
    label: '4-7-8',
    inhale: 4,
    hold: 7,
    exhale: 8,
    holdAfter: 0,
    note: 'the long-exhale settle-down pattern',
  },
  {
    id: 'resonant',
    label: 'Resonant 5.5-5.5',
    inhale: 5.5,
    exhale: 5.5,
    hold: 0,
    holdAfter: 0,
    note: 'the coherent pace the research names, no holds',
  },
]

interface Phase {
  kind: 'inhale' | 'hold' | 'exhale' | 'holdAfter'
  label: string
  seconds: number
}

function phasesOf(p: Pattern): Phase[] {
  const all: Phase[] = [
    { kind: 'inhale', label: 'Breathe in', seconds: p.inhale },
    { kind: 'hold', label: 'Hold', seconds: p.hold },
    { kind: 'exhale', label: 'Breathe out', seconds: p.exhale },
    { kind: 'holdAfter', label: 'Hold', seconds: p.holdAfter },
  ]
  return all.filter((ph) => ph.seconds > 0)
}

function customPattern(inhale: number, hold: number, exhale: number, holdAfter: number): Pattern {
  return {
    id: 'custom',
    label: 'Custom',
    inhale,
    hold,
    exhale,
    holdAfter,
    note: 'a phase set to zero is skipped, and the sequence below is the one that runs',
  }
}

const CYCLE_MS = 1000

export function BreathingGuideTool() {
  const [patternId, setPatternId] = useState('box')
  const [custom, setCustom] = useState({ inhale: '4', hold: '4', exhale: '6', holdAfter: '0' })
  const [running, setRunning] = useState(false)
  const [tone, setTone] = useState(false)
  const [tick, setTick] = useState(0) // forces re-render each frame while running

  const rafRef = useRef<number | null>(null)
  const startedAtRef = useRef<number | null>(null)
  const pausedElapsedRef = useRef(0)
  const lastPhaseRef = useRef(-1)
  const audioRef = useRef<AudioContext | null>(null)

  const pattern = useMemo<Pattern>(() => {
    if (patternId !== 'custom') {
      const p = PATTERNS.find((x) => x.id === patternId)
      return p ?? PATTERNS[0]
    }
    return customPattern(
      Number.parseFloat(custom.inhale) || 0,
      Number.parseFloat(custom.hold) || 0,
      Number.parseFloat(custom.exhale) || 0,
      Number.parseFloat(custom.holdAfter) || 0,
    )
  }, [patternId, custom])

  const phases = useMemo(() => phasesOf(pattern), [pattern])
  const cycleSeconds = useMemo(() => phases.reduce((sum, ph) => sum + ph.seconds, 0), [phases])

  const elapsed = running && startedAtRef.current !== null ? (performance.now() - startedAtRef.current) / CYCLE_MS + pausedElapsedRef.current : pausedElapsedRef.current
  const totalInCycle = cycleSeconds > 0 ? elapsed % cycleSeconds : 0
  const cyclesDone = cycleSeconds > 0 ? Math.floor(elapsed / cycleSeconds) : 0

  // Walk the phases to find where the elapsed second sits.
  let phaseIndex = 0
  let phaseElapsed = totalInCycle
  for (let i = 0; i < phases.length; i++) {
    if (phaseElapsed < phases[i].seconds) {
      phaseIndex = i
      break
    }
    phaseElapsed -= phases[i].seconds
    if (i === phases.length - 1) phaseIndex = phases.length - 1
  }
  const phase = phases[phaseIndex]
  const secondsLeft = phase ? Math.max(0, phase.seconds - phaseElapsed) : 0

  const playTone = useCallback(() => {
    if (!tone) return
    try {
      audioRef.current ??= new AudioContext()
      const ctx = audioRef.current
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.frequency.value = 528
      gain.gain.setValueAtTime(0.0, ctx.currentTime)
      gain.gain.linearRampToValueAtTime(0.05, ctx.currentTime + 0.02)
      gain.gain.linearRampToValueAtTime(0.0, ctx.currentTime + 0.25)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start()
      osc.stop(ctx.currentTime + 0.3)
    } catch {
      // Audio may be unavailable; the visual guide carries the pattern alone.
    }
  }, [tone])

  // The rAF loop: tick the render each frame while running. Timestamp math
  // above stays pure, so a throttled tab loses frames, not the pattern.
  useEffect(() => {
    if (!running) {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current)
        rafRef.current = null
      }
      return
    }
    startedAtRef.current = performance.now()
    const frame = () => {
      setTick((t) => t + 1)
      rafRef.current = requestAnimationFrame(frame)
    }
    rafRef.current = requestAnimationFrame(frame)
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current)
      rafRef.current = null
      startedAtRef.current = null
    }
  }, [running])

  // Pause keeps the elapsed seconds; the tone marks a phase change only while
  // the pattern is actually running.
  useEffect(() => {
    if (!running || !phase) return
    if (lastPhaseRef.current !== phaseIndex) {
      lastPhaseRef.current = phaseIndex
      playTone()
    }
  }, [tick, running, phaseIndex, phase, playTone])

  const start = () => {
    if (pausedElapsedRef.current <= 0) {
      // A fresh start banks nothing; a resume keeps the banked seconds and
      // continues from the same timestamp the pause froze.
      lastPhaseRef.current = -1
    }
    setRunning(true)
  }
  const pause = () => {
    pausedElapsedRef.current = elapsed
    setRunning(false)
  }
  const reset = () => {
    pausedElapsedRef.current = 0
    lastPhaseRef.current = -1
    setRunning(false)
  }

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        void audioRef.current.close().catch(() => {})
        audioRef.current = null
      }
    }
  }, [])

  // Reset the phase marker when the pattern changes mid-run.
  useEffect(() => {
    lastPhaseRef.current = -1
  }, [patternId, custom])

  if (!phase || cycleSeconds === 0) {
    return (
      <div className="space-y-4">
        <PatternPicker patternId={patternId} setPatternId={setPatternId} custom={custom} setCustom={setCustom} />
        <p className="rounded-xl border bg-card p-4 text-sm text-muted-foreground" aria-live="polite">
          every phase is zero — give at least one of them seconds, and the pattern comes back
        </p>
        <PrivacyStrip detail="The phase arithmetic runs on performance.now() timestamps in a requestAnimationFrame loop in this tab, with no library and no network call. Nothing is stored — no localStorage key exists, so reload returns the panel to its first pattern." />
      </div>
    )
  }

  const scale = phase.kind === 'inhale' || phase.kind === 'hold' ? 1.35 : 1
  // Holds after an inhale stay expanded; holds after an exhale stay
  // contracted — the disc holds where the previous phase left it.
  const transitionSeconds = phase.kind === 'inhale' || phase.kind === 'exhale' ? phase.seconds : 0.4

  return (
    <div className="space-y-4">
      <PatternPicker patternId={patternId} setPatternId={setPatternId} custom={custom} setCustom={setCustom} />

      <div
        className="relative flex flex-col items-center justify-center rounded-xl border border-primary/40 bg-primary/5 p-8"
        data-testid="breathing-phase"
        aria-live="polite"
      >
        <div
          className="mb-4 rounded-full bg-primary/20"
          style={{
            width: '8.5rem',
            height: '8.5rem',
            transform: running ? `scale(${scale})` : 'scale(1)',
            transition: `transform ${transitionSeconds}s ease-in-out`,
          }}
        />
        <p className="font-display text-3xl font-semibold tracking-[-0.02em]">{running ? phase.label : 'Ready'}</p>
        <p className="mt-1 text-sm text-muted-foreground tabular-nums" data-testid="breathing-seconds">
          {running ? `${secondsLeft.toFixed(1)}s left in this phase` : `the disc follows ${pattern.label.toLowerCase()} when you press start`}
        </p>
        <p className="mt-1 text-xs text-muted-foreground tabular-nums" data-testid="breathing-cycle">
          {cyclesDone} {cyclesDone === 1 ? 'cycle' : 'cycles'} complete · each cycle is {cycleSeconds} {cycleSeconds === 1 ? 'second' : 'seconds'}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {running ? (
          <Button type="button" size="sm" onClick={pause}>
            Pause
          </Button>
        ) : (
          <Button type="button" size="sm" onClick={start} disabled={cycleSeconds === 0}>
            {pausedElapsedRef.current > 0 ? 'Resume' : 'Start'}
          </Button>
        )}
        <Button type="button" variant="outline" size="sm" onClick={reset}>
          Reset
        </Button>
        <Button
          type="button"
          variant={tone ? 'default' : 'outline'}
          size="sm"
          aria-pressed={tone}
          onClick={() => setTone((t) => !t)}
        >
          Tone on phase change {tone ? 'on' : 'off'}
        </Button>
        <p className="text-xs text-muted-foreground">{pattern.note}</p>
      </div>

      <p className="rounded-lg border bg-muted/40 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
        This is a pacing aid, not medical advice — breath patterns can make some people dizzy, and stopping is the right
        answer to dizziness, not pushing through. The timing is timestamp math, so a locked phone costs frames, not the
        pattern.
      </p>

      <PrivacyStrip detail="The phase arithmetic runs on performance.now() timestamps in a requestAnimationFrame loop in this tab, and the optional tone is a synthesized oscillator — no audio file, no network code. Nothing is stored — no localStorage key exists, so reload returns the panel to its first pattern." />
    </div>
  )
}

function PatternPicker({
  patternId,
  setPatternId,
  custom,
  setCustom,
}: {
  patternId: string
  setPatternId: (id: string) => void
  custom: { inhale: string; hold: string; exhale: string; holdAfter: string }
  setCustom: (v: { inhale: string; hold: string; exhale: string; holdAfter: string }) => void
}) {
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Breathing pattern">
        {[...PATTERNS, { id: 'custom', label: 'Custom', note: '' }].map((p) => (
          <Button
            key={p.id}
            type="button"
            variant={patternId === p.id ? 'default' : 'outline'}
            size="sm"
            aria-pressed={patternId === p.id}
            onClick={() => setPatternId(p.id)}
          >
            {p.label}
          </Button>
        ))}
      </div>
      {patternId === 'custom' && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {(
            [
              ['inhale', 'Inhale (s)'],
              ['hold', 'Hold (s)'],
              ['exhale', 'Exhale (s)'],
              ['holdAfter', 'Hold after (s)'],
            ] as const
          ).map(([key, label]) => (
            <div key={key} className="space-y-1.5">
              <Label htmlFor={`custom-${key}`}>{label}</Label>
              <Input
                id={`custom-${key}`}
                inputMode="decimal"
                value={custom[key]}
                onChange={(e) => setCustom({ ...custom, [key]: e.target.value })}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
