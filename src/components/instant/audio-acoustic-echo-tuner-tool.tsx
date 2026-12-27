'use client'

// Acoustic Echo Tuner — simulates room acoustics on a voice recording using
// Web Audio convolution and delay. All processing happens on-device.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Switch } from '@/components/ui/switch'
import { DownloadAllButton, PrivacyStrip, useFilePick } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  roomSize: 0.5,
  reflectivity: 0.4,
  distance: 0.3,
  wet: 0.35,
  dry: 0.8,
  highpass: false,
  clipGuard: true,
}

export function AudioAcousticEchoTunerTool() {
  const [settings, set] = useToolSettings('audio-acoustic-echo-tuner', DEFAULTS)
  const [audioBuffer, setAudioBuffer] = useState<AudioBuffer | null>(null)
  const [processedUrl, setProcessedUrl] = useState<string | null>(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [showOriginal, setShowOriginal] = useState(false)
  const audioContextRef = useRef<AudioContext | null>(null)
  const sourceRef = useRef<AudioBufferSourceNode | null>(null)
  const originalUrlRef = useRef<string | null>(null)

  const { pick, input } = useFilePick('audio/*', false, false, async (files) => {
    const file = files[0]
    if (!file) return
    try {
      const ctx = new AudioContext()
      const buffer = await file.arrayBuffer()
      const decoded = await ctx.decodeAudioData(buffer)
      setAudioBuffer(decoded)
      if (originalUrlRef.current) URL.revokeObjectURL(originalUrlRef.current)
      originalUrlRef.current = URL.createObjectURL(file)
      setProcessedUrl(null)
      toast.success('Recording loaded')
    } catch {
      toast.error('Could not decode that audio file. Try a WAV or MP3.')
    }
  })

  const encodeWav = useCallback((buffer: AudioBuffer) => {
    const numChannels = buffer.numberOfChannels
    const sampleRate = buffer.sampleRate
    const numFrames = buffer.length
    const bytesPerSample = 2
    const blockAlign = numChannels * bytesPerSample
    const dataSize = numFrames * blockAlign
    const bufferSize = 44 + dataSize
    const arrayBuffer = new ArrayBuffer(bufferSize)
    const view = new DataView(arrayBuffer)
    const writeString = (offset: number, str: string) => {
      for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i))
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
    let offset = 44
    for (let i = 0; i < numFrames; i++) {
      for (let ch = 0; ch < numChannels; ch++) {
        const sample = Math.max(-1, Math.min(1, buffer.getChannelData(ch)[i]))
        view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7FFF, true)
        offset += 2
      }
    }
    return new Blob([arrayBuffer], { type: 'audio/wav' })
  }, [])

  const processAudio = useCallback(async () => {
    if (!audioBuffer) {
      toast.error('Upload a recording first.')
      return
    }
    const ctx = audioContextRef.current ?? new AudioContext()
    audioContextRef.current = ctx
    const length = audioBuffer.length
    const output = ctx.createBuffer(2, length, audioBuffer.sampleRate)
    const inputData = [audioBuffer.getChannelData(0), audioBuffer.getChannelData(1)]
    const outData = [output.getChannelData(0), output.getChannelData(1)]

    const roomSize = 0.5 + settings.roomSize * 4.5
    const reflectivity = settings.reflectivity
    const distance = 0.05 + settings.distance * 0.25
    const wet = settings.clipGuard ? Math.min(settings.wet, 0.8) : settings.wet

    const reverbLength = Math.floor(audioBuffer.sampleRate * roomSize)
    const reverb = new Float32Array(reverbLength)
    const decay = 1 / (reverbLength * (reflectivity + 0.2))
    for (let i = 0; i < reverbLength; i++) {
      reverb[i] = (Math.random() * 2 - 1) * Math.exp(-i * decay)
    }

    const taps = [
      { delay: 0.01, gain: 0.3 * reflectivity },
      { delay: 0.02, gain: 0.15 * reflectivity },
      { delay: 0.035, gain: 0.08 * reflectivity },
    ]

    for (let ch = 0; ch < 2; ch++) {
      const data = inputData[ch]
      const out = outData[ch]
      for (let i = 0; i < length; i++) out[i] = data[i] * settings.dry
      for (let i = 0; i < length; i++) {
        for (let j = 0; j < reverb.length && i + j < length; j++) {
          out[i + j] += data[i] * reverb[j] * wet * 0.1
        }
      }
      for (const tap of taps) {
        const delaySamples = Math.floor(tap.delay * audioBuffer.sampleRate)
        for (let i = 0; i < length - delaySamples; i++) {
          out[i + delaySamples] += data[i] * tap.gain * wet
        }
      }
      const preDelay = Math.floor(distance * audioBuffer.sampleRate)
      for (let i = length - 1; i >= preDelay; i--) {
        out[i] += out[i - preDelay] * 0.2 * wet
      }
      if (settings.highpass) {
        let prev = 0
        const alpha = 0.9
        for (let i = 0; i < length; i++) {
          const high = alpha * (prev + out[i] - prev)
          out[i] = high
          prev = out[i]
        }
      }
      if (settings.clipGuard) {
        let peak = 0
        for (let i = 0; i < length; i++) peak = Math.max(peak, Math.abs(out[i]))
        if (peak > 0.95) {
          const gain = 0.95 / peak
          for (let i = 0; i < length; i++) out[i] *= gain
        }
      }
    }

    const wav = encodeWav(output)
    const url = URL.createObjectURL(wav)
    if (processedUrl) URL.revokeObjectURL(processedUrl)
    setProcessedUrl(url)
    toast.success('Processed audio ready')
  }, [audioBuffer, settings, processedUrl, encodeWav])

  const playProcessed = useCallback(() => {
    if (!audioBuffer) return
    if (!audioContextRef.current) audioContextRef.current = new AudioContext()
    const ctx = audioContextRef.current
    if (sourceRef.current) sourceRef.current.stop()
    const source = ctx.createBufferSource()
    source.buffer = audioBuffer
    const gain = ctx.createGain()
    gain.gain.value = 0.9
    source.connect(gain).connect(ctx.destination)
    source.start()
    sourceRef.current = source
    setIsPlaying(true)
    source.onended = () => setIsPlaying(false)
  }, [audioBuffer])

  const stopPlayback = useCallback(() => {
    if (sourceRef.current) {
      sourceRef.current.stop()
      sourceRef.current = null
      setIsPlaying(false)
    }
  }, [])

  const handleFilePick = useCallback(() => {
    pick()
  }, [pick])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All processing happens in this tab with the Web Audio API. Your recording never leaves your device." />
      {input}
      <div className="flex flex-wrap gap-2">
        <Button onClick={handleFilePick} className="min-h-11">Upload recording</Button>
        <Button variant="outline" onClick={processAudio} className="min-h-11" disabled={!audioBuffer}>Process</Button>
        {processedUrl && (
          <>
            <Button variant="outline" onClick={() => setShowOriginal(!showOriginal)} className="min-h-11">
              {showOriginal ? 'Show processed' : 'Hear original'}
            </Button>
            <Button
              variant="outline"
              className="min-h-11"
              onClick={async () => {
                const res = await fetch(processedUrl)
                const blob = await res.blob()
                const link = document.createElement('a')
                link.href = URL.createObjectURL(blob)
                link.download = 'acoustic-echo-tuned.wav'
                link.click()
                URL.revokeObjectURL(link.href)
              }}
            >
              Download WAV
            </Button>
          </>
        )}
      </div>
      {audioBuffer && (
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="room-size">Room size</Label>
            <Slider
              id="room-size"
              value={[settings.roomSize]}
              onValueChange={([v]) => set({ roomSize: v })}
              min={0}
              max={1}
              step={0.01}
              className="min-h-11"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="reflectivity">Reflectivity</Label>
            <Slider
              id="reflectivity"
              value={[settings.reflectivity]}
              onValueChange={([v]) => set({ reflectivity: v })}
              min={0}
              max={1}
              step={0.01}
              className="min-h-11"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="distance">Distance</Label>
            <Slider
              id="distance"
              value={[settings.distance]}
              onValueChange={([v]) => set({ distance: v })}
              min={0}
              max={1}
              step={0.01}
              className="min-h-11"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="wet">Wet level</Label>
            <Slider
              id="wet"
              value={[settings.wet]}
              onValueChange={([v]) => set({ wet: v })}
              min={0}
              max={1}
              step={0.01}
              className="min-h-11"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="dry">Dry level</Label>
            <Slider
              id="dry"
              value={[settings.dry]}
              onValueChange={([v]) => set({ dry: v })}
              min={0}
              max={1}
              step={0.01}
              className="min-h-11"
            />
          </div>
          <div className="flex items-center gap-2">
            <Switch id="highpass" checked={settings.highpass} onCheckedChange={(v) => set({ highpass: v })} />
            <Label htmlFor="highpass">High-pass filter (rumble reduction)</Label>
          </div>
          <div className="flex items-center gap-2">
            <Switch id="clipguard" checked={settings.clipGuard} onCheckedChange={(v) => set({ clipGuard: v })} />
            <Label htmlFor="clipguard">Clip guard</Label>
          </div>
        </div>
      )}
    </div>
  )
}
