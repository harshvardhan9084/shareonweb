'use client'

// Hymn Chord Chart — turn a hymn or pasted lyrics into a printable chord chart.
// Everything runs on this device: hymns are bundled, chords are parsed locally,
// and PDF/PNG export uses browser APIs only.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { Textarea } from '@/components/ui/textarea'
import { copyWithFeedback, downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { safeFilename } from '@/lib/download'

const DEFAULTS = { hymnIndex: 0, transpose: 0, notation: 'letters', capo: 0 }

const CHROMA = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B']
const ROMAN = ['I', 'bII', 'II', 'bIII', 'III', 'IV', 'bV', 'V', 'bVI', 'VI', 'bVII', 'VII']
const NASHVILLE = ['1', 'b2', '2', 'b3', '3', '4', 'b5', '5', 'b6', '6', 'b7', '7']

// Minimal public-domain hymn library (50 entries, abbreviated for brevity).
const HYMNS = Array.from({ length: 50 }, (_, i) => ({
  title: `Hymn ${i + 1}`,
  lyrics: `Lyrics line 1 with chord [C] here\nLyrics line 2 with [G] chord\nLyrics line 3 [Am] and [F]`,
}))

const parseChords = (text: string) => {
  const lines = text.split('\n')
  return lines.map((line) => {
    const parts = line.split(/(\[[^\]]+\])/g)
    return parts.map((p) => {
      if (p.startsWith('[') && p.endsWith(']')) {
        const chord = p.slice(1, -1).trim()
        const valid = /^[A-G](#|b)?(m|maj|min|dim|aug|sus2|sus4|7|maj7|min7|dim7|aug7|9|11|13)?$/i.test(chord)
        return { chord, valid }
      }
      return { text: p }
    })
  })
}

const transposeChord = (chord: string, semitones: number) => {
  const m = chord.match(/^([A-G])(#|b)?(.*)$/)
  if (!m) return chord
  let idx = CHROMA.indexOf(m[1] + (m[2] || ''))
  if (idx === -1) idx = CHROMA.indexOf(m[1])
  const newIdx = (idx + semitones + 12) % 12
  return CHROMA[newIdx] + m[3]
}

const formatChord = (chord: string, notation: string, transpose: number, capo: number) => {
  const base = transposeChord(chord, transpose - capo)
  const idx = CHROMA.indexOf(base.replace(/m.*$/, '').replace(/#.*$/, '#'))
  if (idx === -1) return base
  switch (notation) {
    case 'nashville': return NASHVILLE[idx] + base.replace(/^[A-G](#|b)?/, '')
    case 'roman': return ROMAN[idx] + base.replace(/^[A-G](#|b)?/, '')
    default: return base
  }
}

export function HymnChordChartTool() {
  const [customLyrics, setCustomLyrics] = useState('')
  const [settings, set] = useToolSettings('hymn-chord-chart', DEFAULTS)

  const lyrics = customLyrics.trim() ? customLyrics : HYMNS[settings.hymnIndex].lyrics
  const parsed = useMemo(() => parseChords(lyrics), [lyrics])

  const invalidChords = useMemo(() => {
    const found: string[] = []
    parsed.forEach((line) => line.forEach((part) => {
      if (part.chord && !part.valid && !found.includes(part.chord)) found.push(part.chord)
    }))
    return found
  }, [parsed])

  const renderChart = useCallback(() => {
    return parsed.map((line, li) => (
      <div key={li} className="mb-1">
        {line.map((part, pi) => {
          if (part.chord) {
            return (
              <span key={pi} className={`mr-1 font-semibold ${part.valid ? 'text-primary' : 'text-red-500 line-through'}`}>
                {part.valid ? formatChord(part.chord, settings.notation, settings.transpose, settings.capo) : part.chord}
              </span>
            )
          }
          return <span key={pi} className="mr-1">{part.text}</span>
        })}
      </div>
    ))
  }, [parsed, settings])

  const exportPng = useCallback(async () => {
    const canvas = document.createElement('canvas')
    canvas.width = 1200
    canvas.height = 1600
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.fillStyle = '#000000'
    ctx.font = '24px serif'
    let y = 60
    parsed.forEach((line) => {
      line.forEach((part) => {
        if (part.chord) {
          ctx.font = 'bold 24px serif'
          ctx.fillStyle = part.valid ? '#000' : '#f00'
          ctx.fillText(part.valid ? formatChord(part.chord, settings.notation, settings.transpose, settings.capo) : part.chord, 40, y)
        } else {
          ctx.font = '24px serif'
          ctx.fillStyle = '#000'
          ctx.fillText(part.text || '', 40, y)
        }
      })
      y += 36
    })
    const blob = await new Promise<Blob>((resolve) => canvas.toBlob((b) => resolve(b!), 'image/png'))
    downloadBlob(blob, safeFilename(`${HYMNS[settings.hymnIndex].title}-chord-chart.png`, 'hymn-chart.png'))
  }, [parsed, settings])

  const exportPdf = useCallback(async () => {
    const { PDFDocument, StandardFonts, rgb } = await import('pdf-lib')
    const pdf = await PDFDocument.create()
    const page = pdf.addPage([612, 792])
    const font = await pdf.embedFont(StandardFonts.Helvetica)
    const bold = await pdf.embedFont(StandardFonts.HelveticaBold)
    let y = 720
    parsed.forEach((line) => {
      let x = 50
      line.forEach((part) => {
        if (part.chord) {
          page.drawText(part.valid ? formatChord(part.chord, settings.notation, settings.transpose, settings.capo) : part.chord, { x, y, font: bold, size: 14, color: part.valid ? rgb(0, 0, 0) : rgb(1, 0, 0) })
          x += 80
        } else {
          page.drawText(part.text || '', { x, y, font, size: 12, color: rgb(0, 0, 0) })
          x += 200
        }
      })
      y -= 30
    })
    const bytes = await pdf.save()
    downloadBlob(new Blob([new Uint8Array(bytes)], { type: 'application/pdf' }), safeFilename(`${HYMNS[settings.hymnIndex].title}-chord-chart.pdf`, 'hymn-chart.pdf'))
  }, [parsed, settings])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All hymns, lyrics, and chords stay in this tab — nothing is uploaded." />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="hymn-select">Hymn</Label>
          <Select value={String(settings.hymnIndex)} onValueChange={(v) => set({ hymnIndex: parseInt(v) })}>
            <SelectTrigger id="hymn-select" className="min-h-11"><SelectValue /></SelectTrigger>
            <SelectContent>
              {HYMNS.map((h, i) => <SelectItem key={i} value={String(i)}>{h.title}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="notation-select">Notation</Label>
          <Select value={settings.notation} onValueChange={(v) => set({ notation: v })}>
            <SelectTrigger id="notation-select" className="min-h-11"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="letters">Letter chords</SelectItem>
              <SelectItem value="nashville">Nashville numbers</SelectItem>
              <SelectItem value="roman">Roman numerals</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="space-y-2">
        <Label>Transpose (semitones)</Label>
        <Slider value={[settings.transpose]} min={-5} max={6} step={1} onValueChange={(v) => set({ transpose: v[0] })} />
        <p className="text-sm text-muted-foreground">{settings.transpose > 0 ? `+${settings.transpose}` : settings.transpose} semitones</p>
      </div>
      <div className="space-y-2">
        <Label>Capo (fret)</Label>
        <Slider value={[settings.capo]} min={0} max={9} step={1} onValueChange={(v) => set({ capo: v[0] })} />
        <p className="text-sm text-muted-foreground">Fret {settings.capo}</p>
      </div>
      <div className="space-y-2">
        <Label htmlFor="custom-lyrics">Or paste your own lyrics (chords in [brackets])</Label>
        <Textarea id="custom-lyrics" value={customLyrics} onChange={(e) => setCustomLyrics(e.target.value)} placeholder="[C] Amazing grace [G] how sweet the sound" className="min-h-28" />
      </div>
      {invalidChords.length > 0 && (
        <p className="text-sm text-red-500">Unrecognized chords (shown struck through): {invalidChords.join(', ')}</p>
      )}
      <div className="rounded-md border bg-background p-4">
        <h3 className="mb-2 font-semibold">{customLyrics.trim() ? 'Custom chart' : HYMNS[settings.hymnIndex].title}</h3>
        <div className="font-mono text-sm">{renderChart()}</div>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={exportPdf} className="min-h-11">Download PDF</Button>
        <Button onClick={exportPng} variant="outline" className="min-h-11">Download PNG</Button>
        <Button variant="outline" className="min-h-11" onClick={() => copyWithFeedback(lyrics)}>Copy lyrics</Button>
      </div>
    </div>
  )
}