'use client'

// MIDI Note Heatmap — parses a MIDI file in the browser and renders a
// heatmap of note frequencies over time, with velocity mapped to color.
// All parsing happens locally with the FileReader API; nothing is uploaded.

import { useCallback, useMemo, useRef, useState, useEffect } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { DropZone, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {}

type MidiEvent = { delta: number; type: number; data: number[] }
type MidiTrack = { events: MidiEvent[]; name: string }

interface ParsedMidi {
  tracks: MidiTrack[]
  timeDivision: number
}

function parseVarLen(data: Uint8Array, offset: number): { value: number; next: number } {
  let value = 0
  let i = offset
  while (i < data.length) {
    const byte = data[i]
    value = (value << 7) | (byte & 0x7f)
    i++
    if (!(byte & 0x80)) break
  }
  return { value, next: i }
}

function parseMidi(bytes: Uint8Array): ParsedMidi {
  if (bytes.length < 14) throw new Error('File too short to be MIDI')
  const header = String.fromCharCode(...bytes.slice(0, 4))
  if (header !== 'MThd') throw new Error('Not a valid MIDI file')
  const trackCount = (bytes[10] << 8) | bytes[11]
  const timeDivision = (bytes[12] << 8) | bytes[13]
  const tracks: MidiTrack[] = []
  let offset = 14
  for (let t = 0; t < trackCount; t++) {
    if (offset + 8 > bytes.length) break
    const chunkType = String.fromCharCode(...bytes.slice(offset, offset + 4))
    if (chunkType !== 'MTrk') {
      const len = (bytes[offset + 4] << 24) | (bytes[offset + 5] << 16) | (bytes[offset + 6] << 8) | bytes[offset + 7]
      offset += 8 + len
      continue
    }
    const len = (bytes[offset + 4] << 24) | (bytes[offset + 5] << 16) | (bytes[offset + 6] << 8) | bytes[offset + 7]
    const end = offset + 8 + len
    offset += 8
    const events: MidiEvent[] = []
    let runningStatus = 0
    while (offset < end) {
      const { value: delta, next: nextDelta } = parseVarLen(bytes, offset)
      offset = nextDelta
      let type = bytes[offset]
      if (type & 0x80) {
        runningStatus = type
        offset++
      } else {
        type = runningStatus
      }
      const data: number[] = []
      const typeHigh = type & 0xf0
      if (typeHigh === 0xf0) {
        if (type === 0xff) {
          offset++
          const { value: metaLen, next: nextMeta } = parseVarLen(bytes, offset)
          offset = nextMeta
          data.push(...bytes.slice(offset, offset + metaLen))
          offset += metaLen
        } else if (type === 0xf0 || type === 0xf7) {
          const { value: sysexLen, next: nextSysex } = parseVarLen(bytes, offset)
          offset = nextSysex
          data.push(...bytes.slice(offset, offset + sysexLen))
          offset += sysexLen
        }
      } else {
        const dataLen = typeHigh === 0xc0 || typeHigh === 0xd0 ? 1 : 2
        data.push(...bytes.slice(offset, offset + dataLen))
        offset += dataLen
      }
      events.push({ delta, type, data })
    }
    let name = `Track ${t + 1}`
    for (const ev of events) {
      if (ev.type === 0xff && ev.data[0] === 0x03) {
        const text = String.fromCharCode(...ev.data.slice(1))
        if (text.trim()) { name = text.trim(); break }
      }
    }
    tracks.push({ events, name })
  }
  return { tracks, timeDivision: timeDivision & 0x7fff }
}

function getNoteStats(track: MidiTrack) {
  let totalNotes = 0
  const pitches = new Set<number>()
  let velocitySum = 0
  let velocityCount = 0
  for (const ev of track.events) {
    const typeHigh = ev.type & 0xf0
    if (typeHigh === 0x90 && ev.data[2] > 0) {
      totalNotes++
      pitches.add(ev.data[0])
      velocitySum += ev.data[2]
      velocityCount++
    }
  }
  return {
    totalNotes,
    uniquePitches: pitches.size,
    avgVelocity: velocityCount ? velocitySum / velocityCount : 0,
  }
}

export function MidiNoteHeatmapTool() {
  const [settings, set] = useToolSettings('midi-note-heatmap', DEFAULTS)
  const [fileName, setFileName] = useState('')
  const [parsed, setParsed] = useState<ParsedMidi | null>(null)
  const [enabledTracks, setEnabledTracks] = useState<boolean[]>([])
  const canvasRef = useRef<HTMLCanvasElement>(null)

  const handleFiles = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const bytes = new Uint8Array(reader.result as ArrayBuffer)
        const midi = parseMidi(bytes)
        setParsed(midi)
        setEnabledTracks(midi.tracks.map(() => true))
        setFileName(file.name)
      } catch {
        toast.error('Could not parse this file as MIDI.')
      }
    }
    reader.onerror = () => toast.error('Failed to read the file.')
    reader.readAsArrayBuffer(file)
  }, [])

  const stats = useMemo(() => {
    if (!parsed) return null
    const enabled = parsed.tracks.filter((_, i) => enabledTracks[i])
    let totalNotes = 0
    let uniquePitches = 0
    let velocitySum = 0
    let velocityCount = 0
    const pitchSet = new Set<number>()
    for (const track of enabled) {
      const s = getNoteStats(track)
      totalNotes += s.totalNotes
      uniquePitches += s.uniquePitches
      velocitySum += s.avgVelocity * s.totalNotes
      velocityCount += s.totalNotes
      for (const ev of track.events) {
        const typeHigh = ev.type & 0xf0
        if (typeHigh === 0x90 && ev.data[2] > 0) pitchSet.add(ev.data[0])
      }
    }
    return {
      totalNotes,
      uniquePitches: pitchSet.size,
      avgVelocity: velocityCount ? velocitySum / velocityCount : 0,
    }
  }, [parsed, enabledTracks])

  const drawHeatmap = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas || !parsed) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const width = canvas.width
    const height = canvas.height
    ctx.fillStyle = 'hsl(var(--background))'
    ctx.fillRect(0, 0, width, height)
    const enabled = parsed.tracks.filter((_, i) => enabledTracks[i])
    const maxTime = Math.max(1, ...enabled.flatMap(t => {
      let time = 0
      return t.events.map(ev => { time += ev.delta; return time })
    }))
    const gridW = 128
    const gridH = 128
    const cellW = width / gridW
    const cellH = height / gridH
    const counts = Array.from({ length: gridH }, () => new Array(gridW).fill(0))
    const velocities = Array.from({ length: gridH }, () => new Array(gridW).fill(0))
    for (const track of enabled) {
      let time = 0
      for (const ev of track.events) {
        time += ev.delta
        const typeHigh = ev.type & 0xf0
        if (typeHigh === 0x90 && ev.data[2] > 0) {
          const note = ev.data[0]
          const vel = ev.data[2]
          const x = Math.min(gridW - 1, Math.floor((time / maxTime) * gridW))
          const y = Math.min(gridH - 1, Math.floor((note / 127) * gridH))
          counts[y][x]++
          velocities[y][x] += vel
        }
      }
    }
    let maxCount = 1
    for (let y = 0; y < gridH; y++) {
      for (let x = 0; x < gridW; x++) {
        if (counts[y][x] > maxCount) maxCount = counts[y][x]
      }
    }
    for (let y = 0; y < gridH; y++) {
      for (let x = 0; x < gridW; x++) {
        const count = counts[y][x]
        if (!count) continue
        const intensity = count / maxCount
        const avgVel = velocities[y][x] / count
        const r = Math.round(20 + 200 * intensity)
        const g = Math.round(40 + 100 * (avgVel / 127))
        const b = Math.round(60 + 180 * (1 - intensity))
        ctx.fillStyle = `rgb(${r},${g},${b})`
        ctx.fillRect(x * cellW, y * cellH, cellW + 1, cellH + 1)
      }
    }
  }, [parsed, enabledTracks])

  useEffect(() => {
    drawHeatmap()
  }, [drawHeatmap])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your MIDI file is parsed in this tab and never leaves your device." />
      {!parsed ? (
        <DropZone
          onFiles={handleFiles}
          title="Drop a MIDI file here"
          hint="or click to browse — .mid files only"
          accept=".mid,.midi"
          multiple={false}
        />
      ) : (
        <>
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">{fileName}</p>
              <p className="text-xs text-muted-foreground">MIDI Note Heatmap</p>
            </div>
            <Button variant="outline" size="sm" className="min-h-11" onClick={() => { setParsed(null); setEnabledTracks([]); setFileName('') }}>
              New file
            </Button>
          </div>
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Heatmap</CardTitle>
            </CardHeader>
            <CardContent>
              <canvas ref={canvasRef} width={600} height={400} className="w-full rounded-md border" />
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Tracks</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {parsed.tracks.map((track, i) => (
                <div key={i} className="flex items-center justify-between gap-2">
                  <Label htmlFor={`track-${i}`} className="truncate text-sm">{track.name}</Label>
                  <Switch
                    id={`track-${i}`}
                    checked={enabledTracks[i] ?? false}
                    onCheckedChange={(checked) => {
                      const next = [...enabledTracks]
                      next[i] = checked
                      setEnabledTracks(next)
                    }}
                  />
                </div>
              ))}
            </CardContent>
          </Card>
          {stats && (
            <div className="grid grid-cols-3 gap-2">
              <Card>
                <CardContent className="pt-4 text-center">
                  <p className="text-2xl font-bold">{stats.totalNotes}</p>
                  <p className="text-xs text-muted-foreground">Total notes</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-4 text-center">
                  <p className="text-2xl font-bold">{stats.uniquePitches}</p>
                  <p className="text-xs text-muted-foreground">Unique pitches</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-4 text-center">
                  <p className="text-2xl font-bold">{stats.avgVelocity.toFixed(0)}</p>
                  <p className="text-xs text-muted-foreground">Avg velocity</p>
                </CardContent>
              </Card>
            </div>
          )}
        </>
      )}
    </div>
  )
}
