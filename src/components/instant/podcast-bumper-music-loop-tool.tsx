'use client'

// Bumper Music Loop — slice a seamless, crossfaded loop from an audio file
// and download it as WAV. All audio processing happens on-device.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { useFilePick, PrivacyStrip, formatBytes } from '@/components/instant/instant-kit'
import { downloadBlob } from '@/lib/download'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { loopSeconds: 10, fadeMs: 50 }

interface LoopFile { name: string; blob: Blob; url: string; size: number }

function wavFromAudioBuffer(buffer: AudioBuffer): Blob {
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
      view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true)
      offset += 2
    }
  }

  return new Blob([out], { type: 'audio/wav' })
}

export function PodcastBumperMusicLoopTool() {
  const [file, setFile] = useState<LoopFile | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [loopBlob, setLoopBlob] = useState<Blob | null>(null)
  const [loopName, setLoopName] = useState('loop.wav')
  const audioContextRef = useRef<AudioContext | null>(null)
  const [settings, set] = useToolSettings('podcast-bumper-music-loop', DEFAULTS)

  const { pick, input } = useFilePick('audio/wav,audio/mpeg,audio/mp3', false, false, (files) => {
    const f = files[0]
    if (!f) return
    const url = URL.createObjectURL(f)
    setFile({ name: f.name, blob: f, url, size: f.size })
    setPreviewUrl(url)
    setLoopBlob(null)
  })

  const buildLoop = useCallback(async () => {
    if (!file) {
      toast.error('Pick an audio file first.')
      return
    }

    if (!audioContextRef.current) {
      audioContextRef.current = new AudioContext()
    }
    const ctx = audioContextRef.current

    try {
      const arrayBuffer = await file.blob.arrayBuffer()
      const audioBuffer = await ctx.decodeAudioData(arrayBuffer)
      const loopSeconds = settings.loopSeconds
      const fadeMs = settings.fadeMs
      const loopFrames = Math.floor(audioBuffer.sampleRate * loopSeconds)
      const fadeFrames = Math.min(Math.floor((fadeMs / 1000) * audioBuffer.sampleRate), Math.floor(loopFrames / 2))
      const numChannels = audioBuffer.numberOfChannels

      const loopBuffer = ctx.createBuffer(numChannels, loopFrames, audioBuffer.sampleRate)
      const srcDuration = audioBuffer.duration
      const srcStart = 0
      const copyFrames = Math.min(loopFrames, Math.floor((srcDuration - srcStart) * audioBuffer.sampleRate))

      for (let c = 0; c < numChannels; c++) {
        const srcData = audioBuffer.getChannelData(c)
        const dstData = loopBuffer.getChannelData(c)
        for (let i = 0; i < copyFrames; i++) {
          dstData[i] = srcData[srcStart + i]
        }
        for (let i = copyFrames; i < loopFrames; i++) {
          dstData[i] = srcData[srcStart + (i % copyFrames)]
        }
      }

      if (fadeFrames > 0) {
        for (let c = 0; c < numChannels; c++) {
          const data = loopBuffer.getChannelData(c)
          for (let i = 0; i < fadeFrames; i++) {
            const t = i / fadeFrames
            const crossfade = t
            data[i] = data[i] * t + data[loopFrames - fadeFrames + i] * (1 - t)
            data[loopFrames - fadeFrames + i] = data[loopFrames - fadeFrames + i] * (1 - t) + data[i] * t
          }
        }
      }

      const blob = wavFromAudioBuffer(loopBuffer)
      setLoopBlob(blob)
      setLoopName(`${file.name.replace(/\.(wav|mp3)$/i, '')}_loop_${loopSeconds}s.wav`)
      setPreviewUrl(URL.createObjectURL(blob))
      toast.success('Loop ready!')
    } catch {
      toast.error('Could not decode that audio file.')
    }
  }, [file, settings.loopSeconds, settings.fadeMs])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your audio is decoded and rendered right here in this tab. Nothing is uploaded." />
      {input}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <Button onClick={pick} className="min-h-11">
          Choose audio file
        </Button>
        {file && (
          <span className="text-sm text-muted-foreground">
            {file.name} ({formatBytes(file.size)})
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label>Loop length</Label>
          <Select value={String(settings.loopSeconds)} onValueChange={(v) => set({ loopSeconds: Number(v) })}>
            <SelectTrigger id="loop-length" className="min-h-11">
              <SelectValue placeholder="Select length" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="5">5 seconds</SelectItem>
              <SelectItem value="10">10 seconds</SelectItem>
              <SelectItem value="20">20 seconds</SelectItem>
              <SelectItem value="30">30 seconds</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label>Crossfade: {settings.fadeMs} ms</Label>
          <Slider
            id="crossfade"
            min={0}
            max={500}
            step={10}
            value={[settings.fadeMs]}
            onValueChange={([v]) => set({ fadeMs: v })}
            className="min-h-11"
          />
        </div>
      </div>

      <Button onClick={buildLoop} disabled={!file} className="min-h-11">
        Build loop
      </Button>

      {previewUrl && (
        <div className="space-y-3">
          <audio src={previewUrl} controls className="w-full" />
          {loopBlob && (
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <Button onClick={() => downloadBlob(loopBlob, loopName)} className="min-h-11">
                Download WAV
              </Button>
              <span className="text-sm text-muted-foreground">{loopName}</span>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
