'use client'

// Ringtone Maker — clip any audio into a loopable ringtone segment.
// Uses the Web Audio API to decode and play audio, and offline rendering
// to export the selected segment as a WAV file. All processing happens in
// this tab; nothing is uploaded.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Slider } from '@/components/ui/slider'
import { Label } from '@/components/ui/label'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Play, Pause, Download } from 'lucide-react'
import { formatBytes, PrivacyStrip, safeFilename, DropZone } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = { start: 0, end: 30, volume: 1 }

function writeString(view: DataView, offset: number, str: string) {
  for (let i = 0; i < str.length; i++) {
    view.setUint8(offset + i, str.charCodeAt(i))
  }
}

function audioBufferToWav(buffer: AudioBuffer): Blob {
  const numChannels = 1
  const sampleRate = buffer.sampleRate
  const numFrames = buffer.length
  const bytesPerSample = 2
  const blockAlign = numChannels * bytesPerSample
  const dataSize = numFrames * blockAlign
  const bufferSize = 44 + dataSize
  const arrayBuffer = new ArrayBuffer(bufferSize)
  const view = new DataView(arrayBuffer)
  writeString(view, 0, 'RIFF')
  view.setUint32(4, 36 + dataSize, true)
  writeString(view, 8, 'WAVE')
  writeString(view, 12, 'fmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true)
  view.setUint16(22, numChannels, true)
  view.setUint32(24, sampleRate, true)
  view.setUint32(28, sampleRate * blockAlign, true)
  view.setUint16(32, blockAlign, true)
  view.setUint16(34, bytesPerSample * 8, true)
  writeString(view, 36, 'data')
  view.setUint32(40, dataSize, true)
  const data = buffer.getChannelData(0)
  let offset = 44
  for (let i = 0; i < numFrames; i++) {
    const sample = Math.max(-1, Math.min(1, data[i]))
    view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7FFF, true)
    offset += 2
  }
  return new Blob([arrayBuffer], { type: 'audio/wav' })
}

export function RingtoneMakerTool() {
  const [settings, set] = useToolSettings('ringtone-maker', DEFAULTS)
  const [audioFile, setAudioFile] = useState<File | null>(null)
  const [duration, setDuration] = useState(0)
  const [audioContext, setAudioContext] = useState<AudioContext | null>(null)
  const [audioBuffer, setAudioBuffer] = useState<AudioBuffer | null>(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [isRendering, setIsRendering] = useState(false)
  const sourceRef = useRef<AudioBufferSourceNode | null>(null)

  const stopPlayback = useCallback(() => {
    if (sourceRef.current) {
      sourceRef.current.stop()
      sourceRef.current.disconnect()
      sourceRef.current = null
    }
    setIsPlaying(false)
  }, [])

  const handleFiles = useCallback(async (files: File[]) => {
    const file = files[0]
    if (!file) return
    if (!file.type.startsWith('audio/')) {
      toast.error('Please choose an audio file.')
      return
    }
    try {
      const ctx = new AudioContext()
      const arrayBuffer = await file.arrayBuffer()
      const buffer = await ctx.decodeAudioData(arrayBuffer)
      setAudioFile(file)
      setAudioBuffer(buffer)
      setAudioContext(ctx)
      setDuration(buffer.duration)
      set({ start: 0, end: Math.min(30, buffer.duration) })
      toast.success('Audio loaded — set your loop points.')
    } catch {
      toast.error('Could not read that audio file.')
    }
  }, [set])

  const togglePlay = useCallback(() => {
    if (!audioBuffer || !audioContext) return
    if (isPlaying) {
      stopPlayback()
      return
    }
    const source = audioContext.createBufferSource()
    source.buffer = audioBuffer
    const gain = audioContext.createGain()
    gain.gain.value = settings.volume
    source.connect(gain)
    gain.connect(audioContext.destination)
    source.loop = true
    source.loopStart = settings.start
    source.loopEnd = settings.end
    source.start(0, settings.start)
    sourceRef.current = source
    setIsPlaying(true)
    source.onended = () => {
      if (sourceRef.current === source) {
        setIsPlaying(false)
        sourceRef.current = null
      }
    }
  }, [audioBuffer, audioContext, isPlaying, settings.start, settings.end, settings.volume, stopPlayback])

  const renderRingtone = useCallback(async () => {
    if (!audioBuffer || !audioContext) return
    const start = settings.start
    const end = settings.end
    if (end - start < 1) {
      toast.error('Pick a segment at least 1 second long.')
      return
    }
    setIsRendering(true)
    try {
      const sampleRate = audioContext.sampleRate
      const length = Math.floor((end - start) * sampleRate)
      const offline = new OfflineAudioContext(1, length, sampleRate)
      const source = offline.createBufferSource()
      source.buffer = audioBuffer
      const gain = offline.createGain()
      gain.gain.value = settings.volume
      source.connect(gain)
      gain.connect(offline.destination)
      source.start(0, start)
      const rendered = await offline.startRendering()
      const wav = audioBufferToWav(rendered)
      const baseName = audioFile ? audioFile.name.replace(/\.[^.]+$/, '') : 'ringtone'
      downloadBlob(wav, safeFilename(baseName + '-ringtone.wav', 'ringtone.wav'))
      toast.success('Ringtone downloaded!')
    } catch {
      toast.error('Could not render the ringtone.')
    } finally {
      setIsRendering(false)
    }
  }, [audioBuffer, audioContext, settings.start, settings.end, settings.volume, audioFile])

  const formatTime = (s: number) => {
    const m = Math.floor(s / 60)
    const sec = Math.floor(s % 60)
    return `${m}:${sec.toString().padStart(2, '0')}`
  }

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Your audio is decoded and processed entirely in this tab — nothing is uploaded." />
      <DropZone
        onFiles={handleFiles}
        title="Drop an audio file here"
        hint="MP3, WAV, M4A — anything your browser can play"
        accept="audio/*"
        multiple={false}
      />
      {audioBuffer && (
        <Card className="p-4 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">{audioFile?.name}</p>
              <p className="text-xs text-muted-foreground">{formatBytes(audioFile?.size || 0)} · {formatTime(duration)} total</p>
            </div>
            <Badge variant="secondary">Loopable</Badge>
          </div>
          <div className="space-y-2">
            <Label htmlFor="start-slider">Start — {formatTime(settings.start)}</Label>
            <Slider
              id="start-slider"
              value={[settings.start]}
              min={0}
              max={Math.max(0, settings.end - 1)}
              step={0.1}
              onValueChange={(v) => set({ start: v[0] })}
              className="min-h-11"
            />
            <Label htmlFor="end-slider">End — {formatTime(settings.end)}</Label>
            <Slider
              id="end-slider"
              value={[settings.end]}
              min={Math.min(duration, settings.start + 1)}
              max={duration}
              step={0.1}
              onValueChange={(v) => set({ end: v[0] })}
              className="min-h-11"
            />
            <Label htmlFor="volume-slider">Volume — {Math.round(settings.volume * 100)}%</Label>
            <Slider
              id="volume-slider"
              value={[settings.volume]}
              min={0}
              max={1}
              step={0.05}
              onValueChange={(v) => set({ volume: v[0] })}
              className="min-h-11"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <Button onClick={togglePlay} className="min-h-11" disabled={!audioBuffer}>
              {isPlaying ? <Pause className="mr-2 h-4 w-4" /> : <Play className="mr-2 h-4 w-4" />}
              {isPlaying ? 'Stop' : 'Preview loop'}
            </Button>
            <Button onClick={renderRingtone} className="min-h-11" variant="secondary" disabled={isRendering}>
              <Download className="mr-2 h-4 w-4" />
              {isRendering ? 'Rendering…' : 'Download WAV'}
            </Button>
          </div>
        </Card>
      )}
    </div>
  )
}