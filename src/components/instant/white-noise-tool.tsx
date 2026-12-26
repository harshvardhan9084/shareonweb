'use client'

// White Noise Generator — generates white, pink, and brown noise in the browser
// using the Web Audio API. All processing happens on-device in this tab.

import { useCallback, useEffect, useRef, useState } from 'react'
import { Download, Play, Square } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { PrivacyStrip, downloadBlob, safeFilename } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function WhiteNoiseTool() {
  const settings = useToolSettings('sow-white-noise-settings-v1', {
    noiseType: 'white',
    volume: 0.5,
    duration: 30,
  })

  const [isPlaying, setIsPlaying] = useState(false)
  const audioCtxRef = useRef<AudioContext | null>(null)
  const sourceNodeRef = useRef<AudioBufferSourceNode | null>(null)
  const gainNodeRef = useRef<GainNode | null>(null)

  const stopNoise = useCallback(() => {
    if (sourceNodeRef.current) {
      sourceNodeRef.current.stop()
      sourceNodeRef.current.disconnect()
      sourceNodeRef.current = null
    }
    if (gainNodeRef.current) {
      gainNodeRef.current.disconnect()
      gainNodeRef.current = null
    }
    if (audioCtxRef.current) {
      void audioCtxRef.current.close()
      audioCtxRef.current = null
    }
    setIsPlaying(false)
  }, [])

  const generateBuffer = useCallback((type: string, seconds: number, ctx: AudioContext) => {
    const sampleRate = ctx.sampleRate
    const buffer = ctx.createBuffer(1, sampleRate * seconds, sampleRate)
    const data = buffer.getChannelData(0)

    let lastOut = 0
    let b0 = 0
    let b1 = 0
    let b2 = 0
    let b3 = 0
    let b4 = 0
    let b5 = 0
    let b6 = 0

    for (let i = 0; i < data.length; i++) {
      const white = Math.random() * 2 - 1

      if (type === 'white') {
        data[i] = white
      } else if (type === 'pink') {
        b0 = 0.99886 * b0 + white * 0.0555179
        b1 = 0.99332 * b1 + white * 0.0750759
        b2 = 0.969 * b2 + white * 0.153852
        b3 = 0.8665 * b3 + white * 0.3104856
        b4 = 0.55 * b4 + white * 0.5329522
        b5 = -0.7616 * b5 - white * 0.016898
        data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11
        b6 = white * 0.115926
      } else {
        const brown = (lastOut + 0.02 * white) / 1.02
        lastOut = brown
        data[i] = brown * 3.5
      }
    }

    return buffer
  }, [])

  const playNoise = useCallback(() => {
    if (isPlaying) {
      stopNoise()
      return
    }

    try {
      const ctx = new AudioContext()
      audioCtxRef.current = ctx

      const buffer = generateBuffer(settings.noiseType, 30, ctx)
      const source = ctx.createBufferSource()
      source.buffer = buffer
      source.loop = true

      const gain = ctx.createGain()
      gain.gain.value = settings.volume

      source.connect(gain)
      gain.connect(ctx.destination)

      source.start()
      sourceNodeRef.current = source
      gainNodeRef.current = gain
      setIsPlaying(true)
    } catch {
      toast.error('Could not start audio. Please check your browser settings.')
    }
  }, [isPlaying, settings.noiseType, settings.volume, stopNoise, generateBuffer])

  const downloadNoise = useCallback(() => {
    const duration = Math.min(Math.max(settings.duration, 1), 300)
    try {
      const ctx = new AudioContext()
      const buffer = generateBuffer(settings.noiseType, duration, ctx)
      const wav = bufferToWav(buffer)
      const blob = new Blob([wav], { type: 'audio/wav' })
      const filename = safeFilename(`${settings.noiseType}-noise-${duration}s.wav`)
      downloadBlob(blob, filename)
      void ctx.close()
      toast.success('Noise downloaded as WAV.')
    } catch {
      toast.error('Failed to generate audio file.')
    }
  }, [settings.noiseType, settings.duration, generateBuffer])

  function bufferToWav(buffer: AudioBuffer): ArrayBuffer {
    const numChannels = 1
    const sampleRate = buffer.sampleRate
    const numFrames = buffer.length
    const bytesPerSample = 2
    const blockAlign = numChannels * bytesPerSample
    const dataSize = numFrames * blockAlign
    const bufferSize = 44 + dataSize
    const arrayBuffer = new ArrayBuffer(bufferSize)
    const view = new DataView(arrayBuffer)

    const writeString = (offset: number, str: string) => {
      for (let i = 0; i < str.length; i++) {
        view.setUint8(offset + i, str.charCodeAt(i))
      }
    }

    writeString(0, 'RIFF')
    view.setUint32(4, 36 + dataSize, true)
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

    const channelData = buffer.getChannelData(0)
    let offset = 44
    for (let i = 0; i < numFrames; i++) {
      const sample = Math.max(-1, Math.min(1, channelData[i]))
      view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7FFF, true)
      offset += 2
    }

    return arrayBuffer
  }

  useEffect(() => {
    return () => {
      stopNoise()
    }
  }, [stopNoise])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything runs in this tab. No audio is ever uploaded." />

      <div className="space-y-2">
        <Label htmlFor="noise-type">Noise color</Label>
        <Select
          id="noise-type"
          value={settings.noiseType}
          onValueChange={(v) => settings.update({ noiseType: v })}
        >
          <option value="white">White — steady hiss</option>
          <option value="pink">Pink — warm and soft</option>
          <option value="brown">Brown — deep rumble</option>
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="volume">Volume: {Math.round(settings.volume * 100)}%</Label>
        <Slider
          id="volume"
          min={0}
          max={1}
          step={0.01}
          value={[settings.volume]}
          onValueChange={([v]) => settings.update({ volume: v })}
          className="min-h-11"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="duration">Download duration: {settings.duration}s</Label>
        <Slider
          id="duration"
          min={1}
          max={300}
          step={1}
          value={[settings.duration]}
          onValueChange={([v]) => settings.update({ duration: v })}
          className="min-h-11"
        />
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <Button
          onClick={playNoise}
          className="min-h-11 w-full sm:w-auto"
        >
          {isPlaying ? <><Square className="mr-2 h-4 w-4" /> Stop</> : <><Play className="mr-2 h-4 w-4" /> Play</>}
        </Button>
        <Button
          variant="outline"
          onClick={downloadNoise}
          className="min-h-11 w-full sm:w-auto"
        >
          <Download className="mr-2 h-4 w-4" /> Download WAV
        </Button>
      </div>

      <div className="rounded-md border bg-background p-4 text-sm text-muted-foreground">
        <p className="font-medium text-foreground">What each color sounds like</p>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li><span className="font-medium text-foreground">White</span> — full-spectrum hiss, like an untuned radio.</li>
          <li><span className="font-medium text-foreground">Pink</span> — deeper and softer, like gentle rainfall.</li>
          <li><span className="font-medium text-foreground">Brown</span> — low rumble, like distant thunder or ocean waves.</li>
        </ul>
      </div>
    </div>
  )
}
