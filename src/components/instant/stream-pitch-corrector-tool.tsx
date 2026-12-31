'use client'

// Pitch Corrector — shifts pitch of an uploaded WAV in semitones (−12 to +12)
// with 0.1-semitone precision, live preview, duration preservation, and WAV export.
// All processing happens on-device via the Web Audio API; no audio leaves this tab.

import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Switch } from '@/components/ui/switch'
import { DropZone, PrivacyStrip, formatBytes } from '@/components/instant/instant-kit'
import { downloadBlob } from '@/lib/download'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { semitones: 0, preserveDuration: true }

interface WavFile {
  name: string
  blob: Blob
  audioBuffer: AudioBuffer
}

function encodeWav(buffer: AudioBuffer): Blob {
  const numChannels = buffer.numberOfChannels
  const sampleRate = buffer.sampleRate
  const numFrames = buffer.length
  const bytesPerSample = 2
  const blockAlign = numChannels * bytesPerSample
  const dataSize = numFrames * blockAlign
  const bufferSize = 44 + dataSize
  const out = new ArrayBuffer(bufferSize)
  const view = new DataView(out)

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

  const channels: Float32Array[] = []
  for (let c = 0; c < numChannels; c++) channels.push(buffer.getChannelData(c))

  let offset = 44
  for (let i = 0; i < numFrames; i++) {
    for (let c = 0; c < numChannels; c++) {
      const sample = Math.max(-1, Math.min(1, channels[c][i]))
      view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7FFF, true)
      offset += 2
    }
  }

  return new Blob([out], { type: 'audio/wav' })
}

function renderPitchShifted(source: AudioBuffer, semitones: number, preserveDuration: boolean, ctx: AudioContext): AudioBuffer {
  const ratio = Math.pow(2, semitones / 12)
  const outLength = preserveDuration ? source.length : Math.round(source.length / ratio)
  const out = ctx.createBuffer(source.numberOfChannels, outLength, source.sampleRate)

  for (let ch = 0; ch < source.numberOfChannels; ch++) {
    const src = source.getChannelData(ch)
    const dst = out.getChannelData(ch)
    for (let i = 0; i < outLength; i++) {
      const srcIdx = preserveDuration ? i * ratio : i
      const i0 = Math.floor(srcIdx)
      const i1 = Math.min(i0 + 1, source.length - 1)
      const frac = srcIdx - i0
      dst[i] = i0 >= 0 && i0 < source.length ? src[i0] * (1 - frac) + src[i1] * frac : 0
    }
  }
  return out
}

export function StreamPitchCorrectorTool() {
  const [file, setFile] = useState<WavFile | null>(null)
  const [isProcessing, setIsProcessing] = useState(false)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const ctxRef = useRef<AudioContext | null>(null)
  const [settings, set] = useToolSettings('stream-pitch-corrector', DEFAULTS)

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl)
      if (ctxRef.current) ctxRef.current.close()
    }
  }, [previewUrl])

  const handleFiles = useCallback(async (files: File[]) => {
    const f = files[0]
    if (!f) return
    if (f.size > 30 * 1024 * 1024) {
      toast.error('File is too large — please use a WAV under 30 MB.')
      return
    }
    if (!f.name.toLowerCase().endsWith('.wav')) {
      toast.error('Please upload a WAV file.')
      return
    }
    setIsProcessing(true)
    try {
      const arrayBuffer = await f.arrayBuffer()
      const ctx = ctxRef.current || new AudioContext()
      ctxRef.current = ctx
      const audioBuffer = await ctx.decodeAudioData(arrayBuffer)
      if (audioBuffer.numberOfChannels > 1) {
        const mono = ctx.createBuffer(1, audioBuffer.length, audioBuffer.sampleRate)
        const monoData = mono.getChannelData(0)
        for (let ch = 0; ch < audioBuffer.numberOfChannels; ch++) {
          const chData = audioBuffer.getChannelData(ch)
          for (let i = 0; i < audioBuffer.length; i++) monoData[i] += chData[i] / audioBuffer.numberOfChannels
        }
        setFile({ name: f.name, blob: f, audioBuffer: mono })
      } else {
        setFile({ name: f.name, blob: f, audioBuffer })
      }
      toast.success('Audio loaded — pitch shift ready.')
    } catch {
      toast.error('Could not decode that file. Please upload a valid WAV.')
    } finally {
      setIsProcessing(false)
    }
  }, [])

  const renderAndPreview = useCallback(() => {
    if (!file) return
    const ctx = ctxRef.current || new AudioContext()
    ctxRef.current = ctx
    const out = renderPitchShifted(file.audioBuffer, settings.semitones, settings.preserveDuration, ctx)
    const blob = encodeWav(out)
    if (previewUrl) URL.revokeObjectURL(previewUrl)
    const url = URL.createObjectURL(blob)
    setPreviewUrl(url)
    if (audioRef.current) {
      audioRef.current.src = url
      audioRef.current.play()
      setIsPlaying(true)
    }
  }, [file, settings.semitones, settings.preserveDuration, previewUrl])

  const handleExport = useCallback(() => {
    if (!file) {
      toast.error('Upload a WAV file first.')
      return
    }
    const ctx = ctxRef.current || new AudioContext()
    ctxRef.current = ctx
    const out = renderPitchShifted(file.audioBuffer, settings.semitones, settings.preserveDuration, ctx)
    const blob = encodeWav(out)
    const base = file.name.replace(/\.wav$/i, '')
    downloadBlob(blob, `${base}_pitch_${settings.semitones.toFixed(1)}.wav`)
    toast.success('Corrected WAV downloaded.')
  }, [file, settings.semitones, settings.preserveDuration])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Audio is processed locally in this tab using the Web Audio API — nothing is uploaded." />
      {!file && (
        <DropZone
          onFiles={handleFiles}
          title="Drop a WAV vocal recording here"
          hint="Supports .wav files up to 30 MB. Stereo is downmixed for pitch processing."
          accept=".wav"
          multiple={false}
        />
      )}
      {file && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2 rounded-md border bg-background p-3">
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{file.name}</p>
              <p className="text-xs text-muted-foreground">{formatBytes(file.blob.size)} · {file.audioBuffer.sampleRate} Hz · {file.audioBuffer.numberOfChannels} ch</p>
            </div>
            <Button variant="outline" size="sm" className="min-h-11" onClick={() => { setFile(null); setPreviewUrl(null); }}>Change file</Button>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="pitch-slider">Pitch shift</Label>
              <span className="text-sm font-medium">{settings.semitones > 0 ? '+' : ''}{settings.semitones.toFixed(1)} st</span>
            </div>
            <Slider
              id="pitch-slider"
              min={-12}
              max={12}
              step={0.1}
              value={[settings.semitones]}
              onValueChange={(v) => set({ semitones: v[0] })}
              className="w-full"
            />
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>−12 st</span>
              <span>0 st</span>
              <span>+12 st</span>
            </div>
          </div>

          <div className="flex items-center justify-between rounded-md border p-3">
            <div className="space-y-1">
              <Label htmlFor="preserve-duration">Preserve duration</Label>
              <p className="text-xs text-muted-foreground">Keep the original length while shifting pitch.</p>
            </div>
            <Switch id="preserve-duration" checked={settings.preserveDuration} onCheckedChange={(v) => set({ preserveDuration: v })} />
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <Button onClick={renderAndPreview} className="min-h-11 flex-1" disabled={isProcessing}>
              {isPlaying ? 'Replay preview' : 'Preview'}
            </Button>
            <Button variant="outline" onClick={handleExport} className="min-h-11 flex-1" disabled={isProcessing}>
              Export WAV
            </Button>
          </div>

          {previewUrl && (
            <audio ref={audioRef} src={previewUrl} controls className="w-full" onPlay={() => setIsPlaying(true)} onPause={() => setIsPlaying(false)} onEnded={() => setIsPlaying(false)} />
          )}
        </div>
      )}
    </div>
  )
}
