'use client'

// Stream Alert Sound Builder — generates short notification sounds (sub, follow, raid)
// by combining oscillators with a frequency sweep, decay envelope, and optional noise.
// Runs 100% on-device using the Web Audio API — no servers involved.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { Switch } from '@/components/ui/switch'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob, safeFilename } from '@/lib/download'

const DEFAULTS = {
  shape: 'sine',
  startFreq: 440,
  endFreq: 220,
  duration: 0.5,
  volume: 0.7,
  whoosh: true,
}

const SHAPES = [
  { value: 'sine', label: 'Sine' },
  { value: 'square', label: 'Square' },
  { value: 'sawtooth', label: 'Sawtooth' },
]

const MIN_FREQ = 20
const MAX_FREQ = 20000
const MAX_DURATION = 10

export function StreamAlertSoundBuilderTool() {
  const [settings, set] = useToolSettings('stream-alert-sound-builder', DEFAULTS)
  const audioCtxRef = useRef<AudioContext | null>(null)

  const clampFreq = useCallback((v: number) => Math.min(MAX_FREQ, Math.max(MIN_FREQ, v)), [])

  const buildBuffer = useCallback(async () => {
    const sr = 44100
    const duration = Math.min(Math.max(settings.duration, 0.1), MAX_DURATION)
    const numSamples = Math.round(duration * sr)
    const buffer = new AudioBuffer({ length: numSamples, sampleRate: sr })
    const data = buffer.getChannelData(0)
    const start = clampFreq(settings.startFreq)
    const end = clampFreq(settings.endFreq)
    const freqDelta = end - start
    const decay = 0.7
    const noiseAmp = settings.whoosh ? 0.15 : 0
    const noiseSeed = Math.random() * 1000

    for (let i = 0; i < numSamples; i++) {
      const t = i / sr
      const progress = i / numSamples
      const freq = start + freqDelta * progress
      const phase = 2 * Math.PI * freq * t
      let sample: number
      switch (settings.shape) {
        case 'square':
          sample = Math.sin(phase) >= 0 ? 0.6 : -0.6
          break
        case 'sawtooth':
          sample = 2 * (phase / (2 * Math.PI) - Math.floor(phase / (2 * Math.PI) + 0.5))
          break
        default:
          sample = Math.sin(phase)
      }
      const noise = Math.sin(t * 100 + noiseSeed) * Math.sin(t * 37 + noiseSeed * 2)
      sample = sample * (1 - progress * decay) + noise * noiseAmp * (1 - progress)
      data[i] = sample * settings.volume
    }
    return buffer
  }, [settings, clampFreq])

  const preview = useCallback(async () => {
    try {
      const buffer = await buildBuffer()
      if (!audioCtxRef.current) {
        audioCtxRef.current = new AudioContext()
      }
      const ctx = audioCtxRef.current
      if (ctx.state === 'suspended') await ctx.resume()
      const src = ctx.createBufferSource()
      src.buffer = buffer
      src.connect(ctx.destination)
      src.start()
      toast.success('Playing preview')
    } catch {
      toast.error('Could not play preview')
    }
  }, [buildBuffer])

  const encodeWav = useCallback((buffer: AudioBuffer) => {
    const numChannels = 1
    const sampleRate = buffer.sampleRate
    const numFrames = buffer.length
    const bytesPerSample = 2
    const blockAlign = numChannels * bytesPerSample
    const dataSize = numFrames * blockAlign
    const bufferSize = 44 + dataSize
    const arr = new ArrayBuffer(bufferSize)
    const view = new DataView(arr)
    const writeString = (offset: number, str: string) => {
      for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i))
    }
    writeString(0, 'RIFF')
    view.setUint32(4, bufferSize - 8, true)
    writeString(8, 'WAVE')
    writeString(12, 'fmt ')
    view.setUint32(16, 16, true)
    view.setUint16(20, 1, true)
    view.setUint16(22, numChannels, true)
    view.setUint32(24, sampleRate, true)
    view.setUint32(28, sampleRate * blockAlign, true)
    view.setUint16(32, blockAlign, true)
    view.setUint16(34, bytesPerSample * 8, true)
    writeString(36, 'data')
    view.setUint32(40, dataSize, true)
    const data = buffer.getChannelData(0)
    let offset = 44
    for (let i = 0; i < numFrames; i++) {
      const s = Math.max(-1, Math.min(1, data[i]))
      view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true)
      offset += 2
    }
    return arr
  }, [])

  const exportWav = useCallback(async () => {
    try {
      const buffer = await buildBuffer()
      const offline = new OfflineAudioContext(1, buffer.length, buffer.sampleRate)
      const src = offline.createBufferSource()
      src.buffer = buffer
      src.connect(offline.destination)
      src.start()
      const rendered = await offline.startRendering()
      const wav = encodeWav(rendered)
      const blob = new Blob([wav], { type: 'audio/wav' })
      const filename = safeFilename(`stream-alert-${settings.shape}-${Math.round(settings.startFreq)}-${Math.round(settings.endFreq)}.wav`, 'stream-alert.wav')
      downloadBlob(blob, filename)
      toast.success('WAV exported')
    } catch {
      toast.error('Export failed')
    }
  }, [buildBuffer, settings, encodeWav])

  const showFreqWarning = useCallback((value: number) => {
    if (value > MAX_FREQ || value < MIN_FREQ) toast.warning('Frequency outside audible range — clamped to 20 Hz–20 kHz')
  }, [])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything runs in this tab. No audio is uploaded or processed on a server." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="shape">Waveform</Label>
          <Select value={settings.shape} onValueChange={(v) => set({ shape: v })}>
            <SelectTrigger id="shape" className="min-h-11">
              {SHAPES.find(s => s.value === settings.shape)?.label}
            </SelectTrigger>
            <SelectContent className="max-h-64">
            {SHAPES.map(s => (
              <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
            ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="whoosh">White-noise whoosh</Label>
          <div className="flex items-center gap-2 pt-2">
            <Switch id="whoosh" checked={settings.whoosh} onCheckedChange={(v) => set({ whoosh: v })} />
            <span className="text-sm text-muted-foreground">Adds a soft noise sweep</span>
          </div>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <div className="flex justify-between">
            <Label htmlFor="start-freq">Start frequency</Label>
            <span className="text-sm text-muted-foreground">{Math.round(settings.startFreq)} Hz</span>
          </div>
          <Slider
            id="start-freq"
            min={MIN_FREQ} max={MAX_FREQ} step={10}
            value={[settings.startFreq]}
            onValueChange={([v]) => { set({ startFreq: v }); showFreqWarning(v) }}
          />
        </div>
        <div className="space-y-2">
          <div className="flex justify-between">
            <Label htmlFor="end-freq">End frequency</Label>
            <span className="text-sm text-muted-foreground">{Math.round(settings.endFreq)} Hz</span>
          </div>
          <Slider
            id="end-freq"
            min={MIN_FREQ} max={MAX_FREQ} step={10}
            value={[settings.endFreq]}
            onValueChange={([v]) => { set({ endFreq: v }); showFreqWarning(v) }}
          />
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex justify-between">
          <Label htmlFor="duration">Duration</Label>
          <span className="text-sm text-muted-foreground">{settings.duration.toFixed(1)} s</span>
        </div>
        <Slider
          id="duration"
          min={0.1} max={3} step={0.1}
          value={[settings.duration]}
          onValueChange={([v]) => set({ duration: v })}
        />
      </div>

      <div className="space-y-2">
        <div className="flex justify-between">
          <Label htmlFor="volume">Master volume</Label>
          <span className="text-sm text-muted-foreground">{Math.round(settings.volume * 100)}%</span>
        </div>
        <Slider
          id="volume"
          min={0} max={1} step={0.05}
          value={[settings.volume]}
          onValueChange={([v]) => set({ volume: v })}
        />
      </div>

      <div className="flex flex-wrap gap-3">
        <Button onClick={preview} className="min-h-11 flex-1 sm:flex-none">
          Preview
        </Button>
        <Button onClick={exportWav} variant="outline" className="min-h-11 flex-1 sm:flex-none">
          Export WAV
        </Button>
      </div>
    </div>
  )
}