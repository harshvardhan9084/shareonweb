'use client'

// MIDI Inspector — a Standard MIDI File (.mid/.midi) parser written by hand,
// byte by byte, no library. Everything runs in this tab.
//
// THE FORMAT, briefly: a SMF is a sequence of chunks. The header chunk (MThd)
// carries format (0 = single track, 1 = multitrack, 2 = sequence of patterns),
// a declared track count, and the division: either PPQ (pulses/quarter note,
// high bit clear) or SMPTE (negative frames-per-second + ticks per frame, high
// bit set). Each track chunk (MTrk) is a stream of events, each preceded by a
// delta-time in MIDI variable-length quantity (7 bits per byte, high bit
// marks continuation). Channel messages can use RUNNING STATUS — the status
// byte is omitted when it repeats, so the parser must remember it. Meta
// events (FF <type> <VLQ length> <data>) carry tempo (FF 51, microseconds per
// quarter note), time signature (FF 58, numerator + 2^denominator), track
// name (FF 03) and end-of-track (FF 2F). System exclusive (F0/F7) events are
// length-prefixed and skipped. Note-On with velocity 0 means Note-Off — the
// parser handles both paths and pairs offs with their ons per channel+pitch.
//
// HONESTY: malformed chunks report the byte offset and what was expected;
// parsing continues where it is safe and says where it stopped. Orphan Note-
// Ons (no matching off) are counted and shown with zero duration. Files with
// no tempo event are measured at the 120 BPM default, and the page says so.
// The piano roll caps rendering at 20,000 notes and the note table starts at
// the first 500 — both say when they are truncating.
//
// Sample: a small valid format-1 file synthesized in this tab (a tempo/meter
// meta track plus a melody track across channels 1 and 10, with a VLQ
// encoder written here). Nothing is fetched; nothing is uploaded.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Download, FileSearch, Loader2, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { DropZone, PrivacyStrip, downloadBlob, formatBytes } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

// ------------------------------------------------------------------ limits ---

const MAX_BYTES = 10 * 1024 * 1024
const ROLL_NOTE_CAP = 20_000
const ROLL_MAX_WIDTH = 12_000
const TABLE_CHUNK = 500

const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']

function noteName(m: number): string {
  return `${NOTE_NAMES[m % 12] ?? '?'}${Math.floor(m / 12) - 1}`
}

// General MIDI program names (Level 1), indexed 0-127.
const GM_PROGRAMS = [
  'Acoustic Grand Piano', 'Bright Acoustic Piano', 'Electric Grand Piano', 'Honky-tonk Piano',
  'Electric Piano 1', 'Electric Piano 2', 'Harpsichord', 'Clavi',
  'Celesta', 'Glockenspiel', 'Music Box', 'Vibraphone',
  'Marimba', 'Xylophone', 'Tubular Bells', 'Dulcimer',
  'Drawbar Organ', 'Percussive Organ', 'Rock Organ', 'Church Organ',
  'Reed Organ', 'Accordion', 'Harmonica', 'Tango Accordion',
  'Acoustic Guitar (nylon)', 'Acoustic Guitar (steel)', 'Electric Guitar (jazz)', 'Electric Guitar (clean)',
  'Electric Guitar (muted)', 'Overdriven Guitar', 'Distortion Guitar', 'Guitar harmonics',
  'Acoustic Bass', 'Electric Bass (finger)', 'Electric Bass (pick)', 'Fretless Bass',
  'Slap Bass 1', 'Slap Bass 2', 'Synth Bass 1', 'Synth Bass 2',
  'Violin', 'Viola', 'Cello', 'Contrabass',
  'Tremolo Strings', 'Pizzicato Strings', 'Orchestral Harp', 'Timpani',
  'String Ensemble 1', 'String Ensemble 2', 'SynthStrings 1', 'SynthStrings 2',
  'Choir Aahs', 'Voice Oohs', 'Synth Voice', 'Orchestra Hit',
  'Trumpet', 'Trombone', 'Tuba', 'Muted Trumpet',
  'French Horn', 'Brass Section', 'SynthBrass 1', 'SynthBrass 2',
  'Soprano Sax', 'Alto Sax', 'Tenor Sax', 'Baritone Sax',
  'Oboe', 'English Horn', 'Bassoon', 'Clarinet',
  'Piccolo', 'Flute', 'Recorder', 'Pan Flute',
  'Blown Bottle', 'Skakuhachi', 'Whistle', 'Ocarina',
  'Lead 1 (square)', 'Lead 2 (sawtooth)', 'Lead 3 (calliope)', 'Lead 4 (chiff)',
  'Lead 5 (charang)', 'Lead 6 (voice)', 'Lead 7 (fifths)', 'Lead 8 (bass + lead)',
  'Pad 1 (new age)', 'Pad 2 (warm)', 'Pad 3 (polysynth)', 'Pad 4 (choir)',
  'Pad 5 (bowed)', 'Pad 6 (metallic)', 'Pad 7 (halo)', 'Pad 8 (sweep)',
  'FX 1 (rain)', 'FX 2 (soundtrack)', 'FX 3 (crystal)', 'FX 4 (atmosphere)',
  'FX 5 (brightness)', 'FX 6 (goblins)', 'FX 7 (echoes)', 'FX 8 (sci-fi)',
  'Sitar', 'Banjo', 'Shamisen', 'Koto',
  'Kalimba', 'Bag pipe', 'Fiddle', 'Shanai',
  'Tinkle Bell', 'Agogo', 'Steel Drums', 'Woodblock',
  'Taiko Drum', 'Melodic Tom', 'Synth Drum', 'Reverse Cymbal',
  'Guitar Fret Noise', 'Breath Noise', 'Seashore', 'Bird Tweet',
  'Telephone Ring', 'Helicopter', 'Applause', 'Gunshot',
]

// General MIDI percussion names for channel 10, keyed by note number.
const GM_DRUMS: Record<number, string> = {
  35: 'Acoustic Bass Drum', 36: 'Bass Drum 1', 37: 'Side Stick', 38: 'Acoustic Snare',
  39: 'Hand Clap', 40: 'Electric Snare', 41: 'Low Floor Tom', 42: 'Closed Hi-Hat',
  43: 'High Floor Tom', 44: 'Pedal Hi-Hat', 45: 'Low Tom', 46: 'Open Hi-Hat',
  47: 'Low-Mid Tom', 48: 'Hi-Mid Tom', 49: 'Crash Cymbal 1', 50: 'High Tom',
  51: 'Ride Cymbal 1', 52: 'Chinese Cymbal', 53: 'Ride Bell', 54: 'Tambourine',
  55: 'Splash Cymbal', 56: 'Cowbell', 57: 'Crash Cymbal 2', 58: 'Vibraslap',
  59: 'Ride Cymbal 2', 60: 'Hi Bongo', 61: 'Low Bongo', 62: 'Mute Hi Conga',
  63: 'Open Hi Conga', 64: 'Low Conga', 65: 'High Timbale', 66: 'Low Timbale',
  67: 'High Agogo', 68: 'Low Agogo', 69: 'Cabasa', 70: 'Maracas',
  71: 'Short Whistle', 72: 'Long Whistle', 73: 'Short Guiro', 74: 'Long Guiro',
  75: 'Claves', 76: 'Hi Wood Block', 77: 'Low Wood Block', 78: 'Mute Cuica',
  79: 'Open Cuica', 80: 'Mute Triangle', 81: 'Open Triangle',
}

function drumName(m: number): string {
  return GM_DRUMS[m] ?? `Percussion note ${m}`
}

// Common control-change names — beyond this list the CC number stands alone.
const CC_NAMES: Record<number, string> = {
  1: 'mod wheel', 2: 'breath', 4: 'foot pedal', 6: 'data entry', 7: 'volume',
  10: 'pan', 11: 'expression', 64: 'sustain pedal', 65: 'portamento',
  66: 'sostenuto', 67: 'soft pedal', 71: 'filter resonance', 74: 'filter cutoff',
  91: 'reverb', 92: 'tremolo', 93: 'chorus', 94: 'celeste', 95: 'phaser',
  120: 'all sound off', 121: 'reset all controllers', 123: 'all notes off',
}

// ------------------------------------------------------------------- types ---

type Bytes = Uint8Array<ArrayBuffer>

interface MidiNote {
  track: number
  channel: number
  note: number
  velocity: number
  startTick: number
  endTick: number
}

interface TempoChange {
  tick: number
  usPerQuarter: number
  bpm: number
}

interface TimeSigChange {
  tick: number
  numerator: number
  denominator: number
}

interface CcUse {
  cc: number
  count: number
}

interface TrackInfo {
  index: number
  name: string | null
  channels: number[]
  noteCount: number
  programs: Array<{ channel: number; program: number }>
  ccs: CcUse[]
  endTick: number
  eventCount: number
  orphanNotes: number
}

interface MidiData {
  format: number
  declaredTracks: number
  parsedTracks: number
  ppq: number | null
  smpte: { fps: number; ticksPerFrame: number } | null
  notes: MidiNote[]
  tempos: TempoChange[]
  timeSigs: TimeSigChange[]
  tracks: TrackInfo[]
  durationTicks: number
  orphanTotal: number
  errors: string[]
}

// ------------------------------------------------------------------ parsing --

function parseMidi(b: Bytes): MidiData {
  const errors: string[] = []
  const readStr = (off: number, len: number): string =>
    Array.from(b.subarray(off, off + len), (v) => String.fromCharCode(v)).join('')
  const u32 = (off: number): number =>
    ((b[off] << 24) | (b[off + 1] << 16) | (b[off + 2] << 8) | b[off + 3]) >>> 0
  const u16 = (off: number): number => (b[off] << 8) | b[off + 1]

  const empty: MidiData = {
    format: 0, declaredTracks: 0, parsedTracks: 0, ppq: null, smpte: null,
    notes: [], tempos: [], timeSigs: [], tracks: [], durationTicks: 0, orphanTotal: 0, errors,
  }
  if (b.length < 14 || readStr(0, 4) !== 'MThd') {
    errors.push('The file does not start with an MThd header chunk — this is not a Standard MIDI File the parser can read. Bytes 0-3 must spell MThd.')
    return empty
  }
  const headerLen = u32(4)
  if (headerLen < 6) {
    errors.push(`The MThd chunk declares a length of ${headerLen} bytes — at least 6 are required (format, track count, division). Parsing stopped at offset ${8 + headerLen}.`)
    return empty
  }
  const format = u16(8)
  const declaredTracks = u16(10)
  const division = u16(12)
  let ppq: number | null = null
  let smpte: { fps: number; ticksPerFrame: number } | null = null
  if ((division & 0x8000) !== 0) {
    smpte = { fps: 256 - ((division >> 8) & 0xff), ticksPerFrame: division & 0xff }
  } else {
    ppq = division
  }

  const notes: MidiNote[] = []
  const tempos: TempoChange[] = []
  const timeSigs: TimeSigChange[] = []
  const tracks: TrackInfo[] = []
  let pos = 8 + headerLen
  while (pos + 8 <= b.length) {
    const id = readStr(pos, 4)
    const len = u32(pos + 4)
    const dataStart = pos + 8
    const dataEnd = dataStart + len
    if (dataEnd > b.length) {
      errors.push(
        `Chunk "${id}" at offset ${pos} declares ${len.toLocaleString()} bytes but only ${(b.length - dataStart).toLocaleString()} remain — the file is truncated. Parsing stopped there.`,
      )
      break
    }
    if (id === 'MTrk') {
      tracks.push(parseTrack(b, dataStart, dataEnd, tracks.length, notes, tempos, timeSigs, errors))
    } else {
      errors.push(`Unknown chunk "${id}" at offset ${pos} (${len.toLocaleString()} bytes) — skipped; only MTrk chunks carry music data.`)
    }
    pos = dataEnd
  }
  if (pos + 8 > b.length && pos < b.length) {
    errors.push(`A chunk header was expected at offset ${pos} but fewer than 8 bytes remain — the file ends mid-chunk.`)
  }

  let durationTicks = 0
  let orphanTotal = 0
  for (const t of tracks) {
    durationTicks = Math.max(durationTicks, t.endTick)
    orphanTotal += t.orphanNotes
  }
  for (const n of notes) durationTicks = Math.max(durationTicks, n.endTick)
  return {
    format,
    declaredTracks,
    parsedTracks: tracks.length,
    ppq,
    smpte,
    notes,
    tempos: [...tempos].sort((x, y) => x.tick - y.tick),
    timeSigs: [...timeSigs].sort((x, y) => x.tick - y.tick),
    tracks,
    durationTicks,
    orphanTotal,
    errors,
  }
}

function parseTrack(
  b: Bytes,
  start: number,
  end: number,
  trackIndex: number,
  notes: MidiNote[],
  tempos: TempoChange[],
  timeSigs: TimeSigChange[],
  errors: string[],
): TrackInfo {
  let pos = start
  let tick = 0
  let endTick = 0
  let runningStatus = 0
  let eventCount = 0
  let name: string | null = null
  const channels = new Set<number>()
  const ccCounts = new Map<number, number>()
  const programs: Array<{ channel: number; program: number }> = []
  const openNotes = new Map<string, MidiNote[]>()
  const trackNotes: MidiNote[] = []

  const readVlq = (): number | null => {
    let v = 0
    for (let i = 0; i < 4; i++) {
      if (pos >= end) return null
      const byte = b[pos++]
      v = (v << 7) | (byte & 0x7f)
      if ((byte & 0x80) === 0) return v
    }
    return v
  }
  const noteOff = (ch: number, pitch: number, atTick: number) => {
    const key = `${ch}:${pitch}`
    const arr = openNotes.get(key)
    if (arr && arr.length > 0) {
      const n = arr.shift()
      if (n) n.endTick = atTick
    }
    // A Note-Off with no open Note-On is tolerated silently — files with
    // truncated tracks hit the abort path instead.
  }

  while (pos < end) {
    const delta = readVlq()
    if (delta == null) {
      errors.push(`Track ${trackIndex}: a delta-time ran past the chunk end at offset ${pos} — the track is truncated and was parsed up to here.`)
      break
    }
    tick += delta
    if (pos >= end) {
      errors.push(`Track ${trackIndex}: the chunk ends right after a delta-time at offset ${pos} — an event was expected there.`)
      break
    }
    let status = b[pos]
    if (status < 0x80) {
      if (runningStatus === 0) {
        errors.push(`Track ${trackIndex} at offset ${pos}: a data byte appears with no running status to inherit — cannot continue this track.`)
        break
      }
      status = runningStatus
    } else {
      pos += 1
      runningStatus = status < 0xf0 ? status : 0
    }
    eventCount += 1

    if (status === 0xff) {
      if (pos >= end) break
      const metaType = b[pos]
      pos += 1
      const len = readVlq()
      if (len == null || pos + len > end) {
        errors.push(`Track ${trackIndex} at offset ${pos}: meta event 0x${metaType.toString(16).padStart(2, '0')} declares a length that runs past the chunk end — track aborted.`)
        break
      }
      const data = b.subarray(pos, pos + len)
      if (metaType === 0x51 && len === 3) {
        const us = (data[0] << 16) | (data[1] << 8) | data[2]
        tempos.push({ tick, usPerQuarter: us, bpm: us > 0 ? 60_000_000 / us : 0 })
      } else if (metaType === 0x58 && len >= 2) {
        timeSigs.push({ tick, numerator: data[0], denominator: Math.pow(2, data[1]) })
      } else if (metaType === 0x03) {
        name = new TextDecoder('utf-8', { fatal: false }).decode(data).replace(/\0+$/, '').trim() || null
      } else if (metaType === 0x2f) {
        endTick = Math.max(endTick, tick)
        pos += len
        break
      }
      pos += len
    } else if (status === 0xf0 || status === 0xf7) {
      const len = readVlq()
      if (len == null || pos + len > end) {
        errors.push(`Track ${trackIndex} at offset ${pos}: system-exclusive length runs past the chunk end — track aborted.`)
        break
      }
      pos += len // sysex content is skipped, honestly
    } else if (status >= 0xf1 && status <= 0xfe) {
      errors.push(
        `Track ${trackIndex} at offset ${pos - 1}: system message 0x${status.toString(16).padStart(2, '0')} is not valid inside a Standard MIDI File track — skipped.`,
      )
    } else {
      const hi = status & 0xf0
      const ch = status & 0x0f
      const dataBytes = hi === 0xc0 || hi === 0xd0 ? 1 : 2
      if (pos + dataBytes > end) {
        errors.push(`Track ${trackIndex} at offset ${pos}: a channel message is truncated (needs ${dataBytes} data bytes, the chunk ends first) — track aborted.`)
        break
      }
      const d1 = b[pos] & 0x7f
      const d2 = dataBytes === 2 ? b[pos + 1] & 0x7f : 0
      pos += dataBytes
      if (hi === 0x90) {
        if (d2 > 0) {
          const note: MidiNote = { track: trackIndex, channel: ch, note: d1, velocity: d2, startTick: tick, endTick: tick }
          notes.push(note)
          trackNotes.push(note)
          const key = `${ch}:${d1}`
          const arr = openNotes.get(key) ?? []
          arr.push(note)
          openNotes.set(key, arr)
        } else {
          noteOff(ch, d1, tick)
        }
        channels.add(ch)
      } else if (hi === 0x80) {
        noteOff(ch, d1, tick)
        channels.add(ch)
      } else if (hi === 0xb0) {
        ccCounts.set(d1, (ccCounts.get(d1) ?? 0) + 1)
        channels.add(ch)
      } else if (hi === 0xc0) {
        programs.push({ channel: ch, program: d1 })
        channels.add(ch)
      } else if (hi === 0xa0 || hi === 0xd0 || hi === 0xe0) {
        channels.add(ch)
      }
    }
    endTick = Math.max(endTick, tick)
  }

  let orphanNotes = 0
  for (const arr of openNotes.values()) {
    for (const n of arr) orphanNotes += 1
  }
  if (orphanNotes > 0) {
    errors.push(
      `Track ${trackIndex}: ${orphanNotes} Note-On event${orphanNotes === 1 ? '' : 's'} never received a matching Note-Off — shown with zero duration.`,
    )
  }
  return {
    index: trackIndex,
    name,
    channels: [...channels].sort((a, z) => a - z),
    noteCount: trackNotes.length,
    programs,
    ccs: [...ccCounts.entries()].sort((a, z) => a[0] - z[0]).map(([cc, count]) => ({ cc, count })),
    endTick,
    eventCount,
    orphanNotes,
  }
}

// ----------------------------------------------------------- time & tempo --

/** Tempo-map-aware seconds at a tick. Without tempo events the 120 BPM
 *  default is used, and callers say so. SMPTE division measures in seconds
 *  directly. */
function secondsAtTick(tick: number, tempos: TempoChange[], ppq: number, smpte: { fps: number; ticksPerFrame: number } | null): number {
  if (smpte) {
    const tpf = Math.max(1, smpte.ticksPerFrame)
    return tick / (smpte.fps * tpf)
  }
  let seconds = 0
  let lastTick = 0
  let us = 500_000
  for (const t of tempos) {
    if (t.tick >= tick) break
    if (t.tick > lastTick) {
      seconds += ((t.tick - lastTick) / ppq) * (us / 1_000_000)
      lastTick = t.tick
    }
    us = t.usPerQuarter
  }
  seconds += ((tick - lastTick) / ppq) * (us / 1_000_000)
  return seconds
}

function fmtSeconds(s: number): string {
  if (s < 60) return `${s.toFixed(2)} s`
  const m = Math.floor(s / 60)
  return `${m} min ${(s - m * 60).toFixed(1)} s`
}

// ------------------------------------------------------------ sample builder --

function vlqEncode(value: number): number[] {
  const out: number[] = [value & 0x7f]
  let v = Math.floor(value / 128)
  while (v > 0) {
    out.unshift((v % 128) + 0x80)
    v = Math.floor(v / 128)
  }
  return out
}

interface SampleEv {
  beat: number
  /** -1 = program change first, 0 = note-off, 1 = note-on at the same beat. */
  order: number
  bytes: number[]
}

function buildSampleMid(): Uint8Array<ArrayBuffer> {
  const PPQ = 480
  const events: SampleEv[] = []
  const addNote = (ch: number, pitch: number, beat: number, dur: number, vel: number) => {
    events.push({ beat, order: 1, bytes: [0x90 | ch, pitch, vel] })
    events.push({ beat: beat + dur, order: 0, bytes: [0x80 | ch, pitch, 0x40] })
  }
  // Melody, channel 1 (index 0)
  const melody: Array<[number, number, number, number]> = [
    [72, 0, 1, 96], [76, 1, 1, 88], [79, 2, 1, 92], [76, 3, 1, 84],
    [81, 4, 2, 100], [79, 6, 1, 90], [76, 7, 1, 86], [74, 8, 2, 92],
  ]
  for (const [pitch, beat, dur, vel] of melody) addNote(0, pitch, beat, dur, vel)
  // Drums, channel 10 (index 9): kick + hat
  for (const beat of [0, 2, 4, 6]) addNote(9, 36, beat, 0.5, 110)
  for (const beat of [1, 3, 5, 7]) addNote(9, 42, beat, 0.5, 70)
  events.push({ beat: 0, order: -1, bytes: [0xc0, 0] }) // program 0: Acoustic Grand Piano
  events.sort((a, z) => a.beat - z.beat || a.order - z.order)

  const trackName = (text: string): number[] => {
    const bytes: number[] = [0xff, 0x03, text.length]
    for (let i = 0; i < text.length; i++) bytes.push(text.charCodeAt(i))
    return bytes
  }
  const pushVlq = (out: number[], value: number) => {
    out.push(...vlqEncode(value))
  }

  // Track 0: tempo + time signature meta.
  const t0: number[] = []
  t0.push(...trackName('Tempo & Meter'))
  pushVlq(t0, 0)
  t0.push(0xff, 0x58, 0x04, 0x04, 0x02, 0x18, 0x08) // 4/4, 24 clocks, 8 32nds
  pushVlq(t0, 0)
  t0.push(0xff, 0x51, 0x03, 0x07, 0xa1, 0x20) // 500000 us/quarter = 120 BPM
  pushVlq(t0, 0)
  t0.push(0xff, 0x2f, 0x00)

  // Track 1: melody + drums, delta times derived from the sorted events.
  const t1: number[] = []
  t1.push(...trackName('Melody & Drums'))
  let prev = 0
  for (const ev of events) {
    pushVlq(t1, Math.round((ev.beat - prev) * PPQ))
    t1.push(...ev.bytes)
    prev = ev.beat
  }
  pushVlq(t1, Math.round((10.5 - prev) * PPQ))
  t1.push(0xff, 0x2f, 0x00)

  const chunk = (id: string, data: number[]): number[] => {
    const out = [...id].map((c) => c.charCodeAt(0))
    const len = data.length
    out.push((len >>> 24) & 0xff, (len >> 16) & 0xff, (len >> 8) & 0xff, len & 0xff)
    out.push(...data)
    return out
  }
  const bytes = [
    ...chunk('MThd', [0, 1, 0, 2, (PPQ >> 8) & 0xff, PPQ & 0xff]),
    ...chunk('MTrk', t0),
    ...chunk('MTrk', t1),
  ]
  return Uint8Array.from(bytes)
}

// ---------------------------------------------------------------- settings --

interface MidiViewSettings {
  rollZoom: number
}

const DEFAULTS: MidiViewSettings = { rollZoom: 1 }

// ------------------------------------------------------------------ the tool --

function readToken(el: HTMLElement, name: string, fallback: string): string {
  const v = getComputedStyle(el).getPropertyValue(name).trim()
  return v.length > 0 ? v : fallback
}

interface HoverReadout {
  beat: number
  note: string | null
  channel: number | null
  velocity: number | null
  durationBeats: number | null
  bpm: number | null
}

export function MidiViewTool() {
  const [settings, setSettings] = useToolSettings<MidiViewSettings>('midi-view', DEFAULTS)
  const [file, setFile] = useState<File | null>(null)
  const [data, setData] = useState<MidiData | null>(null)
  const [reading, setReading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [tableCount, setTableCount] = useState(TABLE_CHUNK)
  const [hover, setHover] = useState<HoverReadout | null>(null)
  const [rollWidth, setRollWidth] = useState(0)

  const rollRef = useRef<HTMLCanvasElement | null>(null)
  const wrapRef = useRef<HTMLDivElement | null>(null)

  const ppq = data?.ppq ?? null
  const smpte = data?.smpte ?? null
  const beats = data ? (ppq != null ? data.durationTicks / ppq : data.durationTicks / 480) : 0
  const pxPerBeat = 32 * settings.rollZoom

  const readFile = useCallback((f: File) => {
    setError(null)
    setTableCount(TABLE_CHUNK)
    if (f.size > MAX_BYTES) {
      setFile(null)
      setData(null)
      setError(
        `"${f.name}" is ${formatBytes(f.size)} — the cap here is 10 MB, because the whole file is walked byte-by-byte in this tab's memory.`,
      )
      return
    }
    setFile(f)
    setReading(true)
    window.setTimeout(() => {
      f.arrayBuffer()
        .then((buf) => {
          setData(parseMidi(new Uint8Array(buf)))
          setReading(false)
        })
        .catch(() => {
          setReading(false)
          setError(`"${f.name}" could not be read in this tab — the browser refused the file read.`)
        })
    }, 0)
  }, [])

  function clearAll() {
    setFile(null)
    setData(null)
    setError(null)
    setTableCount(TABLE_CHUNK)
    setHover(null)
  }

  function loadSample() {
    setError(null)
    setTableCount(TABLE_CHUNK)
    setFile(null)
    const f = new File([buildSampleMid()], 'sample-melody.mid', { type: 'audio/midi' })
    readFile(f)
  }

  // Track the wrapper width so the canvas DPR math stays honest.
  useEffect(() => {
    const el = wrapRef.current
    if (!el) return
    const ro = new ResizeObserver((entries) => {
      const w = Math.floor(entries[0]?.contentRect.width ?? 0)
      setRollWidth((prev) => (prev === w ? prev : w))
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const rollData = useMemo(() => {
    if (!data) return null
    const sorted = [...data.notes].sort((a, z) => a.startTick - z.startTick)
    const truncated = sorted.length > ROLL_NOTE_CAP
    const rendered = sorted.slice(0, ROLL_NOTE_CAP)
    let min = 127
    let max = 0
    for (const n of rendered) {
      min = Math.min(min, n.note)
      max = Math.max(max, n.note)
    }
    if (min > max) {
      min = 48
      max = 84
    }
    return { rendered, truncated, min, max }
  }, [data])

  // Paint the piano roll.
  useEffect(() => {
    const canvas = rollRef.current
    if (!canvas || !rollData || !ppq) return
    const dpr = window.devicePixelRatio || 1
    const rowH = 9
    const height = Math.min(2400, (rollData.max - rollData.min + 3) * rowH)
    const cssWidth = Math.max(320, Math.min(ROLL_MAX_WIDTH, Math.round((beats + 2) * pxPerBeat)))
    canvas.width = Math.round(cssWidth * dpr)
    canvas.height = Math.round(height * dpr)
    canvas.style.width = `${cssWidth}px`
    canvas.style.height = `${height}px`
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    const bg = readToken(canvas, '--muted', '#f4f4f5')
    const line = readToken(canvas, '--border', '#e4e4e7')
    const primary = readToken(canvas, '--primary', '#0f766e')
    const amber = '#d97706'
    const fg = readToken(canvas, '--foreground', '#18181b')
    const mutedFg = readToken(canvas, '--muted-foreground', '#71717a')
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, cssWidth, height)
    const top = 18 // tempo marker band
    const rowFor = (m: number): number => top + (rollData.max - m) * rowH
    // octave lines: every C
    ctx.strokeStyle = line
    ctx.lineWidth = 1
    for (let m = rollData.max; m >= rollData.min; m--) {
      if (m % 12 === 0) {
        const y = rowFor(m) + rowH
        ctx.beginPath()
        ctx.moveTo(0, y + 0.5)
        ctx.lineTo(cssWidth, y + 0.5)
        ctx.stroke()
      }
    }
    // beat grid
    if (pxPerBeat >= 8) {
      ctx.strokeStyle = line
      for (let beat = 0; beat <= beats; beat++) {
        const x = Math.round(beat * pxPerBeat) + 0.5
        ctx.beginPath()
        ctx.moveTo(x, top)
        ctx.lineTo(x, height)
        ctx.stroke()
      }
    }
    // notes
    const pxPerTick = pxPerBeat / ppq
    for (const n of rollData.rendered) {
      const x = n.startTick * pxPerTick
      const w = Math.max(2, (n.endTick - n.startTick) * pxPerTick)
      const y = rowFor(n.note)
      ctx.globalAlpha = 0.35 + 0.65 * (n.velocity / 127)
      ctx.fillStyle = n.channel === 9 ? amber : primary
      ctx.fillRect(x, y, w, rowH - 1)
    }
    ctx.globalAlpha = 1
    // tempo markers
    ctx.font = '10px ui-monospace, monospace'
    for (const t of data?.tempos ?? []) {
      const x = t.tick * pxPerTick
      if (x > cssWidth) continue
      ctx.strokeStyle = mutedFg
      ctx.beginPath()
      ctx.moveTo(Math.round(x) + 0.5, 0)
      ctx.lineTo(Math.round(x) + 0.5, height)
      ctx.stroke()
      ctx.fillStyle = fg
      ctx.fillText(`${Math.round(t.bpm)} BPM`, Math.min(cssWidth - 54, x + 3), 12)
    }
  }, [rollData, ppq, beats, pxPerBeat, data])

  const onRollMove = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const canvas = rollRef.current
      if (!canvas || !rollData || !ppq || !data) return
      const rect = canvas.getBoundingClientRect()
      const x = e.clientX - rect.left
      const y = e.clientY - rect.top
      const beat = x / pxPerBeat
      const tick = beat * ppq
      const rowH = 9
      const pitch = rollData.max - Math.floor((y - 18) / rowH)
      let hit: MidiNote | null = null
      for (const n of rollData.rendered) {
        if (n.note === pitch && tick >= n.startTick && tick <= n.endTick) {
          hit = n
          break
        }
      }
      let bpm: number | null = null
      for (const t of data.tempos) {
        if (t.tick <= tick) bpm = t.bpm
        else break
      }
      setHover({
        beat,
        note: hit ? (hit.channel === 9 ? drumName(hit.note) : noteName(hit.note)) : pitch >= 0 && pitch <= 127 ? noteName(pitch) : null,
        channel: hit ? hit.channel + 1 : null,
        velocity: hit ? hit.velocity : null,
        durationBeats: hit ? (hit.endTick - hit.startTick) / ppq : null,
        bpm,
      })
    },
    [rollData, ppq, pxPerBeat, data],
  )

  const durationSeconds = data ? secondsAtTick(data.durationTicks, data.tempos, ppq ?? 480, smpte) : 0

  const pitchMin = data && data.notes.length > 0 ? Math.min(...data.notes.map((n) => n.note)) : null
  const pitchMax = data && data.notes.length > 0 ? Math.max(...data.notes.map((n) => n.note)) : null

  function exportCsv() {
    if (!data) return
    const rows: string[] = ['track,channel,note_name,note_number,start_beat,duration_beats,velocity']
    const shown = data.notes.slice(0, tableCount)
    for (const n of shown) {
      rows.push(
        [
          n.track + 1,
          n.channel + 1,
          `"${n.channel === 9 ? drumName(n.note) : noteName(n.note)}"`,
          n.note,
          (n.startTick / (ppq ?? 480)).toFixed(3),
          ((n.endTick - n.startTick) / (ppq ?? 480)).toFixed(3),
          n.velocity,
        ].join(','),
      )
    }
    downloadBlob(new Blob([rows.join('\n')], { type: 'text/csv' }), 'midi-notes.csv')
  }

  return (
    <div>
      {!data && !reading ? (
        <div>
          <DropZone
            onFiles={(files) => {
              const f = files[0]
              if (f) readFile(f)
            }}
            accept=".mid,.midi,audio/midi"
            multiple={false}
            title="Drop a MIDI file to inspect it"
            hint="One .mid/.midi up to 10 MB — the chunk walk, running status and tempo map are parsed entirely on this device."
          />
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <Button variant="secondary" className="min-h-11" onClick={loadSample} data-testid="midi-view-sample">
              Try a sample MIDI (built in this tab)
            </Button>
            <p className="text-xs text-muted-foreground">
              A format-1 file with a tempo/meter meta track and a 16-note melody across channels 1 and 10 (drums).
            </p>
          </div>
          {error && (
            <p role="alert" className="mt-3 rounded-lg border border-destructive/40 bg-destructive/5 px-3 py-2 text-sm text-destructive">
              {error}
            </p>
          )}
          <PrivacyStrip detail="The parser reads chunks, delta-times and events directly from the file's bytes in this tab — no MIDI library, no upload. Nothing persists except your zoom choice (sow-midi-view-settings-v1)." />
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card p-4">
            <p className="flex min-w-0 items-center gap-2 text-sm font-medium">
              <FileSearch className="size-4 shrink-0 text-primary" aria-hidden="true" />
              <span className="truncate">{file?.name ?? 'Sample melody (built in this tab)'}</span>
              {file && <span className="shrink-0 text-xs font-normal text-muted-foreground">{formatBytes(file.size)}</span>}
            </p>
            <TwoStepClear
              question="Clear this file and the parsed panels?"
              onErase={clearAll}
              testId="midi-view-clear"
              trigger={
                <>
                  <Trash2 className="size-4" aria-hidden="true" /> Start over
                </>
              }
            />
          </div>

          {error && (
            <p role="alert" className="rounded-lg border border-destructive/40 bg-destructive/5 px-3 py-2 text-sm text-destructive">
              {error}
            </p>
          )}
          {reading && (
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="size-4 animate-spin" aria-hidden="true" /> Walking the chunks…
            </p>
          )}

          {data && (
            <>
              {/* summary */}
              <section className="rounded-xl border bg-card p-4" data-testid="midi-view-summary" aria-label="MIDI summary">
                <p className="text-sm font-medium">Summary</p>
                <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  <div className="rounded-lg border px-3 py-2">
                    <p className="text-xs text-muted-foreground">Format</p>
                    <p className="text-sm">
                      {data.format === 0 ? '0 — single track' : data.format === 1 ? '1 — multitrack' : data.format === 2 ? '2 — sequence of patterns' : `unknown (${data.format})`}
                    </p>
                  </div>
                  <div className="rounded-lg border px-3 py-2">
                    <p className="text-xs text-muted-foreground">Tracks</p>
                    <p className="text-sm">
                      {data.parsedTracks} parsed / {data.declaredTracks} declared
                    </p>
                  </div>
                  <div className="rounded-lg border px-3 py-2">
                    <p className="text-xs text-muted-foreground">Division</p>
                    <p className="text-sm">
                      {data.ppq != null ? `${data.ppq} PPQ (ticks per quarter)` : data.smpte ? `SMPTE ${data.smpte.fps} fps × ${data.smpte.ticksPerFrame} ticks` : 'unknown'}
                    </p>
                  </div>
                  <div className="rounded-lg border px-3 py-2">
                    <p className="text-xs text-muted-foreground">Duration</p>
                    <p className="text-sm">
                      {ppq != null ? `${beats.toFixed(2)} beats · ` : ''}
                      {fmtSeconds(durationSeconds)}
                    </p>
                  </div>
                  <div className="rounded-lg border px-3 py-2">
                    <p className="text-xs text-muted-foreground">Notes</p>
                    <p className="text-sm">{data.notes.length.toLocaleString()}</p>
                  </div>
                  <div className="rounded-lg border px-3 py-2">
                    <p className="text-xs text-muted-foreground">Pitch range</p>
                    <p className="text-sm">
                      {pitchMin != null && pitchMax != null ? `${noteName(pitchMin)} (${pitchMin}) – ${noteName(pitchMax)} (${pitchMax})` : 'no notes found'}
                    </p>
                  </div>
                  <div className="rounded-lg border px-3 py-2">
                    <p className="text-xs text-muted-foreground">Tempo changes</p>
                    <p className="text-sm">{data.tempos.length}</p>
                  </div>
                  <div className="rounded-lg border px-3 py-2">
                    <p className="text-xs text-muted-foreground">Time signatures</p>
                    <p className="text-sm">{data.timeSigs.length}</p>
                  </div>
                </div>
                {data.tempos.length === 0 && (
                  <p className="mt-2 text-xs text-muted-foreground">
                    No tempo event in the file — duration above assumes the 120 BPM default (500,000 microseconds per
                    quarter note), and this page says so rather than guessing silently.
                  </p>
                )}
                {data.tempos.length > 0 && (
                  <div className="mt-3">
                    <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Tempo map</p>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {data.tempos.slice(0, 24).map((t, i) => (
                        <span key={i} className="rounded-full border bg-muted px-2 py-0.5 font-mono text-xs">
                          beat {(ppq != null ? t.tick / ppq : t.tick).toFixed(2)}: {Math.round(t.bpm)} BPM
                        </span>
                      ))}
                      {data.tempos.length > 24 && <span className="text-xs text-muted-foreground">+ {data.tempos.length - 24} more…</span>}
                    </div>
                  </div>
                )}
                {data.timeSigs.length > 0 && (
                  <div className="mt-3">
                    <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Time signatures</p>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {data.timeSigs.slice(0, 16).map((t, i) => (
                        <span key={i} className="rounded-full border bg-muted px-2 py-0.5 font-mono text-xs">
                          beat {(ppq != null ? t.tick / ppq : t.tick).toFixed(2)}: {t.numerator}/{t.denominator}
                        </span>
                      ))}
                      {data.timeSigs.length > 16 && <span className="text-xs text-muted-foreground">+ {data.timeSigs.length - 16} more…</span>}
                    </div>
                  </div>
                )}

                {/* per-track table */}
                <div className="mt-3 max-h-72 overflow-y-auto rounded-lg border [scrollbar-width:thin] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-border">
                  <table className="w-full text-left text-xs">
                    <thead className="sticky top-0 bg-muted/80 backdrop-blur">
                      <tr>
                        <th scope="col" className="px-2 py-1.5 font-medium">#</th>
                        <th scope="col" className="px-2 py-1.5 font-medium">Name</th>
                        <th scope="col" className="px-2 py-1.5 font-medium">Channels</th>
                        <th scope="col" className="px-2 py-1.5 font-medium">Notes</th>
                        <th scope="col" className="px-2 py-1.5 font-medium">Programs</th>
                        <th scope="col" className="px-2 py-1.5 font-medium">Control changes</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {data.tracks.map((t) => (
                        <tr key={t.index} className="align-top">
                          <td className="px-2 py-1.5">{t.index + 1}</td>
                          <td className="px-2 py-1.5">{t.name ?? '(unnamed)'}</td>
                          <td className="px-2 py-1.5 font-mono">
                            {t.channels.length ? t.channels.map((c) => c + 1).join(', ') : '\u2014'}
                          </td>
                          <td className="px-2 py-1.5 font-mono">{t.noteCount.toLocaleString()}</td>
                          <td className="px-2 py-1.5">
                            {t.programs.length
                              ? t.programs
                                  .slice(0, 4)
                                  .map((p) => `${GM_PROGRAMS[p.program] ?? `program ${p.program}`} (ch ${p.channel + 1})`)
                                  .join('; ') + (t.programs.length > 4 ? ` +${t.programs.length - 4}` : '')
                              : '\u2014'}
                          </td>
                          <td className="px-2 py-1.5">
                            {t.ccs.length
                              ? t.ccs
                                  .slice(0, 4)
                                  .map((c) => `CC ${c.cc}${CC_NAMES[c.cc] ? ` (${CC_NAMES[c.cc]})` : ''} ×${c.count}`)
                                  .join(', ') + (t.ccs.length > 4 ? ` +${t.ccs.length - 4}` : '')
                              : '\u2014'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {data.errors.length > 0 && (
                  <ul className="mt-3 space-y-1 text-xs text-amber-700 dark:text-amber-400">
                    {data.errors.map((e, i) => (
                      <li key={i}>Parser note: {e}</li>
                    ))}
                  </ul>
                )}
              </section>

              {/* piano roll */}
              <section className="rounded-xl border bg-card p-4" data-testid="midi-view-roll" aria-label="Piano roll">
                <div className="flex flex-wrap items-center gap-3">
                  <p className="text-sm font-medium">Piano roll</p>
                  <div className="flex items-center gap-1">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setSettings({ rollZoom: Math.max(0.5, settings.rollZoom / 2) })}
                      disabled={settings.rollZoom <= 0.5}
                      aria-label="Zoom out horizontally"
                    >
                      −
                    </Button>
                    <span className="min-w-14 text-center font-mono text-sm" aria-live="polite">
                      {settings.rollZoom}×
                    </span>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setSettings({ rollZoom: Math.min(8, settings.rollZoom * 2) })}
                      disabled={settings.rollZoom >= 8}
                      aria-label="Zoom in horizontally"
                    >
                      +
                    </Button>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Hover a note for its name, start and duration. Amber rectangles are channel 10 (drums); the tint
                    deepens with velocity.
                  </p>
                </div>
                {rollData && data.notes.length === 0 ? (
                  <p className="mt-3 text-sm text-muted-foreground">
                    No note events were found in this file — meta-only tracks (tempo, markers) roll nothing.
                  </p>
                ) : rollData ? (
                  <div ref={wrapRef} className="mt-3 overflow-x-auto rounded-lg border [scrollbar-width:thin] [&::-webkit-scrollbar]:h-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-border">
                    <canvas
                      ref={rollRef}
                      className="block"
                      onMouseMove={onRollMove}
                      onMouseLeave={() => setHover(null)}
                      role="img"
                      aria-label={`Piano roll of ${data.notes.length.toLocaleString()} notes, ${beats.toFixed(1)} beats long`}
                    />
                  </div>
                ) : null}
                <div className="mt-2 min-h-8 text-xs text-muted-foreground" aria-live="polite">
                  {hover
                    ? `Beat ${hover.beat.toFixed(2)}${hover.bpm != null ? ` · tempo ${Math.round(hover.bpm)} BPM` : ''}${hover.note ? ` · ${hover.note}${hover.channel != null ? ` (channel ${hover.channel})` : ''}${hover.velocity != null ? `, velocity ${hover.velocity}` : ''}${hover.durationBeats != null ? `, ${hover.durationBeats.toFixed(2)} beats long` : ''}` : ''}`
                    : 'Hover readout appears here.'}
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  {rollData?.truncated
                    ? `Rendering capped at the first ${ROLL_NOTE_CAP.toLocaleString()} notes by start time of ${data.notes.length.toLocaleString()} — the roll says so rather than silently thinning.`
                    : ''}
                  {rollData && rollData.rendered.length > 0 && (beats + 2) * pxPerBeat > ROLL_MAX_WIDTH
                    ? ' The canvas is capped at 12,000 px wide — the rightmost part of the roll needs more zoom-out to see.'
                    : ''}
                </p>
              </section>

              {/* note table */}
              <section className="rounded-xl border bg-card p-4" data-testid="midi-view-notes" aria-label="Note table">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-medium">
                    Notes ({Math.min(tableCount, data.notes.length).toLocaleString()} of{' '}
                    {data.notes.length.toLocaleString()})
                  </p>
                  <Button size="sm" variant="outline" onClick={exportCsv} disabled={data.notes.length === 0}>
                    <Download className="size-4" aria-hidden="true" /> Export CSV
                  </Button>
                </div>
                <div className="mt-2 max-h-96 overflow-y-auto rounded-lg border [scrollbar-width:thin] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-border">
                  <table className="w-full text-left text-xs">
                    <thead className="sticky top-0 bg-muted/80 backdrop-blur">
                      <tr>
                        <th scope="col" className="px-2 py-1.5 font-medium">Track</th>
                        <th scope="col" className="px-2 py-1.5 font-medium">Channel</th>
                        <th scope="col" className="px-2 py-1.5 font-medium">Note</th>
                        <th scope="col" className="px-2 py-1.5 font-medium">Start beat</th>
                        <th scope="col" className="px-2 py-1.5 font-medium">Duration (beats)</th>
                        <th scope="col" className="px-2 py-1.5 font-medium">Velocity</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y font-mono">
                      {data.notes.slice(0, tableCount).map((n, i) => (
                        <tr key={i}>
                          <td className="px-2 py-1.5">{n.track + 1}</td>
                          <td className="px-2 py-1.5">{n.channel + 1}{n.channel === 9 ? ' (drums)' : ''}</td>
                          <td className="px-2 py-1.5">
                            {n.channel === 9 ? drumName(n.note) : noteName(n.note)} <span className="text-muted-foreground">({n.note})</span>
                          </td>
                          <td className="px-2 py-1.5">{ppq != null ? (n.startTick / ppq).toFixed(3) : n.startTick}</td>
                          <td className="px-2 py-1.5">{ppq != null ? ((n.endTick - n.startTick) / ppq).toFixed(3) : n.endTick - n.startTick}</td>
                          <td className="px-2 py-1.5">{n.velocity}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {data.notes.length > tableCount && (
                  <div className="mt-2 flex items-center justify-between gap-2">
                    <p className="text-xs text-muted-foreground">
                      Showing {tableCount.toLocaleString()} of {data.notes.length.toLocaleString()} notes — the table
                      grows in chunks of {TABLE_CHUNK.toLocaleString()}.
                    </p>
                    <Button size="sm" variant="outline" onClick={() => setTableCount((c) => c + TABLE_CHUNK)}>
                      Load {TABLE_CHUNK.toLocaleString()} more
                    </Button>
                  </div>
                )}
                {data.orphanTotal > 0 && (
                  <p className="mt-2 text-xs text-muted-foreground">
                    {data.orphanTotal} note{data.orphanTotal === 1 ? '' : 's'} in this file never received a Note-Off
                    and show zero duration.
                  </p>
                )}
              </section>
            </>
          )}

      <PrivacyStrip detail="The chunk walk, running-status decoding and the tempo map are computed from the file's bytes in this tab — no library, no network. Only your roll zoom persists (sow-midi-view-settings-v1); the file never does." />
        </div>
      )}
    </div>
  )
}
