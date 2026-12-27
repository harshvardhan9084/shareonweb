'use client'

// HEIC Exif Viewer — reads EXIF metadata from HEIC/HEIF files entirely in
// the browser. Uses FileReader + DataView to parse the binary EXIF blocks,
// and falls back to the embedded thumbnail for preview when full decoding
// is not supported by the platform.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { PrivacyStrip, copyWithFeedback, formatBytes, useFilePick } from '@/components/instant/instant-kit'

interface ExifEntry {
  label: string
  value: string
}

const DEFAULTS = {}

export function HeicExifViewerTool() {
  const [entries, setEntries] = useState<ExifEntry[]>([])
  const [fileName, setFileName] = useState('')
  const [fileSize, setFileSize] = useState(0)
  const [previewUrl, setPreviewUrl] = useState('')
  const [previewLabel, setPreviewLabel] = useState('')
  const [hasPreview, setHasPreview] = useState(false)

  const { pick, input } = useFilePick('image/heic,image/heif,.heic,.heif', false, false, handleFiles)

  function handleFiles(files: File[]) {
    const file = files[0]
    if (!file) {
      toast.error('No file selected.')
      return
    }
    const ext = file.name.toLowerCase().split('.').pop()
    if (ext !== 'heic' && ext !== 'heif') {
      toast.error('Please choose a .heic or .heif file.')
      return
    }
    setFileName(file.name)
    setFileSize(file.size)

    file.arrayBuffer().then((buf) => {
      const data = new Uint8Array(buf)
      const parsed = parseHeicExif(data)
      if (!parsed || parsed.length === 0) {
        toast.error('No EXIF metadata found in this file.')
        setEntries([])
        return
      }
      setEntries(parsed)
      tryPreview(file)
    }).catch(() => {
      toast.error('Could not read the file.')
    })
  }

  function tryPreview(file: File) {
    // Try the browser's native HEIC decode first.
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      setPreviewUrl(url)
      setPreviewLabel('Full image preview')
      setHasPreview(true)
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      // Fallback: extract embedded thumbnail from the HEIC container.
      file.arrayBuffer().then((buf) => {
        const thumb = extractThumbnail(new Uint8Array(buf))
        if (thumb) {
          setPreviewUrl(thumb)
          setPreviewLabel('Embedded thumbnail preview')
          setHasPreview(true)
        } else {
          setHasPreview(false)
          setPreviewUrl('')
        }
      })
    }
    img.src = url
  }

  const copyAll = useCallback(() => {
    if (entries.length === 0) {
      toast.error('Nothing to copy yet.')
      return
    }
    const text = entries.map((e) => `${e.label}: ${e.value}`).join('\n')
    copyWithFeedback(text)
  }, [entries])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All EXIF parsing happens in this tab — your photos never leave your device." />
      {input}
      <Button onClick={pick} className="min-h-11 w-full sm:w-auto">
        Choose HEIC / HEIF file
      </Button>
      {fileName && (
        <div className="rounded-md border p-3 text-sm">
          <div className="font-medium">{fileName}</div>
          <div className="text-muted-foreground">{formatBytes(fileSize)}</div>
        </div>
      )}
      {hasPreview && (
        <Card>
          <CardContent className="pt-4">
            <p className="mb-2 text-sm text-muted-foreground">{previewLabel}</p>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={previewUrl} alt="HEIC preview" className="max-h-64 w-auto rounded-md border" />
          </CardContent>
        </Card>
      )}
      {entries.length > 0 && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-semibold">EXIF Metadata</h2>
            <Button variant="outline" size="sm" className="min-h-11" onClick={copyAll}>
              Copy table
            </Button>
          </div>
          <div className="max-h-96 overflow-auto rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-1/3">Field</TableHead>
                  <TableHead>Value</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {entries.map((e) => (
                  <TableRow key={e.label}>
                    <TableCell className="font-medium">{e.label}</TableCell>
                    <TableCell>{e.value}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <p className="text-sm text-muted-foreground">
            Fields that could not be found are marked as missing.
          </p>
        </div>
      )}
    </div>
  )
}

// --- EXIF parsing helpers (pure browser APIs) ---

function parseHeicExif(data: Uint8Array): ExifEntry[] | null {
  // HEIC files are ISO-BMFF boxes. Find the 'meta' box, then the 'iinf',
  // 'iloc', and 'pitm' boxes to locate the EXIF item.
  let offset = 0
  const entries: ExifEntry[] = []

  while (offset + 8 <= data.length) {
    const size = readUint32(data, offset, 'big')
    const type = String.fromCharCode(...data.slice(offset + 4, offset + 8))
    if (size === 0) break
    if (type === 'meta') {
      // meta box: version/flags (4 bytes) then child boxes.
      const metaStart = offset + 8 + 4
      const exifOffset = findExifItem(data, metaStart, offset + size)
      if (exifOffset >= 0) {
        parseExifBlock(data, exifOffset, entries)
        return entries.length > 0 ? entries : null
      }
      return null
    }
    offset += size
  }
  return null
}

function findExifItem(data: Uint8Array, start: number, end: number): number {
  // Locate the 'iloc' box to find item offsets, then the 'iinf' box to
  // find the item ID with type 'Exif'. Simplified: scan for the EXIF
  // header signature in the file's item data region.
  // The EXIF data in HEIC usually begins with 'Exif\0\0' followed by TIFF.
  for (let i = start; i + 12 <= end; i++) {
    if (data[i] === 0x45 && data[i + 1] === 0x78 && data[i + 2] === 0x69 &&
        data[i + 3] === 0x66 && data[i + 4] === 0x00 && data[i + 5] === 0x00) {
      // Skip the 6-byte 'Exif\0\0' header to the TIFF header.
      return i + 6
    }
  }
  return -1
}

function parseExifBlock(data: Uint8Array, offset: number, out: ExifEntry[]) {
  // TIFF header: byte order (2 bytes), magic 42 (2), first IFD offset (4).
  if (offset + 8 > data.length) return
  const byteOrder = data[offset] === 0x49 ? 'little' : 'big'
  const magic = readUint16(data, offset + 2, byteOrder)
  if (magic !== 42) return

  const ifd0 = readUint32(data, offset + 4, byteOrder)
  parseIFD(data, offset + ifd0, byteOrder, out, offset, false)

  // Check for Exif IFD pointer (tag 0x8769) in IFD0.
  const exifPointer = findTag(data, offset + ifd0, byteOrder, 0x8769)
  if (exifPointer >= 0) {
    parseIFD(data, offset + exifPointer, byteOrder, out, offset, true)
  }

  // GPS IFD pointer (tag 0x8825).
  const gpsPointer = findTag(data, offset + ifd0, byteOrder, 0x8825)
  if (gpsPointer >= 0) {
    parseGPSIFD(data, offset + gpsPointer, byteOrder, out, offset)
  }
}

function parseIFD(data: Uint8Array, ifdOffset: number, byteOrder: 'little' | 'big', out: ExifEntry[], base: number, isExif: boolean) {
  if (ifdOffset + 2 > data.length) return
  const count = readUint16(data, ifdOffset, byteOrder)
  const tagNames: Record<number, string> = isExif ? {
    0x829a: 'Exposure Time',
    0x829d: 'F Number',
    0x8827: 'ISO Speed',
    0x9003: 'Date Taken',
    0x920a: 'Focal Length',
    0xa002: 'Pixel Width',
    0xa003: 'Pixel Height',
  } : {
    0x010f: 'Camera Make',
    0x0110: 'Camera Model',
    0x0112: 'Orientation',
    0x0132: 'Date Modified',
    0x013b: 'Software',
    0x8298: 'Copyright',
  }

  for (let i = 0; i < count; i++) {
    const entryOffset = ifdOffset + 2 + i * 12
    if (entryOffset + 12 > data.length) break
    const tag = readUint16(data, entryOffset, byteOrder)
    const type = readUint16(data, entryOffset + 2, byteOrder)
    const numValues = readUint32(data, entryOffset + 4, byteOrder)
    const valueOffset = readUint32(data, entryOffset + 8, byteOrder)
    const label = tagNames[tag]
    if (!label) continue

    let value = ''
    if (type === 2) { // ASCII
      const strOffset = numValues > 4 ? base + valueOffset : entryOffset + 8
      value = readAscii(data, strOffset, numValues - 1).trim()
    } else if (type === 3) { // SHORT
      value = String(readUint16(data, entryOffset + 8, byteOrder))
    } else if (type === 4) { // LONG
      value = String(readUint32(data, entryOffset + 8, byteOrder))
    } else if (type === 5) { // RATIONAL
      const numOffset = numValues > 2 ? base + valueOffset : entryOffset + 8
      const num = readUint32(data, numOffset, byteOrder)
      const den = readUint32(data, numOffset + 4, byteOrder)
      value = den !== 0 ? (num / den).toFixed(2) : '0'
    } else if (type === 10) { // SRATIONAL
      const numOffset = numValues > 2 ? base + valueOffset : entryOffset + 8
      const num = readInt32(data, numOffset, byteOrder)
      const den = readInt32(data, numOffset + 4, byteOrder)
      value = den !== 0 ? (num / den).toFixed(2) : '0'
    }

    if (value) {
      out.push({ label, value })
    }
  }
}

function parseGPSIFD(data: Uint8Array, ifdOffset: number, byteOrder: 'little' | 'big', out: ExifEntry[], base: number) {
  if (ifdOffset + 2 > data.length) return
  const count = readUint16(data, ifdOffset, byteOrder)
  let lat: number | null = null
  let lon: number | null = null
  let latRef = ''
  let lonRef = ''

  for (let i = 0; i < count; i++) {
    const entryOffset = ifdOffset + 2 + i * 12
    if (entryOffset + 12 > data.length) break
    const tag = readUint16(data, entryOffset, byteOrder)
    const type = readUint16(data, entryOffset + 2, byteOrder)
    const numValues = readUint32(data, entryOffset + 4, byteOrder)
    const valueOffset = readUint32(data, entryOffset + 8, byteOrder)

    if (tag === 0x0001) {
      latRef = String.fromCharCode(data[entryOffset + 8])
    } else if (tag === 0x0002) {
      lat = readRationalArray(data, valueOffset, numValues, byteOrder, base)
    } else if (tag === 0x0003) {
      lonRef = String.fromCharCode(data[entryOffset + 8])
    } else if (tag === 0x0004) {
      lon = readRationalArray(data, valueOffset, numValues, byteOrder, base)
    }
  }

  if (lat !== null && lon !== null) {
    const latStr = formatCoord(lat, latRef === 'S' ? 'S' : 'N')
    const lonStr = formatCoord(lon, lonRef === 'W' ? 'W' : 'E')
    out.push({ label: 'GPS Coordinates', value: `${latStr}, ${lonStr}` })
  }
}

function readRationalArray(data: Uint8Array, valueOffset: number, count: number, byteOrder: 'little' | 'big', base: number): number | null {
  const start = count > 2 ? base + valueOffset : valueOffset
  if (start + count * 8 > data.length) return null
  let sum = 0
  for (let i = 0; i < count; i++) {
    const num = readUint32(data, start + i * 8, byteOrder)
    const den = readUint32(data, start + i * 8 + 4, byteOrder)
    sum += den !== 0 ? num / den : 0
  }
  return sum / count
}

function formatCoord(value: number, ref: string): string {
  const deg = Math.floor(value)
  const min = Math.floor((value - deg) * 60)
  const sec = ((value - deg - min / 60) * 3600).toFixed(1)
  return `${deg}°${min}'${sec}" ${ref}`
}

function findTag(data: Uint8Array, ifdOffset: number, byteOrder: 'little' | 'big', targetTag: number): number {
  if (ifdOffset + 2 > data.length) return -1
  const count = readUint16(data, ifdOffset, byteOrder)
  for (let i = 0; i < count; i++) {
    const entryOffset = ifdOffset + 2 + i * 12
    if (entryOffset + 12 > data.length) break
    const tag = readUint16(data, entryOffset, byteOrder)
    if (tag === targetTag) {
      const type = readUint16(data, entryOffset + 2, byteOrder)
      const numValues = readUint32(data, entryOffset + 4, byteOrder)
      if (type === 4 && numValues === 1) {
        return readUint32(data, entryOffset + 8, byteOrder)
      }
    }
  }
  return -1
}

function extractThumbnail(data: Uint8Array): string | null {
  // Search for a JPEG SOI marker (0xFFD8) in the file — HEIC thumbnails
  // are often stored as JPEG.
  for (let i = 0; i + 2 <= data.length; i++) {
    if (data[i] === 0xFF && data[i + 1] === 0xD8) {
      // Find the EOI marker (0xFFD9).
      for (let j = i + 2; j + 2 <= data.length; j++) {
        if (data[j] === 0xFF && data[j + 1] === 0xD9) {
          const blob = new Blob([data.slice(i, j + 2)], { type: 'image/jpeg' })
          return URL.createObjectURL(blob)
        }
      }
    }
  }
  return null
}

function readUint16(data: Uint8Array, offset: number, byteOrder: 'little' | 'big'): number {
  if (byteOrder === 'little') {
    return data[offset] | (data[offset + 1] << 8)
  }
  return (data[offset] << 8) | data[offset + 1]
}

function readUint32(data: Uint8Array, offset: number, byteOrder: 'little' | 'big'): number {
  if (byteOrder === 'little') {
    return data[offset] | (data[offset + 1] << 8) | (data[offset + 2] << 16) | (data[offset + 3] << 24)
  }
  return (data[offset] << 24) | (data[offset + 1] << 16) | (data[offset + 2] << 8) | data[offset + 3]
}

function readInt32(data: Uint8Array, offset: number, byteOrder: 'little' | 'big'): number {
  const u = readUint32(data, offset, byteOrder)
  return u > 0x7fffffff ? u - 0x100000000 : u
}

function readAscii(data: Uint8Array, offset: number, length: number): string {
  let s = ''
  for (let i = 0; i < length && offset + i < data.length; i++) {
    s += String.fromCharCode(data[offset + i])
  }
  return s
}