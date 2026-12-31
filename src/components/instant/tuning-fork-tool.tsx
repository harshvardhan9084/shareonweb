'use client'

// Tuning Fork — plays reference sine-wave tones (A4, A3, D4, G3, E4)
// for tuning instruments by ear. Uses the Web Audio API entirely on-device.

import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Play, Square, Volume2 } from 'lucide-react'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  note: 'A4',
  volume: 0.5,
  cents: 0,
}

const NOTES: Record<string, { freq: number; label: string }> = {
  A4: { freq: 440, label: 'A4 — 440 Hz' },
  A3: { freq: 220, label: 'A3 — 220 Hz' },
  D4: { freq: 293.66, label: 'D4 — 293.66 Hz' },
  G3: { freq: 196, label: 'G3 — 196 Hz' },
  E4: { freq: 329.63, label: 'E4 — 329.63 Hz' },
}

export function TuningForkTool() {
  const [settings, set] = useToolSettings('tuning-fork', DEFAULTS)
  const [isPlaying, setIsPlaying] = useState(false)
  const audioCtxRef = useRef<AudioContext | null>(null)
  const oscRef = useRef<OscillatorNode | null>(null)
  const gainRef = useRef<GainNode | null>(null)

  const stopTone = useCallback(() => {
    if (oscRef.current && audioCtxRef.current) {
      try {
        const ctx = audioCtxRef.current
        const osc = oscRef.current
        const gain = gainRef.current
        if (osc && gain) {
          gain.gain.setValueAtTime(gain.gain.value, ctx.currentTime)
          gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.1)
          osc.stop(ctx.currentTime + 0.12)
        }
      } catch {
        // ignore stop errors
      }
      oscRef.current = null
      gainRef.current = null
    }
    setIsPlaying(false)
  }, [])

  const playTone = useCallback(() => {
    if (isPlaying) {
      stopTone()
      return
    }

    if (!audioCtxRef.current) {
      audioCtxRef.current = new AudioContext()
    }

    const ctx = audioCtxRef.current
    if (ctx.state === 'suspended') {
      ctx.resume()
    }

    const note = NOTES[settings.note]
    if (!note) {
      toast.error('Pick a valid note first.')
      return
    }

    const freq = note.freq * Math.pow(2, settings.cents / 1200)

    try {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(freq, ctx.currentTime)
      gain.gain.setValueAtTime(settings.volume, ctx.currentTime)
      gain.gain.exponentialRampToValueAtTime(settings.volume, ctx.currentTime + 0.05)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start()
      oscRef.current = osc
      gainRef.current = gain
      setIsPlaying(true)
    } catch {
      toast.error('Could not start audio on this device.')
    }
  }, [isPlaying, settings.note, settings.volume, settings.cents, stopTone])

  useEffect(() => {
    return () => {
      stopTone()
      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => {})
        audioCtxRef.current = null
      }
    }
  }, [stopTone])

  const currentFreq = NOTES[settings.note]?.freq ?? 440
  const actualFreq = currentFreq * Math.pow(2, settings.cents / 1200)

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="Tones are synthesized in this tab with the Web Audio API. Nothing is sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="note-select">Reference note</Label>
        <Select value={settings.note} onValueChange={(v) => set({ note: v })}>
          <SelectTrigger id="note-select" className="min-h-11 w-full">
            <SelectValue placeholder="Pick a note" />
          </SelectTrigger>
          <SelectContent>
            {Object.entries(NOTES).map(([key, { label }]) => (
              <SelectItem key={key} value={key}>{label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label htmlFor="volume-slider">Volume</Label>
          <Badge variant="outline" className="font-mono text-xs">
            {Math.round(settings.volume * 100)}%
          </Badge>
        </div>
        <Slider
          id="volume-slider"
          min={0}
          max={1}
          step={0.01}
          value={[settings.volume]}
          onValueChange={(v) => set({ volume: v[0] ?? 0.5 })}
          className="py-2"
        />
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label htmlFor="cents-slider">Fine-tune</Label>
          <Badge variant="outline" className="font-mono text-xs">
            {settings.cents > 0 ? '+' : ''}{settings.cents} cents
          </Badge>
        </div>
        <Slider
          id="cents-slider"
          min={-50}
          max={50}
          step={1}
          value={[settings.cents]}
          onValueChange={(v) => set({ cents: v[0] ?? 0 })}
          className="py-2"
        />
      </div>

      <div className="rounded-md border border-border bg-background p-4 text-center">
        <p className="text-sm text-muted-foreground">Current frequency</p>
        <p className="font-mono text-2xl font-semibold">{actualFreq.toFixed(2)} Hz</p>
      </div>

      <Button
        onClick={playTone}
        className={`min-h-11 w-full text-base ${isPlaying ? 'bg-destructive hover:bg-destructive/90' : ''}`}
        aria-label={isPlaying ? 'Stop tone' : 'Play reference tone'}
      >
        {isPlaying ? <Square className="mr-2 h-5 w-5" /> : <Play className="mr-2 h-5 w-5" />}
        {isPlaying ? 'Stop' : 'Play'}
      </Button>

      <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground">
        <Volume2 className="h-4 w-4" />
        <span>Sine wave generated in this tab — tune by ear.</span>
      </div>
    </div>
  )
}
