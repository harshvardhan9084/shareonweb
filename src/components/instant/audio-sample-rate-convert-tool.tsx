'use client'

// Sample Rate Converter — resamples WAV/MP3 audio to a chosen sample rate
// using OfflineAudioContext. All processing stays on this device.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { PrivacyStrip, downloadBlob, formatBytes } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { rate: '44100' }

const RATES = [8000, 22050, 44100, 48000, 96000]

export function AudioSampleRateConvertTool() {
  const [file, setFile] = useState<File | null>(null)
  const [originalInfo, setOriginalInfo] = useState<{ duration: number; size: number } | null>(null)
  const [newInfo, setNewInfo] = useState<{ duration: number; size: number } | null>(null)
  const [busy, setBusy] = useState(false)
  const [settings, set] = useToolSettings('audio-sample-rate-convert', DEFAULTS)

  const handleFile = useCallback((f: File) => {
    if (!['audio/wav', 'audio/wave', 'audio/x-wav', 'audio/mpeg', 'audio/mp3'].includes(f.type)) {
      toast.error('Unsupported file type. Please use a WAV or MP3 file.')
      return
    }
    setFile(f)
    setOriginalInfo(null)
    setNewInfo(null)
    const ctx = new AudioContext()
    f.arrayBuffer().then((buf) => ctx.decodeAudioData(buf)).then((audioBuf) => {
      setOriginalInfo({ duration: audioBuf.duration, size: f.size })
      ctx.close()
    }).catch(() => {
      toast.error('Could not read this audio file.')
      ctx.close()
    })
  }, [])

  const runConversion = useCallback(async () => {
    if (!file) {
      toast.error('Pick an audio file first.')
      return
    }
    setBusy(true)
    try {
      const arrayBuf = await file.arrayBuffer()
      const audioCtx = new AudioContext()
      const audioBuf = await audioCtx.decodeAudioData(arrayBuf)
      const targetRate = Number(settings.rate)
      if (!RATES.includes(targetRate)) {
        throw new Error('Invalid target rate')
      }
      const offlineCtx = new OfflineAudioContext(audioBuf.numberOfChannels, Math.ceil(audioBuf.duration * targetRate), targetRate)
      const source = offlineCtx.createBufferSource()
      source.buffer = audioBuf
      source.connect(offlineCtx.destination)
      source.start()
      const rendered = await offlineCtx.startRendering()
      const wav = encodeWav(rendered)
      const blob = new Blob([wav], { type: 'audio/wav' })
      setNewInfo({ duration: rendered.duration, size: blob.size })
      downloadBlob(blob, `${file.name.replace(/\.[^/.]+$/, '')}_${targetRate}hz.wav`)
      audioCtx.close()
    } catch {
      toast.error('Conversion failed. Try another file.')
    } finally {
      setBusy(false)
    }
  }, [file, settings.rate])

  const encodeWav = (buffer: AudioBuffer) => {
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
    for (let ch = 0; ch < numChannels; ch++) channels.push(buffer.getChannelData(ch))
    let offset = 44
    for (let i = 0; i < numFrames; i++) {
      for (let ch = 0; ch < numChannels; ch++) {
        const sample = Math.max(-1, Math.min(1, channels[ch][i]))
        view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true)
        offset += 2
      }
    }
    return out
  }

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="This conversion runs entirely on this device — your audio never leaves your browser." />
      <div className="space-y-2">
        <Label htmlFor="audio-file">Audio file</Label>
        <input
          id="audio-file"
          type="file"
          accept="audio/wav,audio/wave,audio/x-wav,audio/mpeg,audio/mp3"
          onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
          className="min-h-11 w-full rounded-md border border-border bg-background px-3 py-2 text-sm file:mr-3 file:min-h-11 file:cursor-pointer file:rounded-md file:border-0 file:bg-primary file:px-4 file:text-primary-foreground"
        />
      </div>
      {originalInfo && (
        <div className="rounded-md border border-border bg-muted p-3 text-sm">
          <p><strong>Original:</strong> {formatBytes(originalInfo.size)} · {originalInfo.duration.toFixed(2)}s</p>
        </div>
      )}
      <div className="space-y-2">
        <Label htmlFor="rate-select">Target sample rate</Label>
        <Select value={settings.rate} onValueChange={(v) => set({ rate: v })}>
          <SelectTrigger id="rate-select" className="min-h-11 w-full">
            <SelectValue placeholder="Select rate" />
          </SelectTrigger>
          <SelectContent>
            {RATES.map((r) => (
              <SelectItem key={r} value={String(r)}>{r} Hz</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <Button onClick={runConversion} disabled={busy || !file} className="min-h-11 w-full sm:w-auto">
        {busy ? 'Converting…' : 'Convert & Download'}
      </Button>
      {newInfo && (
        <div className="rounded-md border border-border bg-muted p-3 text-sm">
          <p><strong>New:</strong> {formatBytes(newInfo.size)} · {newInfo.duration.toFixed(2)}s</p>
        </div>
      )}
    </div>
  )
}
