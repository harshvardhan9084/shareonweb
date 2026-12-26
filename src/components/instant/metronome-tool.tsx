'use client'

// Metronome — a click track with adjustable BPM and time-signature accents.
// The audio is synthesized live with the Web Audio API, so it never leaves this device.

import { useCallback, useEffect, useRef, useState } from 'react'
import { Play, Square, Timer } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const TIME_SIGNATURES = {
  '4/4': { beats: 4, note: 4 },
  '3/4': { beats: 3, note: 4 },
  '2/4': { beats: 2, note: 4 },
  '6/8': { beats: 6, note: 8 },
  '5/4': { beats: 5, note: 4 },
} as const

type SignatureKey = keyof typeof TIME_SIGNATURES

export function MetronomeTool() {
  const [bpm, setBpm] = useState(100)
  const [signature, setSignature] = useState<SignatureKey>('4/4')
  const [isRunning, setIsRunning] = useState(false)
  const [currentBeat, setCurrentBeat] = useState(-1)
  const audioRef = useRef<AudioContext | null>(null)
  const timerRef = useRef<number | null>(null)
  const beatRef = useRef(0)

  const settings = useToolSettings('sow-metronome-settings-v1', {
    bpm: 100,
    signature: '4/4' as SignatureKey,
  })

  useEffect(() => {
    setBpm(settings.bpm)
    setSignature(settings.signature)
  }, [settings])

  const stop = useCallback(() => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current)
      timerRef.current = null
    }
    if (audioRef.current) {
      audioRef.current.close()
      audioRef.current = null
    }
    setIsRunning(false)
    setCurrentBeat(-1)
  }, [])

  const playClick = useCallback((isAccent: boolean) => {
    const ctx = audioRef.current
    if (!ctx) return
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'square'
    osc.frequency.value = isAccent ? 1600 : 1000
    gain.gain.setValueAtTime(0.001, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(isAccent ? 0.3 : 0.2, ctx.currentTime + 0.005)
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.05)
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start()
    osc.stop(ctx.currentTime + 0.06)
  }, [])

  const start = useCallback(() => {
    if (audioRef.current || isRunning) return
    const ctx = new AudioContext()
    audioRef.current = ctx
    const { beats } = TIME_SIGNATURES[signature]
    const intervalMs = (60 / bpm) * 1000
    beatRef.current = 0

    const tick = () => {
      const beat = beatRef.current % beats
      setCurrentBeat(beat)
      playClick(beat === 0)
      beatRef.current += 1
    }

    tick()
    timerRef.current = window.setInterval(tick, intervalMs)
    setIsRunning(true)
  }, [bpm, signature, isRunning, playClick])

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current)
      if (audioRef.current) audioRef.current.close()
    }
  }, [])

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !e.repeat) {
        e.preventDefault()
        if (isRunning) stop()
        else start()
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [isRunning, start, stop])

  const handleBpmChange = useCallback(
    (value: number[]) => {
      const v = Math.max(40, Math.min(220, value[0]))
      setBpm(v)
      settings.bpm = v
    },
    [settings],
  )

  const handleSignatureChange = useCallback(
    (value: string) => {
      if (!(value in TIME_SIGNATURES)) return
      const sig = value as SignatureKey
      setSignature(sig)
      settings.signature = sig
      if (isRunning) {
        stop()
        start()
      }
    },
    [isRunning, settings, start, stop],
  )

  const beats = TIME_SIGNATURES[signature].beats

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="Audio is synthesized live with the Web Audio API. Nothing is recorded or sent." />

      <div className="space-y-2">
        <Label htmlFor="bpm-slider">Tempo — {bpm} BPM</Label>
        <Slider
          id="bpm-slider"
          min={40}
          max={220}
          step={1}
          value={[bpm]}
          onValueChange={handleBpmChange}
          className="min-h-11"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="signature-select">Time signature</Label>
        <Select value={signature} onValueChange={handleSignatureChange}>
          <SelectTrigger id="signature-select" className="min-h-11 w-full sm:w-48">
            <SelectValue placeholder="Choose signature" />
          </SelectTrigger>
          <SelectContent>
            {(Object.keys(TIME_SIGNATURES) as SignatureKey[]).map((sig) => (
              <SelectItem key={sig} value={sig}>
                {sig}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <Button
          onClick={isRunning ? stop : start}
          className="min-h-11 w-full sm:w-auto"
          aria-label={isRunning ? 'Stop metronome' : 'Start metronome'}
        >
          {isRunning ? <Square className="mr-2 h-4 w-4" /> : <Play className="mr-2 h-4 w-4" />}
          {isRunning ? 'Stop' : 'Start'}
        </Button>
        <Badge variant="secondary" className="min-h-11 px-4">
          <Timer className="mr-2 h-4 w-4" />
          {signature} · {bpm} BPM
        </Badge>
      </div>

      <Card className="p-4">
        <div className="flex items-end justify-center gap-1.5" role="img" aria-label={`Beat indicator for ${signature} time`}>
          {Array.from({ length: beats }, (_, i) => (
            <div
              key={i}
              className={`w-3 rounded-t transition-colors duration-75 ${
                isRunning && currentBeat === i
                  ? i === 0
                    ? 'h-10 bg-primary'
                    : 'h-8 bg-primary/70'
                  : i === 0
                    ? 'h-10 bg-muted'
                    : 'h-8 bg-muted'
              }`}
            />
          ))}
        </div>
        <p className="mt-3 text-center text-xs text-muted-foreground">
          Beat {currentBeat + 1} of {beats} — {isRunning ? 'playing' : 'stopped'}
        </p>
      </Card>

      <p className="text-xs text-muted-foreground">
        Tip: press <kbd className="rounded border border-border px-1.5 py-0.5">Space</kbd> to start or stop.
      </p>
    </div>
  )
}
