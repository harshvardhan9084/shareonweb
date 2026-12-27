'use client'

// EXIF Privacy Audit — scans uploaded images for EXIF metadata, flags risky
// fields (GPS, serial, author, modify date), scores privacy risk, and strips
// all metadata in one click. Entirely on-device via FileReader and Canvas.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { DownloadAllButton, PrivacyStrip, useFilePick } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = { format: 'jpeg' }

interface ExifEntry { tag: string; value: string; risky: boolean; risk: string }
interface AuditResult { name: string; entries: ExifEntry[]; score: number; blob: Blob; cleanBlob?: Blob }

const RISKY_TAGS = new Set(['GPS Latitude', 'GPS Longitude', 'GPS Altitude', 'Device Serial', 'Author', 'Artist', 'Modify Date', 'Software', 'Maker Note'])

function parseExif(buffer: ArrayBuffer): Map<string, string> {
  const dv = new DataView(buffer)
  if (dv.byteLength < 2 || dv.getUint16(0, false) !== 0xffd8) return new Map()
  let offset = 2
  const map = new Map<string, string>()
  while (offset + 4 <= dv.byteLength) {
    if (dv.getUint16(offset, false) !== 0xffe1) { offset += 2; continue }
    const len = dv.getUint16(offset + 2, false)
    if (len < 8 || offset + 4 + len > dv.byteLength) break
    const sig = String.fromCharCode(dv.getUint8(offset + 4), dv.getUint8(offset + 5), dv.getUint8(offset + 6), dv.getUint8(offset + 7), dv.getUint8(offset + 8))
    if (sig !== 'Exif\0\0') { offset += len + 2; continue }
    const tiff = offset + 10
    if (tiff + 8 > dv.byteLength) break
    const endian = dv.getUint16(tiff, false)
    if (endian !== 0x4949 && endian !== 0x4d4d) break
    const little = endian === 0x4949
    const read16 = (o: number) => dv.getUint16(o, little)
    const read32 = (o: number) => dv.getUint32(o, little)
    const ifd0 = tiff + read32(tiff + 4)
    if (ifd0 + 2 > dv.byteLength) break
    const count = read16(ifd0)
    const tagNames: Record<number, string> = { 0x010f: 'Make', 0x0110: 'Model', 0x0131: 'Software', 0x0132: 'Modify Date', 0x013b: 'Artist', 0x8827: 'ISO', 0x9003: 'Date Time Original', 0x9004: 'Date Time Digitized', 0x927c: 'Maker Note', 0x9286: 'User Comment', 0xa002: 'Pixel Width', 0xa003: 'Pixel Height', 0x0134: 'Device Serial' }
    for (let i = 0; i < count; i++) {
      const entry = ifd0 + 2 + i * 12
      if (entry + 12 > dv.byteLength) break
      const tag = read16(entry)
      const type = read16(entry + 2)
      const n = read32(entry + 4)
      const name = tagNames[tag]
      if (!name || n > 100000) continue
      let value = ''
      const size = type === 2 ? n : type === 3 ? 2 * n : type === 4 ? 4 * n : type === 5 ? 8 * n : n
      const dataOff = entry + 8
      const actualOff = size <= 4 ? dataOff : tiff + read32(dataOff)
      if (actualOff + size > dv.byteLength) continue
      if (type === 2) {
        const bytes = new Uint8Array(buffer, actualOff, Math.min(n, 200))
        value = String.fromCharCode(...bytes).replace(/\0/g, '').trim()
      } else if (type === 3) {
        value = String(read16(actualOff))
      } else if (type === 4) {
        value = String(read32(actualOff))
      } else if (type === 5) {
        const num = read32(actualOff)
        const den = read32(actualOff + 4)
        value = den ? (num / den).toFixed(4) : '0'
      }
      if (value) map.set(name, value)
    }
    break
  }
  return map
}

function riskFor(tag: string, value: string): { risky: boolean; risk: string } {
  if (tag.includes('GPS')) return { risky: true, risk: 'Reveals exact location' }
  if (tag.includes('Serial')) return { risky: true, risk: 'Device identifier' }
  if (tag === 'Modify Date') return { risky: true, risk: 'Reveals when file was edited' }
  if (tag === 'Author' || tag === 'Artist') return { risky: true, risk: 'Contains identifying information' }
  if (tag === 'Maker Note') return { risky: true, risk: 'May contain manufacturer data' }
  if (tag === 'Software') return { risky: true, risk: 'Reveals editing software' }
  return { risky: false, risk: '' }
}

function computeScore(entries: ExifEntry[]): number {
  if (entries.length === 0) return 0
  const risky = entries.filter((e) => e.risky).length
  return Math.min(100, Math.round((risky / entries.length) * 100 + risky * 8))
}

export function ImageExifAuditTool() {
  const [results, setResults] = useState<AuditResult[]>([])
  const [selected, setSelected] = useState<string>('')
  const [settings, set] = useToolSettings('image-exif-audit', DEFAULTS)

  const handleFiles = useCallback(async (files: File[]) => {
    if (!files.length) { toast.error('Choose at least one image.'); return }
    const audits: AuditResult[] = []
    for (const file of files) {
      try {
        const buf = await file.arrayBuffer()
        const map = parseExif(buf)
        const entries: ExifEntry[] = []
        map.forEach((value, tag) => {
          const r = riskFor(tag, value)
          entries.push({ tag, value: value.slice(0, 80), risky: r.risky, risk: r.risk })
        })
        const score = computeScore(entries)
        audits.push({ name: file.name, entries, score, blob: file })
      } catch {
        toast.error(`Could not read ${file.name}`)
      }
    }
    if (audits.length) {
      setResults(audits)
      setSelected(audits[0].name)
    }
  }, [])

  const { pick, input } = useFilePick('image/*', true, false, handleFiles)

  const sanitize = useCallback(async () => {
    const target = results.find((r) => r.name === selected)
    if (!target) { toast.error('Select an image first.'); return }
    try {
      const bitmap = await createImageBitmap(target.blob)
      const canvas = document.createElement('canvas')
      canvas.width = bitmap.width
      canvas.height = bitmap.height
      const ctx = canvas.getContext('2d')
      if (!ctx) { bitmap.close(); throw new Error('no ctx') }
      ctx.drawImage(bitmap, 0, 0)
      bitmap.close()
      const mime = settings.format === 'png' ? 'image/png' : 'image/jpeg'
      const clean = await new Promise<Blob>((resolve, reject) => canvas.toBlob((b) => b ? resolve(b) : reject(new Error('blob')), mime, 0.92))
      const base = target.name.replace(/\.(jpe?g|png|webp)$/i, '') || 'image'
      const outName = `${base}-clean.${settings.format === 'png' ? 'png' : 'jpg'}`
      setResults((prev) => prev.map((r) => r.name === target.name ? { ...r, cleanBlob: clean } : r))
      downloadBlob(clean, outName)
      toast.success('EXIF stripped — clean copy saved.')
    } catch {
      toast.error('Could not sanitize this image.')
    }
  }, [results, selected, settings.format])

  const allClean = results.filter((r) => r.cleanBlob).map((r) => ({ name: r.name.replace(/\.(jpe?g|png|webp)$/i, '') || 'image' + '-clean.' + (settings.format === 'png' ? 'png' : 'jpg'), blob: r.cleanBlob! }))

  const current = results.find((r) => r.name === selected)

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All EXIF scanning and removal happens in this tab. Your images never leave your device." />
      {input}
      <Button onClick={pick} className="min-h-11 w-full sm:w-auto">Choose Images</Button>
      {results.length > 0 && (
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="img-select">Image</Label>
            <Select value={selected} onValueChange={setSelected}>
              <SelectTrigger id="img-select" className="min-h-11 w-full">
                <SelectValue placeholder="Select an image" />
              </SelectTrigger>
              <SelectContent>
                {results.map((r) => (
                  <SelectItem key={r.name} value={r.name}>{r.name} — risk {r.score}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="format-select">Save format</Label>
            <Select value={settings.format} onValueChange={(v) => set({ format: v })}>
              <SelectTrigger id="format-select" className="min-h-11 w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="jpeg">JPEG</SelectItem>
                <SelectItem value="png">PNG</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="rounded-md border bg-background p-4">
            <p className="text-sm font-medium">Privacy risk score: <span className="font-bold">{current?.score ?? 0}/100</span></p>
            <div className="mt-2 h-2 w-full rounded-full bg-muted">
              <div className="h-2 rounded-full bg-red-500" style={{ width: `${current?.score ?? 0}%` }} />
            </div>
          </div>
          {current && (
            <div className="rounded-md border">
              <div className="border-b px-4 py-2 text-sm font-medium">EXIF fields ({current.entries.length})</div>
              <div className="max-h-64 overflow-y-auto divide-y">
                {current.entries.length === 0 && <p className="px-4 py-3 text-sm text-muted-foreground">No EXIF metadata found.</p>}
                {current.entries.map((e) => (
                  <div key={e.tag} className="flex items-start gap-2 px-4 py-2 text-sm">
                    <span className="w-32 shrink-0 font-medium">{e.tag}</span>
                    <span className="flex-1 break-all">{e.value}</span>
                    {e.risky && <span className="shrink-0 rounded bg-red-100 px-2 py-0.5 text-xs font-medium text-red-700">{e.risk}</span>}
                  </div>
                ))}
              </div>
            </div>
          )}
          <Button onClick={sanitize} className="min-h-11 w-full sm:w-auto">Sanitize & Save Copy</Button>
          {allClean.length > 1 && (
            <DownloadAllButton files={allClean} archiveName="clean-images.zip" />
          )}
        </div>
      )}
    </div>
  )
}
