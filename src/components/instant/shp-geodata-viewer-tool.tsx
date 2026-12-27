'use client'

// Shapefile Viewer — parses .shp and .dbf files in this tab, draws features
// on a canvas, and lets you inspect attributes and export a PNG.

import { useCallback, useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger, SelectContent, SelectItem } from '@/components/ui/select'
import { PrivacyStrip, downloadBlob, DropZone } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { colorField: '', fillOpacity: 0.6 }

interface ParsedShapefile {
  type: string
  coords: number[][][]
  attributes: Record<string, string | number>
  bbox: [number, number, number, number]
}

interface DbfRecord {
  [key: string]: string | number
}

function parseDbf(buffer: ArrayBuffer): DbfRecord[] {
  const dv = new DataView(buffer)
  const headerLen = dv.getUint16(8, true)
  const recordLen = dv.getUint16(10, true)
  const numRecords = dv.getUint32(4, true)
  const records: DbfRecord[] = []
  let offset = headerLen
  for (let i = 0; i < numRecords; i++) {
    const rec: DbfRecord = {}
    let fieldOffset = 32
    const fieldCount = (headerLen - 32) / 32
    for (let f = 0; f < fieldCount; f++) {
      const nameBytes = new Uint8Array(buffer, fieldOffset, 11)
      let name = ''
      for (let j = 0; j < 11; j++) {
        if (nameBytes[j] === 0) break
        name += String.fromCharCode(nameBytes[j])
      }
      name = name.trim()
      const type = String.fromCharCode(dv.getUint8(fieldOffset + 11))
      const length = dv.getUint8(fieldOffset + 16)
      const raw = new Uint8Array(buffer, offset + f * length, length)
      const rawStr = String.fromCharCode(...raw).trim()
      let value: string | number = ''
      if (type === 'N' || type === 'F') {
        const parsed = parseFloat(rawStr)
        value = Number.isNaN(parsed) ? 0 : parsed
      } else {
        value = rawStr
      }
      rec[name] = value
      fieldOffset += 32
    }
    records.push(rec)
    offset += recordLen
  }
  return records
}

function parseShp(buffer: ArrayBuffer): { shapes: ParsedShapefile[]; bbox: [number, number, number, number] } {
  const dv = new DataView(buffer)
  const shapeCount = Math.floor((buffer.byteLength - 100) / 8)
  const shapes: ParsedShapefile[] = []
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity
  for (let i = 0; i < shapeCount; i++) {
    const offset = 100 + i * 8
    const contentLen = dv.getInt32(offset + 4, false) * 2
    if (offset + 8 + contentLen > buffer.byteLength) continue
    const shapeType = dv.getInt32(offset + 8, true)
    if (shapeType === 0) continue
    if (shapeType === 1) {
      const x = dv.getFloat64(offset + 12, true)
      const y = dv.getFloat64(offset + 20, true)
      if (!Number.isFinite(x) || !Number.isFinite(y)) continue
      minX = Math.min(minX, x); minY = Math.min(minY, y)
      maxX = Math.max(maxX, x); maxY = Math.max(maxY, y)
      shapes.push({ type: 'point', coords: [[[x, y]]], attributes: {}, bbox: [x, y, x, y] })
    } else if (shapeType === 3 || shapeType === 5) {
      const numParts = dv.getInt32(offset + 36, true)
      const numPoints = dv.getInt32(offset + 40, true)
      if (numParts < 0 || numPoints < 0 || numParts > 100000 || numPoints > 1000000) continue
      const parts: number[] = []
      let partsValid = true
      for (let p = 0; p < numParts; p++) {
        const part = dv.getInt32(offset + 44 + p * 4, true)
        if (part < 0 || part >= numPoints) { partsValid = false; break }
        parts.push(part)
      }
      if (!partsValid) continue
      const points: [number, number][] = []
      for (let p = 0; p < numPoints; p++) {
        const px = dv.getFloat64(offset + 44 + numParts * 4 + p * 16, true)
        const py = dv.getFloat64(offset + 52 + numParts * 4 + p * 16, true)
        if (!Number.isFinite(px) || !Number.isFinite(py)) continue
        points.push([px, py])
        minX = Math.min(minX, px); minY = Math.min(minY, py)
        maxX = Math.max(maxX, px); maxY = Math.max(maxY, py)
      }
      if (points.length === 0) continue
      const rings: number[][][] = []
      for (let p = 0; p < numParts; p++) {
        const start = parts[p]
        const end = p + 1 < numParts ? parts[p + 1] : numPoints
        if (start < end) {
          rings.push(points.slice(start, end).map(pt => [pt[0], pt[1]]))
        }
      }
      if (rings.length === 0) continue
      const type = shapeType === 3 ? 'polygon' : 'polyline'
      shapes.push({ type, coords: rings, attributes: {}, bbox: [minX, minY, maxX, maxY] })
    }
  }
  return { shapes, bbox: [minX, minY, maxX, maxY] }
}

function hexToRgba(hex: string, alpha: number): string {
  const r = parseInt(hex.slice(1, 3), 16)
  const g = parseInt(hex.slice(3, 5), 16)
  const b = parseInt(hex.slice(5, 7), 16)
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

const PALETTE = ['#2563eb', '#16a34a', '#dc2626', '#d97706', '#7c3aed', '#0891b2', '#db2777', '#4d7c0f']

export function ShpGeodataViewerTool() {
  const [shapes, setShapes] = useState<ParsedShapefile[]>([])
  const [records, setRecords] = useState<DbfRecord[]>([])
  const [selected, setSelected] = useState<number | null>(null)
  const [fileName, setFileName] = useState('')
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [settings, set] = useToolSettings('shp-geodata-viewer', DEFAULTS)

  const attributeKeys = useMemo(() => {
    const keys = new Set<string>()
    records.forEach(r => Object.keys(r).forEach(k => keys.add(k)))
    return Array.from(keys)
  }, [records])

  const draw = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas || shapes.length === 0) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const bbox = shapes.reduce((acc, s) => [
      Math.min(acc[0], s.bbox[0]), Math.min(acc[1], s.bbox[1]),
      Math.max(acc[2], s.bbox[2]), Math.max(acc[3], s.bbox[3])
    ] as [number, number, number, number], [Infinity, Infinity, -Infinity, -Infinity])
    const w = canvas.width = 800
    const h = canvas.height = 600
    const spanX = bbox[2] - bbox[0]
    const spanY = bbox[3] - bbox[1]
    if (!Number.isFinite(spanX) || !Number.isFinite(spanY) || spanX <= 0 || spanY <= 0) return
    const scale = Math.min(w / spanX, h / spanY) * 0.9
    const ox = (w - spanX * scale) / 2 - bbox[0] * scale
    const oy = (h + spanY * scale) / 2 + bbox[1] * scale
    const px = (x: number) => ox + x * scale
    const py = (y: number) => oy - y * scale
    ctx.clearRect(0, 0, w, h)
    ctx.fillStyle = '#f8fafc'
    ctx.fillRect(0, 0, w, h)
    const values = settings.colorField && records.length > 0 ? records.map(r => String(r[settings.colorField] ?? '')) : []
    const unique = Array.from(new Set(values))
    const colorFor = (i: number) => {
      if (!settings.colorField || !values[i]) return '#94a3b8'
      const idx = unique.indexOf(values[i])
      return idx >= 0 ? PALETTE[idx % PALETTE.length] : '#94a3b8'
    }
    shapes.forEach((shape, i) => {
      ctx.beginPath()
      if (shape.type === 'point') {
        const [x, y] = shape.coords[0][0]
        ctx.arc(px(x), py(y), 4, 0, Math.PI * 2)
        ctx.fillStyle = colorFor(i)
        ctx.fill()
      } else {
        shape.coords.forEach(ring => {
          ring.forEach(([x, y], j) => {
            if (j === 0) ctx.moveTo(px(x), py(y))
            else ctx.lineTo(px(x), py(y))
          })
          ctx.closePath()
        })
        ctx.fillStyle = hexToRgba(colorFor(i), settings.fillOpacity)
        ctx.fill()
        ctx.strokeStyle = '#334155'
        ctx.lineWidth = 1.5
        ctx.stroke()
      }
    })
  }, [shapes, records, settings.colorField, settings.fillOpacity])

  const handleFiles = useCallback(async (files: File[]) => {
    const shp = files.find(f => f.name.toLowerCase().endsWith('.shp'))
    const dbf = files.find(f => f.name.toLowerCase().endsWith('.dbf'))
    if (!shp || !dbf) {
      toast.error('Pick one .shp file and its matching .dbf file.')
      return
    }
    try {
      const shpBuf = await shp.arrayBuffer()
      const dbfBuf = await dbf.arrayBuffer()
      const parsed = parseShp(shpBuf)
      const attrs = parseDbf(dbfBuf)
      if (parsed.shapes.length === 0) {
        toast.error('No valid features found in this shapefile.')
        return
      }
      parsed.shapes.forEach((s, i) => { s.attributes = attrs[i] || {} })
      setShapes(parsed.shapes)
      setRecords(attrs)
      setSelected(null)
      setFileName(shp.name)
      set({ colorField: attrs.length > 0 && Object.keys(attrs[0]).length > 0 ? Object.keys(attrs[0])[0] : '' })
      toast.success(`Loaded ${parsed.shapes.length} features.`)
    } catch {
      toast.error('Could not read these files. Are they valid .shp/.dbf?')
    }
  }, [set])

  const exportPng = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    canvas.toBlob(blob => {
      if (blob) downloadBlob(blob, (fileName.replace('.shp', '') || 'shapefile') + '-map.png')
    })
  }, [fileName])

  const handleCanvasClick = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = e.currentTarget
    const rect = canvas.getBoundingClientRect()
    const x = e.clientX - rect.left
    const y = e.clientY - rect.top
    if (shapes.length === 0) return
    const bbox = shapes.reduce((acc, s) => [
      Math.min(acc[0], s.bbox[0]), Math.min(acc[1], s.bbox[1]),
      Math.max(acc[2], s.bbox[2]), Math.max(acc[3], s.bbox[3])
    ] as [number, number, number, number], [Infinity, Infinity, -Infinity, -Infinity])
    const spanX = bbox[2] - bbox[0]
    const spanY = bbox[3] - bbox[1]
    if (spanX <= 0 || spanY <= 0) return
    const w = 800, h = 600
    const scale = Math.min(w / spanX, h / spanY) * 0.9
    const ox = (w - spanX * scale) / 2 - bbox[0] * scale
    const oy = (h + spanY * scale) / 2 + bbox[1] * scale
    const px = (v: number) => ox + v * scale
    const py = (v: number) => oy - v * scale
    let found = -1
    for (let i = shapes.length - 1; i >= 0; i--) {
      const s = shapes[i]
      if (s.type === 'point') {
        const [sx, sy] = s.coords[0][0]
        if (Math.abs(px(sx) - x) < 8 && Math.abs(py(sy) - y) < 8) { found = i; break }
      } else {
        const ctx = canvas.getContext('2d')
        if (!ctx) continue
        ctx.save()
        ctx.beginPath()
        s.coords.forEach(ring => {
          ring.forEach(([cx, cy], j) => {
            if (j === 0) ctx.moveTo(px(cx), py(cy))
            else ctx.lineTo(px(cx), py(cy))
          })
          ctx.closePath()
        })
        if (ctx.isPointInPath(x, y)) { found = i; ctx.restore(); break }
        ctx.restore()
      }
    }
    setSelected(found)
  }, [shapes])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your shapefiles are parsed in this tab and never leave your device." />
      <DropZone onFiles={handleFiles} title="Drop .shp + .dbf files" hint="Select both files — they must share the same base name." accept=".shp,.dbf" multiple={true} />
      {shapes.length > 0 && (
        <>
          <div className="flex flex-wrap items-end gap-4">
            <div className="space-y-2">
              <Label htmlFor="color-field">Color by</Label>
              <Select value={settings.colorField || ''} onValueChange={(v) => set({ colorField: v })}>
                <SelectTrigger id="color-field" className="min-h-11 w-48">
                  <span>{settings.colorField || 'Choose attribute'}</span>
                </SelectTrigger>
                <SelectContent>
                  {attributeKeys.map(k => (
                    <SelectItem key={k} value={k}>{k}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Button onClick={exportPng} className="min-h-11">Export PNG</Button>
          </div>
          <div className="grid gap-4 md:grid-cols-[1fr_280px]">
            <canvas ref={canvasRef} onClick={handleCanvasClick} className="w-full rounded-lg border border-border bg-background" />
            <div className="rounded-lg border border-border p-3 min-h-32">
              {selected !== null && selected >= 0 && selected < shapes.length ? (
                <div className="space-y-2">
                  <h3 className="text-sm font-semibold">Attributes</h3>
                  <div className="space-y-1">
                    {Object.entries(shapes[selected].attributes).map(([k, v]) => (
                      <div key={k} className="flex justify-between gap-2 text-sm">
                        <span className="text-muted-foreground truncate">{k}</span>
                        <span className="font-medium truncate">{String(v)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">Click a feature on the map to see its attributes.</p>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  )
}
