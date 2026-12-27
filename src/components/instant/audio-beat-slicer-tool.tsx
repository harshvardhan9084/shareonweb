'use client'

// Audio Beat Slicer — detects transients in an audio file, slices it at beats,
// and lets you mute, reverse, or reorder slices. Exports a WAV.
// Everything runs in this tab via Web Audio + Canvas + Blob.

import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { DropZone, PrivacyStrip, downloadBlob, formatBytes, safeFilename } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { threshold: 0.5, minSlice: 0.1 }

interface Slice {
  id: number
  start: number
  end: number
  muted: boolean
  reversed: boolean
}

function detectOnsets(buffer: AudioBuffer, threshold: number, minSlice: number): number[] {
  const channel = buffer.getChannelData(0)
  const hop = 512
  const n = channel.length
  const energy: number[] = []
  for (let i = 0; i < n; i += hop) {
    let sum = 0
    for (let j = i; j < Math.min(i + hop, n); j++) sum += channel[j] * channel[j]
    energy.push(Math.sqrt(sum / hop))
  }
  const avg = energy.reduce((a, b) => a + b, 0) / energy.length
  const onsets: number[] = []
  let prev = 0
  for (let i = 1; i < energy.length - 1; i++) {
    if (energy[i] > avg * threshold && energy[i] > energy[i - 1] && energy[i] > energy[i + 1] && energy[i] > prev) {
      const time = (i * hop) / buffer.sampleRate
      if (onsets.length === 0 || time - onsets[onsets.length - 1] > minSlice) onsets.push(time)
      prev = energy[i]
    }
  }
  return onsets
}

function renderSlices(slices: Slice[], buffer: AudioBuffer): AudioBuffer {
  const out = new AudioBuffer({ numberOfChannels: buffer.numberOfChannels, length: buffer.length, sampleRate: buffer.sampleRate })
  for (let ch = 0; ch < buffer.numberOfChannels; ch++) {
    out.getChannelData(ch).fill(0)
  }
  let offset = 0
  for (const s of slices) {
    if (s.muted) continue
    const startSample = Math.floor(s.start * buffer.sampleRate)
    const endSample = Math.floor(s.end * buffer.sampleRate)
    const len = endSample - startSample
    if (len <= 0 || offset >= buffer.length) continue
    for (let ch = 0; ch < buffer.numberOfChannels; ch++) {
      const src = buffer.getChannelData(ch)
      const dst = out.getChannelData(ch)
      if (s.reversed) {
        for (let i = 0; i < len; i++) {
          const outIdx = offset + i
          if (outIdx >= buffer.length) break
          dst[outIdx] = src[endSample - 1 - i]
        }
      } else {
        for (let i = 0; i < len; i++) {
          const outIdx = offset + i
          if (outIdx >= buffer.length) break
          dst[outIdx] = src[startSample + i]
        }
      }
    }
    offset += len
  }
  return out
}

function bufferToWav(buffer: AudioBuffer): Blob {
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
      let sample = buffer.getChannelData(ch)[i]
      sample = Math.max(-1, Math.min(1, sample))
      view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true)
      offset += 2
    }
  }
  return new Blob([arrayBuffer], { type: 'audio/wav' })
}

export function AudioBeatSlicerTool() {
  const [settings, set] = useToolSettings('audio-beat-slicer', DEFAULTS)
  const [buffer, setBuffer] = useState<AudioBuffer | null>(null)
  const [fileName, setFileName] = useState('')
  const [slices, setSlices] = useState<Slice[]>([])
  const [duration, setDuration] = useState(0)
  const [isProcessing, setIsProcessing] = useState(false)
  const bufferRef = useRef<AudioBuffer | null>(null)
  const idRef = useRef(0)

  useEffect(() => {
    bufferRef.current = buffer
  }, [buffer])

  const handleFiles = useCallback(async (files: File[]) => {
    const file = files[0]
    if (!file) return
    if (!file.type.startsWith('audio/') && !file.name.toLowerCase().endsWith('.wav')) {
      toast.error('Please choose an audio file.')
      return
    }
    setIsProcessing(true)
    try {
      const arrayBuffer = await file.arrayBuffer()
      const ctx = new AudioContext()
      const decoded = await ctx.decodeAudioData(arrayBuffer)
      await ctx.close()
      if (decoded.duration < 0.1) {
        toast.error('Audio file is too short.')
        return
      }
      setBuffer(decoded)
      setFileName(file.name)
      setDuration(decoded.duration)
      const onsets = detectOnsets(decoded, settings.threshold, settings.minSlice)
      const newSlices: Slice[] = []
      let prev = 0
      for (const t of onsets) {
        newSlices.push({ id: idRef.current++, start: prev, end: t, muted: false, reversed: false })
        prev = t
      }
      if (prev < decoded.duration) {
        newSlices.push({ id: idRef.current++, start: prev, end: decoded.duration, muted: false, reversed: false })
      }
      if (newSlices.length === 0) {
        newSlices.push({ id: idRef.current++, start: 0, end: decoded.duration, muted: false, reversed: false })
      }
      setSlices(newSlices)
      toast.success(`Found ${newSlices.length} slices.`)
    } catch {
      toast.error('Could not decode that audio file.')
    } finally {
      setIsProcessing(false)
    }
  }, [settings.threshold, settings.minSlice])

  const toggleMute = useCallback((id: number) => {
    setSlices(prev => prev.map(s => s.id === id ? { ...s, muted: !s.muted } : s))
  }, [])

  const toggleReverse = useCallback((id: number) => {
    setSlices(prev => prev.map(s => s.id === id ? { ...s, reversed: !s.reversed } : s))
  }, [])

  const moveSlice = useCallback((id: number, dir: number) => {
    setSlices(prev => {
      const idx = prev.findIndex(s => s.id === id)
      const target = idx + dir
      if (idx < 0 || target < 0 || target >= prev.length) return prev
      const next = [...prev]
      const [item] = next.splice(idx, 1)
      next.splice(target, 0, item)
      return next
    })
  }, [])

  const exportWav = useCallback(() => {
    if (!buffer || slices.length === 0) {
      toast.error('Load an audio file first.')
      return
    }
    const rendered = renderSlices(slices, buffer)
    const blob = bufferToWav(rendered)
    const base = safeFilename(fileName.replace(/\.\w+$/, ''), 'beats')
    downloadBlob(blob, `${base}-sliced.wav`)
  }, [buffer, slices, fileName])

  const reset = useCallback(() => {
    setBuffer(null)
    setSlices([])
    setFileName('')
    setDuration(0)
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your audio is processed entirely in this tab. Nothing is uploaded." />
      {!buffer ? (
        <DropZone
          onFiles={handleFiles}
          title="Drop an audio file here"
          hint="WAV, MP3, OGG — decoded locally in your browser"
          accept="audio/*"
          multiple={false}
        />
      ) : (
        <>
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">{fileName}</p>
              <p className="text-xs text-muted-foreground">{duration.toFixed(1)}s · {slices.length} slices</p>
            </div>
            <Button variant="outline" size="sm" className="min-h-11 shrink-0" onClick={reset}>Load another</Button>
          </div>
          <div className="space-y-2 rounded-lg border border-border p-3">
            <div className="flex items-center justify-between">
              <Label htmlFor="threshold-slider">Detection sensitivity</Label>
              <span className="text-xs text-muted-foreground">{Math.round(settings.threshold * 100)}%</span>
            </div>
            <input
              id="threshold-slider"
              type="range"
              min={0.1}
              max={1}
              step={0.05}
              value={settings.threshold}
              onChange={(e) => set({ threshold: Number(e.target.value) })}
              className="w-full"
            />
          </div>
          <div className="max-h-64 space-y-2 overflow-y-auto pr-1">
            {slices.map((s, i) => (
              <div key={s.id} className="flex items-center gap-2 rounded-md border border-border p-2">
                <span className="w-8 shrink-0 text-xs text-muted-foreground">{i + 1}</span>
                <span className="min-w-0 flex-1 truncate text-xs">
                  {s.start.toFixed(2)}s – {s.end.toFixed(2)}s
                </span>
                <Button variant={s.muted ? 'default' : 'outline'} size="sm" className="min-h-11" onClick={() => toggleMute(s.id)}>
                  {s.muted ? 'Unmute' : 'Mute'}
                </Button>
                <Button variant={s.reversed ? 'default' : 'outline'} size="sm" className="min-h-11" onClick={() => toggleReverse(s.id)}>
                  {s.reversed ? 'Unreverse' : 'Reverse'}
                </Button>
                <Button variant="ghost" size="icon" className="min-h-11 min-w-11" onClick={() => moveSlice(s.id, -1)} aria-label="Move slice up" disabled={i === 0}>↑</Button>
                <Button variant="ghost" size="icon" className="min-h-11 min-w-11" onClick={() => moveSlice(s.id, 1)} aria-label="Move slice down" disabled={i === slices.length - 1}>↓</Button>
              </div>
            ))}
          </div>
          <Button onClick={exportWav} className="min-h-11 w-full" disabled={isProcessing}>
            Export WAV
          </Button>
        </>
      )}
    </div>
  )
}
