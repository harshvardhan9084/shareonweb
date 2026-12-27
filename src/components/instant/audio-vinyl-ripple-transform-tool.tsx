'use client'

// Vinyl Ripple Transform — adds vinyl-style wow and flutter, low-pass filtering,
// and crackle to a WAV file. All processing happens on-device via the Web Audio API.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Switch } from '@/components/ui/switch'
import { DropZone, DownloadAllButton, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = {
  wowRate: 0.5,
  flutterDepth: 0.5,
  crackle: true
}

const MAX_DURATION_SECONDS = 600
const LOWPASS_FREQ = 8000

export function AudioVinylRippleTransformTool() {
  const [settings, set] = useToolSettings('audio-vinyl-ripple-transform', DEFAULTS)
  const [srcAudio, setSrcAudio] = useState<AudioBuffer | null>(null)
  const [processedBlob, setProcessedBlob] = useState<Blob | null>(null)
  const [processing, setProcessing] = useState(false)
  const [wasTrimmed, setWasTrimmed] = useState(false)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const audioCtxRef = useRef<AudioContext | null>(null)

  const getAudioCtx = useCallback(() => {
    if (!audioCtxRef.current) {
      audioCtxRef.current = new AudioContext()
    }
    return audioCtxRef.current
  }, [])

  const processFile = useCallback(async (file: File) => {
    if (!file.type.includes('audio/wav') && !file.name.toLowerCase().endsWith('.wav')) {
      toast.error('Please choose a WAV file.')
      return
    }

    setProcessing(true)
    try {
      const arrayBuffer = await file.arrayBuffer()
      const ctx = getAudioCtx()
      const audioBuffer = await ctx.decodeAudioData(arrayBuffer)

      let buffer = audioBuffer
      if (audioBuffer.duration > MAX_DURATION_SECONDS) {
        const trimmedLength = Math.floor(MAX_DURATION_SECONDS * audioBuffer.sampleRate)
        buffer = ctx.createBuffer(audioBuffer.numberOfChannels, trimmedLength, audioBuffer.sampleRate)
        for (let ch = 0; ch < audioBuffer.numberOfChannels; ch++) {
          const srcData = audioBuffer.getChannelData(ch)
          const dstData = buffer.getChannelData(ch)
          dstData.set(srcData.subarray(0, trimmedLength))
        }
        setWasTrimmed(true)
      } else {
        setWasTrimmed(false)
      }

      setSrcAudio(buffer)
      setProcessedBlob(null)
      setPreviewUrl(null)
      toast.success('Audio loaded — ready to transform.')
    } catch {
      toast.error('Could not decode that WAV file.')
    } finally {
      setProcessing(false)
    }
  }, [getAudioCtx])

  const renderProcessed = useCallback(() => {
    if (!srcAudio) {
      toast.error('Load a WAV file first.')
      return
    }

    const ctx = getAudioCtx()
    const sampleRate = srcAudio.sampleRate
    const numChannels = srcAudio.numberOfChannels
    const numFrames = srcAudio.length

    const outBuffer = ctx.createBuffer(numChannels, numFrames, sampleRate)

    for (let ch = 0; ch < numChannels; ch++) {
      const inputData = srcAudio.getChannelData(ch)
      const outputData = outBuffer.getChannelData(ch)

      const b0 = 1 / (1 + 2 * Math.PI * LOWPASS_FREQ / sampleRate)
      const b1 = b0
      const a1 = 2 * b0 * (1 - 2 * Math.PI * LOWPASS_FREQ / sampleRate)
      let prevOut = 0
      let prevIn = 0

      for (let i = 0; i < numFrames; i++) {
        // Wow: slow frequency modulation
        const wowPhase = 2 * Math.PI * settings.wowRate * i / sampleRate
        const wow = 0.5 * (1 + Math.sin(wowPhase))

        // Flutter: faster, lower depth
        const flutterPhase = 2 * Math.PI * 6 * i / sampleRate
        const flutter = 0.5 * (1 + Math.sin(flutterPhase))

        const mod = 1 + (settings.flutterDepth / 100) * (0.7 * wow + 0.3 * flutter)
        const idx = Math.min(numFrames - 1, Math.max(0, Math.round(i * mod)))
        const sample = inputData[idx]

        // Low-pass filter (one-pole)
        const filtered = b0 * sample + b1 * prevIn - a1 * prevOut
        prevIn = sample
        prevOut = filtered
        outputData[i] = filtered
      }
    }

    if (settings.crackle) {
      const crackleBuffer = ctx.createBuffer(1, numFrames, sampleRate)
      const crackleData = crackleBuffer.getChannelData(0)
      for (let i = 0; i < numFrames; i++) {
        const random = Math.random()
        crackleData[i] = random < 0.0005 ? (Math.random() * 2 - 1) * 0.15 : 0
      }
      // Mix crackle into output channels
      for (let ch = 0; ch < numChannels; ch++) {
        const outData = outBuffer.getChannelData(ch)
        for (let i = 0; i < numFrames; i++) {
          outData[i] += crackleData[i]
        }
      }
    }

    // Encode to WAV
    const numBytes = numFrames * numChannels * 2
    const buffer = new ArrayBuffer(44 + numBytes)
    const view = new DataView(buffer)

    const writeString = (offset: number, str: string) => {
      for (let i = 0; i < str.length; i++) {
        view.setUint8(offset + i, str.charCodeAt(i))
      }
    }

    writeString(0, 'RIFF')
    view.setUint32(4, 36 + numBytes, true)
    writeString(8, 'WAVE')
    writeString(12, 'fmt ')
    view.setUint32(16, 16, true)
    view.setUint16(20, 1, true)
    view.setUint16(22, numChannels, true)
    view.setUint32(24, sampleRate, true)
    view.setUint32(28, sampleRate * numChannels * 2, true)
    view.setUint16(32, numChannels * 2, true)
    view.setUint16(34, 16, true)
    writeString(36, 'data')
    view.setUint32(40, numBytes, true)

    let offset = 44
    for (let ch = 0; ch < numChannels; ch++) {
      const channelData = outBuffer.getChannelData(ch)
      for (let i = 0; i < numFrames; i++) {
        const sample = Math.max(-1, Math.min(1, channelData[i]))
        view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7FFF, true)
        offset += 2
      }
    }

    const blob = new Blob([buffer], { type: 'audio/wav' })
    setProcessedBlob(blob)
    setPreviewUrl(URL.createObjectURL(blob))
    toast.success('Processed audio ready.')
  }, [srcAudio, settings, getAudioCtx])

  const exportWav = useCallback(() => {
    if (!processedBlob) {
      toast.error('Process the audio first.')
      return
    }
    downloadBlob(processedBlob, 'vinyl-ripple.wav')
  }, [processedBlob])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All audio processing happens in this tab — nothing is uploaded." />

      <DropZone
        onFiles={(files) => {
          if (files[0]) processFile(files[0])
        }}
        title="Drop a WAV file here"
        hint="or click to browse — max 10 minutes is processed"
        accept=".wav"
        multiple={false}
      />

      {wasTrimmed && (
        <p className="text-sm text-muted-foreground">
          Audio was longer than 10 minutes — trimmed to the first 10 minutes.
        </p>
      )}

      {srcAudio && (
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="wow-rate">Wow rate: {settings.wowRate.toFixed(1)} Hz</Label>
            <Slider
              id="wow-rate"
              min={0.1}
              max={10}
              step={0.1}
              value={[settings.wowRate]}
              onValueChange={(value) => set({ wowRate: value[0] })}
              className="min-h-11"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="flutter-depth">Flutter depth: {settings.flutterDepth.toFixed(1)}%</Label>
            <Slider
              id="flutter-depth"
              min={0}
              max={2}
              step={0.1}
              value={[settings.flutterDepth]}
              onValueChange={(value) => set({ flutterDepth: value[0] })}
              className="min-h-11"
            />
          </div>

          <div className="flex items-center justify-between">
            <Label htmlFor="crackle-toggle">Crackle loop</Label>
            <Switch
              id="crackle-toggle"
              checked={settings.crackle}
              onCheckedChange={(checked) => set({ crackle: checked })}
            />
          </div>

          <Button onClick={renderProcessed} disabled={processing} className="min-h-11 w-full sm:w-auto">
            {processing ? 'Processing…' : 'Transform Audio'}
          </Button>

          {previewUrl && (
            <div className="space-y-2">
              <Label>Preview</Label>
              <audio src={previewUrl} controls className="w-full" />
            </div>
          )}

          {processedBlob && (
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button onClick={exportWav} className="min-h-11 flex-1">
                Export WAV
              </Button>
              <DownloadAllButton files={[{ name: 'vinyl-ripple.wav', blob: processedBlob }]} archiveName="vinyl-ripple.zip" />
            </div>
          )}
        </div>
      )}
    </div>
  )
}
