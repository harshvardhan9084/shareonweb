'use client'

// Ringtone Maker — clips any audio into a loopable ringtone segment entirely on-device.
// Uses Web Audio API and plain browser APIs; no audio ever leaves this tab.

import { useCallback, useRef, useState } from 'react'
import { Loader2, Play, Square, Download, AudioLines } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Slider } from '@/components/ui/slider'
import { Label } from '@/components/ui/label'
import { DropZone, PrivacyStrip, downloadBlob, safeFilename, formatBytes } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function RingtoneMakerTool() {
  const [file, setFile] = useState<File | null>(null)
  const [duration, setDuration] = useState(0)
  const [start, setStart] = useState(0)
  const [end, setEnd] = useState(1)
  const [fadeIn, setFadeIn] = useState(0.05)
  const [fadeOut, setFadeOut] = useState(0.05)
  const [isPreparing, setIsPreparing] = useState(false)
  const [isPlaying, setIsPlaying] = useState(false)
  const audioBufferRef = useRef<AudioBuffer | null>(null)
  const audioCtxRef = useRef<AudioContext | null>(null)
  const sourceRef = useRef<AudioBufferSourceNode | null>(null)
  const [settings, setSettings] = useToolSettings('ringtone-maker', { fadeIn: 0.05, fadeOut: 0.05 })

  const loadAudio = useCallback(async (f: File) => {
    try {
      const arrayBuf = await f.arrayBuffer()
      const ctx = new AudioContext()
      const buf = await ctx.decodeAudioData(arrayBuf)
      audioBufferRef.current = buf
      audioCtxRef.current = ctx
      setFile(f)
      setDuration(buf.duration)
      setStart(0)
      setEnd(Math.min(buf.duration, 10))
      setFadeIn(settings.fadeIn)
      setFadeOut(settings.fadeOut)
      toast.success(`Loaded ${f.name} (${formatBytes(f.size)})`)
    } catch {
      toast.error('Could not decode that audio file. Try a different format.')
    }
  }, [settings.fadeIn, settings.fadeOut])

  const stopPlayback = useCallback(() => {
    if (sourceRef.current) {
      try { sourceRef.current.stop() } catch {}
      try { sourceRef.current.disconnect() } catch {}
      sourceRef.current = null
    }
    setIsPlaying(false)
  }, [])

  const preview = useCallback(() => {
    const ctx = audioCtxRef.current
    const buf = audioBufferRef.current
    if (!ctx || !buf) return
    if (isPlaying) {
      stopPlayback()
      return
    }
    const segLen = Math.max(0.01, end - start)
    const src = ctx.createBufferSource()
    src.buffer = buf
    const gain = ctx.createGain()
    const fadeInGain = Math.min(fadeIn, segLen / 2)
    const fadeOutGain = Math.min(fadeOut, segLen / 2)
    const now = ctx.currentTime
    gain.gain.setValueAtTime(0, now)
    gain.gain.linearRampToValueAtTime(1, now + fadeInGain)
    gain.gain.setValueAtTime(1, now + segLen - fadeOutGain)
    gain.gain.linearRampToValueAtTime(0, now + segLen)
    src.connect(gain).connect(ctx.destination)
    src.start(0, start, segLen)
    src.onended = () => {
      try { src.disconnect() } catch {}
      try { gain.disconnect() } catch {}
      setIsPlaying(false)
      if (sourceRef.current === src) sourceRef.current = null
    }
    sourceRef.current = src
    setIsPlaying(true)
  }, [start, end, fadeIn, fadeOut, isPlaying, stopPlayback])

  const download = useCallback(async () => {
    const buf = audioBufferRef.current
    if (!buf || !file) return
    const segLen = Math.max(0.01, end - start)
    setIsPreparing(true)
    try {
      const sampleRate = buf.sampleRate
      const numSamples = Math.floor(segLen * sampleRate)
      const offline = new OfflineAudioContext(1, numSamples, sampleRate)
      const src = offline.createBufferSource()
      src.buffer = buf
      const gain = offline.createGain()
      const fadeInGain = Math.min(fadeIn, segLen / 2)
      const fadeOutGain = Math.min(fadeOut, segLen / 2)
      gain.gain.setValueAtTime(0, 0)
      gain.gain.linearRampToValueAtTime(1, fadeInGain)
      gain.gain.setValueAtTime(1, segLen - fadeOutGain)
      gain.gain.linearRampToValueAtTime(0, segLen)
      src.connect(gain).connect(offline.destination)
      src.start(0, start, segLen)
      const rendered = await offline.startRendering()
      const wav = encodeWav(rendered)
      const baseName = safeFilename(file.name.replace(/\.[^/.]+$/, ''))
      downloadBlob(wav, `${baseName}-ringtone.wav`)
      toast.success('Ringtone downloaded as WAV.')
    } catch {
      toast.error('Failed to render ringtone.')
    } finally {
      setIsPreparing(false)
    }
  }, [file, start, end, fadeIn, fadeOut])

  const encodeWav = (buffer: AudioBuffer): Blob => {
    const numChannels = 1
    const sampleRate = buffer.sampleRate
    const numFrames = buffer.length
    const bytesPerSample = 2
    const blockAlign = numChannels * bytesPerSample
    const dataSize = numFrames * blockAlign
    const arrayBuffer = new ArrayBuffer(44 + dataSize)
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
    const data = buffer.getChannelData(0)
    let offset = 44
    for (let i = 0; i < numFrames; i++) {
      const s = Math.max(-1, Math.min(1, data[i]))
      view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true)
      offset += 2
    }
    return new Blob([arrayBuffer], { type: 'audio/wav' })
  }

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your audio never leaves your device." />
      <DropZone onFile={(f) => loadAudio(f)} accept="audio/*" label="Drop an audio file here or click to browse" />
      {file && (
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <AudioLines className="h-4 w-4 shrink-0" />
            <span className="truncate">{file.name}</span>
            <span className="ml-auto whitespace-nowrap">{formatBytes(file.size)}</span>
          </div>
          <div className="space-y-2">
            <Label htmlFor="segment-slider">Segment</Label>
            <Slider
              id="segment-slider"
              min={0}
              max={duration}
              step={0.01}
              value={[start, end]}
              onValueChange={(v) => {
                if (v[1] - v[0] < 0.01) return
                setStart(v[0])
                setEnd(v[1])
              }}
            />
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>{start.toFixed(2)}s</span>
              <span>{end.toFixed(2)}s</span>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="fade-in-slider">Fade in ({fadeIn.toFixed(2)}s)</Label>
              <Slider id="fade-in-slider" min={0} max={Math.min(2, (end - start) / 2)} step={0.01} value={[fadeIn]} onValueChange={(v) => setFadeIn(v[0])} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="fade-out-slider">Fade out ({fadeOut.toFixed(2)}s)</Label>
              <Slider id="fade-out-slider" min={0} max={Math.min(2, (end - start) / 2)} step={0.01} value={[fadeOut]} onValueChange={(v) => setFadeOut(v[0])} />
            </div>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button onClick={preview} className="min-h-11 flex-1">
              {isPlaying ? <Square className="h-4 w-4 mr-2" /> : <Play className="h-4 w-4 mr-2" />}
              {isPlaying ? 'Stop' : 'Preview loop'}
            </Button>
            <Button onClick={download} disabled={isPreparing} className="min-h-11 flex-1">
              {isPreparing ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Download className="h-4 w-4 mr-2" />}
              {isPreparing ? 'Rendering…' : 'Download WAV'}
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}