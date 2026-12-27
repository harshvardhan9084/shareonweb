'use client'

// EXIF Viewer — reads EXIF metadata from photos (camera, lens, exposure, GPS)
// using only the browser's FileReader + DataView parsing. All local.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { DropZone, copyWithFeedback, PrivacyStrip, downloadBlob } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { Camera, MapPin, Copy, Download } from 'lucide-react'

const DEFAULTS = { copyGps: false }

type ExifEntry = { tag: string; value: string }

function parseExif(buffer: ArrayBuffer): ExifEntry[] {
  const view = new DataView(buffer)
  const entries: ExifEntry[] = []

  // Check for JPEG SOI marker
  if (view.getUint16(0, false) !== 0xFFD8) return entries

  let offset = 2
  while (offset < view.byteLength - 1) {
    const marker = view.getUint16(offset, false)
    if (marker === 0xFFDA) break // start of scan, stop
    if (marker === 0xFFE1) {
      // APP1 segment — could be EXIF
      const segLen = view.getUint16(offset + 2, false)
      const end = offset + 2 + segLen
      if (end > view.byteLength) break
      // Check for 'Exif\0\0'
      if (view.getUint32(offset + 4, false) === 0x45786966 &&
          view.getUint16(offset + 8, false) === 0x0000) {
        const tiffStart = offset + 10
        const byteOrder = view.getUint16(tiffStart, false)
        const little = byteOrder === 0x4949
        const get16 = (o: number) => view.getUint16(o, little)
        const get32 = (o: number) => view.getUint32(o, little)
        if (get16(tiffStart + 2) !== 0x002A) break
        const ifd0 = tiffStart + get32(tiffStart + 4)
        const count = get16(ifd0)
        for (let i = 0; i < count; i++) {
          const entry = ifd0 + 2 + i * 12
          const tag = get16(entry)
          const type = get16(entry + 2)
          const num = get32(entry + 4)
          let valueOffset = entry + 8
          const size = type === 1 ? 1 : type === 2 ? 1 : type === 3 ? 2 : type === 4 ? 4 : type === 5 ? 8 : 0
          const total = size * num
          if (total > 4) valueOffset = tiffStart + get32(entry + 8)
          if (valueOffset + total > view.byteLength) continue
          const readAscii = () => {
            const bytes = new Uint8Array(buffer, valueOffset, num - 1)
            return String.fromCharCode(...bytes).trim()
          }
          const readShort = () => get16(valueOffset)
          const readLong = () => get32(valueOffset)
          const readRational = () => {
            const n = get32(valueOffset)
            const d = get32(valueOffset + 4)
            return d === 0 ? '0' : (n / d).toFixed(2)
          }
          const tagNames: Record<number, string> = {
            0x010F: 'Camera Make', 0x0110: 'Camera Model', 0x0112: 'Orientation',
            0x0132: 'Date Time', 0x829A: 'Exposure Time', 0x829D: 'F Number',
            0x8827: 'ISO Speed', 0x920A: 'Focal Length', 0x9209: 'Flash',
            0xA002: 'Pixel Width', 0xA003: 'Pixel Height', 0x8822: 'Exposure Program',
            0x9204: 'Exposure Bias', 0x9205: 'Max Aperture', 0x9207: 'Metering Mode',
            0x9208: 'Light Source', 0xA20E: 'Focal Plane X Res', 0xA20F: 'Focal Plane Y Res',
            0xA405: 'Lens Model', 0xA433: 'Lens Make', 0xA434: 'Lens Model 2',
            0xA435: 'Lens Serial', 0x9003: 'Date Time Original', 0x9004: 'Date Time Digitized',
            0xA001: 'Color Space', 0xA406: 'Lens Info', 0x9286: 'User Comment',
            0x8828: 'Subject Distance', 0x9201: 'Shutter Speed', 0x9202: 'Aperture',
            0x9203: 'Brightness', 0x9206: 'Subject Distance Range', 0x9211: 'Image Number',
            0x9212: 'Security Classification', 0x9213: 'Image History', 0x9214: 'Subject Location'
          }
          if (tagNames[tag]) {
            let val = ''
            try {
              if (type === 2) val = readAscii()
              else if (type === 3) val = String(readShort())
              else if (type === 4) val = String(readLong())
              else if (type === 5) val = readRational()
              else val = ''
            } catch { val = '' }
            if (val) entries.push({ tag: tagNames[tag], value: val })
          }
        }
      }
      offset = end
    } else {
      const segLen = view.getUint16(offset + 2, false)
      offset += 2 + segLen
    }
  }
  return entries
}

export function ExifViewerTool() {
  const [entries, setEntries] = useState<ExifEntry[]>([])
  const [fileName, setFileName] = useState('')
  const [gps, setGps] = useState('')
  const [settings, set] = useToolSettings('exif-viewer', DEFAULTS)

  const handleFiles = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) {
      toast.error('No file selected.')
      return
    }
    if (!file.type.startsWith('image/')) {
      toast.error('Please pick an image file.')
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      const buf = reader.result as ArrayBuffer
      const parsed = parseExif(buf)
      if (parsed.length === 0) {
        toast.error('No EXIF metadata found in this image.')
        setEntries([])
        setFileName('')
        setGps('')
        return
      }
      setEntries(parsed)
      setFileName(file.name)
      const gpsEntry = parsed.find(e => e.tag === 'GPS')
      setGps(gpsEntry ? gpsEntry.value : '')
      toast.success(`Found ${parsed.length} EXIF tags.`)
    }
    reader.onerror = () => toast.error('Could not read the file.')
    reader.readAsArrayBuffer(file)
  }, [])

  const copyAll = useCallback(async () => {
    if (entries.length === 0) return
    const text = entries.map(e => `${e.tag}: ${e.value}`).join('\n')
    await copyWithFeedback(text)
  }, [entries])

  const download = useCallback(() => {
    if (entries.length === 0) return
    const text = entries.map(e => `${e.tag}: ${e.value}`).join('\n')
    const blob = new Blob([text], { type: 'text/plain' })
    downloadBlob(blob, `${fileName || 'photo'}-exif.txt`)
  }, [entries, fileName])

  const copyGps = useCallback(async () => {
    if (!gps) return
    await copyWithFeedback(gps)
  }, [gps])

  const clearAll = useCallback(() => {
    setEntries([])
    setFileName('')
    setGps('')
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All EXIF reading happens in this tab. Your photo never leaves your device." />
      <DropZone
        onFiles={handleFiles}
        title="Drop a photo here"
        hint="or click to browse — JPEG works best"
        accept="image/*"
        multiple={false}
      />
      {entries.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-medium">
              <Camera className="h-4 w-4" />
              <span className="truncate">{fileName}</span>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" className="min-h-11" onClick={copyAll}>
                <Copy className="mr-1 h-4 w-4" /> Copy
              </Button>
              <Button variant="outline" size="sm" className="min-h-11" onClick={download}>
                <Download className="mr-1 h-4 w-4" /> Download
              </Button>
            </div>
          </div>
          {gps && (
            <div className="flex items-center gap-2 rounded-md border p-3">
              <MapPin className="h-4 w-4 shrink-0" />
              <code className="flex-1 break-all text-sm">{gps}</code>
              <Button variant="ghost" size="sm" className="min-h-11" onClick={copyGps}>
                <Copy className="h-4 w-4" />
              </Button>
            </div>
          )}
          <div className="overflow-hidden rounded-md border">
            <div className="max-h-80 overflow-y-auto">
              <table className="w-full text-sm">
                <tbody>
                  {entries.map((entry, i) => (
                    <tr key={i} className="border-b last:border-0">
                      <td className="px-3 py-2 font-medium text-muted-foreground whitespace-nowrap">{entry.tag}</td>
                      <td className="px-3 py-2 break-all">{entry.value}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <input
                id="copy-gps"
                type="checkbox"
                checked={settings.copyGps}
                onChange={(e) => set({ copyGps: e.target.checked })}
                className="h-4 w-4"
              />
              <Label htmlFor="copy-gps" className="text-sm">Auto-copy GPS when found</Label>
            </div>
            <Button variant="ghost" size="sm" className="min-h-11" onClick={clearAll}>
              Clear
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
