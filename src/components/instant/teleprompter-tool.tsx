'use client'

// Teleprompter: the reading surface for the recording happening in another
// window. The script is pasted, a words-per-minute speed is set, and the words
// scroll at a rate the reader can keep up with. The scroll engine is the same
// discipline Timer Studio runs on: performance.now() timestamps inside a
// requestAnimationFrame loop, so a throttled tab cannot drift the read. Mirror
// mode flips the surface horizontally for beam-splitter rigs; fullscreen is
// for the phone propped beside the camera. The honest scope: this page is a
// reader, not a camera — the recorder runs elsewhere, and the script lives in
// this tab and nowhere else. No storage: reload wipes it.
import { useEffect, useMemo, useRef, useState } from 'react'
import { Eraser, Maximize2, Pause, Play, RotateCcw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { PrivacyStrip } from '@/components/instant/instant-kit'

type Phase = 'idle' | 'countdown' | 'reading' | 'paused' | 'done'

interface WakeLockLike {
  release: () => Promise<void>
}
type NavWithWakeLock = Navigator & {
  wakeLock?: { request: (type: 'screen') => Promise<WakeLockLike> }
}

const DEFAULTS = {
  script:
    'The script goes here. Paste your own, or read this one out loud to feel the speed.\n\nSet the words-per-minute until the scroll matches the pace you actually speak at \u2014 the number most people settle into sits between 120 and 180. Press start, breathe through the countdown, and read the line in front of you.\n\nThe estimate above told you how long this take runs at the current speed. If the video needs to be shorter, the honest lever is the script, not the speed.',
  wpm: 160,
  fontPx: 28,
  widthPx: 760,
  mirror: false,
}

function fmtClock(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60)
  const s = Math.round(totalSeconds % 60)
  return `${m} min ${String(s).padStart(2, '0')} s`
}

export function TeleprompterTool() {
  const [script, setScript] = useState(DEFAULTS.script)
  const [wpm, setWpm] = useState(DEFAULTS.wpm)
  const [fontPx, setFontPx] = useState(DEFAULTS.fontPx)
  const [widthPx, setWidthPx] = useState(DEFAULTS.widthPx)
  const [mirror, setMirror] = useState(DEFAULTS.mirror)
  const [phase, setPhase] = useState<Phase>('idle')
  const [countdown, setCountdown] = useState(3)
  const [progress, setProgress] = useState(0)

  const surfaceRef = useRef<HTMLDivElement>(null)
  const shellRef = useRef<HTMLDivElement>(null)
  const rafRef = useRef(0)
  const lastTsRef = useRef(0)
  const elapsedRef = useRef(0)
  const wpmRef = useRef(wpm)
  const wordsRef = useRef(0)
  const wakeRef = useRef<WakeLockLike | null>(null)

  const words = useMemo(() => script.split(/\s+/).filter(Boolean).length, [script])
  const estimateSeconds = words > 0 ? (words / wpm) * 60 : NaN

  useEffect(() => {
    wpmRef.current = wpm
    wordsRef.current = words
  }, [wpm, words])

  // The scroll engine: timestamp deltas accumulated in a rAF loop, converted
  // to a word position and then to a scrollTop. Throttling costs a frame, not
  // the rate.
  useEffect(() => {
    if (phase !== 'reading') return
    lastTsRef.current = performance.now()
    const tick = (ts: number) => {
      const dt = ts - lastTsRef.current
      lastTsRef.current = ts
      elapsedRef.current += dt
      const total = wordsRef.current
      if (total === 0) {
        setPhase('done')
        return
      }
      const shown = (elapsedRef.current / 60000) * wpmRef.current
      const p = Math.min(1, shown / total)
      setProgress(p)
      const el = surfaceRef.current
      if (el) el.scrollTop = p * (el.scrollHeight - el.clientHeight)
      if (p >= 1) {
        setPhase('done')
        return
      }
      rafRef.current = requestAnimationFrame(tick)
    }
    rafRef.current = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafRef.current)
  }, [phase])

  useEffect(() => {
    if (phase !== 'countdown') return
    const t = setTimeout(() => {
      if (countdown <= 1) setPhase('reading')
      else setCountdown(countdown - 1)
    }, 900)
    return () => clearTimeout(t)
  }, [phase, countdown])

  // The wake-lock lives exactly as long as the read does.
  useEffect(() => {
    const nav = navigator as NavWithWakeLock
    let stale = false
    if (phase === 'reading' && nav.wakeLock) {
      nav.wakeLock
        .request('screen')
        .then((sentinel) => {
          if (stale) void sentinel.release()
          else wakeRef.current = sentinel
        })
        .catch(() => {})
    }
    return () => {
      stale = true
      wakeRef.current?.release().catch(() => {})
      wakeRef.current = null
    }
  }, [phase])

  const startReading = () => {
    if (words === 0) return
    elapsedRef.current = 0
    setProgress(0)
    setCountdown(3)
    setPhase('countdown')
  }
  const stopAll = () => {
    setPhase('idle')
    elapsedRef.current = 0
    setProgress(0)
    if (surfaceRef.current) surfaceRef.current.scrollTop = 0
  }
  const togglePause = () => setPhase((p) => (p === 'paused' ? 'reading' : 'paused'))
  const nudgeWpm = (delta: number) => setWpm((w) => Math.min(300, Math.max(60, w + delta)))
  const goFullscreen = () => {
    const el = shellRef.current
    if (!el) return
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => {})
    else void el.requestFullscreen().catch(() => {})
  }
  const loadSample = () => {
    setScript(DEFAULTS.script)
    setWpm(DEFAULTS.wpm)
    setFontPx(DEFAULTS.fontPx)
    setWidthPx(DEFAULTS.widthPx)
    setMirror(DEFAULTS.mirror)
    stopAll()
  }

  const rolling = phase === 'reading' || phase === 'paused'

  return (
    <div className="space-y-4">
      {phase === 'idle' && (
        <div className="flex justify-between gap-2">
          <Button type="button" variant="ghost" size="sm" onClick={loadSample}>
            Try a sample
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              setScript('')
              stopAll()
            }}
          >
            <Eraser className="size-3.5" aria-hidden="true" /> Clear all
          </Button>
        </div>
      )}

      {phase === 'idle' ? (
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="teleprompter-script">Your script</Label>
            <Textarea
              id="teleprompter-script"
              data-testid="teleprompter-script"
              value={script}
              onChange={(e) => setScript(e.target.value)}
              placeholder="Paste the words you will read on camera"
              className="min-h-40 font-mono text-sm"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="teleprompter-wpm">
                Speed: {wpm} words per minute
              </Label>
              <Input
                id="teleprompter-wpm"
                type="range"
                min={60}
                max={300}
                step={5}
                value={wpm}
                onChange={(e) => setWpm(Number(e.target.value))}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="teleprompter-font">
                Text size: {fontPx} px
              </Label>
              <Input
                id="teleprompter-font"
                type="range"
                min={18}
                max={64}
                step={2}
                value={fontPx}
                onChange={(e) => setFontPx(Number(e.target.value))}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="teleprompter-width">
                Line width: {widthPx} px
              </Label>
              <Input
                id="teleprompter-width"
                type="range"
                min={420}
                max={1200}
                step={20}
                value={widthPx}
                onChange={(e) => setWidthPx(Number(e.target.value))}
              />
            </div>
            <div className="flex items-center justify-between gap-3 rounded-xl border bg-card px-4 py-3">
              <Label htmlFor="teleprompter-mirror">Mirror (beam-splitter rigs)</Label>
              <Switch
                id="teleprompter-mirror"
                checked={mirror}
                onCheckedChange={setMirror}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <p data-testid="teleprompter-estimate" aria-live="polite" className="text-sm text-muted-foreground">
              {words > 0
                ? `${words.toLocaleString('en-US')} words \u00b7 about ${fmtClock(estimateSeconds)} at ${wpm} wpm`
                : 'paste a script to see the word count and the estimated run time'}
            </p>
            <Button type="button" onClick={startReading} disabled={words === 0}>
              <Play className="size-4" aria-hidden="true" /> Start reading
            </Button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div ref={shellRef} className="space-y-4 rounded-xl border bg-card p-2 sm:p-4">
            <div
              ref={surfaceRef}
              data-testid="teleprompter-surface"
              className="relative h-72 overflow-y-auto rounded-lg border bg-background px-6 py-5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
              style={{ transform: mirror ? 'scaleX(-1)' : undefined }}
              aria-live="off"
            >
              {phase === 'countdown' ? (
                <p className="flex h-full items-center justify-center font-display text-6xl font-semibold">
                  {countdown}
                </p>
              ) : (
                <p
                  className="whitespace-pre-wrap"
                  style={{
                    fontSize: `${fontPx}px`,
                    lineHeight: 1.5,
                    maxWidth: `${widthPx}px`,
                    margin: '0 auto',
                  }}
                >
                  {script}
                </p>
              )}
            </div>

            <p data-testid="teleprompter-progress" aria-live="polite" className="px-1 text-xs text-muted-foreground">
              {phase === 'done'
                ? 'the read reached the end of the script'
                : `${Math.round(progress * 100)}% \u00b7 about ${Math.max(
                    0,
                    Math.round(words - progress * words),
                  ).toLocaleString('en-US')} words remaining \u00b7 ${wpm} wpm`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {phase === 'reading' && (
              <Button type="button" variant="outline" size="sm" onClick={togglePause}>
                <Pause className="size-3.5" aria-hidden="true" /> Pause
              </Button>
            )}
            {phase === 'paused' && (
              <Button type="button" variant="outline" size="sm" onClick={togglePause}>
                <Play className="size-3.5" aria-hidden="true" /> Resume
              </Button>
            )}
            {rolling && (
              <>
                <Button type="button" variant="outline" size="sm" onClick={() => nudgeWpm(-10)}>
                  {'\u221210 wpm'}
                </Button>
                <Button type="button" variant="outline" size="sm" onClick={() => nudgeWpm(10)}>
                  +10 wpm
                </Button>
              </>
            )}
            <Button type="button" variant="outline" size="sm" onClick={goFullscreen}>
              <Maximize2 className="size-3.5" aria-hidden="true" /> Fullscreen
            </Button>
            <Button type="button" variant="ghost" size="sm" onClick={stopAll}>
              <RotateCcw className="size-3.5" aria-hidden="true" /> Back to the editor
            </Button>
          </div>
        </div>
      )}

      <p className="rounded-lg border bg-muted/40 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
        This page is a reader, not a camera: the recorder runs in another window or tab (the
        site&apos;s own Screen Recorder is one option), and the wake-lock keeps a phone screen
        awake while the read runs. The scroll is driven by timestamp deltas, so a throttled tab
        costs a frame, not the rate. The script lives in this tab and nowhere else.
      </p>

      <PrivacyStrip detail="The scroll is timestamp arithmetic computed in this tab per animation frame \u2014 nothing is sent anywhere, nothing is recorded, and nothing is stored. There is no localStorage key, so reload clears the script entirely." />
    </div>
  )
}
