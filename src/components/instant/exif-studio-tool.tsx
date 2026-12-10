'use client'

// EXIF Studio — open one photo and lay out what travels inside it, then
// export a clean copy. The reader is hand-written and typed: the JPEG path
// walks segment markers to the APP1 "Exif\0\0" block and decodes the TIFF
// IFDs (IFD0 → Exif sub-IFD → GPS IFD); the PNG path walks chunks and reads
// tEXt/zTXt/iTXt text records. It shares no code with Metadata Cleaner in
// the Files family — that tool strips metadata byte-exactly; this one reads
// it in detail and exports a canvas re-encode that drops every metadata
// block but recompresses pixels. Nothing is uploaded; there is no upload
// code. Export quality persists under sow-exif-studio-settings-v1.

import { useCallback, useEffect, useRef, useState } from 'react'
import { Download, FileSearch, Loader2, MapPin, ShieldCheck, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { DropZone, PrivacyStrip, downloadBlob, formatBytes, safeFilename } from '@/components/instant/instant-kit'
import { ProofPair } from '@/components/instant/proof-pair'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

// ------------------------------------------------------------------ limits ---

const MAX_BYTES = 100 * 1024 * 1024

// ------------------------------------------------------------------- types ---
// An ArrayBuffer-backed byte view — the only kind a BlobPart accepts under
// TS 5.9 (the same Bytes alias Metadata Cleaner uses).
type Bytes = Uint8Array<ArrayBuffer>

interface MetaRow {
  label: string
  value: string
  /** True for GPS rows — they carry the warning tint. */
  gps?: boolean
}

interface Analysis {
  format: string
  rows: MetaRow[]
  gpsRows: MetaRow[]
  /** Plain "lat, lon" decimal string when GPS coordinates were decoded. */
  position: string | null
  notes: string[]
  /** True when the structure was malformed and some fields could not be read. */
  partial: boolean
}

interface ExifEntry {
  tag: number
  type: number
  count: number
  /** Absolute byte offset of the value (inline entry offset or pointed-to). */
  valOff: number
  len: number
}

// ------------------------------------------------------------- byte helpers --

const latin1 = new TextDecoder('latin1')

function u16(b: Bytes, off: number, le: boolean): number {
  if (off < 0 || off + 2 > b.length) return 0
  return le ? b[off] | (b[off + 1] << 8) : (b[off] << 8) | b[off + 1]
}

function u32(b: Bytes, off: number, le: boolean): number {
  if (off < 0 || off + 4 > b.length) return 0
  return le
    ? (b[off] | (b[off + 1] << 8) | (b[off + 2] << 16) | (b[off + 3] << 24)) >>> 0
    : ((b[off] << 24) | (b[off + 1] << 16) | (b[off + 2] << 8) | b[off + 3]) >>> 0
}

function asciiAt(b: Bytes, off: number, text: string): boolean {
  for (let i = 0; i < text.length; i++) {
    if (off + i >= b.length || b[off + i] !== text.charCodeAt(i)) return false
  }
  return true
}

function trimNum(v: number, digits = 2): string {
  return parseFloat(v.toFixed(digits)).toString()
}

/** EXIF "YYYY:MM:DD HH:mm:ss" → "YYYY-MM-DD HH:mm:ss"; anything else verbatim. */
function fmtExifDate(raw: string): string {
  const m = /^(\d{4}):(\d{2}):(\d{2})(?: (\d{2}:\d{2}:\d{2}))?$/.exec(raw.trim())
  return m ? `${m[1]}-${m[2]}-${m[3]}${m[4] ? ` ${m[4]}` : ''}` : raw
}

function clipText(s: string, max = 300): string {
  return s.length <= max ? s : `${s.slice(0, max)}… (+${s.length - max} more characters)`
}

// ------------------------------------------------------------------ the IFD
// chain, honestly: EXIF lives in a TIFF structure. Byte 0 says the order
// ("II" little-endian or "MM" big-endian), the u16 magic is 42, and a u32
// points at IFD0. Each IFD is a list of 12-byte entries: tag, type, count,
// and either the value inline (4 bytes or fewer) or a u32 offset from the
// TIFF start. IFD0 describes the image and carries two special pointer tags:
// 0x8769 jumps to the Exif sub-IFD (capture settings) and 0x8825 to the GPS
// IFD (where the photo was taken). Both are followed one level deep —
// nested pointers inside the sub-IFDs are not chased, because no shipping
// camera writes them. Malformed anything throws; the caller degrades to a
// partial table rather than a blank one.

const TYPE_SIZE: Record<number, number> = { 1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 7: 1, 9: 4, 10: 8 }

const ORIENTATION_WORDS: Record<number, string> = {
  1: 'Normal',
  2: 'Mirrored horizontally',
  3: 'Rotated 180°',
  4: 'Mirrored vertically',
  5: 'Mirrored, then rotated 90° CCW',
  6: 'Rotated 90° CW',
  7: 'Mirrored, then rotated 90° CW',
  8: 'Rotated 90° CCW',
}

function flashWords(v: number): string {
  const parts: string[] = [(v & 1) === 1 ? 'Fired' : 'Did not fire']
  const mode = (v >> 3) & 0x3
  if (mode === 1) parts.push('compulsory mode')
  else if (mode === 2) parts.push('suppressed')
  else if (mode === 3) parts.push('auto mode')
  if ((v >> 6) & 1) parts.push('red-eye reduction')
  return parts.join(', ')
}

function whiteBalanceWords(v: number): string {
  return v === 0 ? 'Auto' : v === 1 ? 'Manual' : `Type ${v}`
}

function fmtExposure(num: number, den: number): string {
  if (!num || !den) return 'unreadable'
  const v = num / den
  if (v >= 1) return `${trimNum(v, 2)} s`
  return `1/${Math.round(den / num)} s`
}

function readIfdEntries(b: Bytes, base: number, end: number, le: boolean, rel: number): ExifEntry[] {
  const off = base + rel
  if (off + 2 > end) throw new Error('an IFD sits outside the EXIF block')
  const count = u16(b, off, le)
  if (count > 256) throw new Error('an IFD claims an unreasonable entry count')
  const entries: ExifEntry[] = []
  let p = off + 2
  for (let i = 0; i < count; i++) {
    if (p + 12 > end) throw new Error('an IFD is truncated mid-entry')
    const tag = u16(b, p, le)
    const type = u16(b, p + 2, le)
    const cnt = u32(b, p + 4, le)
    const size = (TYPE_SIZE[type] ?? 0) * cnt
    if (size > 0 && size <= 4) {
      entries.push({ tag, type, count: cnt, valOff: p + 8, len: size })
    } else if (size > 4) {
      const vAbs = base + u32(b, p + 8, le)
      if (vAbs + size > end) throw new Error('a tag value runs outside the EXIF block')
      entries.push({ tag, type, count: cnt, valOff: vAbs, len: size })
    }
    // size 0 (unknown type) — skipped, the row simply never appears
    p += 12
  }
  return entries
}

function asciiValue(b: Bytes, e: ExifEntry, end: number): string | null {
  if (e.type !== 2) return null
  const limit = Math.min(e.valOff + e.count, end, b.length)
  if (e.valOff >= limit) return null
  let s = latin1.decode(b.subarray(e.valOff, limit))
  const nul = s.indexOf('\u0000')
  if (nul >= 0) s = s.slice(0, nul)
  return s.trim()
}

function shortValue(b: Bytes, e: ExifEntry, le: boolean): number | null {
  return e.type === 3 ? u16(b, e.valOff, le) : null
}

function longValue(b: Bytes, e: ExifEntry, le: boolean): number | null {
  return e.type === 4 ? u32(b, e.valOff, le) : null
}

function rationalValue(b: Bytes, e: ExifEntry, le: boolean): { num: number; den: number } | null {
  if (e.type !== 5 || e.count < 1) return null
  return { num: u32(b, e.valOff, le), den: u32(b, e.valOff + 4, le) }
}

function rationalList(b: Bytes, e: ExifEntry, le: boolean): Array<{ num: number; den: number }> {
  if (e.type !== 5) return []
  const out: Array<{ num: number; den: number }> = []
  for (let i = 0; i < Math.min(e.count, 8); i++) {
    out.push({ num: u32(b, e.valOff + i * 8, le), den: u32(b, e.valOff + i * 8 + 4, le) })
  }
  return out
}

/** The GPS rationals (degrees, minutes, seconds) + hemisphere ref → decimal
 *  degrees with the sign folded in. Nulls when the block is incomplete. */
function gpsDecimal(ref: string, list: Array<{ num: number; den: number }>): number | null {
  if (list.length < 3 || list.some((r) => r.den === 0)) return null
  const [d, m, s] = list
  const dec = d.num / d.den + m.num / m.den / 60 + s.num / s.den / 3600
  const southOrWest = ref === 'S' || ref === 'W'
  return southOrWest ? -dec : dec
}

interface IfdBundle {
  ifd0: MetaRow[]
  exif: MetaRow[]
  gps: MetaRow[]
  position: string | null
}

function parseExifBlock(b: Bytes, base: number, end: number): IfdBundle {
  if (base + 8 > end) throw new Error('the TIFF header is truncated')
  const le = b[base] === 0x49 && b[base + 1] === 0x49
  const be = b[base] === 0x4d && b[base + 1] === 0x4d
  if (!le && !be) throw new Error('the TIFF byte-order mark is missing')
  if (u16(b, base + 2, le) !== 42) throw new Error('the TIFF magic number is not 42')

  const ifd0Entries = readIfdEntries(b, base, end, le, u32(b, base + 4, le))
  const out: IfdBundle = { ifd0: [], exif: [], gps: [], position: null }

  // IFD0 — the image-level fields, in a fixed display order.
  const pick = (tag: number) => ifd0Entries.find((e) => e.tag === tag)
  const putAscii = (tag: number, label: string, date = false) => {
    const e = pick(tag)
    if (!e) return
    const v = asciiValue(b, e, end)
    if (v) out.ifd0.push({ label, value: date ? fmtExifDate(v) : v })
  }
  putAscii(0x010f, 'Camera make')
  putAscii(0x0110, 'Camera model')
  putAscii(0x0131, 'Software')
  putAscii(0x0132, 'File date', true)
  const orient = pick(0x0112)
  if (orient) {
    const v = shortValue(b, orient, le)
    if (v != null && ORIENTATION_WORDS[v]) out.ifd0.push({ label: 'Orientation', value: ORIENTATION_WORDS[v] })
  }
  putAscii(0x013b, 'Artist')
  putAscii(0x8298, 'Copyright')

  // The two pointer tags hand off to the sub-IFDs. Each is followed inside
  // its own guard so a broken pointer degrades to a partial table instead
  // of losing the rows already read.
  const exifPtr = pick(0x8769)
  if (exifPtr) {
    const rel = longValue(b, exifPtr, le)
    if (rel != null) {
      try {
        const entries = readIfdEntries(b, base, end, le, rel)
        const find = (tag: number) => entries.find((e) => e.tag === tag)
        const exp = find(0x829a)
        if (exp) {
          const r = rationalValue(b, exp, le)
          if (r) out.exif.push({ label: 'Exposure time', value: fmtExposure(r.num, r.den) })
        }
        const fn = find(0x829d)
        if (fn) {
          const r = rationalValue(b, fn, le)
          if (r && r.den) out.exif.push({ label: 'F-number', value: `f/${trimNum(r.num / r.den, 1)}` })
        }
        const iso = find(0x8827)
        if (iso) {
          const v = shortValue(b, iso, le)
          if (v != null) out.exif.push({ label: 'ISO speed', value: String(v) })
        }
        const fl = find(0x920a)
        if (fl) {
          const r = rationalValue(b, fl, le)
          if (r && r.den) out.exif.push({ label: 'Focal length', value: `${trimNum(r.num / r.den, 1)} mm` })
        }
        const dto = find(0x9003)
        if (dto) {
          const v = asciiValue(b, dto, end)
          if (v) out.exif.push({ label: 'Taken (original)', value: fmtExifDate(v) })
        }
        const wb = find(0xa403)
        if (wb) {
          const v = shortValue(b, wb, le)
          if (v != null) out.exif.push({ label: 'White balance', value: whiteBalanceWords(v) })
        }
        const flash = find(0x9209)
        if (flash) {
          const v = shortValue(b, flash, le)
          if (v != null) out.exif.push({ label: 'Flash', value: flashWords(v) })
        }
      } catch {
        out.exif.push({ label: 'Exposure sub-IFD', value: 'present but malformed — its fields could not be read' })
      }
    }
  }

  const gpsPtr = pick(0x8825)
  if (gpsPtr) {
    const rel = longValue(b, gpsPtr, le)
    if (rel != null) {
      try {
        const entries = readIfdEntries(b, base, end, le, rel)
        const find = (tag: number) => entries.find((e) => e.tag === tag)
        const latRefE = find(0x0001)
        const latE = find(0x0002)
        const lonRefE = find(0x0003)
        const lonE = find(0x0004)
        const latRef = latRefE ? (asciiValue(b, latRefE, end) ?? '') : ''
        const lonRef = lonRefE ? (asciiValue(b, lonRefE, end) ?? '') : ''
        const lat = latE ? gpsDecimal(latRef, rationalList(b, latE, le)) : null
        const lon = lonE ? gpsDecimal(lonRef, rationalList(b, lonE, le)) : null
        if (lat != null) out.gps.push({ label: 'Latitude', value: `${Math.abs(lat).toFixed(6)}° ${latRef || '?'}`, gps: true })
        if (lon != null) out.gps.push({ label: 'Longitude', value: `${Math.abs(lon).toFixed(6)}° ${lonRef || '?'}`, gps: true })
        if (lat != null && lon != null) {
          // The plain "lat, lon" string — deliberately map-service-free.
          out.position = `${lat.toFixed(6)}, ${lon.toFixed(6)}`
          out.gps.push({ label: 'Position (lat, lon)', value: out.position, gps: true })
        }
      } catch {
        out.gps.push({ label: 'GPS block', value: 'present but malformed — its fields could not be read', gps: true })
      }
    }
  }

  return out
}

/** Walk JPEG segment markers to the APP1 block whose payload starts with
 *  "Exif\0\0". Stops at SOS (the pixels begin — nothing readable ahead). */
function findJpegExif(b: Bytes): { base: number; end: number } | null {
  if (b.length < 4 || b[0] !== 0xff || b[1] !== 0xd8) return null
  let pos = 2
  while (pos + 4 <= b.length) {
    if (b[pos] !== 0xff) return null
    const marker = b[pos + 1]
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      pos += 2 // standalone markers carry no length
      continue
    }
    if (marker === 0xda || marker === 0xd9) return null
    const segLen = (b[pos + 2] << 8) | b[pos + 3]
    if (segLen < 2) return null
    const dataStart = pos + 4
    if (marker === 0xe1 && asciiAt(b, dataStart, 'Exif\u0000\u0000')) {
      return { base: dataStart + 6, end: Math.min(pos + 2 + segLen, b.length) }
    }
    pos = dataStart + segLen - 2
  }
  return null
}

// ------------------------------------------------------------------ PNG path --

/** zlib inflate via DecompressionStream, guarded — the API is missing on
 *  older browsers and the pipe can still fail on hostile bytes. */
async function inflateDeflate(data: Bytes): Promise<Bytes | null> {
  if (typeof DecompressionStream === 'undefined') return null
  try {
    const stream = new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate'))
    const buf = await new Response(stream).arrayBuffer()
    return new Uint8Array(buf)
  } catch {
    return null
  }
}

interface PngBundle {
  rows: MetaRow[]
  exif: MetaRow[]
  gps: MetaRow[]
  position: string | null
  notes: string[]
  partial: boolean
}

async function parsePngMeta(b: Bytes): Promise<PngBundle> {
  const out: PngBundle = { rows: [], exif: [], gps: [], position: null, notes: [], partial: false }
  let pos = 8
  let guard = 0
  while (pos + 8 <= b.length && guard++ < 4096) {
    const len = u32(b, pos, false)
    const type = String.fromCharCode(b[pos + 4], b[pos + 5], b[pos + 6], b[pos + 7])
    const dataStart = pos + 8
    const dataEnd = dataStart + len
    if (dataEnd + 4 > b.length) {
      out.partial = true
      out.notes.push('A chunk header runs past the end of the file — the rest was not read.')
      break
    }
    const data = b.subarray(dataStart, dataEnd)
    if (type === 'tEXt') {
      const nul = data.indexOf(0)
      if (nul > 0) {
        const key = latin1.decode(data.subarray(0, nul))
        const text = new TextDecoder('utf-8').decode(data.subarray(nul + 1))
        out.rows.push({ label: key || 'text chunk', value: clipText(text) })
      }
    } else if (type === 'zTXt') {
      const nul = data.indexOf(0)
      if (nul > 0 && nul + 2 < data.length) {
        const key = latin1.decode(data.subarray(0, nul))
        const method = data[nul + 1]
        if (method !== 0) {
          out.notes.push(`The "${key}" chunk uses a compression method this page cannot inflate.`)
        } else {
          const inflated = await inflateDeflate(data.subarray(nul + 2))
          if (inflated) out.rows.push({ label: key || 'compressed text chunk', value: clipText(new TextDecoder('utf-8').decode(inflated)) })
          else out.notes.push(`The "${key}" chunk is compressed and this browser has no inflate API — it stays unread.`)
        }
      }
    } else if (type === 'iTXt') {
      const nul = data.indexOf(0)
      if (nul > 0 && nul + 3 < data.length) {
        const key = latin1.decode(data.subarray(0, nul))
        const flag = data[nul + 1]
        let p = nul + 3
        const nulLang = data.indexOf(0, p)
        if (nulLang >= 0) {
          p = nulLang + 1
          const nulTrans = data.indexOf(0, p)
          if (nulTrans >= 0) {
            p = nulTrans + 1
            let text: string | null = null
            if (flag === 1) {
              const inflated = await inflateDeflate(data.subarray(p))
              if (inflated) text = new TextDecoder('utf-8').decode(inflated)
              else out.notes.push(`The "${key}" chunk is compressed and this browser has no inflate API — it stays unread.`)
            } else {
              text = new TextDecoder('utf-8').decode(data.subarray(p))
            }
            if (text != null) out.rows.push({ label: key || 'international text chunk', value: clipText(text) })
          }
        }
      }
    } else if (type === 'eXIf') {
      // Rare but real: PNG can carry a whole EXIF TIFF block in one chunk.
      try {
        const r = parseExifBlock(b, dataStart, dataEnd)
        out.exif.push(...r.ifd0, ...r.exif)
        out.gps.push(...r.gps)
        out.position = r.position
      } catch {
        out.partial = true
        out.notes.push('The eXIf chunk is present but malformed — its fields could not be read.')
      }
    }
    if (type === 'IEND') break
    pos = dataEnd + 4
  }
  if (!out.rows.length && !out.exif.length) {
    out.notes.push('PNG carries text chunks, not EXIF — and this file has none readable.')
  } else if (!out.exif.length) {
    out.notes.push('PNG carries text chunks, not EXIF — these rows are text records the authoring software embedded.')
  }
  return out
}

// ------------------------------------------------------------------ analyze --

function sniffFormat(b: Bytes): string {
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8) return 'JPEG'
  if (b.length >= 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return 'PNG'
  if (b.length >= 12 && b[0] === 0x52 && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50) return 'WebP'
  if (b.length >= 6 && b[0] === 0x47 && b[1] === 0x49 && b[2] === 0x46) return 'GIF'
  if (b.length >= 2 && b[0] === 0x42 && b[1] === 0x4d) return 'BMP'
  return 'unknown'
}

async function analyzeFile(file: File): Promise<Analysis> {
  const b = new Uint8Array(await file.arrayBuffer())
  const format = sniffFormat(b)
  const out: Analysis = { format, rows: [], gpsRows: [], position: null, notes: [], partial: false }
  if (format === 'JPEG') {
    try {
      const seg = findJpegExif(b)
      if (!seg) {
        out.notes.push('No APP1 "Exif" segment was found — this JPEG carries no EXIF this reader can find.')
      } else {
        const r = parseExifBlock(b, seg.base, seg.end)
        out.rows = [...r.ifd0, ...r.exif]
        out.gpsRows = r.gps
        out.position = r.position
      }
    } catch (e) {
      out.partial = true
      out.notes.push(`The EXIF block is malformed (${e instanceof Error ? e.message : 'unknown reason'}) — everything the reader recovered is shown.`)
    }
  } else if (format === 'PNG') {
    const r = await parsePngMeta(b)
    out.rows = [...r.rows, ...r.exif]
    out.gpsRows = r.gps
    out.position = r.position
    out.notes.push(...r.notes)
    out.partial = out.partial || r.partial
  } else if (format === 'WebP' || format === 'GIF' || format === 'BMP') {
    out.notes.push(`This ${format} carries no EXIF this page can read. The clean-copy re-encode below still drops whatever else the browser kept.`)
  } else {
    out.notes.push('This file is not a format this reader knows — no metadata was parsed.')
  }
  return out
}

// ------------------------------------------------------------------ samples --
// Two samples, both produced entirely in this tab: a JPEG drawn on canvas
// whose bytes then get a hand-built APP1 EXIF block spliced in (camera,
// exposure, flash — and a GPS position, so the warning tint is demoable),
// and a PNG that gets two tEXt chunks spliced in before IEND. Nothing is
// fetched; the pretend values are written byte by byte below.

const CRC_TABLE = (() => {
  const t = new Uint32Array(256)
  for (let n = 0; n < 256; n++) {
    let c = n
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    t[n] = c
  }
  return t
})()

function crc32(bytes: Bytes): number {
  let c = 0xffffffff
  for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}

interface TiffTag {
  tag: number
  type: number
  /** ASCII string (type 2, NUL-terminated by the builder). */
  ascii?: string
  /** SHORT (type 3) or BYTE (type 1) values. */
  shorts?: number[]
  /** LONG (type 4) values. */
  longs?: number[]
  /** RATIONAL (type 5) num/den pairs. */
  rationals?: Array<[number, number]>
}

function tagValueBytes(t: TiffTag): number[] {
  if (t.type === 2) {
    const bytes = [...(t.ascii ?? '')].map((c) => c.charCodeAt(0) & 0xff)
    bytes.push(0)
    return bytes
  }
  if (t.type === 3) return (t.shorts ?? []).flatMap((v) => [v & 0xff, (v >> 8) & 0xff])
  if (t.type === 4) {
    return (t.longs ?? []).flatMap((v) => [v & 0xff, (v >> 8) & 0xff, (v >> 16) & 0xff, (v >>> 24) & 0xff])
  }
  if (t.type === 5) {
    return (t.rationals ?? []).flatMap(([n, d]) => [
      n & 0xff,
      (n >> 8) & 0xff,
      (n >> 16) & 0xff,
      (n >>> 24) & 0xff,
      d & 0xff,
      (d >> 8) & 0xff,
      (d >> 16) & 0xff,
      (d >>> 24) & 0xff,
    ])
  }
  return (t.shorts ?? []).map((v) => v & 0xff)
}

function tagCount(t: TiffTag): number {
  if (t.type === 2) return (t.ascii ?? '').length + 1
  if (t.type === 5) return (t.rationals ?? []).length
  if (t.type === 4) return (t.longs ?? []).length
  return (t.shorts ?? []).length
}

/** Minimal little-endian TIFF builder: IFD0 → Exif sub-IFD → GPS IFD, with
 *  values larger than 4 bytes laid out in a data area after the IFDs. Only
 *  the sample uses it — the parser above is what reads it back. */
function buildTiff(ifds: TiffTag[][]): Uint8Array {
  const sizes = ifds.map((tags) => 2 + tags.length * 12 + 4)
  const ifdOffsets: number[] = []
  let off = 8
  for (const s of sizes) {
    ifdOffsets.push(off)
    off += s
  }
  const dataStart = off
  const dataArea: number[] = []
  const valueOffsets = ifds.map((tags) => tags.map(() => -1))
  for (let i = 0; i < ifds.length; i++) {
    for (let j = 0; j < ifds[i].length; j++) {
      const bytes = tagValueBytes(ifds[i][j])
      if (bytes.length > 4) {
        if (dataArea.length % 2 !== 0) dataArea.push(0) // word-align
        valueOffsets[i][j] = dataStart + dataArea.length
        dataArea.push(...bytes)
      }
    }
  }
  const w: number[] = []
  const put = (v: number) => w.push(v & 0xff)
  const put16 = (v: number) => {
    put(v)
    put(v >> 8)
  }
  const put32 = (v: number) => {
    put16(v & 0xffff)
    put16((v >>> 16) & 0xffff)
  }
  w.push(0x49, 0x49) // "II" — little-endian
  put16(42)
  put32(ifdOffsets[0])
  for (let i = 0; i < ifds.length; i++) {
    put16(ifds[i].length)
    for (let j = 0; j < ifds[i].length; j++) {
      const t = ifds[i][j]
      put16(t.tag)
      put16(t.type)
      put32(tagCount(t))
      const bytes = tagValueBytes(t)
      if (bytes.length > 4) put32(valueOffsets[i][j])
      else for (let k = 0; k < 4; k++) put(k < bytes.length ? bytes[k] : 0)
    }
    put32(0) // next-IFD chain ends here — sub-IFDs are reached via pointer tags
  }
  w.push(...dataArea)
  return new Uint8Array(w)
}

/** The sample's pretend EXIF: camera, orientation, software, dates, exposure
 *  1/250 at f/2.8 ISO 200 35 mm, auto white balance, flash fired in auto
 *  mode, GPS 52.52° N 13.405° E (Berlin — chosen because the DMS math is
 *  exact: 52°31'12" and 13°24'18"). */
function buildSampleTiff(): Uint8Array {
  // Layout is fixed: 7 + 7 + 4 entries across the three IFDs.
  const ifd0Offset = 8
  const exifOffset = ifd0Offset + (2 + 7 * 12 + 4)
  const gpsOffset = exifOffset + (2 + 7 * 12 + 4)
  return buildTiff([
    [
      { tag: 0x010f, type: 2, ascii: 'SampleCam' },
      { tag: 0x0110, type: 2, ascii: 'SC-100' },
      { tag: 0x0112, type: 3, shorts: [1] },
      { tag: 0x0131, type: 2, ascii: 'ShareOnWeb sample' },
      { tag: 0x0132, type: 2, ascii: '2025:01:15 10:30:00' },
      { tag: 0x8769, type: 4, longs: [exifOffset] },
      { tag: 0x8825, type: 4, longs: [gpsOffset] },
    ],
    [
      { tag: 0x829a, type: 5, rationals: [[1, 250]] },
      { tag: 0x829d, type: 5, rationals: [[28, 10]] },
      { tag: 0x8827, type: 3, shorts: [200] },
      { tag: 0x920a, type: 5, rationals: [[35, 1]] },
      { tag: 0x9003, type: 2, ascii: '2025:01:15 10:30:00' },
      { tag: 0xa403, type: 3, shorts: [0] },
      { tag: 0x9209, type: 3, shorts: [0x19] },
    ],
    [
      { tag: 0x0001, type: 2, ascii: 'N' },
      { tag: 0x0002, type: 5, rationals: [[52, 1], [31, 1], [12, 1]] },
      { tag: 0x0003, type: 2, ascii: 'E' },
      { tag: 0x0004, type: 5, rationals: [[13, 1], [24, 1], [18, 1]] },
    ],
  ])
}

function buildApp1Exif(tiff: Uint8Array): Bytes {
  const payloadLen = 6 + tiff.length
  const out = new Uint8Array(4 + payloadLen)
  out[0] = 0xff
  out[1] = 0xe1
  // The declared length INCLUDES the two length bytes themselves (JPEG spec),
  // so the payload after them is 6 + tiff bytes and the field reads len + 2.
  const segLen = payloadLen + 2
  out[2] = (segLen >> 8) & 0xff
  out[3] = segLen & 0xff
  out.set([0x45, 0x78, 0x69, 0x66, 0x00, 0x00], 4) // "Exif\0\0"
  out.set(tiff, 10)
  return out
}

function buildPngTextChunk(keyword: string, text: string): Bytes {
  const data = new Uint8Array(keyword.length + 1 + text.length)
  for (let i = 0; i < keyword.length; i++) data[i] = keyword.charCodeAt(i) & 0xff
  data[keyword.length] = 0
  for (let i = 0; i < text.length; i++) data[keyword.length + 1 + i] = text.charCodeAt(i) & 0xff
  const out = new Uint8Array(12 + data.length)
  const len = data.length
  out[0] = (len >>> 24) & 0xff
  out[1] = (len >> 16) & 0xff
  out[2] = (len >> 8) & 0xff
  out[3] = len & 0xff
  out[4] = 0x74
  out[5] = 0x45
  out[6] = 0x58
  out[7] = 0x74 // "tEXt"
  out.set(data, 8)
  const crc = crc32(out.subarray(4, 8 + len))
  out[8 + len] = (crc >>> 24) & 0xff
  out[9 + len] = (crc >> 16) & 0xff
  out[10 + len] = (crc >> 8) & 0xff
  out[11 + len] = crc & 0xff
  return out
}

function drawSampleScene(w: number, h: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('canvas-unavailable')
  const sky = ctx.createLinearGradient(0, 0, 0, h)
  sky.addColorStop(0, '#2b4a6f')
  sky.addColorStop(0.6, '#7fa3c4')
  sky.addColorStop(1, '#d9e6ee')
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, w, h)
  ctx.fillStyle = '#f2c14e'
  ctx.beginPath()
  ctx.arc(w * 0.78, h * 0.26, Math.min(w, h) * 0.11, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)'
  ctx.beginPath()
  ctx.moveTo(0, h * 0.72)
  ctx.lineTo(w * 0.3, h * 0.42)
  ctx.lineTo(w * 0.55, h * 0.72)
  ctx.lineTo(w, h * 0.58)
  ctx.lineTo(w, h)
  ctx.lineTo(0, h)
  ctx.closePath()
  ctx.fill()
  ctx.fillStyle = 'rgba(255, 255, 255, 0.92)'
  ctx.font = '600 16px ui-sans-serif, system-ui, sans-serif'
  ctx.fillText('Sample — drawn and written in this tab', 16, 30)
  return canvas
}

function canvasToBlob(canvas: HTMLCanvasElement, mime: 'image/jpeg' | 'image/png'): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob)
        else reject(new Error('sample-encode-failed'))
      },
      mime,
      mime === 'image/jpeg' ? 0.85 : undefined,
    )
  })
}

async function buildExifSampleJpeg(): Promise<File> {
  const plain = await canvasToBlob(drawSampleScene(600, 400), 'image/jpeg')
  const buf = new Uint8Array(await plain.arrayBuffer())
  // Insert after SOI — and after the JFIF APP0 when present, so the usual
  // JFIF-first ordering stays intact. A segment spans 2 marker bytes plus
  // its declared length (which includes the 2 length bytes), so the next
  // segment starts at markerStart + 2 + len.
  let insert = 2
  if (buf[2] === 0xff && buf[3] === 0xe0) insert = 4 + ((buf[4] << 8) | buf[5])
  const app1 = buildApp1Exif(buildSampleTiff())
  const out = new Uint8Array(buf.length + app1.length)
  out.set(buf.subarray(0, insert), 0)
  out.set(app1, insert)
  out.set(buf.subarray(insert), insert + app1.length)
  return new File([out], 'sample-with-exif.jpg', { type: 'image/jpeg' })
}

async function buildTextSamplePng(): Promise<File> {
  const plain = await canvasToBlob(drawSampleScene(600, 400), 'image/png')
  const buf = new Uint8Array(await plain.arrayBuffer())
  const a = buildPngTextChunk('Software', 'ShareOnWeb EXIF Studio sample')
  const b = buildPngTextChunk('Comment', 'This text chunk travels with the file unless it is re-encoded.')
  // PNG chunks end with the fixed 12-byte IEND — splice ahead of it.
  const cut = buf.length - 12
  const out = new Uint8Array(buf.length + a.length + b.length)
  out.set(buf.subarray(0, cut), 0)
  out.set(a, cut)
  out.set(b, cut + a.length)
  out.set(buf.subarray(cut), cut + a.length + b.length)
  return new File([out], 'sample-with-text.png', { type: 'image/png' })
}

// -------------------------------------------------------------------- decode --

/** Decode with EXIF orientation applied when honored, then plain
 *  ImageBitmap, then an <img> element for the formats ImageBitmap refuses. */
async function decodeAny(
  file: File,
): Promise<{ source: CanvasImageSource; width: number; height: number; release: () => void }> {
  try {
    const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' })
    return { source: bmp, width: bmp.width, height: bmp.height, release: () => bmp.close() }
  } catch {
    // orientation flag unsupported or decode refused — try plain
  }
  try {
    const bmp = await createImageBitmap(file)
    return { source: bmp, width: bmp.width, height: bmp.height, release: () => bmp.close() }
  } catch {
    // fall through to the <img> path
  }
  const url = URL.createObjectURL(file)
  try {
    const img = new Image()
    img.decoding = 'async'
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve()
      img.onerror = () => reject(new Error('decode-failed'))
      img.src = url
    })
    return {
      source: img,
      width: img.naturalWidth,
      height: img.naturalHeight,
      release: () => URL.revokeObjectURL(url),
    }
  } catch {
    URL.revokeObjectURL(url)
    throw new Error('this browser could not decode that image')
  }
}

// ------------------------------------------------------------------ settings --

interface ExifStudioSettings {
  quality: number
}

const DEFAULTS: ExifStudioSettings = { quality: 92 }

const isReadableImage = (f: File) =>
  f.type.startsWith('image/') || /\.(png|jpe?g|webp|gif|bmp)$/i.test(f.name)

/** Same-format-if-supported re-encode target; GIF and BMP come out as PNG
 *  because browsers cannot encode them. */
function cleanTarget(file: File): { mime: 'image/jpeg' | 'image/png' | 'image/webp'; note?: string } {
  if (file.type === 'image/jpeg') return { mime: 'image/jpeg' }
  if (file.type === 'image/webp') return { mime: 'image/webp' }
  if (file.type === 'image/png') return { mime: 'image/png' }
  if (file.type === 'image/gif') return { mime: 'image/png', note: 'GIF re-encodes as PNG (first frame) — browsers cannot encode GIF.' }
  return { mime: 'image/png', note: 'This format re-encodes as PNG — browsers cannot encode it directly.' }
}

const MIME_EXT: Record<'image/jpeg' | 'image/png' | 'image/webp', string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
}

function mimeLabel(t: string): string {
  if (t === 'image/png') return 'PNG'
  if (t === 'image/jpeg') return 'JPEG'
  if (t === 'image/webp') return 'WebP'
  if (t === 'image/gif') return 'GIF'
  if (t === 'image/bmp') return 'BMP'
  return t || 'unknown'
}

// ------------------------------------------------------------------ the tool --

interface LoadedFile {
  file: File
  url: string
  width: number
  height: number
}

interface CleanResult {
  blob: Blob
  url: string
  name: string
  mime: 'image/jpeg' | 'image/png' | 'image/webp'
}

export function ExifStudioTool() {
  const [settings, setSettings] = useToolSettings<ExifStudioSettings>('exif-studio', DEFAULTS)
  const [loaded, setLoaded] = useState<LoadedFile | null>(null)
  const [analysis, setAnalysis] = useState<Analysis | null>(null)
  const [parsing, setParsing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [clean, setClean] = useState<CleanResult | null>(null)
  const [cleaning, setCleaning] = useState(false)

  const urlRef = useRef<string | null>(null)
  const cleanUrlRef = useRef<string | null>(null)
  const loadedRef = useRef<LoadedFile | null>(null)

  const commitLoaded = useCallback((next: LoadedFile | null) => {
    loadedRef.current = next
    setLoaded(next)
  }, [])

  useEffect(() => {
    return () => {
      if (urlRef.current) URL.revokeObjectURL(urlRef.current)
      if (cleanUrlRef.current) URL.revokeObjectURL(cleanUrlRef.current)
    }
  }, [])

  const resetClean = useCallback(() => {
    if (cleanUrlRef.current) {
      URL.revokeObjectURL(cleanUrlRef.current)
      cleanUrlRef.current = null
    }
    setClean(null)
  }, [])

  const handleFile = useCallback(
    async (file: File) => {
      setError(null)
      resetClean()
      setAnalysis(null)
      if (!isReadableImage(file)) {
        setError('That file is not an image this tool reads — drop a PNG, JPEG, WebP, GIF or BMP.')
        return
      }
      if (file.size > MAX_BYTES) {
        setError(`That file is ${formatBytes(file.size)} — the cap here is 100 MB, because parsing and re-encoding happen in this tab's memory.`)
        return
      }
      setParsing(true)
      try {
        const decoded = await decodeAny(file)
        const dims = { width: decoded.width, height: decoded.height }
        decoded.release()
        const url = URL.createObjectURL(file)
        const old = urlRef.current
        urlRef.current = url
        commitLoaded({ file, url, ...dims })
        if (old) URL.revokeObjectURL(old)
        // The table IS the result — it renders as soon as the parse lands,
        // with no run click.
        try {
          const result = await analyzeFile(file)
          if (loadedRef.current?.file === file) setAnalysis(result)
        } catch {
          if (loadedRef.current?.file === file) {
            setAnalysis({
              format: 'unknown',
              rows: [],
              gpsRows: [],
              position: null,
              notes: ['The metadata parse failed outright — nothing could be read from this file.'],
              partial: true,
            })
          }
        }
      } catch (e) {
        setError(e instanceof Error ? e.message : 'This file could not be opened.')
      } finally {
        setParsing(false)
      }
    },
    [commitLoaded, resetClean],
  )

  const makeExifSample = useCallback(() => {
    buildExifSampleJpeg()
      .then((f) => void handleFile(f))
      .catch(() => setError('Could not generate the sample photo on this device.'))
  }, [handleFile])

  const makeTextSample = useCallback(() => {
    buildTextSamplePng()
      .then((f) => void handleFile(f))
      .catch(() => setError('Could not generate the sample PNG on this device.'))
  }, [handleFile])

  function clearAll() {
    if (urlRef.current) {
      URL.revokeObjectURL(urlRef.current)
      urlRef.current = null
    }
    commitLoaded(null)
    setAnalysis(null)
    resetClean()
    setError(null)
  }

  // The clean copy: a canvas re-encode — it drops every metadata block but
  // recompresses pixels at the quality slider's setting. The download fires
  // as soon as the encode lands; the proof stays on the page afterwards.
  async function downloadClean() {
    const current = loadedRef.current
    if (!current) return
    setCleaning(true)
    setError(null)
    try {
      const target = cleanTarget(current.file)
      const decoded = await decodeAny(current.file)
      let blob: Blob
      try {
        const canvas = new OffscreenCanvas(decoded.width, decoded.height)
        const ctx = canvas.getContext('2d')
        if (!ctx) throw new Error('canvas-unavailable')
        ctx.imageSmoothingEnabled = true
        ctx.imageSmoothingQuality = 'high'
        ctx.drawImage(decoded.source, 0, 0)
        blob = await canvas.convertToBlob({
          type: target.mime,
          quality: target.mime === 'image/png' ? undefined : Math.min(100, Math.max(5, settings.quality)) / 100,
        })
      } finally {
        decoded.release()
      }
      const stem = current.file.name.replace(/\.[^.]+$/, '') || 'image'
      const name = safeFilename(`${stem}-clean.${MIME_EXT[target.mime]}`, 'image-clean')
      resetClean()
      const url = URL.createObjectURL(blob)
      cleanUrlRef.current = url
      setClean({ blob, url, name, mime: target.mime })
      downloadBlob(blob, name)
    } catch {
      setError('The clean copy could not be re-encoded on this device — the original below is still available.')
    } finally {
      setCleaning(false)
    }
  }

  function downloadOriginal() {
    const current = loadedRef.current
    if (!current) return
    downloadBlob(current.file, current.file.name)
  }

  const hasRows = (analysis?.rows.length ?? 0) + (analysis?.gpsRows.length ?? 0) > 0
  const target = loaded ? cleanTarget(loaded.file) : null
  const qualityApplies = target != null && target.mime !== 'image/png'

  return (
    <div>
      {!loaded ? (
        <div>
          <DropZone
            onFiles={(files) => void handleFile(files[0])}
            accept="image/*"
            multiple={false}
            title="Drop one photo to read its metadata"
            hint="PNG, JPEG, WebP, GIF or BMP — parsed entirely on this device. Files over 100 MB are refused."
          />
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <Button variant="secondary" className="min-h-11" onClick={makeExifSample} data-testid="exif-studio-sample-jpeg">
              Try a sample photo (with EXIF)
            </Button>
            <Button variant="secondary" className="min-h-11" onClick={makeTextSample} data-testid="exif-studio-sample-png">
              Try a sample PNG (text chunks)
            </Button>
            <p className="text-xs text-muted-foreground">
              Drawn and written here in the tab — nothing is fetched, and the sample&apos;s EXIF and GPS are pretend values.
            </p>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {/* file header */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card p-4">
            <p className="flex min-w-0 items-center gap-2 text-sm font-medium">
              <FileSearch className="size-4 shrink-0 text-primary" aria-hidden="true" />
              <span className="truncate">{loaded.file.name}</span>
            </p>
            <TwoStepClear
              question="Clear this photo and its metadata table?"
              onErase={clearAll}
              testId="exif-studio-clear"
              trigger={
                <>
                  <Trash2 className="size-4" aria-hidden="true" /> Start over
                </>
              }
            />
          </div>
          <p className="text-xs text-muted-foreground">
            {loaded.width}×{loaded.height} px · {formatBytes(loaded.file.size)} · {mimeLabel(loaded.file.type)}
          </p>

          {error && (
            <p role="alert" className="rounded-lg border border-destructive/40 bg-destructive/5 px-3 py-2 text-sm text-destructive" data-testid="exif-studio-error">
              {error}
            </p>
          )}

          {/* the metadata table — the tool's live result, rendered on load */}
          {analysis && (
            <div className="rounded-xl border bg-card p-4" role="status" data-testid="exif-studio-table">
              <p className="text-sm font-medium">What travels inside this file</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Format: {analysis.format === 'unknown' ? mimeLabel(loaded.file.type) : analysis.format}
                {parsing ? ' · reading…' : ''}
              </p>

              <div className="mt-3 divide-y rounded-lg border">
                <div className="flex items-center justify-between gap-3 px-3 py-2 text-sm">
                  <span className="text-muted-foreground">File name</span>
                  <span className="min-w-0 truncate font-mono text-xs">{loaded.file.name}</span>
                </div>
                <div className="flex items-center justify-between gap-3 px-3 py-2 text-sm">
                  <span className="text-muted-foreground">Dimensions</span>
                  <span className="font-mono text-xs">
                    {loaded.width}×{loaded.height}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3 px-3 py-2 text-sm">
                  <span className="text-muted-foreground">Size</span>
                  <span className="font-mono text-xs">{formatBytes(loaded.file.size)}</span>
                </div>
              </div>

              {hasRows ? (
                <>
                  {analysis.rows.length > 0 && (
                    <div className="mt-4">
                      <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                        {analysis.format === 'PNG' ? 'Text chunks' : 'Image metadata (IFD0 + EXIF sub-IFD)'}
                      </p>
                      <div className="mt-2 divide-y rounded-lg border">
                        {analysis.rows.map((r, i) => (
                          <div key={`${r.label}-${i}`} className="flex items-start justify-between gap-3 px-3 py-2 text-sm">
                            <span className="shrink-0 text-muted-foreground">{r.label}</span>
                            <span className="min-w-0 break-words text-right font-mono text-xs">{r.value}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  {analysis.gpsRows.length > 0 && (
                    <div className="mt-4">
                      <p className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-amber-700 dark:text-amber-400">
                        <MapPin className="size-3.5" aria-hidden="true" /> GPS — where the photo was taken
                      </p>
                      <div className="mt-2 divide-y rounded-lg border border-amber-500/30 bg-amber-500/5">
                        {analysis.gpsRows.map((r, i) => (
                          <div key={`${r.label}-${i}`} className="flex items-start justify-between gap-3 px-3 py-2 text-sm">
                            <span className="shrink-0 text-amber-700 dark:text-amber-400">{r.label}</span>
                            <span className="min-w-0 break-words text-right font-mono text-xs text-amber-800 dark:text-amber-300">{r.value}</span>
                          </div>
                        ))}
                      </div>
                      <p className="mt-2 flex items-start gap-1.5 text-xs text-amber-700 dark:text-amber-400">
                        <ShieldCheck className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                        GPS rows mean the file records where the photo was taken. If the place is sensitive, share the
                        clean copy — the re-encode drops them.
                      </p>
                    </div>
                  )}
                </>
              ) : (
                !parsing && (
                  <p className="mt-4 rounded-lg border bg-muted/30 px-3 py-2 text-sm text-muted-foreground">
                    No readable metadata was found — as far as this page can read, the file is already clean.
                  </p>
                )
              )}

              {analysis.partial && (
                <p className="mt-3 text-xs text-amber-700 dark:text-amber-400">
                  Some fields could not be read — the metadata structure is malformed in places. Everything the reader
                  recovered is shown.
                </p>
              )}
              {analysis.notes.map((n, i) => (
                <p key={i} className="mt-2 text-xs text-muted-foreground">
                  {n}
                </p>
              ))}
            </div>
          )}
          {parsing && (
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="size-4 animate-spin" aria-hidden="true" /> Reading the file&apos;s metadata…
            </p>
          )}

          {/* actions — below the table, because the table is the result */}
          <div className="rounded-xl border bg-card p-4">
            <div className="flex flex-wrap items-center gap-2">
              <Button className="min-h-[44px]" onClick={() => void downloadClean()} disabled={cleaning} data-testid="exif-studio-clean">
                {cleaning ? (
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Download className="size-4" aria-hidden="true" />
                )}
                {cleaning ? 'Re-encoding…' : 'Download a clean copy'}
              </Button>
              <Button variant="outline" className="min-h-[44px]" onClick={downloadOriginal} data-testid="exif-studio-download-original">
                <Download className="size-4" aria-hidden="true" /> Download the original untouched
              </Button>
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              The clean copy is a re-encode — it drops every metadata block but recompresses pixels (quality slider
              below). The original is handed over exactly as it arrived.
            </p>
            <div className="mt-3 max-w-md">
              <Label htmlFor="exif-studio-quality">Clean-copy quality: {settings.quality}%</Label>
              <Slider
                id="exif-studio-quality"
                aria-label="Clean copy quality, 5 to 100 percent"
                min={5}
                max={100}
                step={1}
                value={[settings.quality]}
                onValueChange={([v]) => setSettings({ quality: v })}
                className="mt-2"
              />
              <p className="mt-1 text-xs text-muted-foreground">
                {qualityApplies
                  ? `Applies to the ${MIME_EXT[target?.mime ?? 'image/png'].toUpperCase()} re-encode of this file.`
                  : 'PNG re-encodes losslessly — the slider does not change this file\u2019s clean copy.'}
              </p>
            </div>
          </div>

          {/* original-vs-clean proof */}
          {clean && (
            <div className="rounded-xl border bg-card p-4" role="status" data-testid="exif-studio-proof">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-medium">Original vs clean copy</p>
                <p className="text-xs text-muted-foreground">
                  {formatBytes(loaded.file.size)} → {formatBytes(clean.blob.size)} · saved as {clean.name}
                </p>
              </div>
              <ProofPair
                beforeUrl={loaded.url}
                afterUrl={clean.url}
                alt="The untouched original against its re-encoded clean copy"
                beforeLabel="Original (untouched)"
                afterLabel="Clean re-encode"
                beforeMeta={`${loaded.width}×${loaded.height} · ${formatBytes(loaded.file.size)}`}
                afterMeta={`${loaded.width}×${loaded.height} · ${formatBytes(clean.blob.size)}`}
                className="mt-3"
              />
              <p className="mt-2 text-xs text-muted-foreground">
                The two should look identical — if they do not, the re-encode quality is too low: raise the slider and
                build another clean copy.
              </p>
            </div>
          )}
        </div>
      )}

      <PrivacyStrip detail="The photo is parsed in this tab; the table shows what travels inside the file when you share it uncleaned. Nothing is uploaded. Only the export quality persists in this browser (sow-exif-studio-settings-v1)." />
    </div>
  )
}
