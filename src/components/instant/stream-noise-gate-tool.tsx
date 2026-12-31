'use client'

// Stream Noise Gate — processes a voice recording to remove silence and
// background noise using an adjustable threshold and attack/release times.
// All audio processing happens in the browser via the Web Audio API.

import { useCallback, useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { useFilePick, downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  threshold: -35,
  attack: 10,
  release: 50
}

export function StreamNoiseGateTool() {
  const [settings, set] = useToolSettings('stream-noise-gate', DEFAULTS)
  const [audioBuffer, setAudioBuffer] = useState<AudioBuffer | null>(null)
  const [fileName, setFileName] = useState('')
  const [waveform, setWaveform] = useState<number[]>([])
  const [gated, setGated] = useState<boolean[]>([])
  const [processedBuffer, setProcessedBuffer] = useState<AudioBuffer | null>(null)
  const [processing, setProcessing] = useState(false)
  const audioContextRef = useRef<AudioContext | null>(null)

  const getAudioContext = useCallback(() => {
    if (!audioContextRef.current) {
      audioContextRef.current = new AudioContext()
    }
    return audioContextRef.current
  }, [])

  const analyzeWaveform = useCallback((buffer: AudioBuffer) => {
    const data = buffer.getChannelData(0)
    const samplesPerPixel = Math.floor(data.length / 200)
    const peaks: number[] = []
    for (let i = 0; i < 200; i++) {
      let max = 0
      const start = i * samplesPerPixel
      const end = Math.min(start + samplesPerPixel, data.length)
      for (let j = start; j < end; j++) {
        const abs = Math.abs(data[j])
        if (abs > max) max = abs
      }
      peaks.push(max)
    }
    setWaveform(peaks)
  }, [])

  const processAudio = useCallback((buffer: AudioBuffer) => {
    setProcessing(true)
    const data = buffer.getChannelData(0)
    const sampleRate = buffer.sampleRate
    const thresholdAmp = Math.pow(10, settings.threshold / 20)
    const attackSamples = Math.max(1, Math.round(settings.attack / 1000 * sampleRate))
    const releaseSamples = Math.max(1, Math.round(settings.release / 1000 * sampleRate))

    const gatedData = new Float32Array(data.length)
    const gateFlags: boolean[] = []
    let gateOpen = false
    let gateSamples = 0

    for (let i = 0; i < data.length; i++) {
      const abs = Math.abs(data[i])
      if (abs >= thresholdAmp) {
        gateOpen = true
        gateSamples = 0
      } else if (gateOpen) {
        gateSamples++
        if (gateSamples > releaseSamples) {
          gateOpen = false
        }
      }

      if (gateOpen && abs < thresholdAmp && gateSamples <= attackSamples) {
        const ramp = gateSamples / attackSamples
        gatedData[i] = data[i] * ramp
      } else {
        gatedData[i] = gateOpen ? data[i] : 0
      }

      if (i % Math.floor(sampleRate / 10) === 0) {
        gateFlags.push(gateOpen)
      }
    }

    const newBuffer = getAudioContext().createBuffer(buffer.numberOfChannels, buffer.length, sampleRate)
    for (let ch = 0; ch < buffer.numberOfChannels; ch++) {
      const channelData = buffer.getChannelData(ch)
      const gatedChannel = new Float32Array(channelData.length)
      for (let i = 0; i < channelData.length; i++) {
        gatedChannel[i] = gatedData[i] * (channelData[i] !== 0 ? 1 : 0)
      }
      newBuffer.copyToChannel(gatedChannel, ch)
    }

    // Actually use the gated data for all channels
    for (let ch = 0; ch < buffer.numberOfChannels; ch++) {
      const channelData = buffer.getChannelData(ch)
      const gatedChannel = new Float32Array(channelData.length)
      for (let i = 0; i < channelData.length; i++) {
        const abs = Math.abs(channelData[i])
        if (abs >= thresholdAmp) {
          gateOpen = true
          gateSamples = 0
        } else if (gateOpen) {
          gateSamples++
          if (gateSamples > releaseSamples) gateOpen = false
        }
        if (gateOpen && abs < thresholdAmp && gateSamples <= attackSamples) {
          gatedChannel[i] = channelData[i] * (gateSamples / attackSamples)
        } else {
          gatedChannel[i] = gateOpen ? channelData[i] : 0
        }
      }
      newBuffer.copyToChannel(gatedChannel, ch)
    }

    // Build gate flags from the first channel
    const ch0 = newBuffer.getChannelData(0)
    const flags: boolean[] = []
    const step = Math.floor(ch0.length / 200)
    for (let i = 0; i < 200; i++) {
      const start = i * step
      let anyNonZero = false
      for (let j = start; j < Math.min(start + step, ch0.length); j++) {
        if (ch0[j] !== 0) { anyNonZero = true; break }
      }
      flags.push(anyNonZero)
    }
    setGated(flags)
    setProcessedBuffer(newBuffer)
    setProcessing(false)
  }, [settings, getAudioContext])

  const handleFiles = useCallback(async (files: File[]) => {
    const file = files[0]
    if (!file) return

    const arrayBuffer = await file.arrayBuffer()
    try {
      const ctx = getAudioContext()
      const buffer = await ctx.decodeAudioData(arrayBuffer)
      if (buffer.duration < 0.1) {
        toast.error('Recording is too short — use at least 0.1 seconds.')
        setAudioBuffer(null)
        setProcessedBuffer(null)
        return
      }
      setAudioBuffer(buffer)
      setFileName(file.name.replace(/\.\w+$/, '') + '-gated.wav')
      analyzeWaveform(buffer)
      processAudio(buffer)
    } catch {
      toast.error('Could not read that audio file.')
    }
  }, [getAudioContext, analyzeWaveform, processAudio])

  const { pick, input } = useFilePick('audio/*', false, false, handleFiles)

  const exportWav = useCallback(() => {
    if (!processedBuffer) return
    const ctx = getAudioContext()
    const length = processedBuffer.length
    const sampleRate = processedBuffer.sampleRate
    const channels = processedBuffer.numberOfChannels
    const bytesPerSample = 2
    const blockAlign = channels * bytesPerSample
    const dataSize = length * blockAlign
    const buffer = new ArrayBuffer(44 + dataSize)
    const view = new DataView(buffer)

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
    view.setUint16(22, channels, true)
    view.setUint32(24, sampleRate, true)
    view.setUint32(28, sampleRate * blockAlign, true)
    view.setUint16(32, blockAlign, true)
    view.setUint16(34, 16, true)
    writeString(36, 'data')
    view.setUint32(40, dataSize, true)

    let offset = 44
    for (let i = 0; i < length; i++) {
      for (let ch = 0; ch < channels; ch++) {
        const sample = Math.max(-1, Math.min(1, processedBuffer.getChannelData(ch)[i]))
        view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7FFF, true)
        offset += 2
      }
    }

    const blob = new Blob([buffer], { type: 'audio/wav' })
    downloadBlob(blob, fileName || 'gated.wav')
  }, [processedBuffer, fileName, getAudioContext])

  const reProcess = useCallback(() => {
    if (audioBuffer) processAudio(audioBuffer)
  }, [audioBuffer, processAudio])

  const waveformSamples = useMemo(() => {
    return waveform.map((peak, i) => ({
      height: Math.max(4, peak * 80),
      active: gated[i] ?? true
    }))
  }, [waveform, gated])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="All audio is processed on this device with the Web Audio API — nothing is uploaded." />
      {input}
      <div className="space-y-2">
        <Label htmlFor="audio-upload">Voice recording</Label>
        <Button onClick={pick} variant="outline" className="min-h-11 w-full sm:w-auto" id="audio-upload">
          {audioBuffer ? 'Choose another file' : 'Choose audio file'}
        </Button>
      </div>

      {audioBuffer && (
        <>
          <div className="rounded-md border border-border bg-background p-4">
            <p className="mb-2 text-sm text-muted-foreground">
              Waveform — <span className={processing ? 'text-foreground' : 'text-green-600'}>gated regions shown in red</span>
            </p>
            <div className="flex h-24 items-end gap-px">
              {waveformSamples.map((sample, i) => (
                <div
                  key={i}
                  className="flex-1 rounded-sm"
                  style={{
                    height: `${sample.height}%`,
                    backgroundColor: sample.active ? 'hsl(var(--chart-2))' : 'hsl(var(--destructive))'
                  }}
                />
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
            <div className="space-y-2">
              <Label htmlFor="threshold">Threshold: {settings.threshold} dB</Label>
              <Slider
                id="threshold"
                min={-60}
                max={-20}
                step={1}
                value={[settings.threshold]}
                onValueChange={(value) => set({ threshold: value[0] })}
                className="min-h-11"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="attack">Attack: {settings.attack} ms</Label>
              <Slider
                id="attack"
                min={1}
                max={100}
                step={1}
                value={[settings.attack]}
                onValueChange={(value) => set({ attack: value[0] })}
                className="min-h-11"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="release">Release: {settings.release} ms</Label>
              <Slider
                id="release"
                min={1}
                max={100}
                step={1}
                value={[settings.release]}
                onValueChange={(value) => set({ release: value[0] })}
                className="min-h-11"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <Button onClick={reProcess} variant="secondary" className="min-h-11" disabled={processing}>
              {processing ? 'Processing…' : 'Preview gate'}
            </Button>
            <Button onClick={exportWav} className="min-h-11" disabled={!processedBuffer}>
              <Download className="mr-2 h-4 w-4" />
              Download WAV
            </Button>
          </div>
        </>
      )}
    </div>
  )
}

import { Download } from 'lucide-react'
