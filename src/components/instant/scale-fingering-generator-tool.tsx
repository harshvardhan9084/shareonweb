'use client'

// Scale Fingering Chart — generates a fingering diagram for guitar, piano,
// violin, or flute for any scale, with enharmonic toggle and SVG/PNG export.
// All rendering uses the Canvas API in this tab; nothing leaves the device.

import { useCallback, useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { downloadBlob, copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  instrument: 'piano',
  scale: 'major',
  root: 'C',
  octaves: 1,
  enharmonic: false,
}

const NOTES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']
const ENHARMONIC = { 'C#': 'Db', 'D#': 'Eb', 'F#': 'Gb', 'G#': 'Ab', 'A#': 'Bb' }
const SCALE_INTERVALS: Record<string, number[]> = {
  major: [0, 2, 4, 5, 7, 9, 11],
  minor: [0, 2, 3, 5, 7, 8, 10],
  dorian: [0, 2, 3, 5, 7, 9, 10],
  phrygian: [0, 1, 3, 5, 7, 8, 10],
  lydian: [0, 2, 4, 6, 7, 9, 11],
  mixolydian: [0, 2, 4, 5, 7, 9, 10],
  locrian: [0, 1, 3, 5, 6, 8, 10],
}
const INSTRUMENT_STRINGS: Record<string, string[]> = {
  guitar: ['E', 'A', 'D', 'G', 'B', 'E'],
  violin: ['G', 'D', 'A', 'E'],
  flute: ['C'],
}

function scaleNotes(root: string, scale: string, octaves: number): string[] {
  const rootIdx = NOTES.indexOf(root)
  if (rootIdx === -1) return []
  const intervals = SCALE_INTERVALS[scale]
  if (!intervals) return []
  const notes: string[] = []
  for (let o = 0; o < octaves; o++) {
    for (const iv of intervals) {
      notes.push(NOTES[(rootIdx + iv + o * 12) % 12])
    }
  }
  return notes
}

export function ScaleFingeringGeneratorTool() {
  const [settings, set] = useToolSettings('scale-fingering-generator', DEFAULTS)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const [imageUrl, setImageUrl] = useState('')

  const notes = useMemo(() => scaleNotes(settings.root, settings.scale, settings.octaves), [settings.root, settings.scale, settings.octaves])

  const displayNote = useCallback((note: string) => {
    return settings.enharmonic && ENHARMONIC[note] ? ENHARMONIC[note] : note
  }, [settings.enharmonic])

  const renderPiano = useCallback((ctx: CanvasRenderingContext2D, w: number, h: number) => {
    const whiteKeys = 14
    const keyW = w / whiteKeys
    const keyH = h * 0.9
    const blackW = keyW * 0.6
    const blackH = keyH * 0.6
    const whiteList = ['C', 'D', 'E', 'F', 'G', 'A', 'B']
    const blackMap: Record<string, string[]> = { C: ['C#'], D: ['D#'], F: ['F#'], G: ['G#'], A: ['A#'] }
    let whiteIdx = 0
    for (let i = 0; i < whiteKeys; i++) {
      const oct = Math.floor(i / 7)
      const note = whiteList[i % 7]
      const x = i * keyW
      ctx.fillStyle = '#fff'
      ctx.fillRect(x, 0, keyW, keyH)
      ctx.strokeStyle = '#000'
      ctx.strokeRect(x, 0, keyW, keyH)
      const scaleIndex = notes.findIndex((n, idx) => n === note && Math.floor(idx / 7) === oct)
      if (scaleIndex !== -1) {
        const finger = (scaleIndex % 7) + 1
        ctx.fillStyle = '#3b82f6'
        ctx.beginPath()
        ctx.arc(x + keyW / 2, keyH - 20, 10, 0, Math.PI * 2)
        ctx.fill()
        ctx.fillStyle = '#fff'
        ctx.font = '12px sans-serif'
        ctx.textAlign = 'center'
        ctx.fillText(String(finger), x + keyW / 2, keyH - 16)
      }
      whiteIdx++
    }
    for (let i = 0; i < whiteKeys; i++) {
      const oct = Math.floor(i / 7)
      const note = whiteList[i % 7]
      const blacks = blackMap[note] || []
      for (const b of blacks) {
        const x = (i + 1) * keyW - blackW / 2
        ctx.fillStyle = '#000'
        ctx.fillRect(x, 0, blackW, blackH)
        const scaleIndex = notes.findIndex((n, idx) => n === b && Math.floor(idx / 7) === oct)
        if (scaleIndex !== -1) {
          ctx.fillStyle = '#3b82f6'
          ctx.beginPath()
          ctx.arc(x + blackW / 2, blackH - 16, 8, 0, Math.PI * 2)
          ctx.fill()
          ctx.fillStyle = '#fff'
          ctx.font = '10px sans-serif'
          ctx.textAlign = 'center'
          ctx.fillText(String((scaleIndex % 7) + 1), x + blackW / 2, blackH - 12)
        }
      }
    }
  }, [notes])

  const renderGuitar = useCallback((ctx: CanvasRenderingContext2D, w: number, h: number) => {
    const strings = INSTRUMENT_STRINGS.guitar
    const frets = 12
    const stringW = w / (strings.length + 1)
    const fretH = h / (frets + 1)
    for (let s = 0; s < strings.length; s++) {
      const y = (s + 1) * stringW
      ctx.strokeStyle = '#333'
      ctx.lineWidth = s < 3 ? 2 : 1.5
      ctx.beginPath()
      ctx.moveTo(0, y)
      ctx.lineTo(w, y)
      ctx.stroke()
    }
    for (let f = 0; f <= frets; f++) {
      const x = f * fretH
      ctx.strokeStyle = '#666'
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.moveTo(x, 0)
      ctx.lineTo(x, h)
      ctx.stroke()
    }
    const scaleSet = new Set(scaleNotes(settings.root, settings.scale, 2))
    for (let s = 0; s < strings.length; s++) {
      const openNote = NOTES.indexOf(strings[s])
      for (let f = 0; f <= frets; f++) {
        const note = NOTES[(openNote + f) % 12]
        if (scaleSet.has(note)) {
          const x = f * fretH + fretH / 2
          const y = (s + 1) * stringW
          ctx.fillStyle = note === settings.root ? '#ef4444' : '#3b82f6'
          ctx.beginPath()
          ctx.arc(x, y, 7, 0, Math.PI * 2)
          ctx.fill()
          ctx.fillStyle = '#fff'
          ctx.font = '9px sans-serif'
          ctx.textAlign = 'center'
          ctx.textBaseline = 'middle'
          ctx.fillText(String((f % 4) + 1), x, y)
        }
      }
    }
  }, [settings.root, settings.scale])

  const renderPattern = useCallback((ctx: CanvasRenderingContext2D, w: number, h: number) => {
    ctx.fillStyle = '#0f172a'
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = '#e2e8f0'
    ctx.font = '16px monospace'
    ctx.textAlign = 'left'
    ctx.textBaseline = 'top'
    let y = 20
    const step = 24
    const patternText = notes.map((n, i) => `${i + 1}:${displayNote(n)}`).join('  ')
    ctx.fillText(patternText, 20, y)
    y += step
    ctx.fillStyle = '#93c5fd'
    ctx.fillText('Ascending: 1-2-3-4-5-6-7-8 (repeat per octave)', 20, y)
    y += step
    ctx.fillStyle = '#fca5a5'
    ctx.fillText('Descending: 8-7-6-5-4-3-2-1 (reverse)', 20, y)
    y += step
    ctx.fillStyle = '#e2e8f0'
    ctx.fillText('Fingers: 1=index, 2=middle, 3=ring, 4=pinky', 20, y)
  }, [notes, displayNote])

  const renderChart = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const w = 800
    const h = 300
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, w, h)
    if (settings.instrument === 'piano') renderPiano(ctx, w, h)
    else if (settings.instrument === 'guitar') renderGuitar(ctx, w, h)
    else renderPattern(ctx, w, h)
    const url = canvas.toDataURL('image/png')
    setImageUrl(url)
  }, [renderPiano, renderGuitar, renderPattern, settings.instrument])

  const exportSvg = useCallback(() => {
    const svg = `<svg width="800" height="300" xmlns="http://www.w3.org/2000/svg">
      <rect width="800" height="300" fill="white"/>
      <text x="20" y="40" font-size="18" font-family="sans-serif">${settings.instrument} — ${settings.scale} scale in ${settings.root}</text>
      <text x="20" y="70" font-size="14" font-family="sans-serif">${notes.map(displayNote).join(' ')}</text>
      <text x="20" y="100" font-size="14" font-family="sans-serif">Fingers: ${notes.map((_, i) => i + 1).join('-')}</text>
      <text x="20" y="130" font-size="14" font-family="sans-serif">Ascending: ${notes.map((_, i) => i + 1).join('-')}</text>
      <text x="20" y="160" font-size="14" font-family="sans-serif">Descending: ${notes.map((_, i) => notes.length - i).join('-')}</text>
    </svg>`
    const blob = new Blob([svg], { type: 'image/svg+xml' })
    downloadBlob(blob, `scale-fingering-${settings.instrument}-${settings.scale}-${settings.root}.svg`)
    toast.success('SVG downloaded')
  }, [settings, notes, displayNote])

  const exportPng = useCallback(() => {
    renderChart()
    const canvas = canvasRef.current
    if (!canvas) return
    canvas.toBlob((blob) => {
      if (blob) {
        downloadBlob(blob, `scale-fingering-${settings.instrument}-${settings.scale}-${settings.root}.png`)
        toast.success('PNG downloaded')
      }
    }, 'image/png')
  }, [renderChart, settings])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="This chart renders entirely in your browser with the Canvas API — nothing leaves this device." />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="instrument">Instrument</Label>
          <Select value={settings.instrument} onValueChange={(v) => set({ instrument: v })}>
            <SelectTrigger id="instrument" className="min-h-11"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="piano">Piano</SelectItem>
              <SelectItem value="guitar">Guitar</SelectItem>
              <SelectItem value="violin">Violin</SelectItem>
              <SelectItem value="flute">Flute</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="scale">Scale</Label>
          <Select value={settings.scale} onValueChange={(v) => set({ scale: v })}>
            <SelectTrigger id="scale" className="min-h-11"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="major">Major</SelectItem>
              <SelectItem value="minor">Natural Minor</SelectItem>
              <SelectItem value="dorian">Dorian</SelectItem>
              <SelectItem value="phrygian">Phrygian</SelectItem>
              <SelectItem value="lydian">Lydian</SelectItem>
              <SelectItem value="mixolydian">Mixolydian</SelectItem>
              <SelectItem value="locrian">Locrian</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="root">Starting Pitch</Label>
          <Select value={settings.root} onValueChange={(v) => set({ root: v })}>
            <SelectTrigger id="root" className="min-h-11"><SelectValue /></SelectTrigger>
            <SelectContent>
              {NOTES.map((n) => (
                <SelectItem key={n} value={n}>{displayNote(n)}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="octaves">Octaves</Label>
          <Select value={String(settings.octaves)} onValueChange={(v) => set({ octaves: Number(v) })}>
            <SelectTrigger id="octaves" className="min-h-11"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="1">1 octave</SelectItem>
              <SelectItem value="2">2 octaves</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <Switch id="enharmonic" checked={settings.enharmonic} onCheckedChange={(v) => set({ enharmonic: v })} />
          <Label htmlFor="enharmonic">Use enharmonic spellings (F# → Gb)</Label>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={renderChart} className="min-h-11">Render Chart</Button>
        <Button variant="outline" onClick={exportSvg} className="min-h-11">Export SVG</Button>
        <Button variant="outline" onClick={exportPng} className="min-h-11">Export PNG</Button>
        <Button variant="ghost" onClick={() => copyWithFeedback(notes.map(displayNote).join(' '))} className="min-h-11">Copy Notes</Button>
      </div>
      <canvas ref={canvasRef} className="hidden" />
      {imageUrl && (
        <div className="space-y-2">
          <p className="text-sm text-muted-foreground">Preview:</p>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={imageUrl} alt="Scale fingering chart preview" className="w-full rounded-md border" />
        </div>
      )}
    </div>
  )
}
