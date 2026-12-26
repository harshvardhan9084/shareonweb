'use client'

// Tone Generator — plays sine, square, or sawtooth tones using the Web Audio
// API. All audio synthesis happens locally in this tab; nothing is sent to
// any server.

import { useCallback, useEffect, useRef, useState } from 'react'
import { Play, Square } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { Input } from '@/components/ui/input'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function ToneGeneratorTool() {
  const settings = useToolSettings('tone-generator-settings-v1', {
    waveform: 'sine',
    frequency: 440,
    volume: 0.5,
    duration: 5,
  })

  const [isPlaying, setIsPlaying] = useState(false)
  const audioCtxRef = useRef<AudioContext | null>(null)
  const oscRef = useRef<OscillatorNode | null>(null)
  const gainRef = useRef<GainNode | null>(null)
  const timerRef = useRef<number | null>(null)

  const stopTone = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current)
      timerRef.current = null
    }
    if (oscRef.current) {
      try {
        oscRef.current.stop()
      } catch {
        // already stopped
      }
      oscRef.current.disconnect()
      oscRef.current = null
    }
    if (gainRef.current) {
      gainRef.current.disconnect()
      gainRef.current = null
    }
    if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
      audioCtxRef.current.close()
      audioCtxRef.current = null
    }
    setIsPlaying(false)
  }, [])

  const playTone = useCallback(() => {
    const freq = settings.frequency
    if (!Number.isFinite(freq) || freq < 20 || freq > 20000) {
      return
    }

    if (!audioCtxRef.current) {
      audioCtxRef.current = new AudioContext()
    }
    const ctx = audioCtxRef.current
    if (ctx.state === 'suspended') {
      ctx.resume()
    }

    stopTone()

    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = settings.waveform as OscillatorType
    osc.frequency.value = freq
    gain.gain.value = settings.volume
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start()
    oscRef.current = osc
    gainRef.current = gain
    setIsPlaying(true)

    if (settings.duration > 0) {
      timerRef.current = window.setTimeout(() => {
        stopTone()
      }, settings.duration * 1000)
    }
  }, [settings.waveform, settings.frequency, settings.volume, settings.duration, stopTone])

  useEffect(() => {
    return () => stopTone()
  }, [stopTone])

  const handleWaveformChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    settings.set({ waveform: e.target.value })
  }

  const handleFrequencyChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = Number(e.target.value)
    if (Number.isFinite(value) && value >= 20 && value <= 20000) {
      settings.set({ frequency: value })
    }
  }

  const handleVolumeChange = (value: number[]) => {
    settings.set({ volume: value[0] })
  }

  const handleDurationChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = Number(e.target.value)
    if (Number.isFinite(value) && value >= 0) {
      settings.set({ duration: value })
    }
  }

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="Audio is synthesized locally with the Web Audio API. Nothing leaves this device." />

      <div className="space-y-2">
        <Label htmlFor="waveform">Waveform</Label>
        <Select
          id="waveform"
          value={settings.waveform}
          onChange={handleWaveformChange}
          className="min-h-11 w-full"
        >
          <option value="sine">Sine</option>
          <option value="square">Square</option>
          <option value="sawtooth">Sawtooth</option>
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="frequency">Frequency: {settings.frequency} Hz</Label>
        <Input
          id="frequency"
          type="number"
          min={20}
          max={20000}
          value={settings.frequency}
          onChange={handleFrequencyChange}
          className="min-h-11"
        />
        <Slider
          defaultValue={[settings.frequency]}
          value={[settings.frequency]}
          min={20}
          max={20000}
          step={1}
          onValueChange={(v) => settings.set({ frequency: v[0] })}
          className="mt-2"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="volume">Volume: {Math.round(settings.volume * 100)}%</Label>
        <Slider
          id="volume"
          defaultValue={[settings.volume]}
          value={[settings.volume]}
          min={0}
          max={1}
          step={0.01}
          onValueChange={handleVolumeChange}
          className="mt-2"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="duration">Duration (seconds, 0 = continuous)</Label>
        <Input
          id="duration"
          type="number"
          min={0}
          value={settings.duration}
          onChange={handleDurationChange}
          className="min-h-11"
        />
      </div>

      <div className="flex gap-2">
        {!isPlaying ? (
          <Button onClick={playTone} className="min-h-11 flex-1">
            <Play className="mr-2 h-4 w-4" />
            Play Tone
          </Button>
        ) : (
          <Button onClick={stopTone} variant="destructive" className="min-h-11 flex-1">
            <Square className="mr-2 h-4 w-4" />
            Stop
          </Button>
        )}
      </div>
    </div>
  )
}
