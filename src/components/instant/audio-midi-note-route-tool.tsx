'use client'

// MIDI Note Router — parses SMF type 0/1 MIDI files in the browser,
// draws a piano-roll canvas, lets you click notes for a sine preview,
// and exports the note list as JSON or CSV. Everything stays on-device.

import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Card, CardContent } from '@/components/ui/card'
import { downloadBlob, DropZone, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  chordRoot: 'C',
  chordType: 'maj',
  reassign: false,
}

interface NoteEvent {
  pitch: number
  start: number // in ticks
  end: number
  velocity: number
  channel: number
}

interface ParsedMidi {
  notes: NoteEvent[]
  ticksPerBeat: number
  format: number
  trackCount: number
}

const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']

function parseVarInt(data: Uint8Array, offset: number): { value: number; offset: number } {
  let value = 0
  let i = offset
  for (let count = 0; count < 4; count++) {
    const byte = data[i++]
    value = (value << 7) | (byte & 0x7f)
    if (!(byte & 0x80)) break
  }
  return { value, offset: i }
}

function readUint16(data: Uint8Array, offset: number): number {
  return (data[offset] << 8) | data[offset + 1]
}

function parseMidi(buffer: ArrayBuffer): ParsedMidi {
  const data = new Uint8Array(buffer)
  if (data.length < 14) throw new Error('File is too small to be a MIDI file.')
  if (String.fromCharCode(...data.slice(0, 4)) !== 'MThd') throw new Error('Not a valid MIDI file (missing MThd header).')
  const format = readUint16(data, 8)
  if (format > 1) throw new Error(`MIDI type ${format} is not supported. Only type 0 and 1 are supported.`)
  const trackCount = readUint16(data, 10)
  const ticksPerBeat = readUint16(data, 12)
  if (ticksPerBeat === 0) throw new Error('SMPTE time division is not supported.')

  const notes: NoteEvent[] = []
  let offset = 14
  let runningStatus = 0

  for (let t = 0; t < trackCount; t++) {
    if (offset + 8 > data.length || String.fromCharCode(...data.slice(offset, offset + 4)) !== 'MTrk') throw new Error('Corrupt MIDI track header.')
    const length = readUint16(data, offset + 4)
    offset += 8
    const end = Math.min(offset + length, data.length)
    let trackTime = 0
    const activeNotes = new Map<number, { start: number; velocity: number; channel: number }>()

    while (offset < end) {
      const delta = parseVarInt(data, offset)
      offset = delta.offset
      trackTime += delta.value

      if (offset >= data.length) break

      let status = data[offset]
      if (status & 0x80) {
        runningStatus = status
        offset++
      } else {
        status = runningStatus
      }

      const type = status & 0xf0
      const channel = status & 0x0f

      if (type === 0x90 || type === 0x80) {
        if (offset + 2 > data.length) break
        const pitch = data[offset]
        const velocity = data[offset + 1]
        offset += 2
        if (type === 0x90 && velocity > 0) {
          activeNotes.set(pitch, { start: trackTime, velocity, channel })
        } else {
          const note = activeNotes.get(pitch)
          if (note) {
            notes.push({ pitch, start: note.start, end: trackTime, velocity: note.velocity, channel: note.channel })
            activeNotes.delete(pitch)
          }
        }
      } else if (type === 0xc0 || type === 0xd0) {
        if (offset + 1 > data.length) break
        offset += 1
      } else {
        if (offset + 2 > data.length) break
        offset += 2
      }
    }

    for (const [pitch, note] of activeNotes) {
      notes.push({ pitch, start: note.start, end: trackTime, velocity: note.velocity, channel: note.channel })
    }
  }

  if (notes.length === 0) throw new Error('No notes found in this MIDI file.')
  return { notes, ticksPerBeat, format, trackCount }
}

function pitchToName(pitch: number): string {
  return `${NOTE_NAMES[pitch % 12]}${Math.floor(pitch / 12) - 1}`
}

const CHORD_INTERVALS: Record<string, number[]> = {
  maj: [0, 4, 7],
  min: [0, 3, 7],
  dim: [0, 3, 6],
  aug: [0, 4, 8],
  sus2: [0, 2, 7],
  sus4: [0, 5, 7],
}

const ROOT_PITCHES: Record<string, number> = {
  C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11,
}

function getChordPitches(root: string, type: string): number[] {
  const base = ROOT_PITCHES[root]
  const intervals = CHORD_INTERVALS[type] || CHORD_INTERVALS.maj
  return intervals.map((i) => base + i)
}

function applyChordMap(note: NoteEvent, root: string, type: string): NoteEvent {
  const chord = getChordPitches(root, type)
  const pitchClass = note.pitch % 12
  const octave = Math.floor(note.pitch / 12)
  let best = note.pitch
  let bestDist = Infinity
  for (const cp of chord) {
    const candidate = octave * 12 + cp
    const dist = Math.abs(candidate - note.pitch)
    if (dist < bestDist) {
      bestDist = dist
      best = candidate
    }
  }
  return { ...note, pitch: best }
}

function noteToCsv(note: NoteEvent): string {
  return `${pitchToName(note.pitch)},${note.pitch},${note.start},${note.end},${note.velocity},${note.channel}`
}

export function AudioMidiNoteRouteTool() {
  const [settings, set] = useToolSettings('audio-midi-note-route', DEFAULTS)
  const [notes, setNotes] = useState<NoteEvent[]>([])
  const [fileName, setFileName] = useState('')
  const [selectedNote, setSelectedNote] = useState<NoteEvent | null>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const audioCtxRef = useRef<AudioContext | null>(null)

  const handleFiles = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) return
    if (file.size > 50 * 1024 * 1024) {
      toast.error('File is too large (max 50MB).')
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const parsed = parseMidi(reader.result as ArrayBuffer)
        setNotes(parsed.notes)
        setFileName(file.name)
        setSelectedNote(null)
        toast.success(`Parsed ${parsed.notes.length} notes from ${file.name}`)
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to parse MIDI file.')
      }
    }
    reader.onerror = () => toast.error('Failed to read the file.')
    reader.readAsArrayBuffer(file)
  }, [])

  const playNote = useCallback((note: NoteEvent) => {
    if (!audioCtxRef.current) audioCtxRef.current = new AudioContext()
    const ctx = audioCtxRef.current
    const freq = 440 * Math.pow(2, (note.pitch - 69) / 12)
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.value = freq
    const duration = Math.max(0.15, (note.end - note.start) / 1000)
    gain.gain.setValueAtTime(0.001, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.3, ctx.currentTime + 0.02)
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration)
    osc.connect(gain).connect(ctx.destination)
    osc.start()
    osc.stop(ctx.currentTime + duration + 0.05)
  }, [])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || notes.length === 0) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const dpr = window.devicePixelRatio || 1
    const width = 800
    const height = 360
    canvas.width = width * dpr
    canvas.height = height * dpr
    canvas.style.width = '100%'
    canvas.style.height = `${height}px`
    ctx.scale(dpr, dpr)

    const minPitch = Math.min(...notes.map((n) => n.pitch)) - 2
    const maxPitch = Math.max(...notes.map((n) => n.pitch)) + 2
    const maxTime = Math.max(...notes.map((n) => n.end))
    const pitchRange = Math.max(12, maxPitch - minPitch)
    const timeRange = Math.max(1, maxTime)

    ctx.fillStyle = 'hsl(var(--background))'
    ctx.fillRect(0, 0, width, height)

    for (let p = minPitch; p <= maxPitch; p++) {
      const y = height - ((p - minPitch) / pitchRange) * height
      ctx.strokeStyle = p % 12 === 0 ? 'rgba(0,0,0,0.3)' : 'rgba(0,0,0,0.08)'
      ctx.beginPath()
      ctx.moveTo(0, y)
      ctx.lineTo(width, y)
      ctx.stroke()
    }

    const colors = ['#f43f5e', '#8b5cf6', '#06b6d4', '#10b981', '#f59e0b', '#3b82f6', '#ec4899', '#84cc16']

    for (const note of notes) {
      const x = (note.start / timeRange) * width
      const w = Math.max(2, ((note.end - note.start) / timeRange) * width)
      const y = height - ((note.pitch - minPitch) / pitchRange) * height
      const h = Math.max(3, height / pitchRange - 2)
      const alpha = 0.4 + (note.velocity / 127) * 0.6
      ctx.fillStyle = colors[note.channel % colors.length]
      ctx.globalAlpha = alpha
      ctx.fillRect(x, y - h, w, h)
      ctx.strokeStyle = 'rgba(0,0,0,0.2)'
      ctx.strokeRect(x, y - h, w, h)
    }
    ctx.globalAlpha = 1
  }, [notes])

  const handleCanvasClick = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current
    if (!canvas || notes.length === 0) return
    const rect = canvas.getBoundingClientRect()
    const x = ((e.clientX - rect.left) / rect.width) * 800
    const y = ((e.clientY - rect.top) / rect.height) * 360
    const minPitch = Math.min(...notes.map((n) => n.pitch)) - 2
    const maxPitch = Math.max(...notes.map((n) => n.pitch)) + 2
    const maxTime = Math.max(...notes.map((n) => n.end))
    const pitchRange = Math.max(12, maxPitch - minPitch)
    const timeRange = Math.max(1, maxTime)

    let best: NoteEvent | null = null
    let bestDist = Infinity
    for (const note of notes) {
      const nx = (note.start / timeRange) * 800
      const nw = Math.max(2, ((note.end - note.start) / timeRange) * 800)
      const ny = 360 - ((note.pitch - minPitch) / pitchRange) * 360
      const nh = Math.max(3, 360 / pitchRange - 2)
      if (x >= nx - 4 && x <= nx + nw + 4 && y >= ny - nh - 4 && y <= ny + 4) {
        const dist = Math.hypot(x - (nx + nw / 2), y - (ny - nh / 2))
        if (dist < bestDist) {
          bestDist = dist
          best = note
        }
      }
    }
    if (best) {
      setSelectedNote(best)
      playNote(best)
    }
  }, [notes, playNote])

  const exportJson = useCallback(() => {
    if (notes.length === 0) {
      toast.error('No notes to export. Parse a MIDI file first.')
      return
    }
    const data = notes.map((n) => ({
      note: pitchToName(n.pitch),
      pitch: n.pitch,
      startTick: n.start,
      endTick: n.end,
      velocity: n.velocity,
      channel: n.channel,
    }))
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    downloadBlob(blob, `${fileName.replace(/\.midi?$/i, '') || 'midi'}-notes.json`)
  }, [notes, fileName])

  const exportCsv = useCallback(() => {
    if (notes.length === 0) {
      toast.error('No notes to export. Parse a MIDI file first.')
      return
    }
    const header = 'note,pitch,startTick,endTick,velocity,channel\n'
    const csv = header + notes.map(noteToCsv).join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    downloadBlob(blob, `${fileName.replace(/\.midi?$/i, '') || 'midi'}-notes.csv`)
  }, [notes, fileName])

  const displayedNotes = settings.reassign ? notes.map((n) => applyChordMap(n, settings.chordRoot, settings.chordType)) : notes

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="The MIDI file is parsed in this tab. Nothing is uploaded to any server." />
      <DropZone onFiles={handleFiles} title="Drop a MIDI file here" hint="SMF type 0 or 1, .mid or .midi" accept=".mid,.midi" multiple={false} />

      {notes.length > 0 && (
        <Card>
          <CardContent className="space-y-4 pt-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm font-medium">{fileName}</p>
                <p className="text-xs text-muted-foreground">{notes.length} notes extracted</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" size="sm" className="min-h-11" onClick={exportJson}>Export JSON</Button>
                <Button variant="outline" size="sm" className="min-h-11" onClick={exportCsv}>Export CSV</Button>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="chord-root">Chord map (optional reassignment)</Label>
              <div className="flex flex-wrap items-end gap-3">
                <Select value={settings.chordRoot} onValueChange={(v) => set({ chordRoot: v })}>
                  <SelectTrigger id="chord-root" className="w-28 min-h-11"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {Object.keys(ROOT_PITCHES).map((r) => (
                      <SelectItem key={r} value={r}>{r}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select value={settings.chordType} onValueChange={(v) => set({ chordType: v })}>
                  <SelectTrigger id="chord-type" className="w-32 min-h-11"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {Object.keys(CHORD_INTERVALS).map((t) => (
                      <SelectItem key={t} value={t}>{t}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button variant="secondary" size="sm" className="min-h-11" onClick={() => set({ reassign: !settings.reassign })}>
                  {settings.reassign ? 'Reassignment on' : 'Reassignment off'}
                </Button>
              </div>
            </div>

            <canvas ref={canvasRef} onClick={handleCanvasClick} className="w-full cursor-pointer rounded-md border border-border" aria-label="Piano roll visualization of MIDI notes" />

            {selectedNote && (
              <div className="grid grid-cols-2 gap-2 rounded-md border border-border p-3 text-sm sm:grid-cols-3">
                <div><span className="text-muted-foreground">Note:</span> {pitchToName(selectedNote.pitch)} ({selectedNote.pitch})</div>
                <div><span className="text-muted-foreground">Start:</span> tick {selectedNote.start}</div>
                <div><span className="text-muted-foreground">End:</span> tick {selectedNote.end}</div>
                <div><span className="text-muted-foreground">Velocity:</span> {selectedNote.velocity}</div>
                <div><span className="text-muted-foreground">Channel:</span> {selectedNote.channel}</div>
                <div><span className="text-muted-foreground">Duration:</span> {selectedNote.end - selectedNote.start} ticks</div>
              </div>
            )}

            {settings.reassign && (
              <p className="text-xs text-muted-foreground">Pitches are snapped to the nearest note in the {settings.chordRoot} {settings.chordType} chord.</p>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  )
}
