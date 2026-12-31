'use client'

// Chord Voicing Compressor — generates close and spread voicings for a chord
// chart, draws them on a piano canvas, plays them via Web Audio, and exports
// the sequence as WAV. All computation stays on this device.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { copyWithFeedback, downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { voices: 4, spread: 12 }

const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']

const CHORD_INTERVALS: Record<string, number[]> = {
  '': [0, 4, 7],
  'm': [0, 3, 7],
  'dim': [0, 3, 6],
  'aug': [0, 4, 8],
  'sus2': [0, 2, 7],
  'sus4': [0, 5, 7],
  '6': [0, 4, 7, 9],
  'm6': [0, 3, 7, 9],
  '7': [0, 4, 7, 10],
  'maj7': [0, 4, 7, 11],
  'm7': [0, 3, 7, 10],
  'm7b5': [0, 3, 6, 10],
  'dim7': [0, 3, 6, 9],
  'aug7': [0, 4, 8, 10],
  '7sus4': [0, 5, 7, 10],
  'add9': [0, 4, 7, 14],
  'madd9': [0, 3, 7, 14],
  '9': [0, 4, 7, 10, 14],
  'maj9': [0, 4, 7, 11, 14],
  'm9': [0, 3, 7, 10, 14],
  '11': [0, 4, 7, 10, 14, 17],
  'maj11': [0, 4, 7, 11, 14, 17],
  'm11': [0, 3, 7, 10, 14, 17],
  '13': [0, 4, 7, 10, 14, 17, 21],
  'maj13': [0, 4, 7, 11, 14, 17, 21],
  'm13': [0, 3, 7, 10, 14, 17, 21],
}

function parseChordSymbol(sym: string): { root: number; intervals: number[] } | null {
  const trimmed = sym.trim()
  if (!trimmed) return null
  const m = trimmed.match(/^([A-G](#|b)?)(.*)$/)
  if (!m) return null
  let root = NOTE_NAMES.indexOf(m[1])
  if (root === -1) return null
  let suffix = m[3] || ''
  if (suffix.startsWith('b5')) { suffix = 'm7b5'; root += 1; root %= 12 }
  if (suffix.startsWith('maj7')) suffix = 'maj7'
  else if (suffix.startsWith('m7')) suffix = 'm7'
  else if (suffix.startsWith('7')) suffix = '7'
  else if (suffix.startsWith('m')) suffix = 'm'
  else if (suffix.startsWith('dim')) suffix = 'dim'
  else if (suffix.startsWith('aug')) suffix = 'aug'
  else if (suffix.startsWith('sus')) suffix = 'sus4'
  const intervals = CHORD_INTERVALS[suffix]
  if (!intervals) return null
  return { root, intervals }
}

function buildVoicings(root: number, intervals: number[], voices: number, spread: number): { close: number[]; spread: number[] } {
  const notes = intervals.map((i) => root + i + 60)
  const sorted = [...notes].sort((a, b) => a - b)
  const close: number[] = []
  for (let v = 0; v < voices; v++) {
    const idx = v % sorted.length
    const oct = Math.floor(v / sorted.length)
    close.push(sorted[idx] + oct * 12)
  }
  close.sort((a, b) => a - b)
  const spreadOut: number[] = [close[0]]
  for (let i = 1; i < close.length; i++) {
    let n = close[i]
    while (n - spreadOut[spreadOut.length - 1] > spread) n -= 12
    while (n <= spreadOut[spreadOut.length - 1]) n += 12
    spreadOut.push(n)
  }
  return { close, spread: spreadOut }
}

function noteName(midi: number): string {
  return NOTE_NAMES[midi % 12] + String(Math.floor(midi / 12) - 1)
}

function renderPiano(canvas: HTMLCanvasElement, voicings: { close: number[]; spread: number[] }, active: 'close' | 'spread') {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const dpr = window.devicePixelRatio || 1
  const w = canvas.clientWidth
  const h = canvas.clientHeight
  canvas.width = w * dpr
  canvas.height = h * dpr
  ctx.scale(dpr, dpr)
  ctx.clearRect(0, 0, w, h)
  const allNotes = [...new Set([...voicings.close, ...voicings.spread])].sort((a, b) => a - b)
  const min = Math.min(...allNotes) - 2
  const max = Math.max(...allNotes) + 2
  const range = max - min + 1
  const keyW = w / range
  const whiteH = h * 0.75
  const blackW = keyW * 0.6
  const blackH = whiteH * 0.6
  for (let n = min; n <= max; n++) {
    const x = (n - min) * keyW
    const isBlack = [1, 3, 6, 8, 10].includes(n % 12)
    if (!isBlack) {
      ctx.fillStyle = '#fff'
      ctx.fillRect(x, 0, keyW, whiteH)
      ctx.strokeStyle = '#333'
      ctx.strokeRect(x, 0, keyW, whiteH)
    }
  }
  for (let n = min; n <= max; n++) {
    const x = (n - min) * keyW
    const isBlack = [1, 3, 6, 8, 10].includes(n % 12)
    if (isBlack) {
      ctx.fillStyle = '#111'
      ctx.fillRect(x + keyW * 0.2, 0, blackW, blackH)
    }
  }
  const drawVoicing = (notes: number[], color: string, isActive: boolean) => {
    notes.forEach((n) => {
      if (n < min || n > max) return
      const x = (n - min) * keyW
      const isBlackKey = [1, 3, 6, 8, 10].includes(n % 12)
      const dotY = isBlackKey ? blackH + 8 : whiteH - 24
      ctx.beginPath()
      ctx.arc(x + keyW / 2, dotY, isActive ? 8 : 5, 0, Math.PI * 2)
      ctx.fillStyle = color
      ctx.fill()
      ctx.strokeStyle = '#000'
      ctx.stroke()
      ctx.fillStyle = '#000'
      ctx.font = '10px sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText(noteName(n), x + keyW / 2, dotY - 10)
    })
  }
  drawVoicing(voicings.close, '#3b82f6', active === 'close')
  drawVoicing(voicings.spread, '#f59e0b', active === 'spread')
}

function playVoicing(notes: number[]) {
  const ctx = new AudioContext()
  notes.forEach((n, i) => {
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    const freq = 440 * Math.pow(2, (n - 69) / 12)
    osc.type = 'triangle'
    osc.frequency.value = freq
    const start = ctx.currentTime + i * 0.08
    gain.gain.setValueAtTime(0, start)
    gain.gain.linearRampToValueAtTime(0.3, start + 0.02)
    gain.gain.exponentialRampToValueAtTime(0.001, start + 1.2)
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start(start)
    osc.stop(start + 1.3)
  })
  setTimeout(() => ctx.close(), 2000)
}

function generateWav(sequence: number[][], sampleRate = 22050): Blob {
  const duration = 1.2
  const totalSamples = Math.floor(sampleRate * duration * sequence.length)
  const buffer = new Float32Array(totalSamples)
  sequence.forEach((notes, chordIdx) => {
    const offset = Math.floor(sampleRate * duration * chordIdx)
    notes.forEach((n) => {
      const freq = 440 * Math.pow(2, (n - 69) / 12)
      const phaseInc = (2 * Math.PI * freq) / sampleRate
      let phase = 0
      for (let i = 0; i < sampleRate * duration; i++) {
        const t = i / sampleRate
        const env = Math.min(1, t / 0.02) * Math.exp(-3 * t)
        buffer[offset + i] += 0.15 * env * Math.sin(phase)
        phase += phaseInc
      }
    })
  })
  const wavBytes = new ArrayBuffer(44 + totalSamples * 2)
  const view = new DataView(wavBytes)
  const writeString = (offset: number, s: string) => {
    for (let i = 0; i < s.length; i++) view.setUint8(offset + i, s.charCodeAt(i))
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
  for (let i = 0; i < totalSamples; i++) {
    const s = Math.max(-1, Math.min(1, buffer[i]))
    view.setInt16(44 + i * 2, s * 32767, true)
  }
  return new Blob([wavBytes], { type: 'audio/wav' })
}

export function ChordVoicingCompressorTool() {
  const [chart, setChart] = useState('C Am7 Dm7 G7')
  const [settings, set] = useToolSettings('chord-voicing-compressor', DEFAULTS)
  const [voicings, setVoicings] = useState<{ symbol: string; close: number[]; spread: number[] }[]>([])
  const [activeChord, setActiveChord] = useState(0)
  const [activeType, setActiveType] = useState<'close' | 'spread'>('close')
  const canvasRef = useRef<HTMLCanvasElement>(null)

  const parsed = useMemo(() => {
    return chart.split(/\s+/).filter(Boolean).map((sym) => {
      const p = parseChordSymbol(sym)
      return p ? { symbol: sym.trim(), ...p } : null
    }).filter((x): x is NonNullable<typeof x> => x !== null)
  }, [chart])

  const run = useCallback(() => {
    if (parsed.length === 0) {
      toast.error('No valid chords found. Try like: C Am7 Dm7 G7')
      setVoicings([])
      return
    }
    const result = parsed.map((p) => {
      const v = buildVoicings(p.root, p.intervals, settings.voices, settings.spread)
      return { symbol: p.symbol, ...v }
    })
    setVoicings(result)
    setActiveChord(0)
    setActiveType('close')
    toast.success(`Generated ${result.length} voicing sets`)
  }, [parsed, settings.voices, settings.spread])

  useEffect(() => {
    if (voicings.length > 0 && canvasRef.current) {
      renderPiano(canvasRef.current, voicings[activeChord], activeType)
    }
  }, [voicings, activeChord, activeType])

  const copyText = useCallback(() => {
    if (voicings.length === 0) {
      toast.error('Generate voicings first.')
      return
    }
    const lines = voicings.map((v) => {
      const close = v.close.map(noteName).join(' ')
      const spread = v.spread.map(noteName).join(' ')
      return `${v.symbol} | close: ${close} | spread: ${spread}`
    })
    copyWithFeedback(lines.join('\n'))
  }, [voicings])

  const exportWav = useCallback(() => {
    if (voicings.length === 0) {
      toast.error('Generate voicings first.')
      return
    }
    const sequence = voicings.map((v) => (activeType === 'close' ? v.close : v.spread))
    const blob = generateWav(sequence)
    downloadBlob(blob, 'chord-voicings.wav')
    toast.success('WAV exported')
  }, [voicings, activeType])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All voicing math, drawing, and audio synthesis happen in this tab. Nothing is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="chord-chart">Chord chart</Label>
        <Input
          id="chord-chart"
          value={chart}
          onChange={(e) => setChart(e.target.value)}
          placeholder="C Am7 Dm7 G7"
          className="min-h-11 font-mono"
        />
      </div>
      <div className="grid grid-cols-2 gap-3 sm:max-w-md">
        <div className="space-y-2">
          <Label htmlFor="voices-select">Voices</Label>
          <Select value={String(settings.voices)} onValueChange={(v) => set({ voices: parseInt(v) })}>
            <SelectTrigger id="voices-select" className="min-h-11">
              <span>{settings.voices}</span>
            </SelectTrigger>
            <SelectContent>
              {[3, 4, 5, 6].map((n) => (
                <SelectItem key={n} value={String(n)}>{n}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="spread-select">Spread limit</Label>
          <Select value={String(settings.spread)} onValueChange={(v) => set({ spread: parseInt(v) })}>
            <SelectTrigger id="spread-select" className="min-h-11">
              <span>{settings.spread} semitones</span>
            </SelectTrigger>
            <SelectContent>
              {[7, 12, 17, 24].map((n) => (
                <SelectItem key={n} value={String(n)}>{n} semitones</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      <Button onClick={run} className="min-h-11 w-full sm:w-auto">Generate voicings</Button>
      {voicings.length > 0 && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {voicings.map((v, i) => (
              <Button
                key={v.symbol + i}
                variant={i === activeChord ? 'default' : 'outline'}
                size="sm"
                className="min-h-11"
                onClick={() => { setActiveChord(i); setActiveType('close') }}
              >
                {v.symbol}
              </Button>
            ))}
          </div>
          <div className="flex gap-2">
            <Button
              variant={activeType === 'close' ? 'default' : 'outline'}
              size="sm"
              className="min-h-11"
              onClick={() => setActiveType('close')}
            >
              Close voicing
            </Button>
            <Button
              variant={activeType === 'spread' ? 'default' : 'outline'}
              size="sm"
              className="min-h-11"
              onClick={() => setActiveType('spread')}
            >
              Spread voicing
            </Button>
          </div>
          <canvas ref={canvasRef} className="w-full h-48 rounded-md border bg-background" />
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              className="min-h-11"
              onClick={() => {
                const notes = activeType === 'close' ? voicings[activeChord].close : voicings[activeChord].spread
                playVoicing(notes)
              }}
            >
              Play this voicing
            </Button>
            <Button variant="outline" className="min-h-11" onClick={copyText}>
              Copy text
            </Button>
            <Button variant="outline" className="min-h-11" onClick={exportWav}>
              Export WAV
            </Button>
          </div>
          <div className="rounded-md border bg-muted/50 p-3 text-sm">
            <p className="font-medium mb-1">{voicings[activeChord].symbol} — {activeType}</p>
            <p className="text-muted-foreground break-words">
              {(activeType === 'close' ? voicings[activeChord].close : voicings[activeChord].spread).map(noteName).join(' ')}
            </p>
          </div>
        </div>
      )}
    </div>
  )
}
