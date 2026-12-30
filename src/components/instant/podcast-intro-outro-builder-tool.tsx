'use client'

// Intro Outro Builder — record or upload intro/outro clips, set volume and
// crossfade, then download a combined WAV preview. All audio stays on device.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { DropZone, downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { introVolume: 0.8, middleVolume: 0.5, outroVolume: 0.8, crossfade: 0.5 }

type Clip = { buffer: AudioBuffer; name: string }

let sharedAudioCtx: AudioContext | null = null

function getAudioContext(): AudioContext {
  if (!sharedAudioCtx) sharedAudioCtx = new AudioContext()
  return sharedAudioCtx
}

async function fileToBuffer(file: File, ctx: AudioContext): Promise<AudioBuffer> {
  const arrayBuffer = await file.arrayBuffer()
  return ctx.decodeAudioData(arrayBuffer)
}

function bufferToWavBlob(buffer: AudioBuffer): Blob {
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

  const channelData: Float32Array[] = []
  for (let ch = 0; ch < numChannels; ch++) channelData.push(buffer.getChannelData(ch))
  let offset = 44
  for (let i = 0; i < numFrames; i++) {
    for (let ch = 0; ch < numChannels; ch++) {
      const sample = Math.max(-1, Math.min(1, channelData[ch][i]))
      view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true)
      offset += 2
    }
  }

  return new Blob([arrayBuffer], { type: 'audio/wav' })
}

function renderWaveform(canvas: HTMLCanvasElement, buffer: AudioBuffer) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const data = buffer.getChannelData(0)
  const step = Math.ceil(data.length / canvas.width)
  const amp = canvas.height / 2
  ctx.clearRect(0, 0, canvas.width, canvas.height)
  ctx.fillStyle = 'hsl(var(--primary))'
  for (let x = 0; x < canvas.width; x++) {
    let min = 1, max = -1
    for (let i = x * step; i < Math.min((x + 1) * step, data.length); i++) {
      if (data[i] < min) min = data[i]
      if (data[i] > max) max = data[i]
    }
    const y1 = (1 - Math.max(0, min)) * amp
    const y2 = (1 - Math.min(0, max)) * amp
    ctx.fillRect(x, y1, 1, Math.max(1, y2 - y1))
  }
}

function ClipSection({ label, clip, onClip, onVolume, volume }: { label: string; clip: Clip | null; onClip: (c: Clip) => void; onVolume: (v: number) => void; volume: number }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  const handleFiles = useCallback(async (files: File[]) => {
    const file = files[0]
    if (!file) return
    try {
      const ctx = getAudioContext()
      const buffer = await fileToBuffer(file, ctx)
      onClip({ buffer, name: file.name })
    } catch {
      toast.error('Could not read that file. Please use a WAV file.')
    }
  }, [onClip])

  const record = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const mediaRecorder = new MediaRecorder(stream)
      const chunks: BlobPart[] = []
      mediaRecorder.ondataavailable = (e) => chunks.push(e.data)
      mediaRecorder.onstop = async () => {
        const blob = new Blob(chunks, { type: 'audio/webm' })
        const file = new File([blob], `${label}.webm`, { type: 'audio/webm' })
        try {
          const buffer = await fileToBuffer(file, getAudioContext())
          onClip({ buffer, name: file.name })
          stream.getTracks().forEach((t) => t.stop())
          toast.success(`${label} recorded.`)
        } catch {
          toast.error('Recording could not be decoded.')
        }
      }
      mediaRecorder.start()
      setTimeout(() => mediaRecorder.stop(), 3000)
      toast.info('Recording for 3 seconds...')
    } catch {
      toast.error('Microphone access denied.')
    }
  }, [label, onClip])

  useEffect(() => {
    if (clip && canvasRef.current) {
      renderWaveform(canvasRef.current, clip.buffer)
    }
  }, [clip])

  return (
    <div className="space-y-2 rounded-lg border border-border p-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-medium">{label}</span>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" className="min-h-11" onClick={record}>Record</Button>
        </div>
      </div>
      <DropZone onFiles={handleFiles} title={`Drop ${label.toLowerCase()} WAV`} hint="or click to browse" accept="audio/wav" multiple={false} />
      {clip && (
        <>
          <canvas ref={canvasRef} width={300} height={40} className="w-full rounded border border-border" />
          <div className="space-y-1">
            <Label htmlFor={`${label}-vol`}>Volume</Label>
            <Slider id={`${label}-vol`} value={[volume]} min={0} max={1} step={0.05} onValueChange={([v]) => onVolume(v)} />
          </div>
        </>
      )}
    </div>
  )
}

export function PodcastIntroOutroBuilderTool() {
  const [settings, set] = useToolSettings('podcast-intro-outro-builder', DEFAULTS)
  const [intro, setIntro] = useState<Clip | null>(null)
  const [middle, setMiddle] = useState<Clip | null>(null)
  const [outro, setOutro] = useState<Clip | null>(null)

  const generate = useCallback(() => {
    if (!intro || !outro) {
      toast.error('Record or upload both intro and outro first.')
      return
    }

    const mid = middle?.buffer
    const midDur = mid ? mid.duration : 5
    const totalDur = intro.buffer.duration + midDur + outro.buffer.duration - settings.crossfade
    const ctx = getAudioContext()
    const sr = ctx.sampleRate
    const length = Math.ceil(totalDur * sr)
    const output = ctx.createBuffer(2, length, sr)

    const mixInto = (source: AudioBuffer, startTime: number, volume: number) => {
      for (let ch = 0; ch < 2; ch++) {
        const srcData = source.getChannelData(Math.min(ch, source.numberOfChannels - 1))
        const outData = output.getChannelData(ch)
        const start = Math.floor(startTime * sr)
        for (let i = 0; i < srcData.length; i++) {
          const pos = start + i
          if (pos >= length) break
          outData[pos] += srcData[i] * volume
        }
      }
    }

    mixInto(intro.buffer, 0, settings.introVolume)
    if (mid) mixInto(mid, intro.buffer.duration, settings.middleVolume)
    const outroStart = intro.buffer.duration + midDur - settings.crossfade
    mixInto(outro.buffer, outroStart, settings.outroVolume)

    const blob = bufferToWavBlob(output)
    downloadBlob(blob, 'podcast-intro-outro.wav')
    toast.success('WAV preview downloaded.')
  }, [intro, middle, outro, settings])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Audio is processed entirely on this device using the Web Audio API." />
      <div className="grid gap-4 md:grid-cols-2">
        <ClipSection label="Intro" clip={intro} onClip={setIntro} onVolume={(v) => set({ introVolume: v })} volume={settings.introVolume} />
        <ClipSection label="Outro" clip={outro} onClip={setOutro} onVolume={(v) => set({ outroVolume: v })} volume={settings.outroVolume} />
      </div>
      <div className="space-y-2 rounded-lg border border-border p-3">
        <Label htmlFor="middle-vol">Middle sample volume</Label>
        <Slider id="middle-vol" value={[settings.middleVolume]} min={0} max={1} step={0.05} onValueChange={([v]) => set({ middleVolume: v })} />
        <Label htmlFor="xfade">Crossfade (seconds)</Label>
        <Slider id="xfade" value={[settings.crossfade]} min={0} max={2} step={0.1} onValueChange={([v]) => set({ crossfade: v })} />
        <p className="text-sm text-muted-foreground">Middle defaults to 5 seconds of silence if not provided.</p>
      </div>
      <Button onClick={generate} className="min-h-11 w-full sm:w-auto">Generate & Download WAV</Button>
    </div>
  )
}
