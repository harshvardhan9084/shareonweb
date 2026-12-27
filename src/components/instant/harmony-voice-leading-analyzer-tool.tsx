'use client'

// Harmony Voice Leading — analyzes chord progressions for voice-leading issues
// (parallel fifths, octaves, leaps) and renders them on a canvas staff.
// Everything runs locally: parsing, canvas drawing, and MIDI/SVG generation.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { style: 'close' }

const NOTE_TO_MIDI: Record<string, number> = {
  C: 60, 'C#': 61, Db: 61, D: 62, 'D#': 63, Eb: 63, E: 64,
  F: 65, 'F#': 66, Gb: 66, G: 67, 'G#': 68, Ab: 68, A: 69,
  'A#': 70, Bb: 70, B: 71
}

const ROMAN_TO_ROOT: Record<string, string> = {
  I: 'C', i: 'C', II: 'D', ii: 'D', III: 'E', iii: 'E',
  IV: 'F', iv: 'F', V: 'G', v: 'G', VI: 'A', vi: 'A',
  VII: 'B', vii: 'B', bII: 'Db', bIII: 'Eb', bVI: 'Ab', bVII: 'Bb'
}

const CHORD_TONES: Record<string, number[]> = {
  C: [0, 4, 7], Db: [1, 5, 8], D: [2, 6, 9], Eb: [3, 7, 10],
  E: [4, 8, 11], F: [5, 9, 0], Gb: [6, 10, 1], G: [7, 11, 2],
  Ab: [8, 0, 3], A: [9, 1, 4], Bb: [10, 2, 5], B: [11, 3, 6]
}

function parseProgression(input: string): string[] {
  const cleaned = input.replace(/[–—]/g, '-')
  const tokens = cleaned.match(/[A-G](#|b)?|I|II|III|IV|V|VI|VII|i|ii|iii|iv|v|vi|vii|bI|bII|bIII|bIV|bV|bVI|bVII|#I|#II|#III|#IV|#V|#VI|#VII/g) || []
  return tokens.map((t) => (ROMAN_TO_ROOT[t] ? ROMAN_TO_ROOT[t] : t))
}

function buildVoicing(root: string, style: string): number[] {
  const tones = CHORD_TONES[root] || [0, 4, 7]
  const midi = tones.map((t) => 60 + t)
  if (style === 'close') return midi
  if (style === 'open') return [midi[0], midi[1] + 12, midi[2], midi[1] + 24]
  if (style === 'drop-2') return [midi[0], midi[2] - 12, midi[1], midi[2]]
  return midi
}

function analyzeVoiceLeading(progression: string[], style: string) {
  const chords = progression.map((r) => buildVoicing(r, style))
  const issues: { chordIndex: number; type: string; message: string }[] = []
  const smooth: number[][] = [...chords]

  for (let c = 1; c < chords.length; c++) {
    const prev = chords[c - 1]
    const curr = chords[c]
    for (let v = 0; v < Math.min(prev.length, curr.length); v++) {
      const interval = Math.abs(curr[v] - prev[v])
      if (interval === 7 || interval === 5) {
        issues.push({ chordIndex: c, type: 'Parallel', message: `Parallel ${interval === 7 ? 'fifth' : 'fourth'} between chords ${c} and ${c + 1}` })
      }
      if (interval === 12) {
        issues.push({ chordIndex: c, type: 'Octave', message: `Parallel octave between chords ${c} and ${c + 1}` })
      }
      if (interval > 12) {
        issues.push({ chordIndex: c, type: 'Leap', message: `Large leap (${interval} semitones) in chord ${c + 1}` })
      }
    }
    const alt = curr.map((note, v) => {
      const target = curr[v]
      const candidates = [target, target - 12, target + 12]
      return candidates.reduce((best, cand) => (Math.abs(cand - prev[v]) < Math.abs(best - prev[v]) ? cand : best), candidates[0])
    })
    smooth[c] = alt
  }
  return { chords, issues, smooth }
}

function drawStaff(canvas: HTMLCanvasElement, chords: number[][], issues: { chordIndex: number }[]) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const dpr = window.devicePixelRatio || 1
  const w = canvas.clientWidth
  const h = canvas.clientHeight
  canvas.width = w * dpr
  canvas.height = h * dpr
  ctx.scale(dpr, dpr)
  ctx.clearRect(0, 0, w, h)
  ctx.fillStyle = '#f8fafc'
  ctx.fillRect(0, 0, w, h)
  ctx.strokeStyle = '#94a3b8'
  ctx.lineWidth = 1
  for (let line = 0; line < 5; line++) {
    const y = 30 + line * 14
    ctx.beginPath()
    ctx.moveTo(20, y)
    ctx.lineTo(w - 20, y)
    ctx.stroke()
  }
  chords.forEach((chord, ci) => {
    const x = 60 + ci * ((w - 80) / Math.max(chords.length, 1))
    chord.forEach((note, vi) => {
      const y = 40 + (72 - note) * 3.5
      ctx.beginPath()
      ctx.arc(x, y, 6, 0, Math.PI * 2)
      ctx.fillStyle = issues.some((i) => i.chordIndex === ci) ? '#ef4444' : '#1e293b'
      ctx.fill()
      ctx.strokeStyle = '#0f172a'
      ctx.stroke()
    })
  })
}

function toMidiBlob(chords: number[][]): Blob {
  const header = new Uint8Array([0x4D, 0x54, 0x68, 0x64, 0x00, 0x00, 0x00, 0x06, 0x00, 0x00, 0x00, 0x01, 0x00, 0x60])
  const trackHeader = new Uint8Array([0x4D, 0x54, 0x72, 0x6B, 0x00, 0x00, 0x00, 0x00])
  const events: number[] = []
  chords.forEach((chord, ci) => {
    chord.forEach((note) => {
      events.push(0x90, note, 80)
    })
    events.push(0x80, 0, 0x40)
    if (ci < chords.length - 1) events.push(0x00, 0x80, 0x00)
  })
  const trackLen = events.length + 1
  const lenBytes = [(trackLen >> 24) & 0xFF, (trackLen >> 16) & 0xFF, (trackLen >> 8) & 0xFF, trackLen & 0xFF]
  const track = new Uint8Array([...trackHeader.slice(0, 4), ...lenBytes, ...events, 0xFF, 0x2F, 0x00])
  return new Blob([header, track], { type: 'audio/midi' })
}

function toSvgBlob(chords: number[][]): Blob {
  const width = Math.max(400, chords.length * 100)
  let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="200"><rect width="100%" height="100%" fill="#f8fafc"/>`
  for (let line = 0; line < 5; line++) {
    const y = 30 + line * 14
    svg += `<line x1="20" y1="${y}" x2="${width - 20}" y2="${y}" stroke="#94a3b8"/>`
  }
  chords.forEach((chord, ci) => {
    const x = 60 + ci * ((width - 80) / Math.max(chords.length, 1))
    chord.forEach((note) => {
      const y = 40 + (72 - note) * 3.5
      svg += `<circle cx="${x}" cy="${y}" r="6" fill="#1e293b" stroke="#0f172a"/>`
    })
  })
  svg += '</svg>'
  return new Blob([svg], { type: 'image/svg+xml' })
}

export function HarmonyVoiceLeadingAnalyzerTool() {
  const [progressionInput, setProgressionInput] = useState('I–IV–V–I')
  const [settings, set] = useToolSettings('harmony-voice-leading-analyzer', DEFAULTS)
  const [canvasRef, setCanvasRef] = useState<HTMLCanvasElement | null>(null)

  const result = useMemo(() => {
    const chords = parseProgression(progressionInput)
    if (chords.length < 2) return null
    return analyzeVoiceLeading(chords, settings.style)
  }, [progressionInput, settings.style])

  const run = useCallback(() => {
    const chords = parseProgression(progressionInput)
    if (chords.length === 0) {
      toast.error('Enter a chord progression like I–IV–V–I.')
      return
    }
    if (chords.length < 2) {
      toast.error('Add at least two chords.')
      return
    }
    if (canvasRef && result) drawStaff(canvasRef, result.chords, result.issues)
  }, [progressionInput, canvasRef, result])

  const downloadMidi = useCallback(() => {
    if (!result) return
    downloadBlob(toMidiBlob(result.smooth), 'harmony-voice-leading.mid')
  }, [result])

  const downloadSvg = useCallback(() => {
    if (!result) return
    downloadBlob(toSvgBlob(result.smooth), 'harmony-voice-leading.svg')
  }, [result])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Chord parsing, staff drawing, and MIDI/SVG export all happen in this tab." />
      <div className="space-y-2">
        <Label htmlFor="progression">Chord progression</Label>
        <Input
          id="progression"
          value={progressionInput}
          onChange={(e) => setProgressionInput(e.target.value)}
          placeholder="I–IV–V–I or C–F–G–C"
          className="min-h-11"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="style-select">Voicing style</Label>
        <Select value={settings.style} onValueChange={(v) => set({ style: v })}>
          <SelectTrigger id="style-select" className="min-h-11 w-full sm:w-48">
            <SelectValue placeholder="Choose voicing" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="close">Close</SelectItem>
            <SelectItem value="open">Open</SelectItem>
            <SelectItem value="drop-2">Drop-2</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <Button onClick={run} className="min-h-11 w-full sm:w-auto">Analyze</Button>
      <canvas ref={setCanvasRef} className="w-full rounded-md border border-border bg-background" style={{ height: 160 }} />
      {result && result.issues.length > 0 && (
        <div className="space-y-2">
          {result.issues.map((issue, i) => (
            <div key={i} className="rounded-md border border-border bg-background p-3 text-sm">
              <span className="font-medium">{issue.type}:</span> {issue.message}
            </div>
          ))}
        </div>
      )}
      {result && result.issues.length === 0 && (
        <p className="text-sm text-muted-foreground">No voice-leading issues detected. The progression is smooth.</p>
      )}
      {result && (
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" className="min-h-11" onClick={downloadMidi}>Download MIDI</Button>
          <Button variant="outline" className="min-h-11" onClick={downloadSvg}>Download SVG</Button>
        </div>
      )}
    </div>
  )
}
