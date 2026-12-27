'use client'

// Audio Normalizer — Peak or RMS normalize a WAV file to a target level.
// The file is decoded and processed entirely in this tab using the Web Audio
// API, so nothing leaves your device.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { downloadBlob, PrivacyStrip, useFilePick } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { mode: 'peak', target: -3 }

interface WavData {
  sampleRate: number
  channels: number
  samples: Float32Array
}

function parseWav(buffer: ArrayBuffer): WavData {
  const view = new DataView(buffer)
  const sampleRate = view.getUint32(24, true)
  const channels = view.getUint16(22, true)
  const bitsPerSample = view.getUint16(34, true)
  const dataOffset = 44
  const dataSize = view.getUint32(40, true)
  const frameCount = Math.floor(dataSize / (channels * (bitsPerSample / 8)))
  const samples = new Float32Array(frameCount * channels)
  const bytesPerSample = bitsPerSample / 8
  let sampleIndex = 0
  for (let i = 0; i < frameCount; i++) {
    for (let c = 0; c < channels; c++) {
      const byteOffset = dataOffset + (i * channels + c) * bytesPerSample
      let value = 0
      if (bitsPerSample === 16) {
        value = view.getInt16(byteOffset, true) / 32768
      } else if (bitsPerSample === 24) {
        const b0 = view.getUint8(byteOffset)
        const b1 = view.getUint8(byteOffset + 1)
        const b2 = view.getInt8(byteOffset + 2)
        value = ((b2 << 16) | (b1 << 8) | b0) / 8388608
      } else {
        value = view.getUint8(byteOffset) / 128 - 1
      }
      samples[sampleIndex++] = value
    }
  }
  return { sampleRate, channels, samples }
}

function encodeWav(data: WavData): Blob {
  const { sampleRate, channels, samples } = data
  const numSamples = samples.length
  const buffer = new ArrayBuffer(44 + numSamples * 2)
  const view = new DataView(buffer)
  const writeString = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i))
  }
  writeString(0, 'RIFF')
  view.setUint32(4, 36 + numSamples * 2, true)
  writeString(8, 'WAVE')
  writeString(12, 'fmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true)
  view.setUint16(22, channels, true)
  view.setUint32(24, sampleRate, true)
  view.setUint32(28, sampleRate * channels * 2, true)
  view.setUint16(32, channels * 2, true)
  view.setUint16(34, 16, true)
  writeString(36, 'data')
  view.setUint32(40, numSamples * 2, true)
  for (let i = 0; i < numSamples; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]))
    view.setInt16(44 + i * 2, s < 0 ? s * 32768 : s * 32767, true)
  }
  return new Blob([buffer], { type: 'audio/wav' })
}

function normalizeWav(data: WavData, mode: string, targetDb: number): WavData {
  const target = Math.pow(10, targetDb / 20)
  let gain = 1
  if (mode === 'peak') {
    let peak = 0
    for (const s of data.samples) peak = Math.max(peak, Math.abs(s))
    if (peak > 0) gain = Math.min(target / peak, 4)
  } else {
    let sumSq = 0
    for (const s of data.samples) sumSq += s * s
    const rms = Math.sqrt(sumSq / data.samples.length)
    if (rms > 0) gain = Math.min(target / rms, 4)
  }
  const samples = new Float32Array(data.samples.length)
  for (let i = 0; i < samples.length; i++) samples[i] = data.samples[i] * gain
  return { ...data, samples }
}

export function WavNormalizeTool() {
  const [settings, set] = useToolSettings('wav-normalize', DEFAULTS)
  const [original, setOriginal] = useState<WavData | null>(null)
  const [normalized, setNormalized] = useState<WavData | null>(null)
  const [originalSize, setOriginalSize] = useState(0)
  const [fileName, setFileName] = useState('')

  const handleFiles = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) return
    if (!file.name.toLowerCase().endsWith('.wav')) {
      toast.error('Please pick a .wav file.')
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const data = parseWav(reader.result as ArrayBuffer)
        if (data.samples.length === 0) {
          toast.error('This WAV file has no audio data.')
          return
        }
        setOriginal(data)
        setNormalized(normalizeWav(data, settings.mode, settings.target))
        setOriginalSize(file.size)
        setFileName(file.name)
      } catch {
        toast.error('Could not read this WAV file.')
      }
    }
    reader.onerror = () => toast.error('Could not read this WAV file.')
    reader.readAsArrayBuffer(file)
  }, [settings.mode, settings.target])

  const { pick, input } = useFilePick('.wav', false, false, handleFiles)

  const handleModeChange = useCallback((value: string) => {
    set({ mode: value })
    if (original) setNormalized(normalizeWav(original, value, settings.target))
  }, [original, set, settings.target])

  const handleTargetChange = useCallback((value: number[]) => {
    const target = value[0]
    set({ target })
    if (original) setNormalized(normalizeWav(original, settings.mode, target))
  }, [original, set, settings.mode])

  const handleDownload = useCallback(() => {
    if (!normalized || !fileName) return
    const blob = encodeWav(normalized)
    const base = fileName.replace(/\.wav$/i, '')
    downloadBlob(blob, `${base}-normalized.wav`)
  }, [normalized, fileName])

  const handleReset = useCallback(() => {
    setOriginal(null)
    setNormalized(null)
    setOriginalSize(0)
    setFileName('')
  }, [])

  const peakDb = normalized
    ? 20 * Math.log10(Math.max(1e-9, Math.max(...normalized.samples.map((s) => Math.abs(s)))))
    : -Infinity

  const formatBytes = (bytes: number) => {
    if (bytes === 0) return '0 B'
    const k = 1024
    const sizes = ['B', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`
  }

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your WAV file is decoded and normalized entirely in this tab. Nothing is uploaded." />
      {input}
      {!original && (
        <Button onClick={pick} className="min-h-11 w-full sm:w-auto">
          Pick a WAV file
        </Button>
      )}
      {original && (
        <>
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex-1 min-w-[200px]">
              <Label htmlFor="mode-select">Mode</Label>
              <Select value={settings.mode} onValueChange={handleModeChange}>
                <SelectTrigger id="mode-select" className="min-h-11 mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="peak">Peak</SelectItem>
                  <SelectItem value="rms">RMS</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex-1 min-w-[200px]">
              <Label htmlFor="target-slider">Target: {settings.target} dB</Label>
              <Slider
                id="target-slider"
                className="mt-3"
                min={-24}
                max={0}
                step={1}
                value={[settings.target]}
                onValueChange={handleTargetChange}
              />
            </div>
          </div>
          <div className="rounded-md border bg-background p-4">
            <p className="text-sm text-muted-foreground">
              {fileName} • {formatBytes(originalSize)} → {formatBytes(encodeWav(normalized!).size)}
            </p>
            <p className="mt-1 text-sm">
              Peak level: {peakDb === -Infinity ? '−∞' : `${peakDb.toFixed(1)}`} dB
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button onClick={handleDownload} className="min-h-11">Download normalized WAV</Button>
            <Button variant="outline" onClick={handleReset} className="min-h-11">Choose another file</Button>
          </div>
        </>
      )}
    </div>
  )
}
