'use client'

// Valve Train Tick Timer — generates a metronome-like tick at a rate
// proportional to engine RPM and valve count. Use it for tuning valve lash
// or listening to lifter rhythm. All audio is synthesized on-device with
// the Web Audio API — nothing leaves this tab.

import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { PrivacyStrip, copyWithFeedback } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  rpm: '800',
  valves: '8',
  volume: 0.7,
}

export function ValveTrainTickTimerTool() {
  const [settings, set] = useToolSettings('valve-train-tick-timer', DEFAULTS)
  const [isPlaying, setIsPlaying] = useState(false)
  const audioCtxRef = useRef<AudioContext | null>(null)
  const timerRef = useRef<number | null>(null)

  const rpm = parseFloat(settings.rpm)
  const valves = parseInt(settings.valves, 10)
  const isValid = !isNaN(rpm) && rpm > 0 && !isNaN(valves) && valves > 0

  const ticksPerMinute = isValid ? ((rpm * valves) / 2) : 0
  const bpm = isValid ? Math.round(ticksPerMinute) : 0

  const stopTicks = useCallback(() => {
    if (timerRef.current !== null) {
      clearInterval(timerRef.current)
      timerRef.current = null
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close()
      audioCtxRef.current = null
    }
    setIsPlaying(false)
  }, [])

  const playTick = useCallback(() => {
    const ctx = audioCtxRef.current
    if (!ctx) return
    const now = ctx.currentTime
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'square'
    osc.frequency.setValueAtTime(1000, now)
    gain.gain.setValueAtTime(settings.volume, now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.02)
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start(now)
    osc.stop(now + 0.03)
  }, [settings.volume])

  const startTicks = useCallback(() => {
    if (!isValid) {
      toast.error('Enter a valid RPM and valve count.')
      return
    }
    if (!audioCtxRef.current) {
      audioCtxRef.current = new AudioContext()
    }
    const ctx = audioCtxRef.current
    if (ctx.state === 'suspended') ctx.resume()

    const intervalMs = 60000 / ticksPerMinute
    playTick()
    timerRef.current = window.setInterval(playTick, intervalMs)
    setIsPlaying(true)
  }, [isValid, playTick, ticksPerMinute])

  useEffect(() => {
    return () => stopTicks()
  }, [stopTicks])

  const handlePlayStop = () => {
    if (isPlaying) {
      stopTicks()
    } else {
      startTicks()
    }
  }

  const handleCopyBpm = async () => {
    if (!isValid) {
      toast.error('Enter a valid RPM first.')
      return
    }
    await copyWithFeedback(String(bpm))
  }

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="The tick is synthesized in this tab with the Web Audio API — nothing is recorded or uploaded." />

      <div className="space-y-2">
        <Label htmlFor="rpm">Engine RPM</Label>
        <Input
          id="rpm"
          type="number"
          min="0"
          step="10"
          value={settings.rpm}
          onChange={(e) => set({ rpm: e.target.value })}
          className="min-h-11"
          placeholder="e.g. 800"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="valves">Valves per cycle</Label>
        <Select value={settings.valves} onValueChange={(v) => set({ valves: v })}>
          <SelectTrigger id="valves" className="min-h-11 w-full">
            <SelectValue placeholder="Select valve count" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="4">4</SelectItem>
            <SelectItem value="6">6</SelectItem>
            <SelectItem value="8">8</SelectItem>
            <SelectItem value="12">12</SelectItem>
            <SelectItem value="16">16</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label htmlFor="volume">Volume</Label>
          <span className="text-sm text-muted-foreground">{Math.round(settings.volume * 100)}%</span>
        </div>
        <Slider
          id="volume"
          min={0}
          max={1}
          step={0.05}
          value={[settings.volume]}
          onValueChange={([v]) => set({ volume: v })}
          className="min-h-11"
        />
      </div>

      <div className="rounded-md border bg-background p-4 text-sm">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
          <span>
            Tick frequency: <strong className="font-mono">{isValid ? ticksPerMinute.toFixed(1) : '—'} ticks/min</strong>
          </span>
          <span>
            Equivalent BPM: <strong className="font-mono">{isValid ? bpm : '—'}</strong>
          </span>
        </div>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={handlePlayStop} className="min-h-11 flex-1">
          {isPlaying ? 'Stop' : 'Play'}
        </Button>
        <Button variant="outline" onClick={handleCopyBpm} className="min-h-11 flex-1">
          Copy BPM
        </Button>
      </div>

      {rpm === 0 && isValid && (
        <p className="text-sm text-muted-foreground">Output paused — RPM is 0.</p>
      )}
    </div>
  )
}
