'use client'

// EXIF Viewer — reads EXIF metadata from photos using the browser's file APIs.
// The image file is parsed locally; nothing is uploaded anywhere.

import { useCallback, useState } from 'react'
import { Camera, Copy, Download, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { DropZone, copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

type ExifEntry = {
  key: string
  value: string
}

export function ExifViewerTool() {
  const [entries, setEntries] = useState<ExifEntry[]>([])
  const [fileName, setFileName] = useState('')
  const settings = useToolSettings('sow-exif-viewer-settings-v1', { includeAll: true })

  const parseExif = useCallback((buffer: ArrayBuffer) => {
    const view = new DataView(buffer)
    const decoder = new TextDecoder('ascii')

    // Check for JPEG SOI marker
    if (view.getUint8(0) !== 0xFF || view.getUint8(1) !== 0xD8) {
      throw new Error('Not a JPEG file')
    }

    // Scan for APP1 (EXIF) marker
    let offset = 2
    while (offset + 4 < buffer.byteLength) {
      if (view.getUint8(offset) !== 0xFF) {
        offset++
        continue
      }
      const marker = view.getUint8(offset + 1)
      if (marker === 0xE1) {
        const length = view.getUint16(offset + 2, false)
        // Check for 'Exif\0\0' signature
        const sig = decoder.decode(new Uint8Array(buffer, offset + 4, 6))
        if (sig === 'Exif\0\0') {
          return parseTiff(buffer, offset + 10)
        }
      }
      offset += 2 + view.getUint16(offset + 2, false)
    }

    throw new Error('No EXIF data found')
  }, [])

  const parseTiff = useCallback((buffer: ArrayBuffer, start: number) => {
    const view = new DataView(buffer)
    const endian = view.getUint16(start, false)
    const little = endian === 0x4949 // 'II'
    const getUint16 = (o: number) => view.getUint16(o, little)
    const getUint32 = (o: number) => view.getUint32(o, little)

    if (getUint16(start + 2) !== 0x002A) {
      throw new Error('Invalid TIFF header')
    }

    const ifd0 = start + getUint32(start + 4)
    const result: ExifEntry[] = []

    const tagNames: Record<number, string> = {
      0x010F: 'Camera Make',
      0x0110: 'Camera Model',
      0x0112: 'Orientation',
      0x011A: 'X Resolution',
      0x011B: 'Y Resolution',
      0x0128: 'Resolution Unit',
      0x0131: 'Software',
      0x0132: 'Date/Time',
      0x013B: 'Artist',
      0x829A: 'Exposure Time',
      0x829D: 'F Number',
      0x8822: 'Exposure Program',
      0x8827: 'ISO Speed',
      0x9003: 'Original Date/Time',
      0x9004: 'Digitized Date/Time',
      0x9201: 'Shutter Speed',
      0x9202: 'Aperture',
      0x9204: 'Exposure Bias',
      0x9205: 'Max Aperture',
      0x9207: 'Metering Mode',
      0x9208: 'Light Source',
      0x9209: 'Flash',
      0x920A: 'Focal Length',
      0x9290: 'Lens Model',
      0x9291: 'Lens Make',
      0xA002: 'Pixel X Dimension',
      0xA003: 'Pixel Y Dimension',
      0xA005: 'Interop IFD',
    }

    const readValue = (type: number, count: number, valueOffset: number): string => {
      const dataOffset = count > 4 ? start + getUint32(valueOffset) : valueOffset
      switch (type) {
        case 1: // BYTE
          return Array.from({ length: count }, (_, i) => view.getUint8(dataOffset + i)).join(', ')
        case 2: // ASCII
          return decoder.decode(new Uint8Array(buffer, dataOffset, count)).replace(/\0/g, '').trim()
        case 3: // SHORT
          return count === 1 ? String(getUint16(dataOffset)) : Array.from({ length: count }, (_, i) => getUint16(dataOffset + i * 2)).join(', ')
        case 4: // LONG
          return count === 1 ? String(getUint32(dataOffset)) : Array.from({ length: count }, (_, i) => getUint32(dataOffset + i * 4)).join(', ')
        case 5: // RATIONAL
          if (count === 1) {
            const num = getUint32(dataOffset)
            const den = getUint32(dataOffset + 4)
            return den === 0 ? '0' : (num / den).toFixed(4)
          }
          return Array.from({ length: count }, (_, i) => {
            const num = getUint32(dataOffset + i * 8)
            const den = getUint32(dataOffset + i * 8 + 4)
            return den === 0 ? '0' : (num / den).toFixed(4)
          }).join(', ')
        case 7: // UNDEFINED
          return Array.from({ length: count }, (_, i) => view.getUint8(dataOffset + i).toString(16).padStart(2, '0')).join(' ')
        case 9: // SLONG
          return String(view.getInt32(dataOffset, little))
        case 10: // SRATIONAL
          const num = view.getInt32(dataOffset, little)
          const den = view.getInt32(dataOffset + 4, little)
          return den === 0 ? '0' : (num / den).toFixed(4)
        default:
          return `[Type ${type}]`
      }
    }

    const parseIFD = (ifdOffset: number) => {
      const count = getUint16(ifdOffset)
      for (let i = 0; i < count; i++) {
        const entryOffset = ifdOffset + 2 + i * 12
        const tag = getUint16(entryOffset)
        const type = getUint16(entryOffset + 2)
        const count2 = getUint32(entryOffset + 4)
        const valueOffset = entryOffset + 8
        const name = tagNames[tag]
        if (name) {
          result.push({ key: name, value: readValue(type, count2, valueOffset) })
        }
      }
      return getUint32(ifdOffset + 2 + count * 12)
    }

    let nextIFD = parseIFD(ifd0)
    while (nextIFD !== 0 && nextIFD < buffer.byteLength) {
      nextIFD = parseIFD(nextIFD)
    }

    // Parse GPS IFD (tag 0x8825 in IFD0)
    const gpsOffset = start + getUint32(ifd0 + 2 + getUint16(ifd0) * 12 - 4)
    const gpsCount = getUint16(gpsOffset)
    if (gpsCount > 0) {
      const gpsTags: Record<number, string> = {
        0x0001: 'GPS Latitude Ref',
        0x0002: 'GPS Latitude',
        0x0003: 'GPS Longitude Ref',
        0x0004: 'GPS Longitude',
        0x0005: 'GPS Altitude Ref',
        0x0006: 'GPS Altitude',
        0x0007: 'GPS Timestamp',
        0x001D: 'GPS Date',
      }
      for (let i = 0; i < gpsCount; i++) {
        const entryOffset = gpsOffset + 2 + i * 12
        const tag = getUint16(entryOffset)
        const type = getUint16(entryOffset + 2)
        const count2 = getUint32(entryOffset + 4)
        const valueOffset = entryOffset + 8
        const name = gpsTags[tag]
        if (name) {
          result.push({ key: name, value: readValue(type, count2, valueOffset) })
        }
      }
    }

    return result
  }, [])

  const handleFile = useCallback(async (file: File) => {
    if (!file || !file.type.startsWith('image/')) {
      toast.error('Please drop an image file.')
      return
    }
    try {
      const buffer = await file.arrayBuffer()
      const parsed = parseExif(buffer)
      if (parsed.length === 0) {
        toast.error('No EXIF data found in this image.')
        setEntries([])
        setFileName('')
        return
      }
      setEntries(parsed)
      setFileName(file.name)
      toast.success(`Read ${parsed.length} EXIF fields.`)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not parse this image.')
      setEntries([])
      setFileName('')
    }
  }, [parseExif])

  const reportText = entries.map((e) => `${e.key}: ${e.value}`).join('\n')

  const handleDownload = useCallback(() => {
    const base = safeFilename(fileName.replace(/\.\w+$/, '') || 'photo')
    downloadBlob(new Blob([reportText], { type: 'text/plain' }), `${base}-exif.txt`)
    toast.success('EXIF report downloaded.')
  }, [reportText, fileName])

  const handleClear = useCallback(() => {
    setEntries([])
    setFileName('')
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. No photo or metadata is ever sent anywhere." />
      <DropZone onFile={handleFile} accept="image/*" label="Drop a photo here to read its EXIF data" />
      {entries.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 text-sm font-medium">
              <Camera className="h-4 w-4" />
              {fileName}
            </h3>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(reportText)}>
                <Copy className="h-4 w-4" />
                <span className="hidden sm:inline">Copy</span>
              </Button>
              <Button variant="outline" size="sm" className="min-h-11" onClick={handleDownload}>
                <Download className="h-4 w-4" />
                <span className="hidden sm:inline">Download</span>
              </Button>
              <Button variant="outline" size="sm" className="min-h-11" onClick={handleClear}>
                <Trash2 className="h-4 w-4" />
                <span className="hidden sm:inline">Clear</span>
              </Button>
            </div>
          </div>
          <div className="rounded-md border bg-background p-4">
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {entries.map((e, i) => (
                <div key={i} className="flex flex-col gap-0.5">
                  <span className="text-xs text-muted-foreground">{e.key}</span>
                  <span className="text-sm font-medium break-all">{e.value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
