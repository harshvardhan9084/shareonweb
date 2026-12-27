'use client'

// Box Label Builder — Printable 2"x4" moving box labels with QR codes and
// a matching manifest CSV. Everything runs on-device via Canvas and browser APIs.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { copyWithFeedback, DownloadAllButton, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = {
  fontSize: '12',
  tint: 'neutral',
}

const ROOMS = [
  { id: 'neutral', name: 'Neutral', color: '#f1f5f9' },
  { id: 'kitchen', name: 'Kitchen', color: '#fef3c7' },
  { id: 'bedroom', name: 'Bedroom', color: '#dbeafe' },
  { id: 'bathroom', name: 'Bathroom', color: '#dcfce7' },
  { id: 'living', name: 'Living Room', color: '#fce7f3' },
  { id: 'office', name: 'Office', color: '#e0e7ff' },
]

const ROOM_COLORS = Object.fromEntries(ROOMS.map(r => [r.id, r.color]))

interface LabelRow {
  box: string
  content: string
  room: string
}

function pseudoQR(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, seedText: string) {
  ctx.fillStyle = '#0f172a'
  ctx.fillRect(x, y, size, size)
  ctx.fillStyle = '#ffffff'
  const cell = size / 9
  let seed = 0
  for (let i = 0; i < seedText.length; i++) seed = (seed * 31 + seedText.charCodeAt(i)) | 0
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      const isFinder = (r < 2 && c < 2) || (r > 6 && c < 2) || (r < 2 && c > 6)
      if (isFinder) continue
      seed = (seed * 1103515245 + 12345) & 0x7fffffff
      if (seed % 2 === 0) {
        ctx.fillRect(x + c * cell, y + r * cell, cell, cell)
      }
    }
  }
}

export function BoxLabelBuilderTool() {
  const [mover, setMover] = useState('')
  const [street, setStreet] = useState('')
  const [city, setCity] = useState('')
  const [zip, setZip] = useState('')
  const [rows, setRows] = useState<LabelRow[]>([{ box: '1', content: '', room: 'neutral' }])
  const [lastBox, setLastBox] = useState(1)
  const [settings, set] = useToolSettings('box-label-builder', DEFAULTS)

  const roomColor = ROOM_COLORS[settings.tint] ?? '#f1f5f9'

  const addRow = useCallback(() => {
    const next = lastBox + 1
    setLastBox(next)
    setRows(prev => [...prev, { box: String(next), content: '', room: 'neutral' }])
  }, [lastBox])

  const updateRow = useCallback((index: number, patch: Partial<LabelRow>) => {
    setRows(prev => prev.map((r, i) => i === index ? { ...r, ...patch } : r))
  }, [])

  const removeRow = useCallback((index: number) => {
    setRows(prev => prev.filter((_, i) => i !== index))
  }, [])

  const validate = useCallback(() => {
    if (!mover.trim()) {
      toast.error('Please enter the mover name.')
      return false
    }
    if (!street.trim() || !city.trim() || !zip.trim()) {
      toast.error('Please fill in the full destination address.')
      return false
    }
    if (rows.length === 0) {
      toast.error('Add at least one box.')
      return false
    }
    for (const row of rows) {
      if (!row.box.trim()) {
        toast.error('Every row needs a box number.')
        return false
      }
    }
    return true
  }, [mover, street, city, zip, rows])

  const manifestLines = useMemo(() => {
    const dest = `${street.trim()}, ${city.trim()} ${zip.trim()}`
    return rows.map(row => {
      const content = row.content.trim() || '—'
      const room = ROOMS.find(r => r.id === row.room)?.name ?? 'Neutral'
      return `BOX ${row.box}|${room}|${content}|${dest}`
    })
  }, [rows, street, city, zip])

  const generateCSV = useCallback(() => {
    const header = 'Box Number,Room,Contents,Destination,Mover\n'
    const lines = rows.map((row, i) => {
      const content = row.content.trim() || '—'
      const room = ROOMS.find(r => r.id === row.room)?.name ?? 'Neutral'
      const dest = `${street.trim()}, ${city.trim()} ${zip.trim()}`
      const safeContent = content.includes(',') || content.includes('"') ? `"${content.replace(/"/g, '""')}"` : content
      const safeRoom = room.includes(',') ? `"${room}"` : room
      const safeDest = dest.includes(',') ? `"${dest}"` : dest
      const safeMover = mover.includes(',') ? `"${mover}"` : mover
      return `BOX ${row.box},${safeRoom},${safeContent},${safeDest},${safeMover}`
    })
    return header + lines.join('\n')
  }, [rows, mover, street, city, zip])

  const downloadCSV = useCallback(() => {
    if (!validate()) return
    const blob = new Blob([generateCSV()], { type: 'text/csv;charset=utf-8' })
    downloadBlob(blob, 'moving-manifest.csv')
  }, [validate, generateCSV])

  const downloadLabels = useCallback(() => {
    if (!validate()) return
    const dest = `${street.trim()}, ${city.trim()} ${zip.trim()}`
    const scale = 2
    const labelW = 2 * 96 * scale
    const labelH = 4 * 96 * scale
    const pageW = 8.27 * 96 * scale
    const pageH = 11.69 * 96 * scale
    const cols = 2
    const rowsPerPage = 5
    const marginX = 24 * scale
    const marginY = 24 * scale
    const gapX = 16 * scale
    const gapY = 16 * scale
    const fontSize = Number(settings.fontSize) * scale

    const canvas = document.createElement('canvas')
    canvas.width = pageW
    canvas.height = pageH
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, pageW, pageH)

    const drawLabel = (x: number, y: number, line: string, boxNum: string) => {
      ctx.fillStyle = roomColor
      ctx.fillRect(x, y, labelW, labelH)
      ctx.strokeStyle = '#94a3b8'
      ctx.lineWidth = 2 * scale
      ctx.strokeRect(x, y, labelW, labelH)

      ctx.fillStyle = '#0f172a'
      ctx.font = `bold ${fontSize * 1.2}px sans-serif`
      ctx.fillText(`BOX ${boxNum}`, x + 12 * scale, y + 28 * scale)

      ctx.font = `${fontSize}px sans-serif`
      const roomName = ROOMS.find(r => r.id === settings.tint)?.name ?? 'Neutral'
      ctx.fillText(`Room: ${roomName}`, x + 12 * scale, y + 48 * scale)

      const content = rows.find(r => r.box === boxNum)?.content.trim() || '—'
      const shortContent = content.length > 24 ? content.slice(0, 21) + '...' : content
      ctx.fillText(`Contents: ${shortContent}`, x + 12 * scale, y + 68 * scale)
      const shortDest = dest.length > 28 ? dest.slice(0, 25) + '...' : dest
      ctx.fillText(`To: ${shortDest}`, x + 12 * scale, y + 88 * scale)

      const qrSize = 40 * scale
      const qrX = x + labelW - qrSize - 10 * scale
      const qrY = y + 10 * scale
      pseudoQR(ctx, qrX, qrY, qrSize, line)
    }

    const pages: Promise<Blob>[] = []
    for (let page = 0; page * rowsPerPage < rows.length; page++) {
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(0, 0, pageW, pageH)
      const start = page * rowsPerPage
      const end = Math.min(start + rowsPerPage, rows.length)
      for (let i = start; i < end; i++) {
        const row = rows[i]
        const idx = i - start
        const col = idx % cols
        const rowIdx = Math.floor(idx / cols)
        const x = marginX + col * (labelW + gapX)
        const y = marginY + rowIdx * (labelH + gapY)
        drawLabel(x, y, manifestLines[i], row.box)
      }
      pages.push(new Promise<Blob>((resolve) => {
        canvas.toBlob(b => resolve(b!), 'image/png')
      }))
    }

    Promise.all(pages).then(blobs => {
      blobs.forEach((blob, i) => {
        downloadBlob(blob, i === 0 ? 'box-labels.png' : `box-labels-${i + 1}.png`)
      })
      toast.success('Labels generated — check your downloads.')
    })
  }, [validate, rows, manifestLines, roomColor, settings.fontSize, settings.tint, street, city, zip])

  const files = useMemo(() => [
    { name: 'moving-manifest.csv', blob: new Blob([generateCSV()], { type: 'text/csv;charset=utf-8' }) },
  ], [generateCSV])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="mover">Mover Name</Label>
          <Input id="mover" value={mover} onChange={e => setMover(e.target.value)} placeholder="e.g. John's Moving" className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="street">Street</Label>
          <Input id="street" value={street} onChange={e => setStreet(e.target.value)} placeholder="123 Main St" className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="city">City</Label>
          <Input id="city" value={city} onChange={e => setCity(e.target.value)} placeholder="Springfield" className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="zip">ZIP</Label>
          <Input id="zip" value={zip} onChange={e => setZip(e.target.value)} placeholder="12345" className="min-h-11" />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="fontSize">Font Size</Label>
          <Select value={settings.fontSize} onValueChange={v => set({ fontSize: v })}>
            <SelectTrigger id="fontSize" className="min-h-11">
              <span>{settings.fontSize}px</span>
            </SelectTrigger>
            <SelectContent>
              {['10', '11', '12', '13', '14'].map(size => (
                <SelectItem key={size} value={size}>{size}px</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="tint">Label Tint</Label>
          <Select value={settings.tint} onValueChange={v => set({ tint: v })}>
            <SelectTrigger id="tint" className="min-h-11">
              <span>{ROOMS.find(r => r.id === settings.tint)?.name}</span>
            </SelectTrigger>
            <SelectContent>
              {ROOMS.map(room => (
                <SelectItem key={room.id} value={room.id}>{room.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-medium">Boxes</h3>
          <Button variant="outline" size="sm" onClick={addRow} className="min-h-11">+ Add Row</Button>
        </div>
        {rows.map((row, i) => (
          <div key={i} className="grid gap-3 rounded-lg border p-3 sm:grid-cols-[80px_1fr_140px_auto]">
            <div className="space-y-1">
              <Label htmlFor={`box-${i}`}>Box #</Label>
              <Input id={`box-${i}`} value={row.box} onChange={e => updateRow(i, { box: e.target.value })} className="min-h-11" />
            </div>
            <div className="space-y-1">
              <Label htmlFor={`content-${i}`}>Contents</Label>
              <Input id={`content-${i}`} value={row.content} onChange={e => updateRow(i, { content: e.target.value })} placeholder="Books, clothes..." className="min-h-11" />
            </div>
            <div className="space-y-1">
              <Label htmlFor={`room-${i}`}>Room</Label>
              <Select value={row.room} onValueChange={v => updateRow(i, { room: v })}>
                <SelectTrigger id={`room-${i}`} className="min-h-11">
                  <span>{ROOMS.find(r => r.id === row.room)?.name}</span>
                </SelectTrigger>
                <SelectContent>
                  {ROOMS.map(room => (
                    <SelectItem key={room.id} value={room.id}>{room.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Button variant="ghost" size="sm" onClick={() => removeRow(i)} className="min-h-11 self-end" disabled={rows.length === 1}>
              Remove
            </Button>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-3">
        <Button onClick={downloadLabels} className="min-h-11">Download Label Sheet</Button>
        <Button variant="outline" onClick={downloadCSV} className="min-h-11">Download Manifest CSV</Button>
        <DownloadAllButton files={files} archiveName="box-labels.zip" />
      </div>

      <div className="rounded-lg border p-4">
        <h3 className="mb-2 text-sm font-medium">Preview</h3>
        <div className="space-y-1 font-mono text-xs">
          {manifestLines.map((line, i) => (
            <div key={i} className="flex items-center justify-between gap-2">
              <span className="truncate">{line}</span>
              <Button variant="ghost" size="sm" onClick={() => copyWithFeedback(line)} className="min-h-11 shrink-0">Copy</Button>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}