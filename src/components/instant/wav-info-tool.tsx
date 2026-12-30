'use client'

// WAV File Info — parses the header of a WAV file and shows sample rate,
// bit depth, channels, duration, and a waveform preview. All reading happens
// in this tab with the FileReader API — the file never leaves this device.

import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { DropZone, PrivacyStrip, formatBytes } from '@/components/instant/instant-kit'

interface WavInfo {
  sampleRate: number
  bitDepth: number
  channels: number
  duration: number
  byteRate: number
  blockAlign: number
  fileSize: number
  isFloat: boolean
  dataChunks: number
}

interface WaveformData {
  peaks: number[]
  min: number
  max: number
}

const DEFAULTS = {}

function parseWavHeader(buffer: ArrayBuffer): WavInfo {
  const view = new DataView(buffer)
  const textDecoder = new TextDecoder('ascii')

  // RIFF header
  const riff = textDecoder.decode(new Uint8Array(buffer, 0, 4))
  if (riff !== 'RIFF') {
    throw new Error('Not a valid RIFF file.')
  }

  // Check WAVE format
  const wave = textDecoder.decode(new Uint8Array(buffer, 8, 4))
  if (wave !== 'WAVE') {
    throw new Error('Not a valid WAVE file.')
  }

  let fmtFound = false
  let sampleRate = 0
  let bitDepth = 0
  let channels = 0
  let byteRate = 0
  let blockAlign = 0
  let isFloat = false
  let dataChunks = 0

  // Walk chunks starting at offset 12
  let offset = 12
  while (offset + 8 <= buffer.byteLength) {
    const chunkId = textDecoder.decode(new Uint8Array(buffer, offset, 4))
    const chunkSize = view.getUint32(offset + 4, true)
    const dataOffset = offset + 8

    if (chunkId === 'fmt ') {
      if (chunkSize < 16) {
        throw new Error('Malformed fmt chunk.')
      }
      const audioFormat = view.getUint16(dataOffset, true)
      channels = view.getUint16(dataOffset + 2, true)
      sampleRate = view.getUint32(dataOffset + 4, true)
      byteRate = view.getUint32(dataOffset + 8, true)
      blockAlign = view.getUint16(dataOffset + 12, true)
      bitDepth = view.getUint16(dataOffset + 14, true)
      isFloat = audioFormat === 3
      fmtFound = true
    } else if (chunkId === 'data') {
      dataChunks++
    }

    // Move to next chunk (chunks are word-aligned)
    offset = dataOffset + chunkSize + (chunkSize % 2)
    if (offset <= dataOffset) break // safety against infinite loop
  }

  if (!fmtFound || !dataChunks) {
    throw new Error('Missing fmt or data chunk.')
  }

  // Duration: data bytes / byte rate
  let dataBytes = 0
  offset = 12
  while (offset + 8 <= buffer.byteLength) {
    const chunkId = textDecoder.decode(new Uint8Array(buffer, offset, 4))
    const chunkSize = view.getUint32(offset + 4, true)
    if (chunkId === 'data') {
      dataBytes = chunkSize
      break
    }
    offset = offset + 8 + chunkSize + (chunkSize % 2)
  }

  const duration = dataBytes / byteRate

  return {
    sampleRate,
    bitDepth,
    channels,
    duration,
    byteRate,
    blockAlign,
    fileSize: buffer.byteLength,
    isFloat,
    dataChunks,
  }
}

function computeWaveform(buffer: ArrayBuffer, info: WavInfo): WaveformData {
  const view = new DataView(buffer)
  const sampleCount = Math.floor(info.duration * info.sampleRate)
  const peakCount = 80
  const peaks: number[] = new Array(peakCount).fill(0)
  let min = Infinity
  let max = -Infinity

  // Find data chunk start
  const textDecoder = new TextDecoder('ascii')
  let dataOffset = 0
  let offset = 12
  while (offset + 8 <= buffer.byteLength) {
    const chunkId = textDecoder.decode(new Uint8Array(buffer, offset, 4))
    const chunkSize = view.getUint32(offset + 4, true)
    if (chunkId === 'data') {
      dataOffset = offset + 8
      break
    }
    offset = offset + 8 + chunkSize + (chunkSize % 2)
  }

  const bytesPerSample = info.bitDepth / 8
  const frameSize = bytesPerSample * info.channels
  const step = Math.max(1, Math.floor(sampleCount / peakCount))

  for (let i = 0; i < peakCount; i++) {
    const frameIndex = i * step
    const byteIndex = dataOffset + frameIndex * frameSize
    if (byteIndex + frameSize > buffer.byteLength) break

    let maxAmp = 0
    for (let c = 0; c < info.channels; c++) {
      const sampleByte = byteIndex + c * bytesPerSample
      let sample = 0
      if (info.bitDepth === 16) {
        sample = view.getInt16(sampleByte, true) / 32768
      } else if (info.bitDepth === 24) {
        const b0 = view.getUint8(sampleByte)
        const b1 = view.getUint8(sampleByte + 1)
        const b2 = view.getInt8(sampleByte + 2)
        sample = ((b2 << 16) | (b1 << 8) | b0) / 8388608
      } else if (info.bitDepth === 32) {
        sample = view.getInt32(sampleByte, true) / 2147483648
      } else if (info.bitDepth === 8) {
        sample = (view.getUint8(sampleByte) - 128) / 128
      } else {
        continue
      }
      const abs = Math.abs(sample)
      if (abs > maxAmp) maxAmp = abs
      if (sample < min) min = sample
      if (sample > max) max = sample
    }
    peaks[i] = maxAmp
  }

  return { peaks, min, max }
}

function formatDuration(seconds: number): string {
  if (!isFinite(seconds) || seconds < 0) return '—'
  const mins = Math.floor(seconds / 60)
  const secs = seconds % 60
  return `${mins}:${secs.toFixed(2).padStart(5, '0')}`
}

export function WavInfoTool() {
  const [info, setInfo] = useState<WavInfo | null>(null)
  const [waveform, setWaveform] = useState<WaveformData | null>(null)
  const [fileName, setFileName] = useState('')
  const canvasRef = useRef<HTMLCanvasElement>(null)

  const handleFiles = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) {
      toast.error('Choose a WAV file first.')
      return
    }

    const reader = new FileReader()
    reader.onload = () => {
      try {
        const buffer = reader.result as ArrayBuffer
        const parsed = parseWavHeader(buffer)
        const wave = computeWaveform(buffer, parsed)
        setInfo(parsed)
        setWaveform(wave)
        setFileName(file.name)
        toast.success('WAV file parsed successfully.')
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Could not parse this WAV file.')
        setInfo(null)
        setWaveform(null)
        setFileName('')
      }
    }
    reader.onerror = () => {
      toast.error('Failed to read the file.')
    }
    reader.readAsArrayBuffer(file)
  }, [])

  // Draw waveform when data changes
  const drawWaveform = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas || !waveform) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const width = canvas.width
    const height = canvas.height
    ctx.fillStyle = 'hsl(var(--background))'
    ctx.fillRect(0, 0, width, height)

    const mid = height / 2
    ctx.strokeStyle = 'hsl(var(--foreground))'
    ctx.lineWidth = 2
    ctx.beginPath()

    waveform.peaks.forEach((peak, i) => {
      const x = (i / waveform.peaks.length) * width
      const y = mid - peak * mid
      if (i === 0) {
        ctx.moveTo(x, y)
      } else {
        ctx.lineTo(x, y)
      }
    })
    ctx.stroke()
  }, [waveform])

  // Draw after render. The drawn-flag flip and the canvas draw run inside a
  // task callback (not synchronously in the effect body); the flag keeps the
  // once-per-load draw semantics.
  const [drawn, setDrawn] = useState(false)
  useEffect(() => {
    if (!waveform || drawn) return
    const t = setTimeout(() => {
      setDrawn(true)
      drawWaveform()
    }, 0)
    return () => clearTimeout(t)
  }, [waveform, drawn, drawWaveform])

  const reset = useCallback(() => {
    setInfo(null)
    setWaveform(null)
    setFileName('')
    setDrawn(false)
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your WAV file is read locally in this tab. Nothing is uploaded." />

      {!info ? (
        <DropZone
          onFiles={handleFiles}
          title="Drop a WAV file here"
          hint="or click to browse — parsed entirely on this device"
          accept=".wav,audio/wav,audio/x-wav"
          multiple={false}
        />
      ) : (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">{fileName}</p>
              <p className="text-xs text-muted-foreground">{formatBytes(info.fileSize)}</p>
            </div>
            <Button variant="outline" size="sm" className="min-h-11 shrink-0" onClick={reset}>
              New file
            </Button>
          </div>

          <Separator />

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-lg border p-3">
              <p className="text-xs text-muted-foreground">Sample rate</p>
              <p className="mt-1 text-lg font-semibold">{(info.sampleRate / 1000).toFixed(1)} kHz</p>
            </div>
            <div className="rounded-lg border p-3">
              <p className="text-xs text-muted-foreground">Bit depth</p>
              <p className="mt-1 text-lg font-semibold">{info.bitDepth}-bit</p>
            </div>
            <div className="rounded-lg border p-3">
              <p className="text-xs text-muted-foreground">Channels</p>
              <p className="mt-1 text-lg font-semibold">
                {info.channels} {info.channels === 1 ? 'mono' : info.channels === 2 ? 'stereo' : ''}
              </p>
            </div>
            <div className="rounded-lg border p-3">
              <p className="text-xs text-muted-foreground">Duration</p>
              <p className="mt-1 text-lg font-semibold">{formatDuration(info.duration)}</p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {info.isFloat && <Badge variant="secondary">Float PCM</Badge>}
            {info.dataChunks > 1 && <Badge variant="secondary">{info.dataChunks} data chunks</Badge>}
            <Badge variant="secondary">{info.blockAlign} bytes/frame</Badge>
            <Badge variant="secondary">{info.byteRate.toLocaleString()} bytes/s</Badge>
          </div>

          {waveform && (
            <div className="space-y-1">
              <Label>Waveform</Label>
              <canvas
                ref={canvasRef}
                className="h-24 w-full rounded-md border"
                width={640}
                height={96}
                aria-label="Waveform preview of the audio data"
              />
            </div>
          )}
        </div>
      )}
    </div>
  )
}
