'use client'

// DTMF Tone Generator — plays dial pad tones (dual-tone multi-frequency)
// for testing phone systems. Uses the Web Audio API entirely in this tab.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  duration: 0.3,
  volume: 0.5,
}

const KEY_FREQS: Record<string, [number, number]> = {
  '1': [697, 1209], '2': [697, 1336], '3': [697, 1477], 'A': [697, 1633],
  '4': [770, 1209], '5': [770, 1336], '6': [770, 1477], 'B': [770, 1633],
  '7': [852, 1209], '8': [852, 1336], '9': [852, 1477], 'C': [852, 1633],
  '*': [941, 1209], '0': [941, 1336], '#': [941, 1477], 'D': [941, 1633],
}

const VALID_KEYS = new Set(Object.keys(KEY_FREQS))

export function DtmfGeneratorTool() {
  const [settings, set] = useToolSettings('dtmf-generator', DEFAULTS)
  const [sequence, setSequence] = useState('')
  const [activeKey, setActiveKey] = useState<string | null>(null)
  const audioCtxRef = useRef<AudioContext | null>(null)
  const activeOscillators = useRef<OscillatorNode[]>([])
  const currentTimeoutRef = useRef<number | null>(null)
  const stopRef = useRef(false)

  const getCtx = useCallback(() => {
    if (!audioCtxRef.current) {
      audioCtxRef.current = new AudioContext()
    }
    if (audioCtxRef.current.state === 'suspended') {
      audioCtxRef.current.resume()
    }
    return audioCtxRef.current
  }, [])

  const stopTone = useCallback(() => {
    stopRef.current = true
    if (currentTimeoutRef.current !== null) {
      window.clearTimeout(currentTimeoutRef.current)
      currentTimeoutRef.current = null
    }
    activeOscillators.current.forEach((osc) => {
      try { osc.stop() } catch { /* already stopped */ }
    })
    activeOscillators.current = []
    setActiveKey(null)
  }, [])

  const playKey = useCallback((key: string) => {
    const freqs = KEY_FREQS[key]
    if (!freqs) return

    stopRef.current = false
    const ctx = getCtx()
    const now = ctx.currentTime
    const gain = ctx.createGain()
    gain.gain.setValueAtTime(settings.volume, now)
    gain.connect(ctx.destination)

    const osc1 = ctx.createOscillator()
    const osc2 = ctx.createOscillator()
    osc1.type = 'sine'
    osc2.type = 'sine'
    osc1.frequency.setValueAtTime(freqs[0], now)
    osc2.frequency.setValueAtTime(freqs[1], now)
    osc1.connect(gain)
    osc2.connect(gain)
    osc1.start(now)
    osc2.start(now)
    activeOscillators.current = [osc1, osc2]
    setActiveKey(key)

    currentTimeoutRef.current = window.setTimeout(() => {
      if (!stopRef.current) {
        try {
          osc1.stop()
          osc2.stop()
        } catch { /* already stopped */ }
        activeOscillators.current = []
        setActiveKey(null)
      }
    }, settings.duration * 1000)
  }, [getCtx, settings.duration, settings.volume])

  const playSequence = useCallback(() => {
    const clean = sequence.replace(/[^0-9*#ABCD]/g, '')
    if (!clean) {
      toast.error('Type a phone number or dial code first.')
      return
    }

    if (clean.length > 50) {
      toast.error('Sequence is too long — keep it under 50 characters.')
      return
    }

    stopRef.current = false
    const ctx = getCtx()
    const baseTime = ctx.currentTime + 0.05
    const step = settings.duration + 0.05

    clean.split('').forEach((key, i) => {
      const freqs = KEY_FREQS[key]
      if (!freqs) return
      const start = baseTime + i * step
      const gain = ctx.createGain()
      gain.gain.setValueAtTime(settings.volume, start)
      gain.connect(ctx.destination)
      const osc1 = ctx.createOscillator()
      const osc2 = ctx.createOscillator()
      osc1.type = 'sine'
      osc2.type = 'sine'
      osc1.frequency.setValueAtTime(freqs[0], start)
      osc2.frequency.setValueAtTime(freqs[1], start)
      osc1.connect(gain)
      osc2.connect(gain)
      osc1.start(start)
      osc2.start(start)
      osc1.stop(start + settings.duration)
      osc2.stop(start + settings.duration)
    })

    const totalMs = (clean.length * step + settings.duration) * 1000
    currentTimeoutRef.current = window.setTimeout(() => {
      setActiveKey(null)
    }, totalMs)

    toast.success(`Playing ${clean.length} tones.`)
  }, [sequence, getCtx, settings.duration, settings.volume])

  const handleKeyPress = useCallback((key: string) => {
    stopTone()
    playKey(key)
  }, [playKey, stopTone])

  const dialPadKeys = ['1', '2', '3', 'A', '4', '5', '6', 'B', '7', '8', '9', 'C', '*', '0', '#', 'D']

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All tones are synthesized in this tab with the Web Audio API. Nothing is recorded or sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="phone-input">Phone number or DTMF sequence</Label>
        <Input
          id="phone-input"
          value={sequence}
          onChange={(e) => setSequence(e.target.value)}
          placeholder="e.g. 18005551234"
          className="min-h-11 font-mono"
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="duration-select">Tone duration</Label>
          <Select
            value={String(settings.duration)}
            onValueChange={(v) => set({ duration: parseFloat(v) })}
          >
            <SelectTrigger id="duration-select" className="min-h-11 w-full">
              <span>{settings.duration}s</span>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="0.1">0.1s</SelectItem>
              <SelectItem value="0.2">0.2s</SelectItem>
              <SelectItem value="0.3">0.3s</SelectItem>
              <SelectItem value="0.5">0.5s</SelectItem>
              <SelectItem value="1">1s</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="volume-select">Volume</Label>
          <Select
            value={String(settings.volume)}
            onValueChange={(v) => set({ volume: parseFloat(v) })}
          >
            <SelectTrigger id="volume-select" className="min-h-11 w-full">
              <span>{Math.round(settings.volume * 100)}%</span>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="0.25">25%</SelectItem>
              <SelectItem value="0.5">50%</SelectItem>
              <SelectItem value="0.75">75%</SelectItem>
              <SelectItem value="1">100%</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-2">
        {dialPadKeys.map((key) => (
          <Button
            key={key}
            variant={activeKey === key ? 'default' : 'outline'}
            className={`min-h-11 text-lg font-semibold ${activeKey === key ? 'ring-2 ring-ring' : ''}`}
            onClick={() => handleKeyPress(key)}
          >
            {key}
          </Button>
        ))}
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={playSequence} className="min-h-11 flex-1">
          Play sequence
        </Button>
        <Button variant="outline" onClick={stopTone} className="min-h-11 flex-1">
          Stop
        </Button>
      </div>

      {activeKey && (
        <p className="text-sm text-muted-foreground">
          Playing key <span className="font-mono font-semibold">{activeKey}</span> —{' '}
          {KEY_FREQS[activeKey].join(' Hz + ')} Hz
        </p>
      )}
    </div>
  )
}
