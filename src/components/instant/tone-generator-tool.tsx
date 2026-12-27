'use client'

// Tone Generator — synthesizes sine, square and sawtooth tones at a chosen
// frequency using the Web Audio API. Everything runs on this device.

import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { Play, Square } from 'lucide-react'

const DEFAULTS = {
  waveform: 'sine' as 'sine' | 'square' | 'sawtooth',
  frequency: 440,
  volume: 0.5,
}

const MIN_FREQ = 20
const MAX_FREQ = 20000
const MIN_VOL = 0
const MAX_VOL = 1

export function ToneGeneratorTool() {
  const [settings, set] = useToolSettings('tone-generator', DEFAULTS)
  const [isPlaying, setIsPlaying] = useState(false)
  const audioCtxRef = useRef<AudioContext | null>(null)
  const oscillatorRef = useRef<OscillatorNode | null>(null)
  const gainRef = useRef<GainNode | null>(null)

  const stopTone = useCallback(() => {
    if (oscillatorRef.current) {
      oscillatorRef.current.stop()
      oscillatorRef.current.disconnect()
      oscillatorRef.current = null
    }
    if (gainRef.current) {
      gainRef.current.disconnect()
      gainRef.current = null
    }
    if (audioCtxRef.current && audioCtxRef.current.state === 'running') {
      audioCtxRef.current.close()
    }
    audioCtxRef.current = null
    setIsPlaying(false)
  }, [])

  const startTone = useCallback(() => {
    if (!audioCtxRef.current) {
      audioCtxRef.current = new AudioContext()
    }
    const ctx = audioCtxRef.current
    if (ctx.state === 'suspended') void ctx.resume()

    stopTone()

    const oscillator = ctx.createOscillator()
    const gain = ctx.createGain()
    oscillator.type = settings.waveform
    oscillator.frequency.value = settings.frequency
    gain.gain.value = settings.volume
    oscillator.connect(gain)
    gain.connect(ctx.destination)
    oscillator.start()

    oscillatorRef.current = oscillator
    gainRef.current = gain
    setIsPlaying(true)
  }, [settings, stopTone])

  const togglePlay = useCallback(() => {
    if (isPlaying) {
      stopTone()
    } else {
      startTone()
    }
  }, [isPlaying, startTone, stopTone])

  useRunShortcut(togglePlay)

  useEffect(() => {
    if (isPlaying && oscillatorRef.current && audioCtxRef.current) {
      oscillatorRef.current.frequency.setValueAtTime(settings.frequency, audioCtxRef.current.currentTime)
      gainRef.current!.gain.setValueAtTime(settings.volume, audioCtxRef.current.currentTime)
    }
  }, [settings.frequency, settings.volume, isPlaying])

  useEffect(() => {
    return () => {
      stopTone()
    }
  }, [stopTone])

  const handleFrequencyChange = useCallback((value: number[]) => {
    const freq = Math.round(value[0])
    if (freq < MIN_FREQ || freq > MAX_FREQ) {
      toast.error(`Frequency must be between ${MIN_FREQ} and ${MAX_FREQ} Hz.`)
      return
    }
    set({ frequency: freq })
  }, [set])

  const handleVolumeChange = useCallback((value: number[]) => {
    const vol = value[0]
    if (vol < MIN_VOL || vol > MAX_VOL) {
      toast.error(`Volume must be between ${MIN_VOL} and ${MAX_VOL}.`)
      return
    }
    set({ volume: vol })
  }, [set])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="The tone is generated in your browser. No audio leaves this device." />

      <div className="space-y-2">
        <Label htmlFor="waveform-select">Waveform</Label>
        <Select
          value={settings.waveform}
          onValueChange={(v) => set({ waveform: v as 'sine' | 'square' | 'sawtooth' })}
        >
          <SelectTrigger id="waveform-select" className="w-full min-h-11 sm:w-48">
            <SelectValue placeholder="Select waveform" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="sine">Sine</SelectItem>
            <SelectItem value="square">Square</SelectItem>
            <SelectItem value="sawtooth">Sawtooth</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label htmlFor="frequency-slider">Frequency</Label>
          <span className="text-sm text-muted-foreground tabular-nums">{settings.frequency} Hz</span>
        </div>
        <Slider
          id="frequency-slider"
          min={MIN_FREQ}
          max={MAX_FREQ}
          step={1}
          value={[settings.frequency]}
          onValueChange={handleFrequencyChange}
          className="py-1"
        />
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label htmlFor="volume-slider">Volume</Label>
          <span className="text-sm text-muted-foreground tabular-nums">{Math.round(settings.volume * 100)}%</span>
        </div>
        <Slider
          id="volume-slider"
          min={MIN_VOL}
          max={MAX_VOL}
          step={0.01}
          value={[settings.volume]}
          onValueChange={handleVolumeChange}
          className="py-1"
        />
      </div>

      <Button
        onClick={togglePlay}
        className="w-full min-h-11 sm:w-auto"
        aria-label={isPlaying ? 'Stop tone' : 'Play tone'}
      >
        {isPlaying ? <Square className="mr-2 h-4 w-4" /> : <Play className="mr-2 h-4 w-4" />}
        {isPlaying ? 'Stop' : 'Play'}
      </Button>

      <p className="text-sm text-muted-foreground">
        Press Space to toggle playback.
      </p>
    </div>
  )
}

function useRunShortcut(callback: () => void) {
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !(e.target instanceof HTMLInputElement) && !(e.target instanceof HTMLTextAreaElement) && !(e.target instanceof HTMLSelectElement)) {
        e.preventDefault()
        callback()
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [callback])
}
