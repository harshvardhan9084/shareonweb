'use client'

// Hearing Range Test — generates a sine wave sweep from 20 Hz to 20 kHz
// using the Web Audio API. The user taps Stop when they can no longer hear
// the tone, and the tool estimates their upper frequency limit. All audio
// generation happens locally on this device.

import { useCallback, useRef, useState } from 'react'
import { Play, Square, Volume2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function HearingRangeTestTool() {
  const [settings, setSettings] = useToolSettings('hearing-range-test', {
    volume: 50,
    duration: 10,
    startFreq: 20,
    endFreq: 20000,
  })

  const [isRunning, setIsRunning] = useState(false)
  const [upperLimit, setUpperLimit] = useState<number | null>(null)
  const audioCtxRef = useRef<AudioContext | null>(null)
  const oscRef = useRef<OscillatorNode | null>(null)
  const gainRef = useRef<GainNode | null>(null)
  const startTimeRef = useRef(0)
  const rafRef = useRef<number | null>(null)

  const stopSweep = useCallback(() => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current)
    if (oscRef.current) {
      try { oscRef.current.stop() } catch { /* already stopped */ }
      oscRef.current.disconnect()
      oscRef.current = null
    }
    if (gainRef.current) {
      gainRef.current.disconnect()
      gainRef.current = null
    }
    if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
      audioCtxRef.current.close().catch(() => {})
    }
    audioCtxRef.current = null
    setIsRunning(false)
  }, [])

  const runSweep = useCallback(() => {
    if (isRunning) return

    const ctx = new AudioContext()
    audioCtxRef.current = ctx
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(settings.startFreq, ctx.currentTime)
    osc.frequency.exponentialRampToValueAtTime(
      settings.endFreq,
      ctx.currentTime + settings.duration
    )
    gain.gain.setValueAtTime(0, ctx.currentTime)
    gain.gain.linearRampToValueAtTime(settings.volume / 100, ctx.currentTime + 0.1)
    gain.gain.linearRampToValueAtTime(0, ctx.currentTime + settings.duration)

    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start()
    oscRef.current = osc
    gainRef.current = gain
    startTimeRef.current = ctx.currentTime
    setIsRunning(true)
    setUpperLimit(null)

    const update = () => {
      const elapsed = ctx.currentTime - startTimeRef.current
      if (elapsed >= settings.duration) {
        stopSweep()
        setUpperLimit(settings.endFreq)
        toast.success('Sweep complete — you heard the entire range!')
        return
      }
      rafRef.current = requestAnimationFrame(update)
    }
    rafRef.current = requestAnimationFrame(update)
  }, [isRunning, settings, stopSweep])

  const handleStop = useCallback(() => {
    if (!audioCtxRef.current) return
    const elapsed = audioCtxRef.current.currentTime - startTimeRef.current
    const ratio = Math.min(Math.max(elapsed / settings.duration, 0), 1)
    const freq = settings.startFreq * Math.pow(settings.endFreq / settings.startFreq, ratio)
    stopSweep()
    setUpperLimit(Math.round(freq))
    toast.info(`You stopped at about ${Math.round(freq)} Hz`)
  }, [settings, stopSweep])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Audio is generated locally in this tab. Nothing is recorded or sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="volume-slider">Volume</Label>
        <div className="flex items-center gap-3">
          <Volume2 className="h-4 w-4 text-muted-foreground" />
          <Slider
            id="volume-slider"
            value={[settings.volume]}
            min={10}
            max={100}
            step={5}
            onValueChange={(v) => settings.setVolume(v[0])}
            className="flex-1"
            aria-label="Volume slider"
          />
          <span className="w-10 text-right text-sm text-muted-foreground">{settings.volume}%</span>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="duration-slider">Sweep duration (seconds)</Label>
        <div className="flex items-center gap-3">
          <Slider
            id="duration-slider"
            value={[settings.duration]}
            min={5}
            max={30}
            step={1}
            onValueChange={(v) => settings.setDuration(v[0])}
            className="flex-1"
            aria-label="Sweep duration slider"
          />
          <span className="w-10 text-right text-sm text-muted-foreground">{settings.duration}s</span>
        </div>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Button
          onClick={runSweep}
          disabled={isRunning}
          className="min-h-11 flex-1"
        >
          <Play className="mr-2 h-4 w-4" />
          {isRunning ? 'Playing…' : 'Start Sweep'}
        </Button>
        <Button
          onClick={handleStop}
          disabled={!isRunning}
          variant="outline"
          className="min-h-11 flex-1"
        >
          <Square className="mr-2 h-4 w-4" />
          Stop
        </Button>
      </div>

      {upperLimit !== null && (
        <div className="rounded-md border bg-background p-4 text-center">
          <p className="text-sm text-muted-foreground">Estimated upper frequency limit</p>
          <p className="mt-1 text-3xl font-bold">{upperLimit.toLocaleString()} Hz</p>
          <p className="mt-1 text-xs text-muted-foreground">
            {upperLimit >= 16000 ? 'Excellent high-frequency hearing!' : upperLimit >= 12000 ? 'Good high-frequency hearing.' : 'Your high-frequency range may be reduced — this is common with age.'}
          </p>
        </div>
      )}

      <p className="text-xs text-muted-foreground">
        Tip: Start with a low volume and increase it only if needed. Use headphones for best results. This is a rough estimate, not a medical test.
      </p>
    </div>
  )
}
