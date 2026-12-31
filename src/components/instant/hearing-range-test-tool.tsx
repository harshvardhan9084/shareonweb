'use client'

// Hearing Range Test — a 30-second frequency sweep that finds the highest
// frequency you can hear. Uses the Web Audio API entirely on this device.

import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { copyWithFeedback, PrivacyStrip, downloadBlob } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { volume: 0.4 }

const SWEEP_DURATION = 30 // seconds
const START_FREQ = 20
const END_FREQ = 20000

export function HearingRangeTestTool() {
  const [settings, set] = useToolSettings('hearing-range-test', DEFAULTS)
  const [running, setRunning] = useState(false)
  const [result, setResult] = useState<number | null>(null)
  const [elapsed, setElapsed] = useState(0)
  const audioCtxRef = useRef<AudioContext | null>(null)
  const oscRef = useRef<OscillatorNode | null>(null)
  const gainRef = useRef<GainNode | null>(null)
  const startTimeRef = useRef(0)
  const rafRef = useRef<number | null>(null)
  const finishedRef = useRef(false)

  // Stop everything on unmount
  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
      if (audioCtxRef.current) audioCtxRef.current.close()
    }
  }, [])

  const updateElapsed = useCallback(() => {
    function tick() {
      const now = (audioCtxRef.current?.currentTime ?? 0) - startTimeRef.current
      const t = Math.min(now, SWEEP_DURATION)
      setElapsed(t)
      if (t >= SWEEP_DURATION && !finishedRef.current) {
        finishedRef.current = true
        setRunning(false)
        setResult(END_FREQ)
        toast.info('Sweep complete — you heard the full range!')
      }
      if (running) {
        rafRef.current = requestAnimationFrame(tick)
      }
    }
    tick()
  }, [running])

  const stop = useCallback(() => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current)
    if (oscRef.current) oscRef.current.stop()
    if (gainRef.current) gainRef.current.disconnect()
    if (audioCtxRef.current) audioCtxRef.current.close()
    oscRef.current = null
    gainRef.current = null
    audioCtxRef.current = null
    setRunning(false)
  }, [])

  const start = useCallback(() => {
    // Reset state
    finishedRef.current = false
    setResult(null)
    setElapsed(0)

    // Create audio context (must happen in user gesture)
    const ctx = new AudioContext()
    audioCtxRef.current = ctx

    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(START_FREQ, ctx.currentTime)
    osc.frequency.exponentialRampToValueAtTime(
      END_FREQ,
      ctx.currentTime + SWEEP_DURATION
    )
    gain.gain.value = settings.volume
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start()
    oscRef.current = osc
    gainRef.current = gain
    startTimeRef.current = ctx.currentTime
    setRunning(true)
    rafRef.current = requestAnimationFrame(updateElapsed)
  }, [settings.volume, updateElapsed])

  const markInaudible = useCallback(() => {
    if (!running) return
    const freq = START_FREQ * Math.pow(END_FREQ / START_FREQ, elapsed / SWEEP_DURATION)
    setResult(Math.round(freq))
    stop()
    toast.success('Marked at ' + Math.round(freq) + 'Hz')
  }, [running, elapsed, stop])

  const downloadResult = useCallback(() => {
    if (!result) return
    const text = `Hearing Range Test result\nHigh-frequency limit: ${result} Hz\nTested with a ${SWEEP_DURATION}-second sweep from ${START_FREQ}Hz to ${END_FREQ}Hz.`
    const blob = new Blob([text], { type: 'text/plain' })
    downloadBlob(blob, 'hearing-range-result.txt')
  }, [result])

  // Convert elapsed to frequency for display
  const currentFreq = START_FREQ * Math.pow(END_FREQ / START_FREQ, elapsed / SWEEP_DURATION)

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="This test runs entirely in your browser — no audio is recorded or sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="volume">Volume</Label>
        <Slider
          id="volume"
          value={[settings.volume]}
          onValueChange={(v) => set({ volume: v[0] ?? 0.4 })}
          min={0}
          max={1}
          step={0.05}
          className="min-h-11"
          disabled={running}
        />
        <p className="text-sm text-muted-foreground">
          Use headphones. Start at a comfortable level — you can adjust while listening.
        </p>
      </div>

      <div className="rounded-lg border bg-background p-4 space-y-3">
        <div className="flex items-baseline justify-between">
          <span className="text-sm text-muted-foreground">Current frequency</span>
          <span className="font-mono text-2xl font-bold">
            {Math.round(currentFreq).toLocaleString()}
            <span className="text-base text-muted-foreground"> Hz</span>
          </span>
        </div>
        <div className="h-2 rounded-full bg-muted overflow-hidden">
          <div
            className="h-full bg-primary transition-all duration-100"
            style={{ width: `${(elapsed / SWEEP_DURATION) * 100}%` }}
          />
        </div>
        <div className="flex justify-between text-xs text-muted-foreground">
          <span>{START_FREQ}Hz</span>
          <span>{END_FREQ.toLocaleString()}Hz</span>
        </div>
        <div className="flex justify-between text-xs text-muted-foreground">
          <span>{Math.floor(elapsed)}s</span>
          <span>{SWEEP_DURATION}s</span>
        </div>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        {!running ? (
          <Button onClick={start} className="min-h-11 flex-1 sm:flex-none" disabled={result !== null && !running}>
            {result ? 'Retest' : 'Start sweep'}
          </Button>
        ) : (
          <Button onClick={markInaudible} variant="destructive" className="min-h-11 flex-1 sm:flex-none">
            I can&apos;t hear it
          </Button>
        )}
        {running && (
          <Button onClick={stop} variant="outline" className="min-h-11">
            Stop
          </Button>
        )}
      </div>

      {result !== null && (
        <div className="space-y-3">
          <div className="rounded-lg border bg-background p-4">
            <p className="text-sm text-muted-foreground">Your high-frequency hearing limit</p>
            <p className="font-mono text-4xl font-bold mt-1">
              {result.toLocaleString()}
              <span className="text-xl text-muted-foreground"> Hz</span>
            </p>
            <p className="text-sm text-muted-foreground mt-2">
              {result >= 16000
                ? 'Excellent — you can hear very high frequencies!'
                : result >= 12000
                  ? 'Good — typical for a healthy adult ear.'
                  : result >= 8000
                    ? 'Normal — within the average adult hearing range.'
                    : 'Your hearing may be limited in the high frequencies. Consider a professional test.'}
            </p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Button variant="outline" onClick={() => copyWithFeedback(`My hearing range test result: ${result} Hz high-frequency limit`)} className="min-h-11">
              Copy result
            </Button>
            <Button variant="outline" onClick={downloadResult} className="min-h-11">
              Download .txt
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
