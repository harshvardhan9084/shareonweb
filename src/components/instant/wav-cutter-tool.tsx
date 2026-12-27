'use client'

// WAV Cutter — load a WAV file, set start/end sliders, preview the trimmed
// section, then download a byte-exact copy. The cut is lossless: we slice
// the original bytes, never re-encode. Everything runs in this tab.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { DropZone, PrivacyStrip, downloadBlob, formatBytes } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {}

interface WavData {
  samples: number[]
  sampleRate: number
  numChannels: number
  bitsPerSample: number
  dataOffset: number
  dataSize: number
}

function parseWav(buffer: ArrayBuffer): WavData {
  const view = new DataView(buffer)
  if (view.getUint32(0, false) !== 0x52494646) throw new Error('Not a RIFF file')
  if (view.getUint32(8, false) !== 0x57415645) throw new Error('Not a WAV file')
  const audioFormat = view.getUint16(20, true)
  if (audioFormat !== 1) throw new Error('Only PCM WAV is supported')
  const numChannels = view.getUint16(22, true)
  const sampleRate = view.getUint32(24, true)
  const bitsPerSample = view.getUint16(34, true)
  if (bitsPerSample !== 8 && bitsPerSample !== 16) throw new Error('Only 8/16-bit WAV is supported')
  let dataOffset = 44
  let dataSize = 0
  while (dataOffset + 8 <= buffer.byteLength) {
    const chunkId = view.getUint32(dataOffset, false)
    const chunkSize = view.getUint32(dataOffset + 4, true)
    if (chunkId === 0x64617461) {
      dataSize = chunkSize
      dataOffset += 8
      break
    }
    dataOffset += 8 + chunkSize + (chunkSize % 2)
  }
  if (!dataSize) throw new Error('No data chunk found')
  const bytesPerSample = bitsPerSample / 8
  const blockAlign = numChannels * bytesPerSample
  const totalSamples = Math.floor(dataSize / blockAlign)
  const samples: number[] = new Array(totalSamples)
  for (let i = 0; i < totalSamples; i++) {
    const offset = dataOffset + i * blockAlign
    if (bitsPerSample === 16) {
      const left = view.getInt16(offset, true) / 32768
      const right = numChannels > 1 ? view.getInt16(offset + 2, true) / 32768 : left
      samples[i] = (left + right) / 2
    } else {
      const left = (view.getUint8(offset) - 128) / 128
      const right = numChannels > 1 ? (view.getUint8(offset + 1) - 128) / 128 : left
      samples[i] = (left + right) / 2
    }
  }
  return { samples, sampleRate, numChannels, bitsPerSample, dataOffset, dataSize }
}

function makeTrimmedBlob(original: ArrayBuffer, wav: WavData, startSample: number, endSample: number): Blob {
  const bytesPerSample = wav.bitsPerSample / 8
  const blockAlign = wav.numChannels * bytesPerSample
  const startByte = wav.dataOffset + startSample * blockAlign
  const endByte = wav.dataOffset + endSample * blockAlign
  const newDataSize = endByte - startByte
  const headerSize = 44
  const out = new ArrayBuffer(headerSize + newDataSize)
  const view = new DataView(out)
  view.setUint32(0, 0x52494646, false)
  view.setUint32(4, 36 + newDataSize, true)
  view.setUint32(8, 0x57415645, false)
  view.setUint32(12, 0x666d7420, false)
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true)
  view.setUint16(22, wav.numChannels, true)
  view.setUint32(24, wav.sampleRate, true)
  view.setUint32(28, wav.sampleRate * blockAlign, true)
  view.setUint16(32, blockAlign, true)
  view.setUint16(34, wav.bitsPerSample, true)
  view.setUint32(36, 0x64617461, false)
  view.setUint32(40, newDataSize, true)
  new Uint8Array(out, headerSize).set(new Uint8Array(original, startByte, newDataSize))
  return new Blob([out], { type: 'audio/wav' })
}

export function WavCutterTool() {
  const [settings, set] = useToolSettings('wav-cutter', DEFAULTS)
  const [fileName, setFileName] = useState('')
  const [wav, setWav] = useState<WavData | null>(null)
  const [originalBuffer, setOriginalBuffer] = useState<ArrayBuffer | null>(null)
  const [trimStart, setTrimStart] = useState(0)
  const [trimEnd, setTrimEnd] = useState(0)
  const [playing, setPlaying] = useState(false)
  const audioCtxRef = useRef<AudioContext | null>(null)
  const audioBufferRef = useRef<AudioBuffer | null>(null)
  const sourceRef = useRef<AudioBufferSourceNode | null>(null)

  const handleFiles = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) return
    if (!file.name.toLowerCase().endsWith('.wav') && file.type !== 'audio/wav') {
      toast.error('Please pick a .wav file.')
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const buffer = reader.result as ArrayBuffer
        const parsed = parseWav(buffer)
        setWav(parsed)
        setOriginalBuffer(buffer)
        setFileName(file.name)
        setTrimStart(0)
        setTrimEnd(parsed.samples.length)
        toast.success(`${file.name} loaded (${formatBytes(file.size)}).`)
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Could not read this WAV file.')
      }
    }
    reader.readAsArrayBuffer(file)
  }, [])

  const playTrimmed = useCallback(async () => {
    if (!wav || !originalBuffer || trimEnd <= trimStart) {
      toast.error('Load a WAV file and set a valid range first.')
      return
    }
    try {
      if (!audioCtxRef.current) {
        audioCtxRef.current = new AudioContext()
      }
      const ctx = audioCtxRef.current
      if (ctx.state === 'suspended') await ctx.resume()
      if (!audioBufferRef.current) {
        const bytesPerSample = wav.bitsPerSample / 8
        const blockAlign = wav.numChannels * bytesPerSample
        const startByte = wav.dataOffset + trimStart * blockAlign
        const endByte = wav.dataOffset + trimEnd * blockAlign
        const sliced = originalBuffer.slice(startByte, endByte)
        audioBufferRef.current = await ctx.decodeAudioData(sliced)
      }
      if (sourceRef.current) sourceRef.current.stop()
      const source = ctx.createBufferSource()
      source.buffer = audioBufferRef.current
      source.connect(ctx.destination)
      source.onended = () => setPlaying(false)
      source.start()
      sourceRef.current = source
      setPlaying(true)
    } catch {
      toast.error('Playback failed for this file.')
    }
  }, [wav, originalBuffer, trimStart, trimEnd])

  const stopPlayback = useCallback(() => {
    if (sourceRef.current) {
      sourceRef.current.stop()
      sourceRef.current = null
    }
    setPlaying(false)
  }, [])

  const downloadTrimmed = useCallback(() => {
    if (!wav || !originalBuffer || trimEnd <= trimStart) {
      toast.error('Load a WAV file and set a valid range first.')
      return
    }
    const blob = makeTrimmedBlob(originalBuffer, wav, trimStart, trimEnd)
    const baseName = fileName.replace(/\.wav$/i, '') || 'trimmed'
    downloadBlob(blob, `${baseName}_trimmed.wav`)
  }, [wav, originalBuffer, fileName, trimStart, trimEnd])

  const duration = wav ? wav.samples.length / wav.sampleRate : 0
  const startTime = wav ? trimStart / wav.sampleRate : 0
  const endTime = wav ? trimEnd / wav.sampleRate : 0

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="The waveform is processed with the FileReader API and the cut is a byte slice — nothing leaves your device." />

      {!wav && (
        <DropZone
          onFiles={handleFiles}
          title="Drop a WAV file here"
          hint="or click to browse — stays on this device"
          accept=".wav,audio/wav"
          multiple={false}
        />
      )}

      {wav && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">{fileName}</p>
              <p className="text-xs text-muted-foreground">
                {formatBytes(originalBuffer!.byteLength)} · {wav.sampleRate} Hz ·{' '}
                {wav.numChannels > 1 ? 'stereo' : 'mono'} · {duration.toFixed(1)}s
              </p>
            </div>
            <Button variant="outline" size="sm" className="min-h-11" onClick={() => {
              setWav(null)
              setOriginalBuffer(null)
              setFileName('')
              setTrimStart(0)
              setTrimEnd(0)
              stopPlayback()
            }}>
              Load another
            </Button>
          </div>

          <div className="space-y-2 rounded-lg border border-border p-3">
            <div className="flex items-center justify-between">
              <Label htmlFor="trim-start">Start</Label>
              <span className="text-sm tabular-nums text-muted-foreground">{startTime.toFixed(2)}s</span>
            </div>
            <input
              id="trim-start"
              type="range"
              min={0}
              max={Math.max(0, trimEnd - 1)}
              step={1}
              value={trimStart}
              onChange={(e) => setTrimStart(Number(e.target.value))}
              className="w-full"
            />
            <div className="flex items-center justify-between">
              <Label htmlFor="trim-end">End</Label>
              <span className="text-sm tabular-nums text-muted-foreground">{endTime.toFixed(2)}s</span>
            </div>
            <input
              id="trim-end"
              type="range"
              min={Math.min(trimStart + 1, wav.samples.length)}
              max={wav.samples.length}
              step={1}
              value={trimEnd}
              onChange={(e) => setTrimEnd(Number(e.target.value))}
              className="w-full"
            />
            <p className="text-xs text-muted-foreground">
              Selected: {(endTime - startTime).toFixed(2)}s of {duration.toFixed(2)}s
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button onClick={playing ? stopPlayback : playTrimmed} className="min-h-11 flex-1 sm:flex-none">
              {playing ? 'Stop' : 'Play trimmed'}
            </Button>
            <Button variant="outline" onClick={downloadTrimmed} className="min-h-11 flex-1 sm:flex-none">
              Download trimmed WAV
            </Button>
          </div>
        </>
      )}
    </div>
  )
}
