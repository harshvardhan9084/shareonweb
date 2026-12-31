'use client'

// Rhythm Sight Drill — generates random rhythm patterns, renders them as standard
// notation on a canvas, and plays them back with a metronome and a visual cursor.
// Everything is computed locally: Canvas for notation, Web Audio for sound.

import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Slider } from '@/components/ui/slider'
import { downloadBlob } from '@/lib/download'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  meter: '4/4',
  difficulty: 'medium',
  tempo: 90,
  measures: 4,
  loop: false,
}

const DIFFICULTY_VALUES = {
  easy: [1, 2, 4],
  medium: [1, 2, 4, 8],
  hard: [1, 2, 4, 8, 16],
}

const DOTTED = { easy: false, medium: true, hard: true }
const RESTS = { easy: false, medium: true, hard: true }
const SIXTEENTH_REST = { easy: false, medium: false, hard: true }

interface NoteEvent {
  beat: number
  duration: number
  isRest: boolean
  dotted: boolean
}

interface RhythmPattern {
  events: NoteEvent[]
  totalBeats: number
}

function generatePattern(measures: number, meter: string, difficulty: string): RhythmPattern {
  const [num, den] = meter.split('/').map(Number)
  const beatsPerMeasure = num
  const totalBeats = beatsPerMeasure * measures
  const values = DIFFICULTY_VALUES[difficulty as keyof typeof DIFFICULTY_VALUES]
  const allowDotted = DOTTED[difficulty as keyof typeof DOTTED]
  const allowRests = RESTS[difficulty as keyof typeof RESTS]
  const allow16Rest = SIXTEENTH_REST[difficulty as keyof typeof SIXTEENTH_REST]
  const events: NoteEvent[] = []
  let beat = 0

  while (beat < totalBeats) {
    const remaining = totalBeats - beat
    let value = values[Math.floor(Math.random() * values.length)]
    let duration = 4 / value
    let dotted = false

    if (allowDotted && Math.random() < 0.15 && duration * 1.5 <= remaining) {
      dotted = true
      duration *= 1.5
    }

    if (duration > remaining) {
      value = 4
      duration = 1
      dotted = false
    }

    const isRest = allowRests && Math.random() < 0.12
    if (isRest && value === 16 && !allow16Rest) {
      events.push({ beat, duration: 1, isRest: false, dotted: false })
      beat += 1
      continue
    }

    events.push({ beat, duration, isRest, dotted })
    beat += duration
  }

  return { events, totalBeats }
}

function drawNotation(canvas: HTMLCanvasElement, pattern: RhythmPattern, meter: string, currentBeat: number, totalBeats: number) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  const dpr = window.devicePixelRatio || 1
  const w = canvas.clientWidth
  const h = canvas.clientHeight
  canvas.width = w * dpr
  canvas.height = h * dpr
  ctx.scale(dpr, dpr)
  ctx.clearRect(0, 0, w, h)

  const staffTop = 40
  const staffBottom = 100
  const staffGap = (staffBottom - staffTop) / 4
  const leftMargin = 30
  const rightMargin = 20
  const usableWidth = w - leftMargin - rightMargin

  ctx.strokeStyle = '#666'
  ctx.lineWidth = 1
  for (let i = 0; i < 5; i++) {
    const y = staffTop + i * staffGap
    ctx.beginPath()
    ctx.moveTo(leftMargin, y)
    ctx.lineTo(w - rightMargin, y)
    ctx.stroke()
  }

  const [num, den] = meter.split('/').map(Number)
  const beatsPerMeasure = num
  const measureWidth = usableWidth / pattern.totalBeats * beatsPerMeasure
  for (let m = 0; m <= pattern.totalBeats / beatsPerMeasure; m++) {
    const x = leftMargin + m * measureWidth
    ctx.beginPath()
    ctx.moveTo(x, staffTop - 8)
    ctx.lineTo(x, staffBottom + 8)
    ctx.stroke()
  }

  const noteY = staffTop + 2 * staffGap
  const restY = staffTop + staffGap

  for (const ev of pattern.events) {
    const x = leftMargin + (ev.beat / pattern.totalBeats) * usableWidth

    if (ev.isRest) {
      ctx.fillStyle = '#000'
      ctx.font = '16px serif'
      ctx.textAlign = 'center'
      const restSymbol = ev.duration <= 0.25 ? '𝄽' : ev.duration <= 0.5 ? '𝄾' : ev.duration <= 1 ? '𝄿' : '𝅀'
      ctx.fillText(restSymbol, x, restY + 10)
      continue
    }

    ctx.fillStyle = '#000'
    ctx.beginPath()
    ctx.ellipse(x, noteY, 6, 4.5, -0.3, 0, Math.PI * 2)
    ctx.fill()

    ctx.strokeStyle = '#000'
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.moveTo(x + 5, noteY)
    ctx.lineTo(x + 5, noteY - 30)
    ctx.stroke()

    if (ev.duration <= 0.5) {
      ctx.beginPath()
      ctx.moveTo(x + 5, noteY - 30)
      ctx.quadraticCurveTo(x + 15, noteY - 26, x + 8, noteY - 20)
      ctx.stroke()
    }
    if (ev.duration <= 0.25) {
      ctx.beginPath()
      ctx.moveTo(x + 5, noteY - 28)
      ctx.quadraticCurveTo(x + 15, noteY - 24, x + 8, noteY - 18)
      ctx.stroke()
    }

    if (ev.dotted) {
      ctx.beginPath()
      ctx.arc(x + 12, noteY + 2, 2, 0, Math.PI * 2)
      ctx.fill()
    }

    if (ev.duration <= 0.25) {
      ctx.beginPath()
      ctx.moveTo(x + 5, noteY - 30)
      ctx.quadraticCurveTo(x + 18, noteY - 24, x + 10, noteY - 16)
      ctx.stroke()
    }
  }

  const cursorX = leftMargin + (currentBeat / pattern.totalBeats) * usableWidth
  ctx.strokeStyle = 'red'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(cursorX, staffTop - 10)
  ctx.lineTo(cursorX, staffBottom + 10)
  ctx.stroke()
}

function generateWav(pattern: RhythmPattern, tempo: number, loop: boolean): Blob {
  const sampleRate = 44100
  const beatDuration = 60 / tempo
  const totalDuration = pattern.totalBeats * beatDuration * (loop ? 2 : 1)
  const totalSamples = Math.floor(totalDuration * sampleRate)
  const buffer = new ArrayBuffer(44 + totalSamples * 2)
  const view = new DataView(buffer)

  const writeString = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i))
    }
  }
  writeString(0, 'RIFF')
  view.setUint32(4, 36 + totalSamples * 2, true)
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
  view.setUint32(40, totalSamples * 2, true)

  let sampleIndex = 0
  const clicks: { time: number; freq: number; dur: number }[] = []

  for (let rep = 0; rep < (loop ? 2 : 1); rep++) {
    for (const ev of pattern.events) {
      const startTime = (ev.beat + rep * pattern.totalBeats) * beatDuration
      const dur = ev.duration * beatDuration
      if (!ev.isRest) {
        clicks.push({ time: startTime, freq: 880, dur: Math.min(dur * 0.7, 0.1) })
      }
    }
    for (let b = 0; b < pattern.totalBeats; b++) {
      const t = (b + rep * pattern.totalBeats) * beatDuration
      clicks.push({ time: t, freq: b % 1 === 0 ? 1200 : 800, dur: 0.03 })
    }
  }

  clicks.sort((a, b) => a.time - b.time)

  for (const c of clicks) {
    const start = Math.floor(c.time * sampleRate)
    const length = Math.floor(c.dur * sampleRate)
    for (let i = 0; i < length && start + i < totalSamples; i++) {
      const envelope = Math.sin((Math.PI * i) / length)
      const sample = Math.sin((2 * Math.PI * c.freq * i) / sampleRate) * envelope * 0.4
      const idx = start + i
      const existing = view.getInt16(44 + idx * 2, true)
      const mixed = Math.max(-1, Math.min(1, existing + sample))
      view.setInt16(44 + idx * 2, mixed * 32767, true)
    }
  }

  return new Blob([buffer], { type: 'audio/wav' })
}

export function RhythmSightReadingDrillTool() {
  const [settings, set] = useToolSettings('rhythm-sight-reading-drill', DEFAULTS)
  const [pattern, setPattern] = useState<RhythmPattern | null>(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [currentBeat, setCurrentBeat] = useState(0)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const audioContextRef = useRef<AudioContext | null>(null)
  const timerRef = useRef<number | null>(null)

  const generate = useCallback(() => {
    const p = generatePattern(settings.measures, settings.meter, settings.difficulty)
    setPattern(p)
    setCurrentBeat(0)
    if (canvasRef.current) {
      drawNotation(canvasRef.current, p, settings.meter, 0, p.totalBeats)
    }
  }, [settings.measures, settings.meter, settings.difficulty])

  useEffect(() => {
    if (pattern && canvasRef.current) {
      drawNotation(canvasRef.current, pattern, settings.meter, currentBeat, pattern.totalBeats)
    }
  }, [pattern, currentBeat, settings.meter])

  const stopPlayback = useCallback(() => {
    if (timerRef.current) window.clearInterval(timerRef.current)
    if (audioContextRef.current) audioContextRef.current.close()
    audioContextRef.current = null
    setIsPlaying(false)
    setCurrentBeat(0)
  }, [])

  const play = useCallback(() => {
    if (!pattern) {
      toast.error('Generate a pattern first.')
      return
    }

    if (isPlaying) {
      stopPlayback()
      return
    }

    const ctx = new AudioContext()
    audioContextRef.current = ctx
    const beatDuration = 60 / settings.tempo
    const totalBeats = pattern.totalBeats

    pattern.events.forEach((ev) => {
      if (!ev.isRest) {
        const osc = ctx.createOscillator()
        const gain = ctx.createGain()
        osc.frequency.value = 880
        osc.type = 'sine'
        const start = ctx.currentTime + ev.beat * beatDuration
        const dur = Math.min(ev.duration * beatDuration * 0.7, 0.1)
        gain.gain.setValueAtTime(0.4, start)
        gain.gain.exponentialRampToValueAtTime(0.001, start + dur)
        osc.connect(gain).connect(ctx.destination)
        osc.start(start)
        osc.stop(start + dur)
      }
    })

    for (let b = 0; b < totalBeats; b++) {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.frequency.value = b % 1 === 0 ? 1200 : 800
      osc.type = 'square'
      const start = ctx.currentTime + b * beatDuration
      gain.gain.setValueAtTime(0.15, start)
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.03)
      osc.connect(gain).connect(ctx.destination)
      osc.start(start)
      osc.stop(start + 0.03)
    }

    setCurrentBeat(0)
    let beat = 0
    timerRef.current = window.setInterval(() => {
      beat++
      if (beat >= totalBeats) {
        if (settings.loop) {
          beat = 0
          setCurrentBeat(0)
        } else {
          stopPlayback()
          return
        }
      }
      setCurrentBeat(beat)
    }, beatDuration * 1000)

    setIsPlaying(true)
  }, [pattern, settings.tempo, settings.loop, isPlaying, stopPlayback])

  const download = useCallback(() => {
    if (!pattern) {
      toast.error('Generate a pattern first.')
      return
    }
    const blob = generateWav(pattern, settings.tempo, settings.loop)
    downloadBlob(blob, 'rhythm-pattern.wav')
  }, [pattern, settings.tempo, settings.loop])

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current)
      if (audioContextRef.current) audioContextRef.current.close()
    }
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your patterns and audio never leave your device." />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="meter">Meter</Label>
          <Select value={settings.meter} onValueChange={(v) => set({ meter: v })}>
            <SelectTrigger id="meter" className="min-h-11 w-full">
              {settings.meter}
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="2/4">2/4</SelectItem>
              <SelectItem value="3/4">3/4</SelectItem>
              <SelectItem value="4/4">4/4</SelectItem>
              <SelectItem value="6/8">6/8</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="difficulty">Difficulty</Label>
          <Select value={settings.difficulty} onValueChange={(v) => set({ difficulty: v })}>
            <SelectTrigger id="difficulty" className="min-h-11 w-full">
              {settings.difficulty}
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="easy">Easy</SelectItem>
              <SelectItem value="medium">Medium</SelectItem>
              <SelectItem value="hard">Hard</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="tempo">Tempo: {settings.tempo} BPM</Label>
        <Slider
          id="tempo"
          min={40}
          max={200}
          step={1}
          value={[settings.tempo]}
          onValueChange={(v) => set({ tempo: v[0] })}
          className="min-h-11"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="measures">Measures: {settings.measures}</Label>
        <Slider
          id="measures"
          min={2}
          max={8}
          step={1}
          value={[settings.measures]}
          onValueChange={(v) => set({ measures: v[0] })}
          className="min-h-11"
        />
      </div>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <Switch
            id="loop"
            checked={settings.loop}
            onCheckedChange={(v) => set({ loop: v })}
          />
          <Label htmlFor="loop">Repeat &amp; Loop</Label>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button onClick={generate} className="min-h-11">Generate</Button>
          <Button onClick={play} variant="outline" className="min-h-11">
            {isPlaying ? 'Stop' : 'Play'}
          </Button>
          <Button onClick={download} variant="outline" className="min-h-11">Download WAV</Button>
        </div>
      </div>
      <div className="rounded-lg border p-2">
        <canvas ref={canvasRef} className="h-32 w-full" />
      </div>
    </div>
  )
}
