'use client'

// Binaural Beat Generator — synthesizes binaural beats using the Web Audio API.
// All processing happens in the browser; the generated WAV is created locally.

import { useCallback, useRef, useState } from 'react'
import { Download, Play, Square } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const PRESETS = {
  delta: { beat: 2, label: 'Delta (deep sleep)' },
  theta: { beat: 5, label: 'Theta (meditation)' },
  alpha: { beat: 10, label: 'Alpha (relaxation)' },
  beta: { beat: 18, label: 'Beta (focus)' },
}

export function BinauralGeneratorTool() {
  const settings = useToolSettings('sow-binaural-settings-v1', {
    preset: 'alpha',
    beat: 10,
    carrier: 200,
    duration: 60,
  })

  const [isPlaying, setIsPlaying] = useState(false)
  const audioRef = useRef<AudioContext | null>(null)
  const oscLeftRef = useRef<OscillatorNode | null>(null)
  const oscRightRef = useRef<OscillatorNode | null>(null)
  const gainRef = useRef<GainNode | null>(null)

  const applyPreset = useCallback(
    (preset: string) => {
      const p = PRESETS[preset as keyof typeof PRESETS]
      if (p) {
        settings.set('preset', preset)
        settings.set('beat', p.beat)
      }
    },
    [settings]
  )

  const stopPlayback = useCallback(() => {
    if (audioRef.current) {
      oscLeftRef.current?.stop()
      oscRightRef.current?.stop()
      gainRef.current?.disconnect()
      audioRef.current.close()
      audioRef.current = null
      oscLeftRef.current = null
      oscRightRef.current = null
      gainRef.current = null
    }
    setIsPlaying(false)
  }, [])

  const startPlayback = useCallback(() => {
    if (isPlaying) {
      stopPlayback()
      return
    }

    try {
      const ctx = new AudioContext()
      audioRef.current = ctx

      const left = ctx.createOscillator()
      const right = ctx.createOscillator()
      const gain = ctx.createGain()

      left.type = 'sine'
      right.type = 'sine'
      left.frequency.value = settings.carrier
      right.frequency.value = settings.carrier + settings.beat

      gain.gain.value = 0.25
      left.connect(gain)
      right.connect(gain)
      gain.connect(ctx.destination)

      left.start()
      right.start()

      oscLeftRef.current = left
      oscRightRef.current = right
      gainRef.current = gain
      setIsPlaying(true)

      toast.success('Playing binaural beat')
    } catch {
      toast.error('Audio playback is not supported in this browser.')
    }
  }, [isPlaying, settings.beat, settings.carrier, stopPlayback])

  const generateWav = useCallback(() => {
    const sampleRate = 44100
    const totalSamples = Math.floor(sampleRate * settings.duration)
    const buffer = new ArrayBuffer(44 + totalSamples * 2)
    const view = new DataView(buffer)

    // WAV header
    const writeString = (offset: number, str: string) => {
      for (let i = 0; i < str.length; i++) {
        view.setUint8(offset + i, str.charCodeAt(i))
      }
    }

    writeString(0, 'RIFF')
    view.setUint32(4, 36 + totalSamples * 2, true)
    writeString(8, 'WAVE')
    writeString(12, 'fmt ')
    view.setUint32(16, 16, true)
    view.setUint16(20, 1, true)
    view.setUint16(22, 1, true)
    view.setUint32(24, sampleRate, true)
    view.setUint32(28, sampleRate * 2, true)
    view.setUint16(32, 2, true)
    view.setUint16(34, 16, true)
    writeString(36, 'data')
    view.setUint32(40, totalSamples * 2, true)

    // Interleaved stereo samples: left = carrier, right = carrier + beat
    for (let i = 0; i < totalSamples; i++) {
      const t = i / sampleRate
      const leftSample = Math.sin(2 * Math.PI * settings.carrier * t) * 0.25
      const rightSample = Math.sin(2 * Math.PI * (settings.carrier + settings.beat) * t) * 0.25
      const leftInt = Math.max(-1, Math.min(1, leftSample))
      const rightInt = Math.max(-1, Math.min(1, rightSample))
      view.setInt16(44 + i * 4, leftInt * 32767, true)
      view.setInt16(44 + i * 4 + 2, rightInt * 32767, true)
    }

    const blob = new Blob([buffer], { type: 'audio/wav' })
    const filename = safeFilename(`binaural-${settings.beat}hz-${settings.duration}s.wav`)
    downloadBlob(blob, filename)
    toast.success('WAV file downloaded')
  }, [settings.beat, settings.carrier, settings.duration])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="All audio synthesis happens in this tab. Nothing is uploaded." />

      <div className="space-y-2">
        <Label htmlFor="preset">Brainwave preset</Label>
        <Select value={settings.preset} onValueChange={applyPreset}>
          <SelectTrigger id="preset" className="min-h-11 w-full">
            <SelectValue placeholder="Select preset" />
          </SelectTrigger>
          <SelectContent>
            {Object.entries(PRESETS).map(([key, value]) => (
              <SelectItem key={key} value={key}>{value.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label htmlFor="beat">Beat frequency</Label>
          <span className="text-sm text-muted-foreground">{settings.beat} Hz</span>
        </div>
        <Slider
          id="beat"
          min={0.5}
          max={40}
          step={0.5}
          value={[settings.beat]}
          onValueChange={(v) => settings.set('beat', v[0])}
          className="min-h-11"
        />
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label htmlFor="carrier">Carrier frequency</Label>
          <span className="text-sm text-muted-foreground">{settings.carrier} Hz</span>
        </div>
        <Slider
          id="carrier"
          min={100}
          max={1000}
          step={10}
          value={[settings.carrier]}
          onValueChange={(v) => settings.set('carrier', v[0])}
          className="min-h-11"
        />
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label htmlFor="duration">Duration</Label>
          <span className="text-sm text-muted-foreground">{settings.duration} seconds</span>
        </div>
        <Slider
          id="duration"
          min={10}
          max={600}
          step={10}
          value={[settings.duration]}
          onValueChange={(v) => settings.set('duration', v[0])}
          className="min-h-11"
        />
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={startPlayback} className="min-h-11 flex-1">
          {isPlaying ? <Square className="mr-2 h-4 w-4" /> : <Play className="mr-2 h-4 w-4" />}
          {isPlaying ? 'Stop' : 'Preview'}
        </Button>
        <Button variant="outline" onClick={generateWav} className="min-h-11 flex-1">
          <Download className="mr-2 h-4 w-4" />
          Download WAV
        </Button>
      </div>
    </div>
  )
}
