'use client'

// Vocal Warmup Builder — generates a visual warmup pattern on a staff with the
// user's voice range highlighted, plays it via WebAudio, and downloads as WAV.
// All processing happens on-device with Canvas and Web Audio API.

import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { Switch } from '@/components/ui/switch'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  range: 'soprano',
  pattern: 'arpeggio',
  startNote: 'C4',
  tempo: 90,
  wave: 'sine',
  loop: true,
}

const RANGES: Record<string, { name: string; min: number; max: number }> = {
  soprano: { name: 'Soprano', min: 261.63, max: 1046.5 },
  alto: { name: 'Alto', min: 196.0, max: 783.99 },
  tenor: { name: 'Tenor', min: 146.83, max: 587.33 },
  bass: { name: 'Bass', min: 82.41, max: 329.63 },
  custom: { name: 'Custom', min: 110.0, max: 880.0 },
}

const NOTES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']
const NOTE_NAMES = ['C2', 'D2', 'E2', 'F2', 'G2', 'A2', 'B2', 'C3', 'D3', 'E3', 'F3', 'G3', 'A3', 'B3', 'C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5', 'D5', 'E5', 'F5', 'G5', 'A5', 'B5', 'C6', 'D6', 'E6', 'F6', 'G6']

const noteToFreq = (name: string): number => {
  const match = name.match(/^([A-G]#?)(\d)$/)
  if (!match) return 440
  const pitchClass = NOTES.indexOf(match[1])
  const octave = parseInt(match[2])
  return 440 * Math.pow(2, (pitchClass - 9 + (octave - 4) * 12) / 12)
}

const freqToNote = (freq: number): string => {
  const midi = Math.round(69 + 12 * Math.log2(freq / 440))
  const name = NOTES[((midi % 12) + 12) % 12]
  const octave = Math.floor(midi / 12) - 1
  return `${name}${octave}`
}

function buildPattern(pattern: string, startFreq: number, tempo: number): number[] {
  const freqs: number[] = []
  const steps = pattern === 'siren' ? 8 : 4
  const interval = pattern === 'scale run' ? 2 : pattern === 'arpeggio' ? 4 : 3
  const direction = 1

  for (let i = 0; i < steps; i++) {
    freqs.push(startFreq * Math.pow(2, (i * interval * direction) / 12))
  }
  if (pattern === 'siren') {
    const top = startFreq * Math.pow(2, 12 / 12)
    for (let i = steps - 2; i >= 1; i--) {
      freqs.push(startFreq * Math.pow(2, (i * 3) / 12))
    }
    freqs.push(startFreq)
  }
  return freqs
}

function renderStaff(canvas: HTMLCanvasElement, freqs: number[], range: { min: number; max: number }) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const dpr = window.devicePixelRatio || 1
  const w = canvas.clientWidth
  const h = canvas.clientHeight
  canvas.width = w * dpr
  canvas.height = h * dpr
  ctx.scale(dpr, dpr)
  ctx.clearRect(0, 0, w, h)

  const padX = 24
  const padY = 20
  const staffTop = padY + 20
  const staffBottom = h - padY - 20
  const lineSpacing = (staffBottom - staffTop) / 4

  ctx.strokeStyle = '#8b8b8b'
  ctx.lineWidth = 1
  for (let i = 0; i < 5; i++) {
    const y = staffTop + i * lineSpacing
    ctx.beginPath()
    ctx.moveTo(padX, y)
    ctx.lineTo(w - padX, y)
    ctx.stroke()
  }

  const minFreq = Math.min(...freqs, range.min)
  const maxFreq = Math.max(...freqs, range.max)
  const freqToY = (f: number) => staffBottom - ((f - minFreq) / (maxFreq - minFreq)) * (staffBottom - staffTop)

  ctx.fillStyle = 'rgba(139, 92, 246, 0.15)'
  ctx.fillRect(padX, freqToY(range.max), w - 2 * padX, freqToY(range.min) - freqToY(range.max))

  const stepX = (w - 2 * padX) / Math.max(freqs.length - 1, 1)
  ctx.fillStyle = '#1a1a1a'
  ctx.strokeStyle = '#1a1a1a'
  ctx.lineWidth = 2

  freqs.forEach((f, i) => {
    const x = padX + i * stepX
    const y = freqToY(f)
    ctx.beginPath()
    ctx.ellipse(x, y, 6, 4.5, -0.3, 0, Math.PI * 2)
    ctx.fill()
    ctx.beginPath()
    ctx.moveTo(x + 5, y)
    ctx.lineTo(x + 5, y - 20)
    ctx.stroke()
    if (i > 0) {
      const prevX = padX + (i - 1) * stepX
      const prevY = freqToY(freqs[i - 1])
      ctx.beginPath()
      ctx.moveTo(prevX + 5, prevY - 20)
      ctx.lineTo(x + 5, y - 20)
      ctx.stroke()
    }
  })

  ctx.fillStyle = '#555'
  ctx.font = '11px sans-serif'
  ctx.textAlign = 'center'
  freqs.forEach((f, i) => {
    const x = padX + i * stepX
    const y = freqToY(f)
    ctx.fillText(freqToNote(f), x, y + 16)
  })
}

export function VocalWarmupPatternBuilderTool() {
  const [settings, set] = useToolSettings('vocal-warmup-pattern-builder', DEFAULTS)
  const [isPlaying, setIsPlaying] = useState(false)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const audioCtxRef = useRef<AudioContext | null>(null)
  const loopRef = useRef<number | null>(null)

  const freqs = useCallback(() => {
    const startFreq = noteToFreq(settings.startNote)
    return buildPattern(settings.pattern, startFreq, settings.tempo)
  }, [settings.pattern, settings.startNote, settings.tempo])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    renderStaff(canvas, freqs(), RANGES[settings.range])
  }, [freqs, settings.range])

  useEffect(() => {
    return () => {
      if (loopRef.current) cancelAnimationFrame(loopRef.current)
      audioCtxRef.current?.close()
    }
  }, [])

  const stopPlayback = useCallback(() => {
    if (loopRef.current) cancelAnimationFrame(loopRef.current)
    loopRef.current = null
    audioCtxRef.current?.close()
    audioCtxRef.current = null
    setIsPlaying(false)
  }, [])

  const playPattern = useCallback(() => {
    if (isPlaying) {
      stopPlayback()
      return
    }

    const ctx = new AudioContext()
    audioCtxRef.current = ctx
    const pattern = freqs()
    const beat = 60 / settings.tempo
    const noteDur = Math.max(0.12, beat * 0.8)
    let idx = 0

    const scheduleNote = () => {
      if (idx >= pattern.length) {
        if (settings.loop) {
          idx = 0
        } else {
          stopPlayback()
          return
        }
      }
      const freq = pattern[idx]
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = settings.wave as OscillatorType
      osc.frequency.value = freq
      gain.gain.setValueAtTime(0.001, ctx.currentTime)
      gain.gain.exponentialRampToValueAtTime(0.3, ctx.currentTime + 0.02)
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + noteDur)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(ctx.currentTime)
      osc.stop(ctx.currentTime + noteDur + 0.05)
      idx++
      loopRef.current = window.setTimeout(scheduleNote, noteDur * 1000)
    }

    scheduleNote()
    setIsPlaying(true)
  }, [freqs, isPlaying, settings.loop, settings.tempo, settings.wave, stopPlayback])

  const generateWav = useCallback(() => {
    const pattern = freqs()
    const sampleRate = 22050
    const beat = 60 / settings.tempo
    const noteDur = Math.max(0.12, beat * 0.8)
    const totalDur = pattern.reduce((acc, _, i) => acc + noteDur, 0) + 0.1
    const numSamples = Math.floor(totalDur * sampleRate)
    const buffer = new ArrayBuffer(44 + numSamples * 2)
    const view = new DataView(buffer)

    const writeString = (offset: number, str: string) => {
      for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i))
    }
    writeString(0, 'RIFF')
    view.setUint32(4, 36 + numSamples * 2, true)
    writeString(8, 'WAVE')
    writeString(12, 'fmt ')
    view.setUint32(16, 16, true)
    view.setUint16(20, 1, true)
    view.setUint16(22, 1, true)
    view.setUint32(24, sampleRate, true)
    view.setUint32(28, sampleRate * 2, true)
    view.setUint16(32, 2, true)
    view.setUint16(34, 16, true)
    writeString(36, 'data')
    view.setUint32(40, numSamples * 2, true)

    let offset = 44
    pattern.forEach((freq) => {
      const samples = Math.floor(noteDur * sampleRate)
      for (let i = 0; i < samples; i++) {
        const t = i / sampleRate
        const value = settings.wave === 'triangle' ? (2 / Math.PI) * Math.asin(Math.sin(2 * Math.PI * freq * t)) : Math.sin(2 * Math.PI * freq * t)
        const env = Math.min(1, t / 0.02) * Math.min(1, (noteDur - t) / 0.05)
        const sample = Math.max(-1, Math.min(1, value * env * 0.3))
        view.setInt16(offset, sample * 32767, true)
        offset += 2
      }
    })

    const blob = new Blob([buffer], { type: 'audio/wav' })
    return blob
  }, [freqs, settings.tempo, settings.wave])

  const handleDownload = useCallback(() => {
    const blob = generateWav()
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'vocal-warmup.wav'
    a.click()
    URL.revokeObjectURL(url)
    toast.success('WAV downloaded')
  }, [generateWav])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Your voice range and settings stay on this device. Audio is generated locally with WebAudio." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="range-select">Voice range</Label>
          <Select value={settings.range} onValueChange={(v) => set({ range: v })}>
            <SelectTrigger id="range-select" className="min-h-11">
              <SelectValue placeholder="Select range" />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(RANGES).map(([key, r]) => (
                <SelectItem key={key} value={key}>{r.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="pattern-select">Pattern type</Label>
          <Select value={settings.pattern} onValueChange={(v) => set({ pattern: v })}>
            <SelectTrigger id="pattern-select" className="min-h-11">
              <SelectValue placeholder="Select pattern" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="arpeggio">Arpeggio</SelectItem>
              <SelectItem value="scale run">Scale run</SelectItem>
              <SelectItem value="lip trill">Lip trill</SelectItem>
              <SelectItem value="siren">Siren</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="start-select">Starting pitch</Label>
          <Select value={settings.startNote} onValueChange={(v) => set({ startNote: v })}>
            <SelectTrigger id="start-select" className="min-h-11">
              <SelectValue placeholder="Select note" />
            </SelectTrigger>
            <SelectContent>
              {NOTE_NAMES.map((n) => (
                <SelectItem key={n} value={n}>{n}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="wave-select">Waveform</Label>
          <Select value={settings.wave} onValueChange={(v) => set({ wave: v })}>
            <SelectTrigger id="wave-select" className="min-h-11">
              <SelectValue placeholder="Select wave" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="sine">Sine</SelectItem>
              <SelectItem value="triangle">Triangle</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label htmlFor="tempo-slider">Tempo: {settings.tempo} BPM</Label>
        </div>
        <Slider
          id="tempo-slider"
          min={60}
          max={200}
          step={5}
          value={[settings.tempo]}
          onValueChange={([v]) => set({ tempo: v })}
          className="min-h-11"
        />
      </div>

      <div className="flex items-center gap-3">
        <Switch
          id="loop-switch"
          checked={settings.loop}
          onCheckedChange={(v) => set({ loop: v })}
        />
        <Label htmlFor="loop-switch">Loop playback</Label>
      </div>

      <div className="space-y-2">
        <canvas ref={canvasRef} className="h-48 w-full rounded-lg border border-border bg-background" />
      </div>

      <div className="flex flex-wrap gap-3">
        <Button onClick={playPattern} className="min-h-11">
          {isPlaying ? 'Stop' : 'Play'}
        </Button>
        <Button variant="outline" onClick={handleDownload} className="min-h-11">
          Download WAV
        </Button>
      </div>
    </div>
  )
}
