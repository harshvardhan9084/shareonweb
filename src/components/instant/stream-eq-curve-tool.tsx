'use client'

// Stream EQ Curve — Applies a 10-band graphic equalizer (31 Hz to 16 kHz, ±12 dB per band) to an uploaded audio file and renders a downloadable WAV. Includes presets, A/B comparison, and a 5-second preview. All processing happens on-device with the Web Audio API.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { PrivacyStrip, formatBytes } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

// Band frequencies (Hz), 10 bands from 31 Hz to 16 kHz
const BANDS = [31, 62, 125, 250, 500, 1000, 2000, 4000, 8000, 16000]

const DEFAULTS = {
  preset: 'flat',
  gains: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0] as number[],
  previewSeconds: 5 as const,
}

const PRESETS: Record<string, number[]> = {
  flat: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  voice: [-2, -1, 0, 2, 4, 4, 2, 0, -1, -3],
  music: [3, 2, 1, 0, -1, 0, 1, 2, 3, 4],
  podcast: [0, 1, 1, 2, 3, 3, 2, 1, 0, -2],
}

export function StreamEqCurveTool() {
  const [settings, set] = useToolSettings('stream-eq-curve', DEFAULTS)
  const [file, setFile] = useState<File | null>(null)
  const [audioBuffer, setAudioBuffer] = useState<AudioBuffer | null>(null)
  const [processedBuffer, setProcessedBuffer] = useState<AudioBuffer | null>(null)
  const [isProcessing, setIsProcessing] = useState(false)
  const [isPreviewing, setIsPreviewing] = useState(false)
  const [isCompareMode, setIsCompareMode] = useState(false)
  const audioCtxRef = useRef<AudioContext | null>(null)
  const sourceRef = useRef<AudioBufferSourceNode | null>(null)
  const previewTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const getAudioContext = useCallback(() => {
    if (!audioCtxRef.current) {
      audioCtxRef.current = new AudioContext()
    }
    return audioCtxRef.current
  }, [])

  const applyEQToBuffer = useCallback((buffer: AudioBuffer, gains: number[]) => {
    const ctx = getAudioContext()
    const source = ctx.createBufferSource()
    source.buffer = buffer

    const filterChain: BiquadFilterNode[] = []
    let lastNode: AudioNode = source

    BANDS.forEach((freq, i) => {
      const filter = ctx.createBiquadFilter()
      filter.type = 'peaking'
      filter.frequency.value = freq
      filter.Q.value = 1.2
      filter.gain.value = gains[i] ?? 0
      lastNode.connect(filter)
      lastNode = filter
      filterChain.push(filter)
    })

    const output = ctx.createBufferSource()
    output.buffer = buffer

    // Process offline for export
    const offlineCtx = new OfflineAudioContext(buffer.numberOfChannels, buffer.length, buffer.sampleRate)
    const offlineSource = offlineCtx.createBufferSource()
    offlineSource.buffer = buffer

    let offlineLast: AudioNode = offlineSource
    BANDS.forEach((freq, i) => {
      const filter = offlineCtx.createBiquadFilter()
      filter.type = 'peaking'
      filter.frequency.value = freq
      filter.Q.value = 1.2
      filter.gain.value = gains[i] ?? 0
      offlineLast.connect(filter)
      offlineLast = filter
    })

    offlineLast.connect(offlineCtx.destination)
    offlineSource.start()

    return offlineCtx.startRendering().then((rendered) => rendered)
  }, [getAudioContext])

  const handleFile = useCallback(async (files: File[]) => {
    const selected = files[0]
    if (!selected) return

    setFile(selected)
    setIsProcessing(true)
    try {
      const arrayBuffer = await selected.arrayBuffer()
      const ctx = getAudioContext()
      const decoded = await ctx.decodeAudioData(arrayBuffer)
      setAudioBuffer(decoded)
      const processed = await applyEQToBuffer(decoded, settings.gains)
      setProcessedBuffer(processed)
      toast.success(`Loaded ${selected.name}`)
    } catch {
      toast.error('Could not decode this audio file. Try WAV, MP3, OGG, or M4A.')
    } finally {
      setIsProcessing(false)
    }
  }, [getAudioContext, applyEQToBuffer, settings.gains])

  const updateGain = useCallback((index: number, value: number[]) => {
    const newGains = [...settings.gains]
    newGains[index] = value[0] ?? 0
    set({ gains: newGains })
    if (audioBuffer) {
      applyEQToBuffer(audioBuffer, newGains).then(setProcessedBuffer)
    }
  }, [settings.gains, set, audioBuffer, applyEQToBuffer])

  const applyPreset = useCallback((preset: string) => {
    const gains = PRESETS[preset] ?? DEFAULTS.gains
    set({ preset, gains })
    if (audioBuffer) {
      applyEQToBuffer(audioBuffer, gains).then(setProcessedBuffer)
    }
  }, [set, audioBuffer, applyEQToBuffer])

  const stopPreview = useCallback(() => {
    if (previewTimeoutRef.current) {
      clearTimeout(previewTimeoutRef.current)
      previewTimeoutRef.current = null
    }
    if (sourceRef.current) {
      sourceRef.current.stop()
      sourceRef.current.disconnect()
      sourceRef.current = null
    }
    setIsPreviewing(false)
  }, [])

  const playPreview = useCallback(() => {
    if (!audioBuffer || !processedBuffer) {
      toast.error('Load an audio file first.')
      return
    }

    stopPreview()
    const ctx = getAudioContext()
    void ctx.resume()

    const buffer = isCompareMode ? audioBuffer : processedBuffer
    const source = ctx.createBufferSource()
    source.buffer = buffer

    // Create a gain node to limit preview to first 5 seconds
    const duration = Math.min(settings.previewSeconds, buffer.duration)
    const gainNode = ctx.createGain()
    gainNode.gain.setValueAtTime(1, ctx.currentTime)
    gainNode.gain.setValueAtTime(0, ctx.currentTime + duration)

    source.connect(gainNode)
    gainNode.connect(ctx.destination)
    source.start()
    sourceRef.current = source
    setIsPreviewing(true)

    previewTimeoutRef.current = setTimeout(() => {
      stopPreview()
    }, duration * 1000 + 100)
  }, [audioBuffer, processedBuffer, isCompareMode, settings.previewSeconds, getAudioContext, stopPreview])

  const handleExport = useCallback(async () => {
    if (!processedBuffer) {
      toast.error('Process an audio file first.')
      return
    }

    // Convert AudioBuffer to WAV
    const numChannels = processedBuffer.numberOfChannels
    const sampleRate = processedBuffer.sampleRate
    const numFrames = processedBuffer.length
    const bytesPerSample = 2
    const blockAlign = numChannels * bytesPerSample
    const dataSize = numFrames * blockAlign
    const buffer = new ArrayBuffer(44 + dataSize)
    const view = new DataView(buffer)

    // RIFF header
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
    view.setUint16(20, 1, true) // PCM
    view.setUint16(22, numChannels, true)
    view.setUint32(24, sampleRate, true)
    view.setUint32(28, sampleRate * blockAlign, true)
    view.setUint16(32, blockAlign, true)
    view.setUint16(34, bytesPerSample * 8, true)
    writeString(36, 'data')
    view.setUint32(40, dataSize, true)

    // Interleave channels
    const channels: Float32Array[] = []
    for (let ch = 0; ch < numChannels; ch++) {
      channels.push(processedBuffer.getChannelData(ch))
    }

    let offset = 44
    for (let i = 0; i < numFrames; i++) {
      for (let ch = 0; ch < numChannels; ch++) {
        const sample = Math.max(-1, Math.min(1, channels[ch][i]))
        view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7FFF, true)
        offset += 2
      }
    }

    const blob = new Blob([buffer], { type: 'audio/wav' })
    const baseName = file ? file.name.replace(/\.[^.]+$/, '') : 'eq'
    downloadBlob(blob, `${baseName}-eq.wav`)
    toast.success('WAV file downloaded.')
  }, [processedBuffer, file])

  const handleClear = useCallback(() => {
    stopPreview()
    setFile(null)
    setAudioBuffer(null)
    setProcessedBuffer(null)
    set({ preset: 'flat', gains: DEFAULTS.gains })
    setIsCompareMode(false)
  }, [stopPreview, set])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All audio processing happens locally in this tab. Nothing is uploaded." />

      <div className="space-y-2">
        <Label htmlFor="audio-file">Audio file</Label>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <input
            id="audio-file"
            type="file"
            accept="audio/*"
            className="min-h-11 flex-1 rounded-md border border-border bg-background px-3 text-sm file:mr-3 file:rounded-md file:border-0 file:bg-secondary file:px-3 file:py-2 file:text-sm file:font-medium"
            onChange={(e) => {
              const files = Array.from(e.target.files ?? [])
              if (files.length) void handleFile(files)
            }}
          />
          {file && (
            <span className="text-sm text-muted-foreground">
              {file.name} ({formatBytes(file.size)})
            </span>
          )}
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="preset-select">Preset</Label>
        <Select value={settings.preset} onValueChange={applyPreset}>
          <SelectTrigger id="preset-select" className="min-h-11 w-full sm:w-48">
            <SelectValue placeholder="Select preset" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="flat">Flat</SelectItem>
            <SelectItem value="voice">Voice</SelectItem>
            <SelectItem value="music">Music</SelectItem>
            <SelectItem value="podcast">Podcast</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-3 rounded-md border border-border bg-background p-4">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium">Equalizer bands</span>
          <Button
            variant="outline"
            size="sm"
            className="min-h-11"
            onClick={() => setIsCompareMode((v) => !v)}
          >
            {isCompareMode ? 'A/B: Original' : 'A/B: Processed'}
          </Button>
        </div>
        <div className="flex gap-2 overflow-x-auto pb-2">
          {BANDS.map((freq, i) => (
            <div key={freq} className="flex min-w-16 flex-col items-center gap-1">
              <span className="text-xs text-muted-foreground">
                {freq >= 1000 ? `${freq / 1000}k` : freq}
              </span>
              <Slider
                defaultValue={[0]}
                value={[settings.gains[i] ?? 0]}
                min={-12}
                max={12}
                step={1}
                onValueChange={(v) => updateGain(i, v)}
                className="h-24"
                orientation="vertical"
              />
              <span className="text-xs tabular-nums">
                {settings.gains[i] ?? 0 > 0 ? '+' : ''}{settings.gains[i] ?? 0}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        <Button
          onClick={() => void playPreview()}
          disabled={!audioBuffer || isProcessing}
          className="min-h-11"
        >
          {isPreviewing ? 'Previewing…' : `Preview ${settings.previewSeconds}s`}
        </Button>
        <Button
          variant="outline"
          onClick={() => void handleExport()}
          disabled={!processedBuffer || isProcessing}
          className="min-h-11"
        >
          Download WAV
        </Button>
        <Button
          variant="ghost"
          onClick={handleClear}
          className="min-h-11"
        >
          Clear
        </Button>
      </div>

      {isProcessing && <p className="text-sm text-muted-foreground">Processing audio…</p>}
    </div>
  )
}
