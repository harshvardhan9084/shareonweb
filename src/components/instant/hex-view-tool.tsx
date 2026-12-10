'use client'

// Hex Viewer — drop any file and read its raw bytes as a classic hex dump,
// entirely in this tab.
//
// The file is read once into a Uint8Array (capped at 50 MB — larger files are
// refused by name; the cap keeps the typed array and the DOM cost sane). The
// dump surface renders a WINDOW of rows around the scroll position (512 rows
// to start, load-more on scroll in both directions, window capped at 4096
// rows) — a 50 MB file is never mounted as DOM. Search walks the byte array
// itself (hex pattern or ASCII text), forward from a start offset, listing up
// to 200 matches with jump links (the list says when it stopped at 200).
//
// The signature panel is a magic-byte table: each format has a hand-written
// check that returns what matched and how strongly. Structure walkers exist
// for the two formats whose container formats are worth walking without a
// library — PNG (chunk walk with CRC verification, IHDR dimensions, text
// chunk keys) and JPEG (marker walk). For every other format the signature
// panel stands alone: no fake structure claims.
//
// Byte stats compute distinct byte values, zero-byte count and Shannon
// entropy per 64 KB block (−Σp·log₂p, shown with its formula) as a tinted
// strip plus an overall figure.
//
// The sample is a tiny VALID PNG built byte-by-byte in this tab (signature,
// IHDR, one IDAT holding zlib-stored data, a tEXt chunk, IEND — with real
// CRC32 and Adler-32 helpers), so the signature panel and the PNG walker
// light up for real. Nothing is fetched; nothing is uploaded.

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { FileSearch, Loader2, RefreshCw, Search, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'
import { DropZone, PrivacyStrip, formatBytes } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

// ------------------------------------------------------------------ limits ---

const MAX_BYTES = 50 * 1024 * 1024
const ROW_BYTES = 16
const ROW_H = 20 // px — must match the row height class below (h-5)
const INITIAL_ROWS = 512
const MAX_WINDOW_ROWS = 4096
const GROW_ROWS = 256
const SEARCH_MATCH_CAP = 200
const WALKER_CHUNK_CAP = 64
const BLOCK_BYTES = 64 * 1024

// ------------------------------------------------------------------- types ---
// An ArrayBuffer-backed byte view — the house pattern (the only kind a
// BlobPart accepts under TS 5.9).

type Bytes = Uint8Array<ArrayBuffer>

interface SigHit {
  name: string
  what: string
  confidence: string
  matched: string
}

interface PngChunkRow {
  index: number
  type: string
  length: number
  offset: number
  crcOk: boolean | null
  note: string
}

interface JpegMarkerRow {
  offset: number
  marker: string
  length: number | null
  note: string
}

interface Analysis {
  sig: SigHit | null
  pngChunks: PngChunkRow[] | null
  pngStopped: string | null
  jpegMarkers: JpegMarkerRow[] | null
  jpegStopped: string | null
  notes: string[]
}

// ------------------------------------------------------------ byte helpers ---

const latin1 = new TextDecoder('latin1')

function asciiAt(b: Bytes, off: number, text: string): boolean {
  for (let i = 0; i < text.length; i++) {
    if (off + i >= b.length || b[off + i] !== text.charCodeAt(i)) return false
  }
  return true
}

function u32be(b: Bytes, off: number): number {
  if (off < 0 || off + 4 > b.length) return 0
  return ((b[off] << 24) | (b[off + 1] << 16) | (b[off + 2] << 8) | b[off + 3]) >>> 0
}

function u16be(b: Bytes, off: number): number {
  if (off < 0 || off + 2 > b.length) return 0
  return (b[off] << 8) | b[off + 1]
}

/** The standard CRC-32 (IEEE 802.3, as PNG requires) over a byte range. */
const CRC_TABLE = /* @__PURE__ */ (() => {
  const t = new Uint32Array(256)
  for (let n = 0; n < 256; n++) {
    let c = n
    for (let k = 0; k < 8; k++) c = (c & 1) === 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    t[n] = c >>> 0
  }
  return t
})()

function crc32Range(b: Bytes, start: number, end: number): number {
  let c = 0xffffffff
  for (let i = start; i < end; i++) c = CRC_TABLE[(c ^ b[i]) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}

/** Adler-32, the checksum that ends a zlib stream. */
function adler32Range(b: Bytes, start: number, end: number): number {
  let a = 1
  let s = 0
  for (let i = start; i < end; i++) {
    a = (a + b[i]) % 65521
    s = (s + a) % 65521
  }
  return ((s << 16) | a) >>> 0
}

function hex8(n: number): string {
  return n.toString(16).toUpperCase().padStart(8, '0')
}

function hex2(n: number): string {
  return n.toString(16).toUpperCase().padStart(2, '0')
}

// ------------------------------------------------------------- signatures ---
// Each check returns what matched and how strongly, or null. Confidence is
// worded from the evidence ("strong match: bytes 0-7 identical"), never a
// bare percentage.

interface SigCheck {
  name: string
  what: string
  test: (b: Bytes) => string | null
}

const SIG_CHECKS: SigCheck[] = [
  {
    name: 'PNG image',
    what: 'Portable Network Graphics — a lossless image format. Expect image dimensions in an IHDR chunk at offset 16.',
    test: (b) =>
      asciiAt(b, 0, '\u0089PNG\r\n\u001a\n')
        ? 'strong match: bytes 0-7 are the PNG signature exactly'
        : null,
  },
  {
    name: 'JPEG image',
    what: 'JPEG (JFIF/EXIF) — a lossy photo format starting with the SOI marker. Structure only becomes readable from the markers that follow.',
    test: (b) =>
      b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff
        ? 'good match: FF D8 FF (SOI + first marker byte) at bytes 0-2'
        : null,
  },
  {
    name: 'GIF image (87a)',
    what: 'Graphics Interchange Format, the 1987 variant — palette-based animation or still image.',
    test: (b) => (asciiAt(b, 0, 'GIF87a') ? 'strong match: bytes 0-5 spell GIF87a' : null),
  },
  {
    name: 'GIF image (89a)',
    what: 'Graphics Interchange Format, the 1989 variant — the one animation tooling writes today.',
    test: (b) => (asciiAt(b, 0, 'GIF89a') ? 'strong match: bytes 0-5 spell GIF89a' : null),
  },
  {
    name: 'PDF document',
    what: 'Portable Document Format. The header sits at byte 0, but objects and fonts can live anywhere behind it.',
    test: (b) => (asciiAt(b, 0, '%PDF-') ? 'strong match: bytes 0-4 spell %PDF-' : null),
  },
  {
    name: 'ZIP archive',
    what: 'ZIP container (local file header) — also the carrier format for .docx, .xlsx, .epub and .apk.',
    test: (b) =>
      b.length >= 4 && b[0] === 0x50 && b[1] === 0x4b && b[2] === 0x03 && b[3] === 0x04
        ? 'strong match: bytes 0-3 are PK 03 04 (local file header)'
        : null,
  },
  {
    name: 'ZIP archive (empty)',
    what: 'An empty ZIP — just the End Of Central Directory record, with no file entries.',
    test: (b) =>
      b.length >= 4 && b[0] === 0x50 && b[1] === 0x4b && b[2] === 0x05 && b[3] === 0x06
        ? 'strong match: bytes 0-3 are PK 05 06 (empty-archive EOCD)'
        : null,
  },
  {
    name: 'GZIP stream',
    what: 'GNU zip — a single compressed stream, common for .tar.gz bundles and log rotation.',
    test: (b) =>
      b.length >= 2 && b[0] === 0x1f && b[1] === 0x8b
        ? 'good match: 1F 8B (two-byte magic) at bytes 0-1'
        : null,
  },
  {
    name: '7-Zip archive',
    what: '7z archive — header-encoded container from 7-Zip.',
    test: (b) =>
      asciiAt(b, 0, '7z\u00bc\u00af\u0027\u001c')
        ? 'strong match: bytes 0-5 are the 7z signature (37 7A BC AF 27 1C)'
        : null,
  },
  {
    name: 'WAV audio',
    what: 'RIFF container holding a WAVE form — uncompressed PCM or compressed audio.',
    test: (b) =>
      asciiAt(b, 0, 'RIFF') && asciiAt(b, 8, 'WAVE')
        ? 'strong match: "RIFF" at 0 and "WAVE" at offset 8'
        : null,
  },
  {
    name: 'WebP image',
    what: 'RIFF container holding a WEBP form — Google\u2019s modern image format.',
    test: (b) =>
      asciiAt(b, 0, 'RIFF') && asciiAt(b, 8, 'WEBP')
        ? 'strong match: "RIFF" at 0 and "WEBP" at offset 8'
        : null,
  },
  {
    name: 'MP4 video',
    what: 'ISO Base Media container — .mp4/.mov/.m4a family. The brand box (ftyp) sits at offset 4.',
    test: (b) => {
      if (!asciiAt(b, 4, 'ftyp')) return null
      const brand = b.length >= 12 ? latin1.decode(b.subarray(8, 12)).replace(/[^\x20-\x7e]/g, ' ') : '????'
      return `strong match: "ftyp" at offset 4, major brand "${brand || '????'}"`
    },
  },
  {
    name: 'OGG media',
    what: 'Ogg container — usually Vorbis or Opus audio inside.',
    test: (b) => (asciiAt(b, 0, 'OggS') ? 'strong match: bytes 0-3 spell OggS' : null),
  },
  {
    name: 'FLAC audio',
    what: 'Free Lossless Audio Codec — the "fLaC" stream marker, usually wrapped in its native container.',
    test: (b) => (asciiAt(b, 0, 'fLaC') ? 'strong match: bytes 0-3 spell fLaC' : null),
  },
  {
    name: 'ELF binary',
    what: 'Executable and Linkable Format — Linux/Unix executables, shared objects and object files.',
    test: (b) =>
      b.length >= 4 && b[0] === 0x7f && b[1] === 0x45 && b[2] === 0x4c && b[3] === 0x46
        ? 'strong match: 7F 45 4C 46 (DEL + "ELF") at bytes 0-3'
        : null,
  },
  {
    name: 'Windows executable (PE)',
    what: 'DOS/PE header — Windows .exe and .dll files begin with "MZ". The real PE header sits at the offset stored at 0x3C.',
    test: (b) =>
      b.length >= 2 && b[0] === 0x4d && b[1] === 0x5a
        ? 'good match: "MZ" (4D 5A) at bytes 0-1 — PE signature needs the 0x3C pointer to confirm'
        : null,
  },
  {
    name: 'Mach-O binary (32-bit BE)',
    what: 'Mach object file — older PowerPC macOS/iOS binaries (big-endian 32-bit).',
    test: (b) =>
      b.length >= 4 && b[0] === 0xfe && b[1] === 0xed && b[2] === 0xfa && b[3] === 0xce
        ? 'strong match: FE ED FA CE at bytes 0-3'
        : null,
  },
  {
    name: 'Mach-O binary (32-bit LE)',
    what: 'Mach object file — 32-bit little-endian (ARM/x86) macOS or iOS binaries.',
    test: (b) =>
      b.length >= 4 && b[0] === 0xce && b[1] === 0xfa && b[2] === 0xed && b[3] === 0xfe
        ? 'strong match: CE FA ED FE at bytes 0-3'
        : null,
  },
  {
    name: 'Mach-O binary (64-bit BE)',
    what: 'Mach object file — 64-bit big-endian variant.',
    test: (b) =>
      b.length >= 4 && b[0] === 0xfe && b[1] === 0xed && b[2] === 0xfa && b[3] === 0xcf
        ? 'strong match: FE ED FA CF at bytes 0-3'
        : null,
  },
  {
    name: 'Mach-O binary (64-bit LE)',
    what: 'Mach object file — the 64-bit little-endian variant modern macOS and iOS ship.',
    test: (b) =>
      b.length >= 4 && b[0] === 0xcf && b[1] === 0xfa && b[2] === 0xed && b[3] === 0xfe
        ? 'strong match: CF FA ED FE at bytes 0-3'
        : null,
  },
  {
    name: 'SQLite database',
    what: 'SQLite 3 database file — a single self-contained relational database.',
    test: (b) =>
      asciiAt(b, 0, 'SQLite format 3\u0000')
        ? 'strong match: bytes 0-15 are "SQLite format 3" plus the NUL terminator'
        : null,
  },
  {
    name: 'WOFF font',
    what: 'Web Open Font Format 1 — a compressed font wrapper for the web.',
    test: (b) => (asciiAt(b, 0, 'wOFF') ? 'strong match: bytes 0-3 spell wOFF' : null),
  },
  {
    name: 'WOFF2 font',
    what: 'Web Open Font Format 2 — the newer, better-compressed font wrapper.',
    test: (b) => (asciiAt(b, 0, 'wOF2') ? 'strong match: bytes 0-3 spell wOF2' : null),
  },
  {
    name: 'ICO icon',
    what: 'Windows icon/cursor container — can hold several image sizes at once.',
    test: (b) =>
      b.length >= 4 && b[0] === 0x00 && b[1] === 0x00 && b[2] === 0x01 && b[3] === 0x00
        ? 'good match: 00 00 01 00 reserved+type fields at bytes 0-3'
        : null,
  },
]

function detectSignature(b: Bytes): SigHit | null {
  for (const check of SIG_CHECKS) {
    const matched = check.test(b)
    if (matched) return { name: check.name, what: check.what, confidence: matched, matched: matched }
  }
  return null
}

// -------------------------------------------------------- structure walkers --

function decodeIhdr(b: Bytes, dataStart: number): string {
  if (dataStart + 13 > b.length) return 'truncated'
  const w = u32be(b, dataStart)
  const h = u32be(b, dataStart + 4)
  const depth = b[dataStart + 8]
  const color = b[dataStart + 9]
  const interlace = b[dataStart + 12]
  const colorWord =
    color === 0
      ? 'grayscale'
      : color === 2
        ? 'RGB (truecolor)'
        : color === 3
          ? 'indexed palette'
          : color === 4
            ? 'grayscale + alpha'
            : color === 6
              ? 'RGBA (truecolor + alpha)'
              : `unknown type ${color}`
  return `${w}\u00d7${h} px \u00b7 ${depth}-bit \u00b7 ${colorWord} \u00b7 interlace ${interlace === 1 ? 'Adam7' : 'none'}`
}

function pngTextKey(b: Bytes, dataStart: number, dataEnd: number, type: string): string | null {
  // tEXt: key 00 text · zTXt: key 00 method + compressed data · iTXt:
  // key 00 lang 00 translated 00 text. Only the KEY is reported — decompressing
  // zTXt/iTXt payloads here would inflate the walker's job; the keys alone are
  // what the walker promises.
  const nul = b.indexOf(0, dataStart)
  if (nul < 0 || nul > dataEnd) return null
  const key = latin1.decode(b.subarray(dataStart, nul))
  if (!key) return null
  if (type === 'tEXt') return key
  if (type === 'zTXt') return `${key} (compressed text chunk)`
  if (type === 'iTXt') return `${key} (international text chunk)`
  return key
}

function walkPng(b: Bytes): { chunks: PngChunkRow[]; stopped: string | null } {
  const chunks: PngChunkRow[] = []
  let pos = 8
  let stopped: string | null = null
  while (pos + 8 <= b.length) {
    const length = u32be(b, pos)
    const type = latin1.decode(b.subarray(pos + 4, pos + 8))
    const dataStart = pos + 8
    const dataEnd = dataStart + length
    if (dataEnd + 4 > b.length) {
      stopped = `Walk stopped at offset ${pos}: chunk header claims ${formatBytes(length)} but the file ends first.`
      break
    }
    const storedCrc = u32be(b, dataEnd)
    const computedCrc = crc32Range(b, pos + 4, dataEnd)
    const crcOk = storedCrc === computedCrc
    let note = crcOk ? 'CRC ok' : 'CRC MISMATCH'
    if (type === 'IHDR') note = crcOk ? `CRC ok \u00b7 ${decodeIhdr(b, dataStart)}` : `CRC MISMATCH \u00b7 ${decodeIhdr(b, dataStart)}`
    const textKey = type === 'tEXt' || type === 'zTXt' || type === 'iTXt' ? pngTextKey(b, dataStart, dataEnd, type) : null
    if (textKey) note = `${note} \u00b7 key "${textKey}"`
    chunks.push({ index: chunks.length, type, length, offset: pos, crcOk, note })
    pos = dataEnd + 4
    if (chunks.length >= WALKER_CHUNK_CAP) {
      stopped = `List capped at the first ${WALKER_CHUNK_CAP} chunks — the file carries more.`
      break
    }
    if (type === 'IEND') break
  }
  if (!stopped && pos < b.length) {
    stopped = `Walk stopped at offset ${pos}: fewer than 8 bytes remain, not a full chunk header.`
  }
  return { chunks, stopped }
}

function markerName(marker: number): string {
  if (marker >= 0xe0 && marker <= 0xef) return `APP${marker - 0xe0}`
  if (marker >= 0xd0 && marker <= 0xd7) return `RST${marker - 0xd0}`
  switch (marker) {
    case 0xc0: return 'SOF0 (baseline)'
    case 0xc1: return 'SOF1'
    case 0xc2: return 'SOF2 (progressive)'
    case 0xc4: return 'DHT (huffman tables)'
    case 0xdb: return 'DQT (quant tables)'
    case 0xdd: return 'DRI (restart interval)'
    case 0xda: return 'SOS (scan starts)'
    case 0xd9: return 'EOI (end)'
    case 0x01: return 'TEM'
    default: return `0x${marker.toString(16).toUpperCase().padStart(2, '0')}`
  }
}

function walkJpeg(b: Bytes): { markers: JpegMarkerRow[]; stopped: string | null } {
  const markers: JpegMarkerRow[] = []
  let stopped: string | null = null
  if (b.length < 2 || b[0] !== 0xff || b[1] !== 0xd8) {
    return { markers, stopped: 'No SOI marker at bytes 0-1 — not a JPEG the walker can walk.' }
  }
  markers.push({ offset: 0, marker: 'SOI', length: null, note: 'start of image' })
  let pos = 2
  while (pos + 2 <= b.length) {
    if (b[pos] !== 0xff) {
      stopped = `Walk stopped at offset ${pos}: expected a 0xFF marker byte, found 0x${hex2(b[pos])}.`
      break
    }
    let marker = b[pos + 1]
    while (marker === 0xff && pos + 2 < b.length) {
      pos += 1
      marker = b[pos + 1]
    }
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      markers.push({ offset: pos, marker: markerName(marker), length: null, note: 'standalone marker, no length' })
      pos += 2
      continue
    }
    if (marker === 0xd8) {
      markers.push({ offset: pos, marker: 'SOI', length: null, note: 'embedded start of image' })
      pos += 2
      continue
    }
    if (marker === 0xd9) {
      markers.push({ offset: pos, marker: 'EOI', length: null, note: 'end of image' })
      pos += 2
      break
    }
    const segLen = u16be(b, pos + 2)
    if (segLen < 2) {
      stopped = `Walk stopped at offset ${pos}: segment length ${segLen} is smaller than its own 2 length bytes.`
      break
    }
    const dataStart = pos + 4
    let note = `${segLen} bytes including length`
    if (marker === 0xdb) {
      // DQT payload: one or more tables — each starts with a PQ/TQ byte, then
      // 64 bytes (8-bit) or 128 bytes (16-bit).
      let p = dataStart
      const end = Math.min(pos + 2 + segLen, b.length)
      let count = 0
      while (p < end) {
        const pq = (b[p] >> 4) & 1
        p += 1 + (pq === 1 ? 128 : 64)
        count += 1
        if (p > end) {
          note += ' (last table truncated)'
          break
        }
      }
      note = `${count} quantization table${count === 1 ? '' : 's'} \u00b7 ${segLen} bytes including length`
    }
    if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
      if (dataStart + 5 <= b.length) {
        const h = u16be(b, dataStart + 1)
        const w = u16be(b, dataStart + 3)
        const comps = b[dataStart + 5]
        note = `${w}\u00d7${h} px \u00b7 ${b[dataStart]}-bit \u00b7 ${comps} component${comps === 1 ? '' : 's'}`
      }
    }
    if (marker >= 0xe0 && marker <= 0xef) {
      const payload = latin1.decode(b.subarray(dataStart, Math.min(dataStart + 4, b.length)))
      if (payload) note += ` \u00b7 starts "${payload.replace(/[^\x20-\x7e]/g, '.')}"`
    }
    markers.push({ offset: pos, marker: markerName(marker), length: segLen, note })
    if (marker === 0xda) {
      stopped = `Walk stopped at offset ${pos + 2 + segLen}: SOS reached — entropy-coded pixels begin, headers are over.`
      break
    }
    pos = pos + 2 + segLen
  }
  return { markers, stopped }
}

// -------------------------------------------------------------- byte stats --

interface ByteStats {
  distinct: number
  zeroCount: number
  overall: number
  blocks: number[]
}

function computeStats(b: Bytes): ByteStats {
  const present = new Uint8Array(256)
  let zeroCount = 0
  const blockEntropies: number[] = []
  const counts = new Uint32Array(256)
  let blockLen = 0
  const flush = () => {
    if (blockLen === 0) return
    let e = 0
    for (let i = 0; i < 256; i++) {
      const c = counts[i]
      if (c === 0) continue
      const p = c / blockLen
      e -= p * Math.log2(p)
      counts[i] = 0
    }
    blockEntropies.push(e)
    blockLen = 0
  }
  for (let i = 0; i < b.length; i++) {
    const v = b[i]
    present[v] = 1
    if (v === 0) zeroCount += 1
    counts[v] += 1
    blockLen += 1
    if (blockLen === BLOCK_BYTES) flush()
  }
  flush()
  let overall = 0
  for (let i = 0; i < 256; i++) {
    if (!present[i]) continue
    const p = b.length ? counts[i] / b.length : 0
    if (p > 0) overall -= p * Math.log2(p)
  }
  return { distinct: present.reduce((acc, v) => acc + v, 0), zeroCount, overall, blocks: blockEntropies }
}

/** Signature detection plus the PNG/JPEG structure walks, in one pure pass —
 *  module scope so the file-read callback below can depend on it stably. */
function analyze(b: Bytes): Analysis {
  const notes: string[] = []
  const sig = detectSignature(b)
  let pngChunks: PngChunkRow[] | null = null
  let pngStopped: string | null = null
  let jpegMarkers: JpegMarkerRow[] | null = null
  let jpegStopped: string | null = null
  if (sig) {
    if (sig.name === 'PNG image') {
      const walk = walkPng(b)
      pngChunks = walk.chunks
      pngStopped = walk.stopped
    } else if (sig.name === 'JPEG image') {
      const walk = walkJpeg(b)
      jpegMarkers = walk.markers
      jpegStopped = walk.stopped
    } else {
      notes.push(
        `${sig.name} is recognized, but this page walks structure only for PNG and JPEG — for this format the signature panel stands alone, with no structure claims.`,
      )
    }
  } else {
    notes.push('No known magic-byte signature matched — the dump and the byte stats below still work for any file.')
  }
  return { sig, pngChunks, pngStopped, jpegMarkers, jpegStopped, notes }
}

// ------------------------------------------------------------ sample sample --
// A tiny VALID PNG assembled byte-by-byte: signature, IHDR (8\u00d78 RGB), one
// IDAT whose payload is a zlib stream in "stored" (uncompressed) mode — zlib
// header, one final stored block, Adler-32 — plus a tEXt chunk and IEND. Every
// chunk ends with a real CRC-32.

function pngChunk(type: string, data: Bytes): Bytes {
  const out = new Uint8Array(12 + data.length)
  const len = data.length
  out[0] = (len >>> 24) & 0xff
  out[1] = (len >> 16) & 0xff
  out[2] = (len >> 8) & 0xff
  out[3] = len & 0xff
  for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i)
  out.set(data, 8)
  const crc = crc32Range(out, 4, 8 + len)
  out[8 + len] = (crc >>> 24) & 0xff
  out[9 + len] = (crc >> 16) & 0xff
  out[10 + len] = (crc >> 8) & 0xff
  out[11 + len] = crc & 0xff
  return out
}

function buildSamplePng(): Bytes {
  const signature = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
  const ihdr = new Uint8Array(13)
  ihdr[0] = 0; ihdr[1] = 0; ihdr[2] = 0; ihdr[3] = 8 // width 8, big-endian
  ihdr[4] = 0; ihdr[5] = 0; ihdr[6] = 0; ihdr[7] = 8 // height 8
  ihdr[8] = 8 // bit depth
  ihdr[9] = 2 // color type: RGB
  ihdr[10] = 0 // compression
  ihdr[11] = 0 // filter
  ihdr[12] = 0 // interlace
  // Raw scanlines: 8 rows of (filter byte 0 + 24 RGB bytes) = 200 bytes with a
  // deliberate pattern so the dump reads as a picture, not noise.
  const raw = new Uint8Array(8 * (1 + 8 * 3))
  let p = 0
  for (let y = 0; y < 8; y++) {
    raw[p++] = 0
    for (let x = 0; x < 8; x++) {
      const on = x === y || x === 7 - y || y === 0 || y === 7
      raw[p++] = on ? 0x10 : 0xf4
      raw[p++] = on ? 0x8b : 0xf4
      raw[p++] = on ? 0x5a : 0xf4
    }
  }
  // zlib stream, stored mode: header 78 01, final block (BFINAL=1, BTYPE=00),
  // LEN + NLEN little-endian, raw bytes, Adler-32 big-endian.
  const zlib = new Uint8Array(2 + 5 + raw.length + 4)
  zlib[0] = 0x78
  zlib[1] = 0x01
  zlib[2] = 0x01
  zlib[3] = raw.length & 0xff
  zlib[4] = (raw.length >> 8) & 0xff
  zlib[5] = (~raw.length) & 0xff
  zlib[6] = ((~raw.length) >> 8) & 0xff
  zlib.set(raw, 7)
  const adler = adler32Range(raw, 0, raw.length)
  zlib[7 + raw.length] = (adler >>> 24) & 0xff
  zlib[8 + raw.length] = (adler >> 16) & 0xff
  zlib[9 + raw.length] = (adler >> 8) & 0xff
  zlib[10 + raw.length] = adler & 0xff
  const text = 'ShareOnWeb hex-view sample'
  const textChunkData = new Uint8Array('Comment\0'.length + text.length)
  let tp = 0
  for (let i = 0; i < 'Comment'.length; i++) textChunkData[tp++] = 'Comment'.charCodeAt(i)
  textChunkData[tp++] = 0
  for (let i = 0; i < text.length; i++) textChunkData[tp++] = text.charCodeAt(i)

  const parts = [
    signature,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', zlib),
    pngChunk('tEXt', textChunkData),
    pngChunk('IEND', new Uint8Array(0)),
  ]
  const total = parts.reduce((acc, part) => acc + part.length, 0)
  const out = new Uint8Array(total)
  let o = 0
  for (const part of parts) {
    out.set(part, o)
    o += part.length
  }
  return out
}

// ------------------------------------------------------------------ search --

function parseHexPattern(q: string): Uint8Array | null {
  const cleaned = q.replace(/[\s,:-]/g, '')
  if (!cleaned) return null
  if (!/^[0-9a-fA-F]+$/.test(cleaned) || cleaned.length % 2 !== 0) return null
  const out = new Uint8Array(cleaned.length / 2)
  for (let i = 0; i < out.length; i++) out[i] = parseInt(cleaned.slice(i * 2, i * 2 + 2), 16)
  return out
}

function textToBytes(q: string): Uint8Array {
  return new TextEncoder().encode(q)
}

/** Forward scan for all occurrences up to cap+1 (the extra tells honesty when
 *  the list was truncated). A first-byte skip keeps the naive scan usable on
 *  50 MB files. */
function findMatches(hay: Bytes, needle: Uint8Array, from: number, cap: number): { at: number[]; truncated: boolean } {
  const at: number[] = []
  if (needle.length === 0 || needle.length > hay.length) return { at, truncated: false }
  const first = needle[0]
  const last = hay.length - needle.length
  for (let i = Math.max(0, from); i <= last; i++) {
    if (hay[i] !== first) continue
    let ok = true
    for (let j = 1; j < needle.length; j++) {
      if (hay[i + j] !== needle[j]) {
        ok = false
        break
      }
    }
    if (ok) {
      at.push(i)
      if (at.length > cap) return { at: at.slice(0, cap), truncated: true }
    }
  }
  return { at, truncated: false }
}

// ---------------------------------------------------------------- settings --

interface HexViewSettings {
  searchMode: 'hex' | 'text'
  jumpMode: 'hex' | 'dec'
}

const DEFAULTS: HexViewSettings = { searchMode: 'hex', jumpMode: 'hex' }

// ------------------------------------------------------------------ the tool --

export function HexViewTool() {
  const [settings, setSettings] = useToolSettings<HexViewSettings>('hex-view', DEFAULTS)
  const [file, setFile] = useState<File | null>(null)
  const [bytes, setBytes] = useState<Bytes | null>(null)
  const [reading, setReading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // dump window
  const [startRow, setStartRow] = useState(0)
  const [windowRows, setWindowRows] = useState(INITIAL_ROWS)
  const scrollRef = useRef<HTMLDivElement | null>(null)
  const anchorRef = useRef(0) // px to add to scrollTop after the next grow-up render
  const jumpRef = useRef<number | null>(null) // offset to center after the next render
  // The highlighted jump row is mirrored in state: reading the ref during
  // render (to tint the row) is not allowed — state is the render-safe copy.
  const [jumpRow, setJumpRow] = useState<number | null>(null)
  const jumpClearRef = useRef<number | null>(null)

  // search
  const [query, setQuery] = useState('')
  const [searchFrom, setSearchFrom] = useState(0)
  const [matches, setMatches] = useState<{ at: number[]; truncated: boolean; needleLen: number } | null>(null)
  const [searching, setSearching] = useState(false)
  const [searchError, setSearchError] = useState<string | null>(null)

  const [analysis, setAnalysis] = useState<Analysis | null>(null)
  const [stats, setStats] = useState<ByteStats | null>(null)

  const totalRows = useMemo(() => (bytes ? Math.ceil(bytes.length / ROW_BYTES) : 0), [bytes])
  const endRow = Math.min(startRow + windowRows, totalRows)

  const readFile = useCallback((f: File) => {
    setError(null)
    setMatches(null)
    setSearchError(null)
    setQuery('')
    setSearchFrom(0)
    if (f.size > MAX_BYTES) {
      setFile(null)
      setBytes(null)
      setAnalysis(null)
      setStats(null)
      setError(
        `"${f.name}" is ${formatBytes(f.size)} — this viewer caps files at 50 MB, because the whole file is held in a typed array in this tab\u2019s memory.`,
      )
      return
    }
    setFile(f)
    setReading(true)
    window.setTimeout(() => {
      f.arrayBuffer()
        .then((buf) => {
          const arr = new Uint8Array(buf)
          setBytes(arr)
          setStartRow(0)
          setWindowRows(INITIAL_ROWS)
          setAnalysis(analyze(arr))
          setStats(computeStats(arr))
          setReading(false)
        })
        .catch(() => {
          setReading(false)
          setError(`"${f.name}" could not be read in this tab — the browser refused the file read.`)
        })
    }, 0)
  }, [])

  // grow the window on scroll, with an anchored correction when growing up so
  // the bytes under the pointer do not shift.
  const onScroll = useCallback(() => {
    const el = scrollRef.current
    if (!el || !bytes) return
    if (el.scrollTop + el.clientHeight >= el.scrollHeight - 400) {
      if (startRow + windowRows < totalRows) {
        setWindowRows((r) => Math.min(MAX_WINDOW_ROWS, Math.max(INITIAL_ROWS, r + GROW_ROWS)))
      }
    } else if (el.scrollTop <= 300 && startRow > 0) {
      const grow = Math.min(GROW_ROWS, startRow)
      anchorRef.current = grow * ROW_H
      setStartRow(startRow - grow)
      setWindowRows((r) => Math.min(MAX_WINDOW_ROWS, r + grow))
    }
  }, [bytes, startRow, windowRows, totalRows])

  useLayoutEffect(() => {
    const el = scrollRef.current
    if (!el) return
    if (anchorRef.current > 0) {
      el.scrollTop += anchorRef.current
      anchorRef.current = 0
    }
    if (jumpRef.current != null) {
      const row = Math.floor(jumpRef.current / ROW_BYTES)
      const idx = row - startRow
      if (idx >= 0) el.scrollTop = Math.max(0, idx * ROW_H - 60)
      jumpRef.current = null
      // Clear the highlight on a short timer instead of synchronously: the
      // layout effect cannot setState during its pass, and a brief linger is
      // what makes the landing row visible at all after an instant scroll.
      if (jumpClearRef.current != null) window.clearTimeout(jumpClearRef.current)
      jumpClearRef.current = window.setTimeout(() => setJumpRow(null), 900)
    }
  }, [startRow, windowRows])

  const jumpToOffset = useCallback(
    (offset: number) => {
      if (!bytes) return
      const clamped = Math.max(0, Math.min(bytes.length - 1, offset))
      const row = Math.floor(clamped / ROW_BYTES)
      const newStart = Math.max(0, row - 24)
      jumpRef.current = clamped
      setJumpRow(clamped)
      setStartRow(newStart)
      setWindowRows((r) => Math.max(INITIAL_ROWS, Math.min(MAX_WINDOW_ROWS, r)))
      // If the window is already covering the target row, the layout effect
      // above still fires (state change with same values) — force a scroll.
      if (newStart === startRow && row - newStart < windowRows) {
        const el = scrollRef.current
        if (el) el.scrollTop = Math.max(0, (row - newStart) * ROW_H - 60)
        jumpRef.current = null
      }
    },
    [bytes, startRow, windowRows],
  )

  const runSearch = useCallback(() => {
    if (!bytes) return
    setSearchError(null)
    let needle: Uint8Array | null = null
    if (settings.searchMode === 'hex') {
      needle = parseHexPattern(query)
      if (!needle) {
        setSearchError(
          query.trim()
            ? 'Hex pattern needs pairs of hex digits (0-9, A-F), optionally separated by spaces — e.g. "89 50 4E 47".'
            : 'Type a hex pattern first — e.g. "89 50 4E 47".',
        )
        return
      }
    } else {
      if (!query) {
        setSearchError('Type the text to find first.')
        return
      }
      needle = textToBytes(query)
    }
    const needleFinal = needle
    setSearching(true)
    window.setTimeout(() => {
      const result = findMatches(bytes, needleFinal, searchFrom, SEARCH_MATCH_CAP)
      setMatches({ at: result.at, truncated: result.truncated, needleLen: needleFinal.length })
      setSearching(false)
    }, 30)
  }, [bytes, query, searchFrom, settings.searchMode])

  const [jumpText, setJumpText] = useState('')

  const parseJump = useCallback(
    (raw: string): number | null => {
      const s = raw.trim().toLowerCase()
      if (!s) return null
      if (s.startsWith('0x')) {
        if (!/^[0-9a-f]+$/.test(s.slice(2))) return null
        return parseInt(s.slice(2), 16)
      }
      if (settings.jumpMode === 'hex') {
        if (!/^[0-9a-f]+$/.test(s)) return null
        return parseInt(s, 16)
      }
      if (!/^[0-9]+$/.test(s)) return null
      return parseInt(s, 10)
    },
    [settings.jumpMode],
  )

  function doJump() {
    const v = parseJump(jumpText)
    if (v == null) {
      setError(
        settings.jumpMode === 'hex'
          ? 'That is not a hex offset — use digits 0-9 and A-F, or 0x-prefixed, or switch the input to decimal.'
          : 'That is not a decimal offset — digits 0-9 only, or 0x-prefixed hex.',
      )
      return
    }
    setError(null)
    jumpToOffset(v)
  }

  function clearAll() {
    setFile(null)
    setBytes(null)
    setAnalysis(null)
    setStats(null)
    setMatches(null)
    setError(null)
    setQuery('')
    setSearchFrom(0)
    setJumpText('')
    setStartRow(0)
    setWindowRows(INITIAL_ROWS)
  }

  const loadSample = useCallback(() => {
    const png = buildSamplePng()
    const f = new File([png], 'sample-built-in-tab.png', { type: 'image/png' })
    readFile(f)
  }, [readFile])

  // ASCII rendering of one row: printable bytes as themselves, everything
  // else as a middle dot.
  function asciiFor(row: number): string {
    if (!bytes) return ''
    const base = row * ROW_BYTES
    let s = ''
    for (let i = 0; i < ROW_BYTES; i++) {
      if (base + i >= bytes.length) {
        s += ' '
        continue
      }
      const v = bytes[base + i]
      s += v >= 0x20 && v <= 0x7e ? String.fromCharCode(v) : '\u00b7'
    }
    return s
  }

  function hexGroupFor(row: number, half: 0 | 1): string {
    if (!bytes) return ''
    const base = row * ROW_BYTES
    let s = ''
    for (let i = 0; i < 8; i++) {
      const idx = base + half * 8 + i
      s += idx < bytes.length ? hex2(bytes[idx]) : '  '
      if (i < 7) s += ' '
    }
    return s
  }

  const entropyTint = (e: number): string => {
    // 0 bits/byte (constant bytes) → pale; 8 bits/byte (maximum entropy) →
    // full tint. The tint carries no meaning on its own — the number in the
    // tooltip and the legend carry the meaning.
    const t = Math.max(0, Math.min(1, e / 8))
    return `color-mix(in oklab, var(--primary) ${Math.round(12 + t * 78)}%, var(--muted))`
  }

  const searchingBusy = searching || reading

  return (
    <div>
      {!bytes && !reading ? (
        <div>
          <DropZone
            onFiles={(files) => {
              const f = files[0]
              if (f) readFile(f)
            }}
            multiple={false}
            title="Drop any file to read its bytes"
            hint="One file up to 50 MB — parsed entirely on this device. Larger files are refused by name."
          />
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <Button variant="secondary" className="min-h-11" onClick={loadSample} data-testid="hex-view-sample">
              Try a sample PNG (built in this tab)
            </Button>
            <p className="text-xs text-muted-foreground">
              The sample is a tiny valid PNG assembled byte-by-byte here — no fetch, no upload.
            </p>
          </div>
          {error && (
            <p role="alert" className="mt-3 rounded-lg border border-destructive/40 bg-destructive/5 px-3 py-2 text-sm text-destructive" data-testid="hex-view-error">
              {error}
            </p>
          )}
          <PrivacyStrip detail="Everything on this page happens in this tab: the file is read once into a typed array and parsed there. Nothing is uploaded, and the file content is never stored — only your search-mode and offset-mode choices persist (sow-hex-view-settings-v1)." />
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card p-4">
            <p className="flex min-w-0 items-center gap-2 text-sm font-medium">
              <FileSearch className="size-4 shrink-0 text-primary" aria-hidden="true" />
              <span className="truncate">{file?.name ?? 'Reading…'}</span>
              <span className="shrink-0 text-xs font-normal text-muted-foreground">
                {bytes ? `${formatBytes(bytes.length)} \u00b7 ${bytes.length.toLocaleString()} bytes` : ''}
              </span>
            </p>
            <TwoStepClear
              question="Clear this dump and the parsed panels?"
              onErase={clearAll}
              testId="hex-view-clear"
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

          {/* dump surface */}
          <section className="rounded-xl border bg-card p-4" data-testid="hex-view-dump" aria-label="Hex dump">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div className="flex items-end gap-2">
                <div className="flex flex-col gap-1">
                  <Label htmlFor="hex-view-jump">Jump to offset</Label>
                  <Input
                    id="hex-view-jump"
                    value={jumpText}
                    onChange={(e) => setJumpText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') doJump()
                    }}
                    placeholder={settings.jumpMode === 'hex' ? '1A0 (hex)' : '416 (decimal)'}
                    className="w-40 font-mono text-xs"
                    aria-describedby="hex-view-jump-mode"
                  />
                </div>
                <div className="flex flex-col gap-1" id="hex-view-jump-mode">
                  <span className="text-xs text-muted-foreground">Input mode</span>
                  <div className="flex gap-1">
                    <Button
                      type="button"
                      size="sm"
                      variant={settings.jumpMode === 'hex' ? 'default' : 'outline'}
                      aria-pressed={settings.jumpMode === 'hex'}
                      onClick={() => setSettings({ jumpMode: 'hex' })}
                    >
                      Hex
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant={settings.jumpMode === 'dec' ? 'default' : 'outline'}
                      aria-pressed={settings.jumpMode === 'dec'}
                      onClick={() => setSettings({ jumpMode: 'dec' })}
                    >
                      Decimal
                    </Button>
                  </div>
                </div>
                <Button type="button" size="sm" className="min-h-9" onClick={doJump}>
                  Jump
                </Button>
              </div>
              <p className="text-xs text-muted-foreground" aria-live="polite">
                {totalRows > 0
                  ? `Window: rows ${startRow.toLocaleString()}\u2013${endRow.toLocaleString()} of ${totalRows.toLocaleString()} (offsets 0x${hex8(startRow * ROW_BYTES)}\u20130x${hex8(Math.min(bytes?.length ?? 0, endRow * ROW_BYTES))}). Scroll near an edge to load more rows.`
                  : 'Reading file…'}
              </p>
            </div>

            <div
              ref={scrollRef}
              onScroll={onScroll}
              className="mt-3 max-h-96 overflow-y-auto rounded-lg border bg-background [scrollbar-width:thin] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-border"
              role="region"
              aria-label="Hex dump rows, 16 bytes per row"
              tabIndex={0}
            >
              <div className="min-w-[760px] px-3 py-2 font-mono text-xs">
                <div className="flex h-5 leading-5 text-muted-foreground" aria-hidden="true">
                  <span className="w-28 pr-3 text-right">Offset</span>
                  <span className="w-[23ch]">Hex bytes 0–7</span>
                  <span className="ml-3 w-[23ch]">Hex bytes 8–15</span>
                  <span className="ml-3 w-40">ASCII</span>
                </div>
                {bytes &&
                  Array.from({ length: endRow - startRow }, (_, i) => startRow + i).map((row) => {
                    const off = row * ROW_BYTES
                    const isJumpTarget = jumpRow != null && Math.floor(jumpRow / ROW_BYTES) === row
                    return (
                      <div
                        key={off}
                        className={`flex h-5 leading-5 ${isJumpTarget ? 'bg-primary/10' : ''}`}
                      >
                        <span className="w-28 pr-3 text-right text-muted-foreground">{hex8(off)}</span>
                        <span className="w-[23ch]">{hexGroupFor(row, 0)}</span>
                        <span className="ml-3 w-[23ch]">{hexGroupFor(row, 1)}</span>
                        <span className="ml-3 w-40 whitespace-pre">{asciiFor(row)}</span>
                      </div>
                    )
                  })}
                {!bytes && (
                  <p className="flex items-center gap-2 py-6 text-sm">
                    <Loader2 className="size-4 animate-spin" aria-hidden="true" /> Reading the file into memory…
                  </p>
                )}
              </div>
            </div>

            {/* search */}
            <div className="mt-4 rounded-lg border p-3">
              <div className="flex flex-wrap items-end gap-2">
                <div className="flex flex-col gap-1">
                  <span className="text-xs font-medium">Find</span>
                  <div className="flex gap-1">
                    <Button
                      type="button"
                      size="sm"
                      variant={settings.searchMode === 'hex' ? 'default' : 'outline'}
                      aria-pressed={settings.searchMode === 'hex'}
                      onClick={() => setSettings({ searchMode: 'hex' })}
                    >
                      Hex bytes
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant={settings.searchMode === 'text' ? 'default' : 'outline'}
                      aria-pressed={settings.searchMode === 'text'}
                      onClick={() => setSettings({ searchMode: 'text' })}
                    >
                      ASCII text
                    </Button>
                  </div>
                </div>
                <Input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') runSearch()
                  }}
                  placeholder={settings.searchMode === 'hex' ? '89 50 4E 47' : 'IHDR'}
                  className="w-56 font-mono text-xs"
                  aria-label={settings.searchMode === 'hex' ? 'Hex pattern to find' : 'ASCII text to find'}
                />
                <div className="flex flex-col gap-1">
                  <Label htmlFor="hex-view-from" className="text-xs">
                    From offset (hex)
                  </Label>
                  <Input
                    id="hex-view-from"
                    value={searchFrom === 0 ? '' : searchFrom.toString(16)}
                    onChange={(e) => {
                      const s = e.target.value.trim().replace(/^0x/i, '')
                      setSearchFrom(/^[0-9a-fA-F]+$/.test(s) ? parseInt(s, 16) : 0)
                    }}
                    placeholder="0"
                    className="w-24 font-mono text-xs"
                  />
                </div>
                <Button type="button" size="sm" className="min-h-9" onClick={runSearch} disabled={!bytes || searchingBusy}>
                  <Search className="size-4" aria-hidden="true" /> Search forward
                </Button>
                {matches && (
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => setMatches(null)}
                    aria-label="Clear search results"
                  >
                    <RefreshCw className="size-4" aria-hidden="true" /> Clear
                  </Button>
                )}
              </div>
              {searchError && (
                <p role="alert" className="mt-2 text-xs text-destructive">
                  {searchError}
                </p>
              )}
              {matches && (
                <div className="mt-2">
                  <p className="text-xs text-muted-foreground">
                    {matches.at.length === 0
                      ? `No ${settings.searchMode === 'hex' ? 'byte pattern' : 'text'} match found from offset 0x${hex8(searchFrom)} onward.`
                      : `${matches.at.length} match${matches.at.length === 1 ? '' : 'es'} listed`}
                    {matches.truncated
                      ? ` — stopped at the ${SEARCH_MATCH_CAP}-match list cap. Searching continues to the end of the file only up to this cap.`
                      : ''}
                    {matches.at.length > 0 ? ` \u00b7 needle is ${matches.needleLen} byte${matches.needleLen === 1 ? '' : 's'}.` : ''}
                  </p>
                  {matches.at.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {matches.at.map((off) => (
                        <Button
                          key={off}
                          type="button"
                          size="sm"
                          variant="outline"
                          className="h-7 font-mono text-xs"
                          onClick={() => jumpToOffset(off)}
                        >
                          0x{hex8(off)}
                        </Button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </section>

          {/* signature panel */}
          <section className="rounded-xl border bg-card p-4" data-testid="hex-view-signature" aria-label="File signature">
            <p className="text-sm font-medium">Signature</p>
            {analysis?.sig ? (
              <div className="mt-2 divide-y rounded-lg border">
                <div className="flex items-start justify-between gap-3 px-3 py-2 text-sm">
                  <span className="shrink-0 text-muted-foreground">Detected format</span>
                  <span className="text-right font-medium">{analysis.sig.name}</span>
                </div>
                <div className="flex items-start justify-between gap-3 px-3 py-2 text-sm">
                  <span className="shrink-0 text-muted-foreground">What it means</span>
                  <span className="max-w-[36ch] text-right text-xs sm:max-w-[52ch]">{analysis.sig.what}</span>
                </div>
                <div className="flex items-start justify-between gap-3 px-3 py-2 text-sm">
                  <span className="shrink-0 text-muted-foreground">Confidence</span>
                  <span className="text-right font-mono text-xs">{analysis.sig.confidence}</span>
                </div>
              </div>
            ) : (
              <p className="mt-2 text-sm text-muted-foreground">
                No known magic-byte signature matched. That does not mean the file is broken — it means bytes 0 onward
                did not match any of the {SIG_CHECKS.length} signatures this page knows.
              </p>
            )}
            {analysis && analysis.notes.length > 0 && (
              <ul className="mt-2 space-y-1 text-xs text-muted-foreground">
                {analysis.notes.map((n) => (
                  <li key={n}>{n}</li>
                ))}
              </ul>
            )}

            {analysis?.pngChunks && analysis.pngChunks.length > 0 && (
              <div className="mt-4">
                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  PNG chunk walk (first {WALKER_CHUNK_CAP})
                </p>
                <div className="mt-2 max-h-72 overflow-y-auto rounded-lg border [scrollbar-width:thin] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-border">
                  <table className="w-full text-left text-xs">
                    <thead className="sticky top-0 bg-muted/80 backdrop-blur">
                      <tr>
                        <th scope="col" className="px-2 py-1.5 font-medium">#</th>
                        <th scope="col" className="px-2 py-1.5 font-medium">Offset</th>
                        <th scope="col" className="px-2 py-1.5 font-medium">Type</th>
                        <th scope="col" className="px-2 py-1.5 font-medium">Length</th>
                        <th scope="col" className="px-2 py-1.5 font-medium">Notes</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y font-mono">
                      {analysis.pngChunks.map((c) => (
                        <tr key={c.index} className="align-top">
                          <td className="px-2 py-1.5">{c.index}</td>
                          <td className="px-2 py-1.5">
                            <button type="button" className="underline decoration-dotted" onClick={() => jumpToOffset(c.offset)}>
                              0x{hex8(c.offset)}
                            </button>
                          </td>
                          <td className="px-2 py-1.5">{c.type}</td>
                          <td className="px-2 py-1.5">{c.length.toLocaleString()}</td>
                          <td className="px-2 py-1.5 font-sans">{c.note}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {analysis.pngStopped && <p className="mt-2 text-xs text-muted-foreground">{analysis.pngStopped}</p>}
              </div>
            )}

            {analysis?.jpegMarkers && analysis.jpegMarkers.length > 0 && (
              <div className="mt-4">
                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">JPEG marker walk</p>
                <div className="mt-2 max-h-72 overflow-y-auto rounded-lg border [scrollbar-width:thin] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-border">
                  <table className="w-full text-left text-xs">
                    <thead className="sticky top-0 bg-muted/80 backdrop-blur">
                      <tr>
                        <th scope="col" className="px-2 py-1.5 font-medium">Offset</th>
                        <th scope="col" className="px-2 py-1.5 font-medium">Marker</th>
                        <th scope="col" className="px-2 py-1.5 font-medium">Length</th>
                        <th scope="col" className="px-2 py-1.5 font-medium">Notes</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y font-mono">
                      {analysis.jpegMarkers.map((m, i) => (
                        <tr key={`${m.offset}-${i}`} className="align-top">
                          <td className="px-2 py-1.5">
                            <button type="button" className="underline decoration-dotted" onClick={() => jumpToOffset(m.offset)}>
                              0x{hex8(m.offset)}
                            </button>
                          </td>
                          <td className="px-2 py-1.5">{m.marker}</td>
                          <td className="px-2 py-1.5">{m.length ?? '\u2014'}</td>
                          <td className="px-2 py-1.5 font-sans">{m.note}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {analysis.jpegStopped && <p className="mt-2 text-xs text-muted-foreground">{analysis.jpegStopped}</p>}
              </div>
            )}
          </section>

          {/* byte stats */}
          <section className="rounded-xl border bg-card p-4" data-testid="hex-view-stats" aria-label="Byte statistics">
            <p className="text-sm font-medium">Byte stats</p>
            {stats && bytes ? (
              <>
                <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  <div className="rounded-lg border px-3 py-2">
                    <p className="text-xs text-muted-foreground">Total bytes</p>
                    <p className="font-mono text-sm">{bytes.length.toLocaleString()}</p>
                  </div>
                  <div className="rounded-lg border px-3 py-2">
                    <p className="text-xs text-muted-foreground">Distinct byte values</p>
                    <p className="font-mono text-sm">
                      {stats.distinct} <span className="text-xs text-muted-foreground">of 256</span>
                    </p>
                  </div>
                  <div className="rounded-lg border px-3 py-2">
                    <p className="text-xs text-muted-foreground">Zero bytes</p>
                    <p className="font-mono text-sm">{stats.zeroCount.toLocaleString()}</p>
                  </div>
                  <div className="rounded-lg border px-3 py-2">
                    <p className="text-xs text-muted-foreground">Entropy, whole file</p>
                    <p className="font-mono text-sm">
                      {stats.overall.toFixed(3)} <span className="text-xs text-muted-foreground">bits/byte</span>
                    </p>
                  </div>
                </div>
                {stats.blocks.length > 0 && (
                  <div className="mt-3">
                    <p className="text-xs text-muted-foreground">
                      Entropy per 64 KB block — H = −Σ p·log₂ p over the byte frequencies in
                      each block. Pale tint: low entropy (repetitive or padded data); deeper tint: closer to the
                      8 bits/byte maximum (compressed or encrypted data). The strip is a shape, the numbers are the
                      evidence — hover a block for its value.
                    </p>
                    <div className="mt-2 flex h-8 items-stretch gap-px overflow-hidden rounded-lg border" role="img" aria-label={`Entropy strip: ${stats.blocks.length} blocks of 64 KB, entropy from ${stats.blocks[0].toFixed(2)} to ${Math.max(...stats.blocks).toFixed(2)} bits per byte`}>
                      {stats.blocks.map((e, i) => (
                        <div
                          key={i}
                          className="flex-1"
                          style={{ backgroundColor: entropyTint(e) }}
                          title={`Block ${i} (0x${hex8(i * BLOCK_BYTES)}): ${e.toFixed(3)} bits/byte`}
                        />
                      ))}
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {stats.blocks.length} block{stats.blocks.length === 1 ? '' : 's'} · range{' '}
                      {Math.min(...stats.blocks).toFixed(2)}–{Math.max(...stats.blocks).toFixed(2)} bits/byte
                    </p>
                  </div>
                )}
              </>
            ) : (
              <p className="mt-2 text-sm text-muted-foreground">Computing…</p>
            )}
          </section>

          <PrivacyStrip detail="The dump, the signature walk, the search and the stats all run against a typed array in this tab — no network code exists on this page. Only your search-mode and offset-mode choices persist (sow-hex-view-settings-v1); the file content never does." />
        </div>
      )}
    </div>
  )
}
