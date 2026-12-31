'use client'

// Stereo Field Analyzer — visualizes stereo audio with a live oscilloscope
// and a mid/side correlation meter. Everything runs on-device via the
// Web Audio API and Canvas; no audio ever leaves the browser.

import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { PrivacyStrip, useFilePick } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { zoom: 1, muteSide: false, muteMid: false }

export function StereoFieldAnalyzerTool() {
  const [settings, set] = useToolSettings('stereo-field-analyzer', DEFAULTS)
  const [isPlaying, setIsPlaying] = useState(false)
  const [isMono, setIsMono] = useState(false)
  const [hasAudio, setHasAudio] = useState(false)
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const ctxRef = useRef<AudioContext | null>(null)
  const analyserRef = useRef<AnalyserNode | null>(null)
  const sourceRef = useRef<MediaElementAudioSourceNode | null>(null)
  const splitterRef = useRef<ChannelSplitterNode | null>(null)
  const sideGainRef = useRef<GainNode | null>(null)
  const midGainRef = useRef<GainNode | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const rafRef = useRef<number>(0)
  const timeDataRef = useRef<Float32Array<ArrayBuffer> | null>(null)

  const { pick, input } = useFilePick('audio/*', false, false, (files) => {
    const file = files[0]
    if (!file) return
    const url = URL.createObjectURL(file)
    if (audioRef.current) {
      audioRef.current.src = url
      audioRef.current.load()
      setHasAudio(true)
      setIsMono(false)
      setIsPlaying(false)
    }
  })

  useEffect(() => {
    const audio = new Audio()
    audio.crossOrigin = 'anonymous'
    audioRef.current = audio
    const ctx = new AudioContext()
    ctxRef.current = ctx
    const analyser = ctx.createAnalyser()
    analyser.fftSize = 2048
    analyserRef.current = analyser
    const splitter = ctx.createChannelSplitter(2)
    splitterRef.current = splitter
    const midGain = ctx.createGain()
    const sideGain = ctx.createGain()
    midGainRef.current = midGain
    sideGainRef.current = sideGain
    const merger = ctx.createChannelMerger(2)
    splitter.connect(midGain, 0)
    splitter.connect(midGain, 1)
    splitter.connect(sideGain, 0)
    splitter.connect(sideGain, 1)
    midGain.connect(merger, 0, 0)
    midGain.connect(merger, 0, 1)
    sideGain.connect(merger, 0, 0)
    sideGain.connect(merger, 0, 1)
    merger.connect(analyser)
    analyser.connect(ctx.destination)
    timeDataRef.current = new Float32Array(analyser.fftSize)
    return () => {
      cancelAnimationFrame(rafRef.current)
      ctx.close()
      audio.pause()
      URL.revokeObjectURL(audio.src)
    }
  }, [])

  useEffect(() => {
    if (!audioRef.current || !ctxRef.current || !sourceRef.current) return
    const ctx = ctxRef.current
    if (ctx.state === 'suspended') ctx.resume()
    const source = sourceRef.current
    const splitter = splitterRef.current!
    const midGain = midGainRef.current!
    const sideGain = sideGainRef.current!
    source.disconnect()
    source.connect(splitter)
    midGain.gain.value = settings.muteMid ? 0 : 1
    sideGain.gain.value = settings.muteSide ? 0 : 1
  }, [settings.muteMid, settings.muteSide])

  useEffect(() => {
    const audio = audioRef.current
    if (!audio) return
    const onPlay = () => setIsPlaying(true)
    const onPause = () => setIsPlaying(false)
    const onEnded = () => setIsPlaying(false)
    const onLoaded = () => {
      setHasAudio(true)
      if (!ctxRef.current || !sourceRef.current) {
        const ctx = ctxRef.current!
        const source = ctx.createMediaElementSource(audio)
        sourceRef.current = source
        source.connect(splitterRef.current!)
      }
    }
    audio.addEventListener('play', onPlay)
    audio.addEventListener('pause', onPause)
    audio.addEventListener('ended', onEnded)
    audio.addEventListener('loadedmetadata', onLoaded)
    return () => {
      audio.removeEventListener('play', onPlay)
      audio.removeEventListener('pause', onPause)
      audio.removeEventListener('ended', onEnded)
      audio.removeEventListener('loadedmetadata', onLoaded)
    }
  }, [])

  const draw = useCallback(() => {
    const frame = () => {
      const canvas = canvasRef.current
      const analyser = analyserRef.current
      if (!canvas || !analyser) return
      const ctx = canvas.getContext('2d')
      if (!ctx) return
      const w = canvas.width
      const h = canvas.height
      ctx.clearRect(0, 0, w, h)
      const timeData = timeDataRef.current!
      analyser.getFloatTimeDomainData(timeData)
      const mid = new Float32Array(timeData.length)
      const side = new Float32Array(timeData.length)
      let corr = 0
      let sumL = 0
      let sumR = 0
      let sumLR = 0
      const zoom = settings.zoom
      const slice = Math.floor(timeData.length / zoom)
      const offset = Math.floor((timeData.length - slice) / 2)
      for (let i = 0; i < slice; i++) {
        const idx = offset + i
        const l = timeData[idx]
        const r = timeData[idx + 1] ?? 0
        mid[i] = (l + r) / 2
        side[i] = (l - r) / 2
        sumL += l * l
        sumR += r * r
        sumLR += l * r
      }
      const denom = Math.sqrt(sumL * sumR)
      corr = denom > 0 ? Math.max(-1, Math.min(1, sumLR / denom)) : 1
      if (isMono) corr = 1
      ctx.fillStyle = '#1a1a1a'
      ctx.fillRect(0, 0, w, h)
      ctx.strokeStyle = '#3f3f46'
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.moveTo(0, h / 2)
      ctx.lineTo(w, h / 2)
      ctx.moveTo(0, h / 4)
      ctx.lineTo(w, h / 4)
      ctx.moveTo(0, (3 * h) / 4)
      ctx.lineTo(w, (3 * h) / 4)
      ctx.stroke()
      ctx.strokeStyle = '#4ade80'
      ctx.lineWidth = 1.5
      ctx.beginPath()
      for (let i = 0; i < slice; i++) {
        const x = (i / slice) * w
        const y = h / 2 - mid[i] * (h / 2) * 0.8
        if (i === 0) ctx.moveTo(x, y)
        else ctx.lineTo(x, y)
      }
      ctx.stroke()
      ctx.strokeStyle = '#f472b6'
      ctx.beginPath()
      for (let i = 0; i < slice; i++) {
        const x = (i / slice) * w
        const y = h / 2 - side[i] * (h / 2) * 0.8
        if (i === 0) ctx.moveTo(x, y)
        else ctx.lineTo(x, y)
      }
      ctx.stroke()
      ctx.fillStyle = '#fff'
      ctx.font = '12px monospace'
      const corrText = `Correlation: ${corr.toFixed(3)}`
      ctx.fillText(corrText, 8, 16)
      const barW = 8
      const barH = (h - 24) * Math.min(Math.abs(corr), 1)
      const barX = w - barW - 8
      const barY = h - 12 - barH
      ctx.fillStyle = corr >= 0 ? '#4ade80' : '#f87171'
      ctx.fillRect(barX, barY, barW, barH)
      ctx.strokeStyle = '#71717a'
      ctx.strokeRect(barX, h - 12 - (h - 24), barW, h - 24)
      rafRef.current = requestAnimationFrame(frame)
    }
    frame()
  }, [settings.zoom, isMono])

  useEffect(() => {
    if (hasAudio) draw()
    return () => cancelAnimationFrame(rafRef.current)
  }, [hasAudio, draw])

  const togglePlay = useCallback(() => {
    const audio = audioRef.current
    if (!audio || !audio.src) {
      toast.error('Load an audio file first.')
      return
    }
    if (audio.paused) {
      audio.play().catch(() => toast.error('Could not play this file.'))
    } else {
      audio.pause()
    }
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your audio is decoded and analyzed entirely in this browser tab — nothing is uploaded." />
      {input}
      <div className="flex flex-wrap gap-2">
        <Button onClick={pick} className="min-h-11">Load Audio</Button>
        <Button onClick={togglePlay} variant="outline" className="min-h-11" disabled={!hasAudio}>
          {isPlaying ? 'Pause' : 'Play'}
        </Button>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="zoom-select">Zoom</Label>
          <Select value={String(settings.zoom)} onValueChange={(v) => set({ zoom: Number(v) })}>
            <SelectTrigger id="zoom-select" className="min-h-11 w-full">
              <SelectValue placeholder="Zoom level" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="1">1x</SelectItem>
              <SelectItem value="2">2x</SelectItem>
              <SelectItem value="4">4x</SelectItem>
              <SelectItem value="8">8x</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-4">
            <Label htmlFor="mute-side">Mute Side</Label>
            <Switch id="mute-side" checked={settings.muteSide} onCheckedChange={(v) => set({ muteSide: v })} />
          </div>
          <div className="flex items-center justify-between gap-4">
            <Label htmlFor="mute-mid">Mute Mid</Label>
            <Switch id="mute-mid" checked={settings.muteMid} onCheckedChange={(v) => set({ muteMid: v })} />
          </div>
        </div>
      </div>
      <div className="rounded-lg border border-border bg-background p-2">
        <canvas ref={canvasRef} width={700} height={200} className="w-full rounded" aria-label="Oscilloscope and correlation meter" />
      </div>
      {isMono && (
        <p className="text-sm text-muted-foreground">Mono file detected — correlation is constant at 1.0 and side is silent.</p>
      )}
      <p className="text-xs text-muted-foreground">Green = mid, pink = side. Correlation bar on the right.</p>
    </div>
  )
}