'use client'

// WAV Joiner — merges multiple WAV files into one, normalizing formats first.
// Runs 100% client-side: files are decoded, converted to a common sample rate
// and channel count, then concatenated into a single downloadable WAV.

import { useCallback, useState } from 'react'
import { Download, FileAudio, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import {
  DropZone,
  PrivacyStrip,
  downloadBlob,
  safeFilename,
  formatBytes,
} from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

interface PendingFile {
  name: string
  size: number
  file: File
}

function wavHeader(sampleRate: number, channels: number, samples: Float32Array[]): ArrayBuffer {
  const bytesPerSample = 2
  const dataLength = samples.reduce((sum, ch) => sum + ch.length, 0) * bytesPerSample
  const buffer = new ArrayBuffer(44 + dataLength)
  const view = new DataView(buffer)
  const writeStr = (offset: number, s: string) => {
    for (let i = 0; i < s.length; i++) view.setUint8(offset + i, s.charCodeAt(i))
  }
  writeStr(0, 'RIFF')
  view.setUint32(4, 36 + dataLength, true)
  writeStr(8, 'WAVE')
  writeStr(12, 'fmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true) // PCM
  view.setUint16(22, channels, true)
  view.setUint32(24, sampleRate, true)
  view.setUint32(28, sampleRate * channels * bytesPerSample, true)
  view.setUint16(32, channels * bytesPerSample, true)
  view.setUint16(34, bytesPerSample * 8, true)
  writeStr(36, 'data')
  view.setUint32(40, dataLength, true)
  let offset = 44
  for (const ch of samples) {
    for (let i = 0; i < ch.length; i++) {
      const v = Math.max(-1, Math.min(1, ch[i]))
      view.setInt16(offset, v < 0 ? v * 0x8000 : v * 0x7fff, true)
      offset += 2
    }
  }
  return buffer
}

export function WavJoinerTool() {
  const [files, setFiles] = useState<PendingFile[]>([])
  const [result, setResult] = useState<{ blob: Blob; name: string; duration: number; size: number } | null>(null)
  const [settings, setSettings] = useToolSettings('wav-joiner', { sampleRate: 44100 })

  const addFiles = useCallback((list: FileList | null) => {
    if (!list || list.length === 0) return
    const incoming = Array.from(list).filter((f) => f.name.toLowerCase().endsWith('.wav'))
    if (incoming.length === 0) {
      toast.error('Please choose WAV files only.')
      return
    }
    setFiles((prev) => [...prev, ...incoming.map((f) => ({ name: f.name, size: f.size, file: f }))])
    setResult(null)
  }, [])

  const removeFile = useCallback((index: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== index))
    setResult(null)
  }, [])

  const clearAll = useCallback(() => {
    setFiles([])
    setResult(null)
  }, [])

  const join = useCallback(async () => {
    if (files.length < 2) {
      toast.error('Add at least two WAV files to join.')
      return
    }
    try {
      const targetRate = settings.sampleRate
      const ctx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)()
      const decoded = await Promise.all(
        files.map(async ({ file }) => {
          const arrayBuf = await file.arrayBuffer()
          const audioBuf = await ctx.decodeAudioData(arrayBuf)
          const channels: Float32Array[] = []
          for (let c = 0; c < audioBuf.numberOfChannels; c++) {
            const src = audioBuf.getChannelData(c)
            if (audioBuf.sampleRate === targetRate) {
              channels.push(new Float32Array(src))
            } else {
              const ratio = targetRate / audioBuf.sampleRate
              const out = new Float32Array(Math.round(src.length * ratio))
              for (let i = 0; i < out.length; i++) {
                const pos = i / ratio
                const i0 = Math.floor(pos)
                const i1 = Math.min(i0 + 1, src.length - 1)
                const frac = pos - i0
                out[i] = src[i0] * (1 - frac) + src[i1] * frac
              }
              channels.push(out)
            }
          }
          // Downmix to mono for consistent output
          const mono = new Float32Array(channels[0].length)
          for (const ch of channels) {
            for (let i = 0; i < mono.length; i++) mono[i] += ch[i] / channels.length
          }
          return { mono, sampleRate: targetRate }
        })
      )

      const sampleRate = decoded[0].sampleRate
      const totalLen = decoded.reduce((sum, d) => sum + d.mono.length, 0)
      const joined = new Float32Array(totalLen)
      let offset = 0
      for (const d of decoded) {
        joined.set(d.mono, offset)
        offset += d.mono.length
      }
      const wavBuf = wavHeader(sampleRate, 1, [joined])
      const blob = new Blob([wavBuf], { type: 'audio/wav' })
      const duration = totalLen / sampleRate
      setResult({ blob, name: 'joined.wav', duration, size: blob.size })
      toast.success('Joined ' + files.length + ' files into one WAV.')
    } catch {
      toast.error('Could not decode one of the WAV files.')
    } finally {
      await ctx.close()
    }
  }, [files, settings.sampleRate])

  const download = useCallback(() => {
    if (!result) return
    downloadBlob(result.blob, safeFilename(result.name))
  }, [result])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your audio never leaves this device." />
      <div className="space-y-2">
        <Label>WAV files (order matters)</Label>
        <DropZone onFiles={addFiles} accept="audio/wav,.wav" label="Drop WAV files here or click to browse" />
        {files.length > 0 && (
          <ul className="space-y-2">
            {files.map((f, i) => (
              <li key={i} className="flex items-center gap-2 rounded-md border bg-background p-2">
                <FileAudio className="size-4 shrink-0 text-muted-foreground" />
                <span className="min-w-0 flex-1 truncate text-sm">{f.name}</span>
                <span className="text-xs text-muted-foreground">{formatBytes(f.size)}</span>
                <Button variant="ghost" size="sm" className="min-h-11 min-w-11" onClick={() => removeFile(i)} aria-label={`Remove ${f.name}`}>
                  <Trash2 className="size-4" />
                </Button>
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={join} className="min-h-11">Join files</Button>
        {files.length > 0 && (
          <Button variant="outline" onClick={clearAll} className="min-h-11">
            Clear all
          </Button>
        )}
      </div>
      {result && (
        <div className="rounded-md border bg-background p-3 space-y-2">
          <div className="text-sm">
            Joined file — {result.duration.toFixed(1)}s · {formatBytes(result.size)}
          </div>
          <Button onClick={download} className="min-h-11 w-full sm:w-auto">
            <Download className="size-4 mr-2" /> Download WAV
          </Button>
        </div>
      )}
    </div>
  )
}
