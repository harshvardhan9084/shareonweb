'use client'

// Inspection Report Builder — builds a structured move-in/move-out report
// room by room. All data stays in this tab; output is copied, printed, or
// downloaded as a text file.

import { useCallback, useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { copyWithFeedback, downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { propertyName: '', reportType: 'move-in' }

type Room = { id: number; name: string; condition: string; notes: string }

let nextId = 1

export function InspectionReportBuilderTool() {
  const [settings, set] = useToolSettings('inspection-report-builder', DEFAULTS)
  const [rooms, setRooms] = useState<Room[]>([{ id: nextId++, name: '', condition: 'good', notes: '' }])

  const addRoom = useCallback(() => {
    setRooms((prev) => [...prev, { id: nextId++, name: '', condition: 'good', notes: '' }])
  }, [])

  const removeRoom = useCallback((id: number) => {
    setRooms((prev) => prev.filter((r) => r.id !== id))
  }, [])

  const updateRoom = useCallback((id: number, patch: Partial<Room>) => {
    setRooms((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)))
  }, [])

  const buildSummary = useCallback(() => {
    const header = `${settings.reportType === 'move-in' ? 'Move-In' : 'Move-Out'} Inspection Report`
    const propLine = settings.propertyName ? `Property: ${settings.propertyName}` : 'Property: (not specified)'
    const dateLine = `Date: ${new Date().toLocaleDateString()}`
    const lines = [header, '='.repeat(header.length), propLine, dateLine, '']

    rooms.forEach((room, idx) => {
      if (!room.name.trim()) return
      const cond = room.condition || 'good'
      const condLabel = cond.charAt(0).toUpperCase() + cond.slice(1)
      lines.push(`${idx + 1}. ${room.name.trim()} — Condition: ${condLabel}${cond === 'poor' ? ' [POOR]' : ''}`)
      if (room.notes.trim()) lines.push(`   Notes: ${room.notes.trim()}`)
      lines.push('')
    })

    return lines.join('\n').trim()
  }, [rooms, settings.reportType, settings.propertyName])

  const summary = buildSummary()

  const handleCopy = useCallback(async () => {
    if (!summary) {
      toast.error('Add at least one room name first.')
      return
    }
    const ok = await copyWithFeedback(summary)
    if (!ok) toast.error('Copy failed.')
  }, [summary])

  const handlePrint = useCallback(() => {
    if (!summary) {
      toast.error('Add at least one room name first.')
      return
    }
    const win = window.open('', '_blank')
    if (!win) {
      toast.error('Could not open print window.')
      return
    }
    win.document.write(`<pre style="font-family:monospace;font-size:14px;white-space:pre-wrap">${summary.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')}</pre>`)
    win.document.close()
    win.focus()
    win.print()
  }, [summary])

  const handleDownload = useCallback(() => {
    if (!summary) {
      toast.error('Add at least one room name first.')
      return
    }
    const blob = new Blob([summary], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, 'inspection-report.txt')
  }, [summary])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your rooms and notes stay on this device." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="property-name">Property name</Label>
          <Input
            id="property-name"
            value={settings.propertyName}
            onChange={(e) => set({ propertyName: e.target.value })}
            placeholder="123 Main St, Apt 4B"
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="report-type">Report type</Label>
          <Select value={settings.reportType} onValueChange={(v) => set({ reportType: v })}>
            <SelectTrigger id="report-type" className="min-h-11 w-full">
              <SelectValue placeholder="Select type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="move-in">Move-In</SelectItem>
              <SelectItem value="move-out">Move-Out</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-3">
        {rooms.map((room) => (
          <div key={room.id} className="rounded-lg border border-border p-3 space-y-3">
            <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
              <div className="space-y-2">
                <Label htmlFor={`room-name-${room.id}`}>Room name</Label>
                <Input
                  id={`room-name-${room.id}`}
                  value={room.name}
                  onChange={(e) => updateRoom(room.id, { name: e.target.value })}
                  placeholder="Living room"
                  className="min-h-11"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor={`room-condition-${room.id}`}>Condition</Label>
                <Select value={room.condition} onValueChange={(v) => updateRoom(room.id, { condition: v })}>
                  <SelectTrigger id={`room-condition-${room.id}`} className="min-h-11 w-full sm:w-32">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="good">Good</SelectItem>
                    <SelectItem value="fair">Fair</SelectItem>
                    <SelectItem value="poor">Poor</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor={`room-notes-${room.id}`}>Notes</Label>
              <Textarea
                id={`room-notes-${room.id}`}
                value={room.notes}
                onChange={(e) => updateRoom(room.id, { notes: e.target.value })}
                placeholder="Optional notes about this room"
                className="min-h-11"
              />
            </div>
            <Button variant="ghost" size="sm" className="min-h-11" onClick={() => removeRoom(room.id)}>
              <Trash2 className="h-4 w-4" /> Remove room
            </Button>
          </div>
        ))}
        <Button variant="outline" className="min-h-11 w-full" onClick={addRoom}>
          <Plus className="h-4 w-4" /> Add room
        </Button>
      </div>

      {summary && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <Button className="min-h-11" onClick={handleCopy}>Copy</Button>
            <Button variant="outline" className="min-h-11" onClick={handlePrint}>Print</Button>
            <Button variant="outline" className="min-h-11" onClick={handleDownload}>Download</Button>
          </div>
          <div className="rounded-md border border-border bg-background p-4 max-h-80 overflow-auto">
            <pre className="text-sm whitespace-pre-wrap font-mono">
              {summary.split('\n').map((line, i) => (
                <span key={i} className={line.includes('[POOR]') ? 'bg-red-100 text-red-800 font-bold px-1 rounded' : ''}>
                  {line}
                  {'\n'}
                </span>
              ))}
            </pre>
          </div>
        </div>
      )}
    </div>
  )
}
