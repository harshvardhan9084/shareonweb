'use client'

// WAV Joiner — merges multiple WAV files into one by decoding each file with
// the Web Audio API, concatenating the PCM samples, and encoding the result
// back to a WAV blob. All processing stays on this device.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { DownloadAllButton, DropZone, formatBytes, PrivacyStrip } from '@/components/instant/instant-kit'
import { downloadBlob } from '@/lib/download'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { sampleRate: 44100, bitDepth: 16 }

function encodeWav(samples: Float32Array, sampleRate: number, bitDepth: number): Blob {
  const bytesPerSample = bitDepth / 8
  const numChannels = 1
  const dataSize = samples.length * bytesPerSample
  const buffer = new ArrayBuffer(44 + dataSize)
  const view = new DataView(buffer)

  const writeString = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i))
  }

  writeString(0, 'RIFF')
  view.setUint32(4, 36 + dataSize, true)
  writeString(8, 'WAVE')
  writeString(12, 'fmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true) // PCM
  view.setUint16(22, numChannels, true)
  view.setUint32(24, sampleRate, true)
  view.setUint32(28, sampleRate * numChannels * bytesPerSample, true)
  view.setUint16(32, numChannels * bytesPerSample, true)
  view.setUint16(34, bitDepth, true)
  writeString(36, 'data')
  view.setUint32(40, dataSize, true)

  for (let i = 0; i < samples.length; i++) {
    const offset = 44 + i * bytesPerSample
    if (bitDepth === 16) {
      const s = Math.max(-1, Math.min(1, samples[i]))
      view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true)
    } else {
      const s = Math.max(-1, Math.min(1, samples[i]))
      view.setUint8(offset, Math.round((s + 1) * 127.5))
    }
  }
  return new Blob([buffer], { type: 'audio/wav' })
}

export function WavJoinerTool() {
  const [files, setFiles] = useState<File[]>([])
  const [output, setOutput] = useState<Blob | null>(null)
  const [outputName, setOutputName] = useState('joined.wav')
  const [audioUrl, setAudioUrl] = useState<string | null>(null)
  const audioRef = useRef<HTMLAudioElement>(null)
  const [settings, set] = useToolSettings('wav-joiner', DEFAULTS)

  const handleFiles = useCallback((incoming: File[]) => {
    const wavs = incoming.filter(f => f.name.toLowerCase().endsWith('.wav') || f.type === 'audio/wav')
    if (wavs.length === 0) {
      toast.error('Please choose WAV files only.')
      return
    }
    setFiles(prev => [...prev, ...wavs])
    setOutput(null)
    setAudioUrl(null)
  }, [])

  const removeFile = useCallback((index: number) => {
    setFiles(prev => prev.filter((_, i) => i !== index))
    setOutput(null)
    setAudioUrl(null)
  }, [])

  const run = useCallback(async () => {
    if (files.length === 0) {
      toast.error('Add at least one WAV file first.')
      return
    }
    try {
      const audioCtx = new AudioContext({ sampleRate: settings.sampleRate })
      const buffers: AudioBuffer[] = []
      for (const file of files) {
        const arrayBuffer = await file.arrayBuffer()
        const decoded = await audioCtx.decodeAudioData(arrayBuffer)
        buffers.push(decoded)
      }
      const totalLen = buffers.reduce((sum, b) => sum + b.length, 0)
      const out = new Float32Array(totalLen)
      let offset = 0
      for (const b of buffers) {
        const ch = b.getChannelData(0)
        out.set(ch, offset)
        offset += ch.length
      }
      const blob = encodeWav(out, settings.sampleRate, settings.bitDepth)
      setOutput(blob)
      if (audioUrl) URL.revokeObjectURL(audioUrl)
      const url = URL.createObjectURL(blob)
      setAudioUrl(url)
      setOutputName(files[0].name.replace(/\.wav$/i, '') + '_joined.wav')
      toast.success(`Joined ${files.length} file${files.length > 1 ? 's' : ''}.`)
      await audioCtx.close()
    } catch {
      toast.error('Could not read one of the WAV files.')
    }
  }, [files, settings, audioUrl])

  const clearAll = useCallback(() => {
    setFiles([])
    setOutput(null)
    if (audioUrl) {
      URL.revokeObjectURL(audioUrl)
      setAudioUrl(null)
    }
    if (audioRef.current) audioRef.current.pause()
  }, [audioUrl])

  const totalDuration = files.reduce((sum, f) => sum + (f.size / 176400), 0)

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your WAV files are decoded and joined entirely on this device." />
      <DropZone onFiles={handleFiles} title="Drop WAV files here" hint="or click to browse — multiple files allowed" accept=".wav" multiple={true} />
      {files.length > 0 && (
        <div className="space-y-2">
          <Label>Files ({files.length})</Label>
          <ul className="space-y-1">
            {files.map((f, i) => (
              <li key={`${f.name}-${i}`} className="flex items-center justify-between rounded-md border p-2 text-sm">
                <span className="truncate">{f.name}</span>
                <span className="ml-2 shrink-0 text-muted-foreground">{formatBytes(f.size)}</span>
                <Button variant="ghost" size="sm" className="ml-2 min-h-11" onClick={() => removeFile(i)} aria-label={`Remove ${f.name}`}>
                  Remove
                </Button>
              </li>
            ))}
          </ul>
          <p className="text-xs text-muted-foreground">Estimated total duration: {totalDuration.toFixed(1)}s</p>
          <div className="flex flex-wrap gap-2">
            <Button onClick={run} className="min-h-11 flex-1 sm:flex-none">Join files</Button>
            <Button variant="outline" onClick={clearAll} className="min-h-11 flex-1 sm:flex-none">Clear all</Button>
          </div>
        </div>
      )}
      {output && audioUrl && (
        <div className="space-y-2 rounded-md border p-3">
          <Label>Joined result</Label>
          <audio ref={audioRef} controls src={audioUrl} className="w-full" />
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" className="min-h-11 flex-1 sm:flex-none" onClick={() => downloadBlob(output, outputName)}>
              Download
            </Button>
            <DownloadAllButton files={[{ name: outputName, blob: output }]} archiveName="joined-wav.zip" />
          </div>
        </div>
      )}
    </div>
  )
}
