'use client'

// Spectrogram View — visualize audio frequencies as a live, scrolling heatmap.
// Uses Web Audio API + Canvas; everything stays on this device.

import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { Label } from '@/components/ui/label'
import { PrivacyStrip, formatBytes } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = { fftSize: 2048, color: 'viridis' }

export function SpectrogramViewTool() {
  const [settings, set] = useToolSettings('spectrogram-view', DEFAULTS)
  const [source, setSource] = useState<'mic' | 'file'>('mic')
  const [fileInfo, setFileInfo] = useState<{ name: string; size: number } | null>(null)
  const [running, setRunning] = useState(false)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const audioCtxRef = useRef<AudioContext | null>(null)
  const analyserRef = useRef<AnalyserNode | null>(null)
  const sourceRef = useRef<AudioBufferSourceNode | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const rafRef = useRef<number>(0)
  const dataRef = useRef<Uint8Array<ArrayBuffer>>(new Uint8Array(0))
  const colRef = useRef(0)

  const draw = useCallback(() => {
    const frame = () => {
      const canvas = canvasRef.current
      const analyser = analyserRef.current
      if (!canvas || !analyser) return
      const ctx = canvas.getContext('2d')
      if (!ctx) return
      const w = canvas.width
      const h = canvas.height
      const binCount = analyser.frequencyBinCount
      const data = dataRef.current
      if (data.length !== binCount) {
        dataRef.current = new Uint8Array(binCount)
      }
      analyser.getByteFrequencyData(dataRef.current)
      const barW = 2
      const step = Math.max(1, Math.floor(binCount / (w / barW)))
      colRef.current = (colRef.current + barW) % w
      const x = colRef.current
      for (let i = 0; i < binCount; i += step) {
        const v = dataRef.current[i] / 255
        const y = h - Math.round(v * h)
        const hue = settings.color === 'viridis' ? (1 - v) * 120 : settings.color === 'inferno' ? (1 - v) * 40 : v * 240
        const sat = settings.color === 'grayscale' ? 0 : 100
        ctx.fillStyle = `hsl(${hue}, ${sat}%, ${Math.round(v * 60 + 10)}%)`
        ctx.fillRect(x, y, barW, h - y)
      }
      rafRef.current = requestAnimationFrame(frame)
    }
    frame()
  }, [settings.color])

  const stop = useCallback(() => {
    cancelAnimationFrame(rafRef.current)
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop())
      streamRef.current = null
    }
    if (sourceRef.current) {
      sourceRef.current.stop()
      sourceRef.current.disconnect()
      sourceRef.current = null
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close()
      audioCtxRef.current = null
    }
    analyserRef.current = null
    setRunning(false)
  }, [])

  const startMic = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const ctx = new AudioContext()
      const analyser = ctx.createAnalyser()
      analyser.fftSize = settings.fftSize
      const src = ctx.createMediaStreamSource(stream)
      src.connect(analyser)
      audioCtxRef.current = ctx
      analyserRef.current = analyser
      streamRef.current = stream
      const canvas = canvasRef.current
      if (canvas) {
        canvas.width = canvas.clientWidth * window.devicePixelRatio
        canvas.height = canvas.clientHeight * window.devicePixelRatio
        canvas.getContext('2d')?.fillRect(0, 0, canvas.width, canvas.height)
      }
      setRunning(true)
      draw()
    } catch {
      toast.error('Microphone access denied.')
    }
  }, [settings.fftSize, draw])

  const startFile = useCallback(async (file: File) => {
    try {
      const arrayBuf = await file.arrayBuffer()
      const ctx = new AudioContext()
      const audioBuf = await ctx.decodeAudioData(arrayBuf)
      const analyser = ctx.createAnalyser()
      analyser.fftSize = settings.fftSize
      const src = ctx.createBufferSource()
      src.buffer = audioBuf
      src.connect(analyser)
      analyser.connect(ctx.destination)
      src.start()
      audioCtxRef.current = ctx
      analyserRef.current = analyser
      sourceRef.current = src
      setFileInfo({ name: file.name, size: file.size })
      const canvas = canvasRef.current
      if (canvas) {
        canvas.width = canvas.clientWidth * window.devicePixelRatio
        canvas.height = canvas.clientHeight * window.devicePixelRatio
        canvas.getContext('2d')?.fillRect(0, 0, canvas.width, canvas.height)
      }
      setRunning(true)
      draw()
    } catch {
      toast.error('Could not decode audio file.')
    }
  }, [settings.fftSize, draw])

  useEffect(() => () => stop(), [stop])

  const downloadFrame = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    canvas.toBlob((blob) => {
      if (blob) downloadBlob(blob, 'spectrogram.png')
    }, 'image/png')
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Audio is processed in this tab with the Web Audio API. Nothing is uploaded." />
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="space-y-2">
          <Label htmlFor="source-select">Source</Label>
          <Select value={source} onValueChange={(v) => setSource(v as 'mic' | 'file')}>
            <SelectTrigger id="source-select" className="min-h-11 w-full sm:w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="mic">Microphone</SelectItem>
              <SelectItem value="file">Audio file</SelectItem>
            </SelectContent>
          </Select>
        </div>
        {source === 'mic' ? (
          <Button className="min-h-11" onClick={running ? stop : startMic}>
            {running ? 'Stop' : 'Start mic'}
          </Button>
        ) : (
          <div className="flex items-center gap-2">
            <Button className="min-h-11" onClick={() => document.getElementById('file-input')?.click()}>
              Choose file
            </Button>
            <input
              id="file-input"
              type="file"
              accept="audio/*"
              className="hidden"
              aria-label="Choose audio file"
              onChange={(e) => {
                const f = e.target.files?.[0]
                if (f) {
                  stop()
                  startFile(f)
                }
              }}
            />
            {fileInfo && <span className="text-sm text-muted-foreground">{fileInfo.name} · {formatBytes(fileInfo.size)}</span>}
          </div>
        )}
        <div className="space-y-2">
          <Label htmlFor="fft-select">FFT size</Label>
          <Select value={String(settings.fftSize)} onValueChange={(v) => set({ fftSize: Number(v) })}>
            <SelectTrigger id="fft-select" className="min-h-11 w-full sm:w-36">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="1024">1024</SelectItem>
              <SelectItem value="2048">2048</SelectItem>
              <SelectItem value="4096">4096</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="color-select">Color</Label>
          <Select value={settings.color} onValueChange={(v) => set({ color: v })}>
            <SelectTrigger id="color-select" className="min-h-11 w-full sm:w-36">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="viridis">Viridis</SelectItem>
              <SelectItem value="inferno">Inferno</SelectItem>
              <SelectItem value="grayscale">Grayscale</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <Button variant="outline" className="min-h-11" onClick={downloadFrame} disabled={!running}>
          Download PNG
        </Button>
      </div>
      <canvas
        ref={canvasRef}
        className="h-64 w-full rounded-md border bg-background sm:h-80"
        aria-label="Spectrogram display"
      />
    </div>
  )
}