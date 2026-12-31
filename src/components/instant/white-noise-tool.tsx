'use client'

// White Noise Generator — generates white, pink, and brown noise using the
// Web Audio API entirely in the browser. No servers, no uploads.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { downloadBlob } from '@/lib/download'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { color: 'white', volume: 0.5 }

const COLOR_LABELS: Record<string, string> = {
  white: 'White',
  pink: 'Pink',
  brown: 'Brown',
}

function createNoiseBuffer(ctx: AudioContext, color: string): AudioBuffer {
  const length = ctx.sampleRate * 2
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate)
  const data = buffer.getChannelData(0)

  if (color === 'white') {
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1
    }
  } else if (color === 'pink') {
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1
      b0 = 0.99886 * b0 + white * 0.0555179
      b1 = 0.99332 * b1 + white * 0.0750759
      b2 = 0.969 * b2 + white * 0.153852
      b3 = 0.8665 * b3 + white * 0.3104856
      b4 = 0.55 * b4 + white * 0.5329522
      b5 = -0.7616 * b5 - white * 0.016898
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11
      b6 = white * 0.115926
    }
  } else {
    let last = 0
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1
      data[i] = (last + 0.02 * white) / 1.02
      last = data[i]
      data[i] *= 3.5
    }
  }

  return buffer
}

function generateWav(color: string, volume: number): Blob {
  const sampleRate = 44100
  const seconds = 30
  const length = sampleRate * seconds
  const data = new Float32Array(length)

  if (color === 'white') {
    for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1
  } else if (color === 'pink') {
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1
      b0 = 0.99886 * b0 + white * 0.0555179
      b1 = 0.99332 * b1 + white * 0.0750759
      b2 = 0.969 * b2 + white * 0.153852
      b3 = 0.8665 * b3 + white * 0.3104856
      b4 = 0.55 * b4 + white * 0.5329522
      b5 = -0.7616 * b5 - white * 0.016898
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11
      b6 = white * 0.115926
    }
  } else {
    let last = 0
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1
      data[i] = (last + 0.02 * white) / 1.02
      last = data[i]
      data[i] *= 3.5
    }
  }

  for (let i = 0; i < length; i++) data[i] *= volume

  const buffer = new ArrayBuffer(44 + length * 2)
  const view = new DataView(buffer)
  const writeString = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i))
  }

  writeString(0, 'RIFF')
  view.setUint32(4, 36 + length * 2, true)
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
  view.setUint32(40, length * 2, true)

  let offset = 44
  for (let i = 0; i < length; i++, offset += 2) {
    const s = Math.max(-1, Math.min(1, data[i]))
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7FFF, true)
  }

  return new Blob([buffer], { type: 'audio/wav' })
}

export function WhiteNoiseTool() {
  const [settings, set] = useToolSettings('white-noise', DEFAULTS)
  const [isPlaying, setIsPlaying] = useState(false)
  const ctxRef = useRef<AudioContext | null>(null)
  const sourceRef = useRef<AudioBufferSourceNode | null>(null)
  const gainRef = useRef<GainNode | null>(null)

  const stop = useCallback(() => {
    if (sourceRef.current) {
      sourceRef.current.stop()
      sourceRef.current.disconnect()
      sourceRef.current = null
    }
    if (gainRef.current) {
      gainRef.current.disconnect()
      gainRef.current = null
    }
    if (ctxRef.current) {
      ctxRef.current.close()
      ctxRef.current = null
    }
    setIsPlaying(false)
  }, [])

  const play = useCallback(() => {
    if (isPlaying) return
    try {
      const ctx = new AudioContext()
      ctxRef.current = ctx
      const buffer = createNoiseBuffer(ctx, settings.color)
      const source = ctx.createBufferSource()
      source.buffer = buffer
      source.loop = true
      const gain = ctx.createGain()
      gain.gain.value = settings.volume
      source.connect(gain)
      gain.connect(ctx.destination)
      source.start()
      sourceRef.current = source
      gainRef.current = gain
      setIsPlaying(true)
    } catch {
      toast.error('Could not start audio on this device.')
    }
  }, [isPlaying, settings.color, settings.volume])

  const togglePlay = useCallback(() => {
    if (isPlaying) stop()
    else play()
  }, [isPlaying, play, stop])

  const handleDownload = useCallback(() => {
    try {
      const blob = generateWav(settings.color, settings.volume)
      downloadBlob(blob, `white-noise-${settings.color}.wav`)
      toast.success(`${COLOR_LABELS[settings.color]} noise WAV downloaded.`)
    } catch {
      toast.error('Could not generate the WAV file.')
    }
  }, [settings.color, settings.volume])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All noise is synthesized in this tab. Nothing is uploaded." />

      <div className="space-y-2">
        <Label htmlFor="noise-color">Noise color</Label>
        <Select value={settings.color} onValueChange={(v) => set({ color: v })}>
          <SelectTrigger id="noise-color" className="min-h-11 w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="white">White</SelectItem>
            <SelectItem value="pink">Pink</SelectItem>
            <SelectItem value="brown">Brown</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="noise-volume">Volume: {Math.round(settings.volume * 100)}%</Label>
        <Slider
          id="noise-volume"
          min={0}
          max={1}
          step={0.01}
          value={[settings.volume]}
          onValueChange={(v) => set({ volume: v[0] })}
          className="min-h-11"
        />
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={togglePlay} className="min-h-11 flex-1">
          {isPlaying ? 'Stop' : 'Play'}
        </Button>
        <Button variant="outline" onClick={handleDownload} className="min-h-11 flex-1">
          Download 30s WAV
        </Button>
      </div>
    </div>
  )
}
