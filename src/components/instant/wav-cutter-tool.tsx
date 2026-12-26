'use client'

// WAV Cutter — trim WAV files precisely on a waveform, no re-encode.
// We decode the file with Web Audio API to draw the waveform, then slice the
// original bytes by sample offset and write a fresh 44-byte header. All of
// this happens in this tab; nothing is sent to a server.

import { useCallback, useRef, useState } from 'react'
import { Download, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { DropZone, PrivacyStrip, downloadBlob, safeFilename, formatBytes } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function WavCutterTool() {
  const [file, setFile] = useState<File | null>(null)
  const [audioBuffer, setAudioBuffer] = useState<AudioBuffer | null>(null)
  const [startPct, setStartPct] = useState(0)
  const [endPct, setEndPct] = useState(1)
  const [waveform, setWaveform] = useState<number[] | null>(null)
  const [isDragging, setIsDragging] = useState<'start' | 'end' | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const fileBytesRef = useRef<ArrayBuffer | null>(null)
  const sampleRateRef = useRef(0)
  const byteRateRef = useRef(0)
  const blockAlignRef = useRef(0)
  const bitsPerSampleRef = useRef(0)
  const dataOffsetRef = useRef(0)
  const dataLengthRef = useRef(0)

  const settings = useToolSettings('sow-wav-cutter-settings-v1', {})

  const loadFile = useCallback(async (f: File) => {
    try {
      const buf = await f.arrayBuffer()
      if (buf.byteLength < 44) {
        toast.error('That file is too small to be a WAV.')
        return
      }
      const view = new DataView(buf)
      if (view.getUint32(0, false) !== 0x52494646) {
        toast.error('That file is not a WAV.')
        return
      }
      const format = view.getUint32(8, false)
      if (format !== 0x57415645) {
        toast.error('That is not a RIFF/WAVE file.')
        return
      }
      // Walk chunks to find fmt and data.
      let offset = 12
      let fmtFound = false
      while (offset + 8 <= buf.byteLength) {
        const chunkId = view.getUint32(offset, false)
        const chunkSize = view.getUint32(offset + 4, true)
        if (chunkId === 0x666d7420) {
          if (chunkSize < 16 || offset + 8 + chunkSize > buf.byteLength) {
            toast.error('This WAV has a malformed fmt chunk.')
            return
          }
          const audioFormat = view.getUint16(offset + 8, true)
          if (audioFormat !== 1) {
            toast.error('Only uncompressed PCM WAV is supported.')
            return
          }
          const channels = view.getUint16(offset + 10, true)
          sampleRateRef.current = view.getUint32(offset + 12, true)
          byteRateRef.current = view.getUint32(offset + 16, true)
          blockAlignRef.current = view.getUint16(offset + 20, true)
          bitsPerSampleRef.current = view.getUint16(offset + 22, true)
          if (channels === 0 || sampleRateRef.current === 0 || blockAlignRef.current === 0) {
            toast.error('This WAV has invalid fmt metadata.')
            return
          }
          fmtFound = true
        } else if (chunkId === 0x64617461) {
          if (offset + 8 + chunkSize > buf.byteLength) {
            toast.error('This WAV has a truncated data chunk.')
            return
          }
          dataOffsetRef.current = offset + 8
          dataLengthRef.current = chunkSize
          break
        }
        offset += 8 + chunkSize + (chunkSize % 2)
      }
      if (!fmtFound || dataLengthRef.current === 0) {
        toast.error('Could not find fmt/data chunks in this WAV.')
        return
      }
      fileBytesRef.current = buf
      setFile(f)
      setStartPct(0)
      setEndPct(1)
      // Decode for waveform preview.
      const ctx = new AudioContext()
      const decoded = await ctx.decodeAudioData(buf.slice(0))
      setAudioBuffer(decoded)
      const peaks = computePeaks(decoded)
      setWaveform(peaks)
      toast.success('WAV loaded — drag on the waveform to trim.')
    } catch {
      toast.error('Could not read that file.')
    }
  }, [computePeaks])

  const computePeaks = useCallback((buf: AudioBuffer) => {
    const channel = buf.getChannelData(0)
    const bucketSize = Math.max(1, Math.floor(channel.length / 1200))
    const peaks: number[] = []
    for (let i = 0; i < channel.length; i += bucketSize) {
      let max = 0
      for (let j = i; j < Math.min(i + bucketSize, channel.length); j++) {
        const a = Math.abs(channel[j])
        if (a > max) max = a
      }
      peaks.push(max)
    }
    return peaks
  }, [])

  const drawWaveform = useCallback((peaks: number[]) => {
    const canvas = canvasRef.current
    if (!canvas) return
    const dpr = window.devicePixelRatio || 1
    const w = canvas.clientWidth
    const h = canvas.clientHeight
    canvas.width = w * dpr
    canvas.height = h * dpr
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.scale(dpr, dpr)
    ctx.clearRect(0, 0, w, h)
    ctx.fillStyle = 'hsl(var(--muted))'
    ctx.fillRect(0, 0, w, h)
    const mid = h / 2
    ctx.strokeStyle = 'hsl(var(--foreground))'
    ctx.lineWidth = 1
    ctx.beginPath()
    for (let i = 0; i < peaks.length; i++) {
      const x = (i / peaks.length) * w
      const amp = peaks[i] * mid * 0.9
      ctx.moveTo(x, mid - amp)
      ctx.lineTo(x, mid + amp)
    }
    ctx.stroke()
    // Selection overlay.
    const startX = startPct * w
    const endX = endPct * w
    ctx.fillStyle = 'hsla(142, 71%, 45%, 0.25)'
    ctx.fillRect(startX, 0, endX - startX, h)
    ctx.fillStyle = 'hsl(142, 71%, 45%)'
    ctx.fillRect(startX - 2, 0, 4, h)
    ctx.fillRect(endX - 2, 0, 4, h)
  }, [startPct, endPct])

  const handlePointerMove = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDragging || !canvasRef.current) return
    const rect = canvasRef.current.getBoundingClientRect()
    const pct = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width))
    if (isDragging === 'start') {
      setStartPct((s) => Math.min(pct, endPct - 0.01))
    } else {
      setEndPct((e2) => Math.max(pct, startPct + 0.01))
    }
  }, [isDragging, endPct, startPct])

  const handlePointerUp = useCallback(() => setIsDragging(null), [])

  const trim = useCallback(() => {
    if (!fileBytesRef.current || !file || !audioBuffer) return
    const buf = fileBytesRef.current
    const totalSamples = Math.floor(dataLengthRef.current / blockAlignRef.current)
    if (totalSamples === 0) {
      toast.error('No audio data found in this WAV.')
      return
    }
    const startSample = Math.min(totalSamples - 1, Math.round(startPct * totalSamples))
    const endSample = Math.max(startSample + 1, Math.round(endPct * totalSamples))
    if (endSample > totalSamples) {
      endSample = totalSamples
    }
    if (endSample <= startSample) {
      toast.error('Pick a start before the end.')
      return
    }
    const startByte = dataOffsetRef.current + startSample * blockAlignRef.current
    const newDataLen = (endSample - startSample) * blockAlignRef.current
    const outLen = 44 + newDataLen
    const out = new ArrayBuffer(outLen)
    const outView = new DataView(out)
    // RIFF header.
    outView.setUint32(0, 0x52494646, false)
    outView.setUint32(4, outLen - 8, true)
    outView.setUint32(8, 0x57415645, false)
    // fmt chunk.
    outView.setUint32(12, 0x666d7420, false)
    outView.setUint32(16, 16, true)
    outView.setUint16(20, 1, true)
    outView.setUint16(22, audioBuffer.numberOfChannels, true)
    outView.setUint32(24, sampleRateRef.current, true)
    outView.setUint32(28, byteRateRef.current, true)
    outView.setUint16(32, blockAlignRef.current, true)
    outView.setUint16(34, bitsPerSampleRef.current, true)
    // data chunk.
    outView.setUint32(36, 0x64617461, false)
    outView.setUint32(40, newDataLen, true)
    // Copy bytes.
    new Uint8Array(out, 44).set(new Uint8Array(buf, startByte, newDataLen))
    const blob = new Blob([out], { type: 'audio/wav' })
    const baseName = file.name.replace(/\.wav$/i, '') || 'audio'
    downloadBlob(blob, safeFilename(`${baseName}-trimmed.wav`))
    toast.success('Trimmed WAV downloaded.')
  }, [file, audioBuffer, startPct, endPct])

  const clear = useCallback(() => {
    setFile(null)
    setAudioBuffer(null)
    setWaveform(null)
    setStartPct(0)
    setEndPct(1)
    fileBytesRef.current = null
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your WAV never leaves this device." />
      {!file ? (
        <DropZone onFile={loadFile} accept=".wav,audio/wav" label="Drop a WAV here or click to browse" />
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-medium">{file.name}</span>
            <span className="text-sm text-muted-foreground">{formatBytes(file.size)}</span>
            <Button variant="outline" size="sm" className="min-h-11 ml-auto" onClick={clear}>
              <Trash2 className="mr-2 h-4 w-4" /> Clear
            </Button>
          </div>
          <div className="space-y-2">
            <Label>Drag on the waveform to choose start and end</Label>
            <canvas
              ref={canvasRef}
              role="slider"
              aria-label="Waveform trim selection"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round((endPct - startPct) * 100)}
              className="h-40 w-full cursor-ew-resize touch-none rounded-md border"
              onPointerDown={(e) => {
                const rect = e.currentTarget.getBoundingClientRect()
                const pct = (e.clientX - rect.left) / rect.width
                const nearStart = Math.abs(pct - startPct) < Math.abs(pct - endPct)
                setIsDragging(nearStart ? 'start' : 'end')
                e.currentTarget.setPointerCapture(e.pointerId)
              }}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
            />
            {waveform && drawWaveform(waveform)}
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>Start: {(startPct * audioBuffer!.duration).toFixed(2)}s</span>
              <span>End: {(endPct * audioBuffer!.duration).toFixed(2)}s</span>
              <span>Length: {((endPct - startPct) * audioBuffer!.duration).toFixed(2)}s</span>
            </div>
          </div>
          <Button onClick={trim} className="min-h-11 w-full sm:w-auto">
            <Download className="mr-2 h-4 w-4" /> Trim & Download
          </Button>
        </>
      )}
    </div>
  )
}
