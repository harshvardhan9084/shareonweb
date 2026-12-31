'use client'

// Waveform Viewer — draws the waveform of an audio file on a canvas,
// lets the user zoom in with a slider, and offers PNG download.
// All processing uses the Web Audio API and Canvas on this device.

import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { DropZone, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { safeFilename } from '@/lib/download'

const DEFAULTS = { zoom: 1 }

export function WaveformViewTool() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const audioRef = useRef<AudioBuffer | null>(null)
  const [hasAudio, setHasAudio] = useState(false)
  const [fileName, setFileName] = useState('')
  const [zoom, setZoom] = useState(1)
  const [audioUrl, setAudioUrl] = useState('')
  const [playing, setPlaying] = useState(false)
  const audioElRef = useRef<HTMLAudioElement | null>(null)
  const [settings, set] = useToolSettings('waveform-view', DEFAULTS)

  const drawWaveform = useCallback((buffer: AudioBuffer, zoomLevel: number) => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const dpr = window.devicePixelRatio || 1
    const w = canvas.clientWidth
    const h = canvas.clientHeight
    canvas.width = w * dpr
    canvas.height = h * dpr
    ctx.scale(dpr, dpr)
    ctx.fillStyle = 'hsl(var(--background))'
    ctx.fillRect(0, 0, w, h)
    const data = buffer.getChannelData(0)
    const totalSamples = data.length
    const visibleSamples = Math.floor(totalSamples / zoomLevel)
    const startSample = Math.max(0, Math.floor((totalSamples - visibleSamples) / 2))
    const endSample = Math.min(totalSamples, startSample + visibleSamples)
    const step = Math.max(1, Math.floor((endSample - startSample) / w))
    const mid = h / 2
    ctx.strokeStyle = 'hsl(var(--primary))'
    ctx.lineWidth = 1
    ctx.beginPath()
    for (let x = 0; x < w; x++) {
      const idx = startSample + x * step
      let max = 0
      let min = 0
      for (let i = 0; i < step; i++) {
        if (idx + i >= endSample) break
        const v = data[idx + i]
        if (v > max) max = v
        if (v < min) min = v
      }
      const y1 = mid - max * mid * 0.9
      const y2 = mid - min * mid * 0.9
      ctx.moveTo(x, y1)
      ctx.lineTo(x, y2)
    }
    ctx.stroke()
  }, [])

  const handleFiles = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) {
      toast.error('No file selected.')
      return
    }
    const url = URL.createObjectURL(file)
    setAudioUrl(url)
    setFileName(file.name)
    const audioEl = new Audio()
    audioEl.src = url
    audioElRef.current = audioEl
    const ctx = new AudioContext()
    const reader = new FileReader()
    reader.onload = async () => {
      try {
        const buffer = await ctx.decodeAudioData(reader.result as ArrayBuffer)
        audioRef.current = buffer
        setHasAudio(true)
        setZoom(settings.zoom)
        drawWaveform(buffer, settings.zoom)
        toast.success('Waveform ready.')
      } catch {
        toast.error('Could not decode audio file.')
      }
    }
    reader.readAsArrayBuffer(file)
  }, [drawWaveform, settings.zoom])

  const handleZoom = useCallback((value: number[]) => {
    const z = value[0]
    setZoom(z)
    set({ zoom: z })
    if (audioRef.current) drawWaveform(audioRef.current, z)
  }, [drawWaveform, set])

  const downloadPng = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const url = canvas.toDataURL('image/png')
    const a = document.createElement('a')
    a.href = url
    a.download = safeFilename(fileName.replace(/\.[^.]+$/, '') + '-waveform', 'waveform') + '.png'
    a.click()
  }, [fileName])

  const togglePlay = useCallback(() => {
    const audioEl = audioElRef.current
    if (!audioEl) return
    if (playing) {
      audioEl.pause()
      setPlaying(false)
    } else {
      audioEl.play()
      setPlaying(true)
    }
  }, [playing])

  useEffect(() => {
    const audioEl = audioElRef.current
    if (!audioEl) return
    const onEnded = () => setPlaying(false)
    audioEl.addEventListener('ended', onEnded)
    return () => {
      audioEl.removeEventListener('ended', onEnded)
    }
  }, [])

  useEffect(() => {
    return () => {
      if (audioUrl) URL.revokeObjectURL(audioUrl)
    }
  }, [audioUrl])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your audio is decoded and drawn entirely in this tab. Nothing leaves your device." />
      <DropZone
        onFiles={handleFiles}
        title="Drop an audio file"
        hint="MP3, WAV, OGG, or any browser-supported format"
        accept="audio/*"
        multiple={false}
      />
      {hasAudio && (
        <div className="space-y-3">
          <canvas
            ref={canvasRef}
            className="h-40 w-full rounded-md border border-border bg-background"
            aria-label="Waveform of the selected audio"
          />
          <div className="space-y-2">
            <Label htmlFor="zoom-slider" className="text-sm">Zoom: {zoom.toFixed(1)}×</Label>
            <Slider
              id="zoom-slider"
              min={1}
              max={20}
              step={0.5}
              value={[zoom]}
              onValueChange={handleZoom}
              className="min-h-11"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <Button onClick={togglePlay} className="min-h-11">
              {playing ? 'Pause' : 'Play'}
            </Button>
            <Button variant="outline" onClick={downloadPng} className="min-h-11">
              Download PNG
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
