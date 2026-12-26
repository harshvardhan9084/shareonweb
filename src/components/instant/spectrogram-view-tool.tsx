'use client'

// Spectrogram View — live frequency visualization from mic or audio file.
// Uses Web Audio API + Canvas entirely in the browser; nothing is sent anywhere.

import { useCallback, useEffect, useRef, useState } from 'react'
import { AudioLines, Download, Pause, Play, Trash2, Upload } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { PrivacyStrip, DropZone, downloadBlob, formatBytes } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function SpectrogramViewTool() {
  const [settings, setSettings] = useToolSettings('spectrogram-view', { fftSize: 2048 })
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const audioCtxRef = useRef<AudioContext | null>(null)
  const analyserRef = useRef<AnalyserNode | null>(null)
  const sourceRef = useRef<AudioBufferSourceNode | MediaStreamAudioSourceNode | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const rafRef = useRef<number>(0)
  const dataRef = useRef<Uint8Array>(new Uint8Array(0))
  const [running, setRunning] = useState(false)
  const [paused, setPaused] = useState(false)
  const [fileName, setFileName] = useState('')
  const [fileSize, setFileSize] = useState('')
  const [micActive, setMicActive] = useState(false)

  const draw = useCallback(() => {
    const canvas = canvasRef.current
    const analyser = analyserRef.current
    if (!canvas || !analyser) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const w = canvas.width
    const h = canvas.height
    // Shift existing image left by one column
    ctx.drawImage(canvas, 1, 0, w - 1, h, 0, 0, w - 1, h)
    ctx.fillStyle = 'rgba(0,0,0,0)'
    ctx.clearRect(w - 1, 0, 1, h)
    analyser.getByteFrequencyData(dataRef.current)
    const bins = analyser.frequencyBinCount
    const step = Math.max(1, Math.floor(bins / h))
    for (let y = 0; y < h; y++) {
      const bin = Math.min(bins - 1, y * step)
      const v = dataRef.current[bin] / 255
      const r = Math.floor(0 + v * 255)
      const g = Math.floor(0 + v * 120)
      const b = Math.floor(80 + v * 175)
      ctx.fillStyle = `rgb(${r},${g},${b})`
      ctx.fillRect(w - 1, h - 1 - y, 1, 1)
    }
    rafRef.current = requestAnimationFrame(draw)
  }, [])

  const startStream = useCallback(async () => {
    if (audioCtxRef.current) {
      await audioCtxRef.current.close()
    }
    const ctx = new AudioContext()
    audioCtxRef.current = ctx
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      streamRef.current = stream
      const source = ctx.createMediaStreamSource(stream)
      const analyser = ctx.createAnalyser()
      analyser.fftSize = settings.fftSize
      analyser.smoothingTimeConstant = 0.8
      source.connect(analyser)
      analyserRef.current = analyser
      dataRef.current = new Uint8Array(analyser.frequencyBinCount)
      setMicActive(true)
      setRunning(true)
      setPaused(false)
      if (ctx.state === 'suspended') await ctx.resume()
      draw()
    } catch {
      toast.error('Could not access microphone. Check permissions or upload a file instead.')
      await ctx.close()
      audioCtxRef.current = null
    }
  }, [settings.fftSize, draw])

  const stopAll = useCallback(() => {
    cancelAnimationFrame(rafRef.current)
    streamRef.current?.getTracks().forEach((t) => t.stop())
    sourceRef.current?.disconnect()
    analyserRef.current?.disconnect()
    audioCtxRef.current?.close()
    audioCtxRef.current = null
    analyserRef.current = null
    streamRef.current = null
    sourceRef.current = null
    setRunning(false)
    setPaused(false)
    setMicActive(false)
  }, [])

  useEffect(() => {
    const canvas = canvasRef.current
    if (canvas) {
      canvas.width = 800
      canvas.height = 300
      const ctx = canvas.getContext('2d')
      if (ctx) {
        ctx.fillStyle = '#0a0a0a'
        ctx.fillRect(0, 0, canvas.width, canvas.height)
      }
    }
    return () => stopAll()
  }, [stopAll])

  const loadFile = useCallback(async (file: File) => {
    stopAll()
    const ctx = new AudioContext()
    audioCtxRef.current = ctx
    try {
      const buf = await file.arrayBuffer()
      const audioBuf = await ctx.decodeAudioData(buf)
      const source = ctx.createBufferSource()
      source.buffer = audioBuf
      const analyser = ctx.createAnalyser()
      analyser.fftSize = settings.fftSize
      analyser.smoothingTimeConstant = 0.8
      source.connect(analyser)
      analyser.connect(ctx.destination)
      analyserRef.current = analyser
      sourceRef.current = source
      dataRef.current = new Uint8Array(analyser.frequencyBinCount)
      source.start()
      setFileName(file.name)
      setFileSize(formatBytes(file.size))
      setRunning(true)
      setPaused(false)
      if (ctx.state === 'suspended') await ctx.resume()
      draw()
    } catch {
      toast.error('Could not decode this audio file. Try WAV, MP3, or OGG.')
      await ctx.close()
      audioCtxRef.current = null
      setRunning(false)
    }
  }, [settings.fftSize, stopAll, draw])

  const togglePause = useCallback(() => {
    if (paused) {
      setPaused(false)
      draw()
    } else {
      cancelAnimationFrame(rafRef.current)
      setPaused(true)
    }
  }, [paused, draw])

  const clearCanvas = useCallback(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (canvas && ctx) {
      ctx.fillStyle = '#0a0a0a'
      ctx.fillRect(0, 0, canvas.width, canvas.height)
    }
  }, [])

  const downloadPng = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    canvas.toBlob((blob) => {
      if (!blob) {
        toast.error('Could not create image.')
        return
      }
      downloadBlob(blob, safeFilename('spectrogram.png'))
    }, 'image/png')
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Audio never leaves your device." />
      <div className="flex flex-wrap gap-2">
        <Button onClick={startStream} disabled={running} className="min-h-11">
          <AudioLines className="mr-2 h-4 w-4" /> Mic
        </Button>
        <DropZone onFile={loadFile} accept="audio/*" disabled={running}>
          <Upload className="mr-2 h-4 w-4" /> Upload Audio
        </DropZone>
        <Button onClick={togglePause} disabled={!running} variant="outline" className="min-h-11">
          {paused ? <Play className="mr-2 h-4 w-4" /> : <Pause className="mr-2 h-4 w-4" />}
          {paused ? 'Resume' : 'Pause'}
        </Button>
        <Button onClick={clearCanvas} disabled={!running && !paused} variant="outline" className="min-h-11">
          <Trash2 className="mr-2 h-4 w-4" /> Clear
        </Button>
        <Button onClick={downloadPng} disabled={!running && !paused} variant="outline" className="min-h-11">
          <Download className="mr-2 h-4 w-4" /> PNG
        </Button>
      </div>
      <div className="rounded-lg border border-border bg-background p-2">
        <canvas ref={canvasRef} className="h-48 w-full rounded-md sm:h-64" aria-label="Spectrogram canvas" />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground">
        <span>
          {micActive ? 'Live microphone input' : fileName ? `${fileName} (${fileSize})` : 'No audio source yet'}
        </span>
        <span>Frequency axis: 0 – {Math.floor((settings.fftSize / 2) * (audioCtxRef.current?.sampleRate ?? 44100) / settings.fftSize)} Hz</span>
      </div>
    </div>
  )
}