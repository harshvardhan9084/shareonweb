'use client'

// Metronome — an on-device metronome with adjustable BPM and time signature accents.
// Uses the Web Audio API to synthesize clicks; nothing leaves this device.

import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { bpm: 120, timeSig: '4/4' }

const TIME_SIGS = ['2/4', '3/4', '4/4', '5/4', '6/8']

function beatsPerMeasure(sig: string) {
  const [top] = sig.split('/').map(Number)
  return top
}

export function MetronomeTool() {
  const [settings, set] = useToolSettings('metronome', DEFAULTS)
  const [isRunning, setIsRunning] = useState(false)
  const [currentBeat, setCurrentBeat] = useState(0)
  const audioCtxRef = useRef<AudioContext | null>(null)
  const timerRef = useRef<number | null>(null)
  const beatCountRef = useRef(0)

  const playClick = useCallback((accent: boolean) => {
    const ctx = audioCtxRef.current
    if (!ctx) return
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.frequency.value = accent ? 1800 : 1200
    gain.gain.setValueAtTime(accent ? 0.6 : 0.4, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.08)
    osc.connect(gain).connect(ctx.destination)
    osc.start(ctx.currentTime)
    osc.stop(ctx.currentTime + 0.08)
  }, [])

  const stop = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current)
      timerRef.current = null
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {})
      audioCtxRef.current = null
    }
    setIsRunning(false)
    beatCountRef.current = 0
    setCurrentBeat(0)
  }, [])

  const start = useCallback(() => {
    const ctx = new AudioContext()
    audioCtxRef.current = ctx
    const intervalMs = 60000 / settings.bpm
    beatCountRef.current = 0
    const bpm = beatsPerMeasure(settings.timeSig)
    playClick(true)
    beatCountRef.current = 1
    setCurrentBeat(1)
    timerRef.current = window.setInterval(() => {
      const accent = beatCountRef.current % bpm === 0
      playClick(accent)
      beatCountRef.current += 1
      setCurrentBeat(beatCountRef.current)
    }, intervalMs)
    setIsRunning(true)
  }, [settings.bpm, settings.timeSig, playClick])

  useEffect(() => {
    return () => {
      stop()
    }
  }, [stop])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space' && e.target === document.body) {
        e.preventDefault()
        if (isRunning) stop()
        else start()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [isRunning, start, stop])

  const handleBpmChange = useCallback((value: number[]) => {
    const newBpm = value[0]
    set({ bpm: newBpm })
    if (isRunning) {
      stop()
      start()
    }
  }, [isRunning, set, start, stop])

  const handleTimeSigChange = useCallback((value: string) => {
    set({ timeSig: value })
    if (isRunning) {
      stop()
      start()
    }
  }, [isRunning, set, start, stop])

  const toggle = useCallback(() => {
    if (isRunning) {
      stop()
    } else {
      if (settings.bpm < 30 || settings.bpm > 240) {
        toast.error('BPM must be between 30 and 240.')
        return
      }
      start()
    }
  }, [isRunning, settings.bpm, start, stop])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="All audio is generated locally with the Web Audio API — nothing leaves this device." />
      <div className="space-y-2">
        <Label htmlFor="bpm-slider">Tempo: {settings.bpm} BPM</Label>
        <Slider
          id="bpm-slider"
          min={30}
          max={240}
          step={1}
          value={[settings.bpm]}
          onValueChange={handleBpmChange}
          className="min-h-11"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="time-sig-select">Time signature</Label>
        <Select value={settings.timeSig} onValueChange={handleTimeSigChange}>
          <SelectTrigger id="time-sig-select" className="min-h-11 w-full sm:w-48">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {TIME_SIGS.map((sig) => (
              <SelectItem key={sig} value={sig}>{sig}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="flex items-center gap-4">
        <Button onClick={toggle} className="min-h-11 w-full sm:w-auto">
          {isRunning ? 'Stop' : 'Start'}
        </Button>
        <span className="text-sm text-muted-foreground">Spacebar also toggles</span>
      </div>
      <div className="flex items-center gap-2" aria-hidden="true">
        {Array.from({ length: beatsPerMeasure(settings.timeSig) }).map((_, i) => (
          <div
            key={i}
            className={`h-3 w-3 rounded-full transition-colors ${
              isRunning && i === (currentBeat % beatsPerMeasure(settings.timeSig))
                ? 'bg-primary'
                : 'bg-muted'
            }`}
          />
        ))}
      </div>
    </div>
  )
}
