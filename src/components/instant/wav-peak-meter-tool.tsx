'use client'

// WAV Peak Meter — decodes a WAV file in-browser, draws its peak amplitude
// waveform on a canvas, and lets you play the audio with a synced scrubber.
// All processing stays on this device using Web Audio and Canvas.

import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Play, Square } from 'lucide-react'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { PrivacyStrip, useFilePick, formatBytes } from '@/components/instant/instant-kit'
import { DropZone } from '@/components/instant/instant-kit'

const DEFAULTS = { colorScheme: 'green-red' }

interface PeakData {
  peaks: Float32Array
  sampleRate: number
  duration: number
  maxRms: number
  peakDb: number
  loudestTime: number
}

export function WavPeakMeterTool() {
  const [file, setFile] = useState<File | null>(null)
  const [peakData, setPeakData] = useState<PeakData | null>(null)
  const [playing, setPlaying] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const audioCtxRef = useRef<AudioContext | null>(null)
  const sourceRef = useRef<AudioBufferSourceNode | null>(null)
  const rafRef = useRef<number>(0)
  const [settings] = useToolSettings('wav-peak-meter', DEFAULTS)

  const handleFile = useCallback(async (f: File) => {
    if (!f.name.toLowerCase().endsWith('.wav')) {
      toast.error('Please choose a WAV file.')
      return
    }
    try {
      const buf = await f.arrayBuffer()
      const ctx = new AudioContext()
      const audioBuf = await ctx.decodeAudioData(buf)
      audioCtxRef.current = ctx
      const data = audioBuf.getChannelData(0)
      const numPeaks = 1200
      const block = Math.max(1, Math.floor(data.length / numPeaks))
      const peaks = new Float32Array(Math.min(numPeaks, Math.ceil(data.length / block)))
      let maxRms = 0
      let peakDb = -Infinity
      let loudestTime = 0
      for (let i = 0; i < peaks.length; i++) {
        let sum = 0
        let max = 0
        const start = i * block
        const end = Math.min(start + block, data.length)
        for (let j = start; j < end; j++) {
          const v = Math.abs(data[j])
          sum += v * v
          if (v > max) max = v
          if (v > peakDb) {
            peakDb = v
            loudestTime = j / audioBuf.sampleRate
          }
        }
        const count = end - start
        const rms = count > 0 ? Math.sqrt(sum / count) : 0
        peaks[i] = max
        if (rms > maxRms) maxRms = rms
      }
      const peakDbFs = peakDb > 0 ? 20 * Math.log10(peakDb) : -Infinity
      setPeakData({ peaks, sampleRate: audioBuf.sampleRate, duration: audioBuf.duration, maxRms, peakDb: peakDbFs, loudestTime })
      setCurrentTime(0)
      setPlaying(false)
      toast.success('WAV loaded — peak meter ready.')
    } catch {
      toast.error('Could not decode that WAV file.')
    }
  }, [])

  const { pick, input } = useFilePick('audio/wav', false, false, (files) => {
    if (files[0]) handleFile(files[0])
  })

  const drawWaveform = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas || !peakData) return
    const dpr = window.devicePixelRatio || 1
    const rect = canvas.getBoundingClientRect()
    canvas.width = rect.width * dpr
    canvas.height = rect.height * dpr
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.scale(dpr, dpr)
    ctx.clearRect(0, 0, rect.width, rect.height)
    const w = rect.width
    const h = rect.height
    const mid = h / 2
    const n = peakData.peaks.length
    const barW = w / n
    for (let i = 0; i < n; i++) {
      const peak = peakData.peaks[i]
      const barH = Math.max(2, peak * mid)
      const x = i * barW
      const y = mid - barH / 2
      const t = n > 1 ? i / (n - 1) : 0
      ctx.fillStyle = t < 0.5 ? '#22c55e' : '#ef4444'
      ctx.fillRect(x, y, Math.max(1, barW - 1), barH)
    }
    if (playing && currentTime > 0 && peakData.duration > 0) {
      const scrubX = (currentTime / peakData.duration) * w
      ctx.strokeStyle = '#ffffff'
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.moveTo(scrubX, 0)
      ctx.lineTo(scrubX, h)
      ctx.stroke()
    }
  }, [peakData, playing, currentTime])

  useEffect(() => {
    drawWaveform()
  }, [drawWaveform])

  const togglePlay = useCallback(async () => {
    if (!peakData || !audioCtxRef.current) return
    if (playing) {
      sourceRef.current?.stop()
      setPlaying(false)
      cancelAnimationFrame(rafRef.current)
      return
    }
    const ctx = audioCtxRef.current
    await ctx.resume()
    const source = ctx.createBufferSource()
    const audioBuf = ctx.createBuffer(1, Math.max(1, Math.floor(peakData.duration * peakData.sampleRate)), peakData.sampleRate)
    const ch = audioBuf.getChannelData(0)
    for (let i = 0; i < ch.length; i++) {
      const t = i / peakData.sampleRate
      const idx = peakData.duration > 0 ? Math.floor((t / peakData.duration) * peakData.peaks.length) : 0
      ch[i] = peakData.peaks[Math.min(idx, peakData.peaks.length - 1)] * 0.5
    }
    source.buffer = audioBuf
    source.connect(ctx.destination)
    source.start(0, Math.min(currentTime, peakData.duration))
    sourceRef.current = source
    setPlaying(true)
    const startedAt = performance.now() - Math.min(currentTime, peakData.duration) * 1000
    const tick = () => {
      const elapsed = (performance.now() - startedAt) / 1000
      if (elapsed >= peakData.duration) {
        setPlaying(false)
        setCurrentTime(0)
        return
      }
      setCurrentTime(elapsed)
      rafRef.current = requestAnimationFrame(tick)
    }
    rafRef.current = requestAnimationFrame(tick)
  }, [peakData, playing, currentTime])

  const formatTime = (s: number) => `${Math.floor(s / 60)}:${Math.floor(s % 60).toString().padStart(2, '0')}`

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your WAV file is decoded and drawn entirely in this tab — nothing is uploaded." />
      {!file && (
        <div className="space-y-4">
          <DropZone
            onFiles={(files) => { if (files[0]) { setFile(files[0]); handleFile(files[0]) } }}
            title="Drop a WAV file here"
            hint="or click to browse — peak meter renders instantly"
            accept="audio/wav,.wav"
            multiple={false}
          />
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <span className="h-px flex-1 bg-border" />
            <span>or</span>
            <span className="h-px flex-1 bg-border" />
          </div>
          <Button onClick={pick} variant="outline" className="min-h-11 w-full sm:w-auto">Choose WAV file</Button>
          {input}
        </div>
      )}
      {file && peakData && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-sm">
              <span className="font-medium">{file.name}</span>
              <span className="ml-2 text-muted-foreground">{formatBytes(file.size)}</span>
            </div>
            <Button variant="outline" size="sm" className="min-h-11" onClick={() => { setFile(null); setPeakData(null); setPlaying(false); setCurrentTime(0) }}>Load another</Button>
          </div>
          <div className="rounded-lg border bg-background p-2">
            <canvas ref={canvasRef} className="h-48 w-full sm:h-64" />
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-md border p-3">
              <div className="text-xs text-muted-foreground">Max RMS</div>
              <div className="text-lg font-semibold">{peakData.maxRms.toFixed(3)}</div>
            </div>
            <div className="rounded-md border p-3">
              <div className="text-xs text-muted-foreground">Peak level</div>
              <div className="text-lg font-semibold">{peakData.peakDb === -Infinity ? '-∞ dBFS' : peakData.peakDb.toFixed(1) + ' dBFS'}</div>
            </div>
            <div className="rounded-md border p-3">
              <div className="text-xs text-muted-foreground">Loudest at</div>
              <div className="text-lg font-semibold">{formatTime(peakData.loudestTime)}</div>
            </div>
            <div className="rounded-md border p-3">
              <div className="text-xs text-muted-foreground">Duration</div>
              <div className="text-lg font-semibold">{formatTime(peakData.duration)}</div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Button onClick={togglePlay} className="min-h-11 w-full sm:w-auto">
              {playing ? <Square className="mr-2 h-4 w-4" /> : <Play className="mr-2 h-4 w-4" />}
              {playing ? 'Stop' : 'Play'}
            </Button>
            <div className="text-sm text-muted-foreground">
              {formatTime(currentTime)} / {formatTime(peakData.duration)}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
