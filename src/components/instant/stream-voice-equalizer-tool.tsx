'use client'

// Voice Equalizer — apply a preset voice-enhancing EQ curve with five
// fine-tunable bands, live preview, and WAV export. All audio processing
// happens on-device via the Web Audio API; no data leaves this tab.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Switch } from '@/components/ui/switch'
import { PrivacyStrip, useFilePick } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  low: 0,
  lowMid: 0,
  mid: 2,
  highMid: 3,
  high: 2,
  lowOn: true,
  lowMidOn: true,
  midOn: true,
  highMidOn: true,
  highOn: true,
}

const BANDS = [
  { key: 'low', label: 'Low', freq: 120 },
  { key: 'lowMid', label: 'Low-Mid', freq: 400 },
  { key: 'mid', label: 'Mid', freq: 1000 },
  { key: 'highMid', label: 'High-Mid', freq: 3000 },
  { key: 'high', label: 'High', freq: 8000 },
] as const

type BandKey = (typeof BANDS)[number]['key']
type BandOnKey = `${BandKey}On`

export function StreamVoiceEqualizerTool() {
  const [settings, set] = useToolSettings('stream-voice-equalizer', DEFAULTS)
  const [audioBuffer, setAudioBuffer] = useState<AudioBuffer | null>(null)
  const [fileName, setFileName] = useState('')
  const [previewBlob, setPreviewBlob] = useState<Blob | null>(null)
  const [fullBlob, setFullBlob] = useState<Blob | null>(null)
  const audioCtxRef = useRef<AudioContext | null>(null)
  const sourceRef = useRef<AudioBufferSourceNode | null>(null)

  const getCtx = useCallback(() => {
    if (!audioCtxRef.current) {
      audioCtxRef.current = new AudioContext()
    }
    return audioCtxRef.current
  }, [])

  const buildChain = useCallback((ctx: AudioContext, buffer: AudioBuffer) => {
    const source = ctx.createBufferSource()
    source.buffer = buffer
    const filters = BANDS.map((band) => {
      const filter = ctx.createBiquadFilter()
      filter.type = 'peaking'
      filter.frequency.value = band.freq
      filter.Q.value = 1
      const onKey = `${band.key}On` as BandOnKey
      const gainKey = band.key as BandKey
      filter.gain.value = settings[onKey] ? settings[gainKey] : 0
      return filter
    })
    source.connect(filters[0])
    for (let i = 0; i < filters.length - 1; i++) {
      filters[i].connect(filters[i + 1])
    }
    filters[filters.length - 1].connect(ctx.destination)
    source.start(0)
    return source
  }, [settings])

  const stopPreview = useCallback(() => {
    if (sourceRef.current) {
      try {
        sourceRef.current.stop()
      } catch {
        // already stopped
      }
      sourceRef.current.disconnect()
      sourceRef.current = null
    }
  }, [])

  const encodeWav = useCallback((buffer: AudioBuffer) => {
    const numChannels = buffer.numberOfChannels
    const sampleRate = buffer.sampleRate
    const numFrames = buffer.length
    const bytesPerSample = 2
    const blockAlign = numChannels * bytesPerSample
    const dataSize = numFrames * blockAlign
    const arrayBuffer = new ArrayBuffer(44 + dataSize)
    const view = new DataView(arrayBuffer)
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
    view.setUint16(22, numChannels, true)
    view.setUint32(24, sampleRate, true)
    view.setUint32(28, sampleRate * blockAlign, true)
    view.setUint16(32, blockAlign, true)
    view.setUint16(34, bytesPerSample * 8, true)
    writeString(36, 'data')
    view.setUint32(40, dataSize, true)
    const channels: Float32Array[] = []
    for (let c = 0; c < numChannels; c++) {
      channels.push(buffer.getChannelData(c))
    }
    let offset = 44
    for (let i = 0; i < numFrames; i++) {
      for (let c = 0; c < numChannels; c++) {
        const sample = Math.max(-1, Math.min(1, channels[c][i]))
        view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7FFF, true)
        offset += 2
      }
    }
    return arrayBuffer
  }, [])

  const processBuffer = useCallback((buffer: AudioBuffer, start = 0, duration?: number) => {
    const ctx = getCtx()
    const length = duration ? Math.min(Math.floor(ctx.sampleRate * duration), buffer.length) : buffer.length
    const offline = new OfflineAudioContext(buffer.numberOfChannels, length, ctx.sampleRate)
    const source = offline.createBufferSource()
    source.buffer = buffer
    const filters = BANDS.map((band) => {
      const filter = offline.createBiquadFilter()
      filter.type = 'peaking'
      filter.frequency.value = band.freq
      filter.Q.value = 1
      const onKey = `${band.key}On` as BandOnKey
      const gainKey = band.key as BandKey
      filter.gain.value = settings[onKey] ? settings[gainKey] : 0
      return filter
    })
    source.connect(filters[0])
    for (let i = 0; i < filters.length - 1; i++) {
      filters[i].connect(filters[i + 1])
    }
    filters[filters.length - 1].connect(offline.destination)
    source.start(0, start, duration)
    return offline.startRendering().then((rendered) => {
      const wav = encodeWav(rendered)
      return new Blob([wav], { type: 'audio/wav' })
    })
  }, [getCtx, settings, encodeWav])

  const { pick, input } = useFilePick('audio/*', false, false, (files) => {
    const file = files[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = async () => {
      try {
        const ctx = getCtx()
        const buffer = await ctx.decodeAudioData(reader.result as ArrayBuffer)
        setAudioBuffer(buffer)
        setFileName(file.name)
        const preview = await processBuffer(buffer, 0, 3)
        setPreviewBlob(preview)
        const full = await processBuffer(buffer)
        setFullBlob(full)
        toast.success('Audio loaded and processed')
      } catch {
        toast.error('Could not decode this audio file')
      }
    }
    reader.readAsArrayBuffer(file)
  })

  const handleBandChange = useCallback((key: BandKey, value: number[]) => {
    set({ [key]: value[0] })
    if (audioBuffer) {
      processBuffer(audioBuffer, 0, 3).then(setPreviewBlob)
    }
  }, [audioBuffer, processBuffer, set])

  const handleToggle = useCallback((key: BandOnKey, checked: boolean) => {
    set({ [key]: checked })
    if (audioBuffer) {
      processBuffer(audioBuffer, 0, 3).then(setPreviewBlob)
    }
  }, [audioBuffer, processBuffer, set])

  const handlePreview = useCallback(() => {
    if (!audioBuffer) {
      toast.error('Upload a vocal track first')
      return
    }
    stopPreview()
    const ctx = getCtx()
    sourceRef.current = buildChain(ctx, audioBuffer)
  }, [audioBuffer, buildChain, getCtx, stopPreview])

  const handleStop = useCallback(() => {
    stopPreview()
  }, [stopPreview])

  const handleExport = useCallback(() => {
    if (!fullBlob || !fileName) {
      toast.error('No processed audio to export')
      return
    }
    const base = fileName.replace(/\.[^.]*$/, '')
    const link = document.createElement('a')
    link.href = URL.createObjectURL(fullBlob)
    link.download = `${base}-eq.wav`
    link.click()
    URL.revokeObjectURL(link.href)
  }, [fullBlob, fileName])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Your audio is processed in this tab with the Web Audio API. Nothing is uploaded." />
      {!audioBuffer ? (
        <div className="space-y-2">
          <Label htmlFor="audio-file-btn">Vocal track</Label>
          <Button id="audio-file-btn" onClick={pick} className="min-h-11 w-full sm:w-auto">Choose audio file</Button>
          {input}
        </div>
      ) : (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center gap-2">
            <Button onClick={pick} variant="outline" className="min-h-11">Change file</Button>
            <Button onClick={handlePreview} className="min-h-11">Preview 3s</Button>
            <Button onClick={handleStop} variant="outline" className="min-h-11">Stop</Button>
            <Button onClick={handleExport} className="min-h-11">Export WAV</Button>
            {input}
          </div>
          <div className="space-y-4">
            {BANDS.map((band) => {
              const onKey = `${band.key}On` as BandOnKey
              const gainKey = band.key as BandKey
              return (
                <div key={band.key} className="rounded-lg border border-border p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Switch
                        id={`${band.key}-on`}
                        checked={settings[onKey]}
                        onCheckedChange={(checked) => handleToggle(onKey, checked)}
                      />
                      <Label htmlFor={`${band.key}-on`} className="font-medium">{band.label}</Label>
                    </div>
                    <span className="text-sm text-muted-foreground tabular-nums">
                      {settings[gainKey] > 0 ? '+' : ''}{settings[gainKey]} dB
                    </span>
                  </div>
                  <Slider
                    aria-label={`${band.label} gain`}
                    value={[settings[gainKey]]}
                    min={-10}
                    max={10}
                    step={1}
                    onValueChange={(v) => handleBandChange(gainKey, v)}
                    className="w-full"
                  />
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}