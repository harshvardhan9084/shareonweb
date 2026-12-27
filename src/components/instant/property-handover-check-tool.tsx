'use client'

// Property Handover Check — generate a move-in/move-out condition checklist
// with rooms, tri-state fixtures, notes, and timestamp signature lines.
// All output is produced locally with the Canvas API and Blob — no uploads.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Plus, Trash2, Download, Copy } from 'lucide-react'
import { downloadBlob, copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { TwoStepClear } from '@/components/instant/two-step-clear'

const DEFAULTS = { propertyName: '', partyA: '', partyB: '' }

interface Fixture { id: string; name: string; status: 'OK' | 'Fair' | 'Poor' }
interface Room { id: string; name: string; fixtures: Fixture[]; notes: string }

const uid = () => Math.random().toString(36).slice(2, 9)

const DEFAULT_FIXTURES = [
  { name: 'Walls', status: 'OK' as const },
  { name: 'Flooring', status: 'OK' as const },
  { name: 'Windows', status: 'OK' as const },
  { name: 'Doors', status: 'OK' as const },
  { name: 'Electrical outlets', status: 'OK' as const },
  { name: 'Lighting', status: 'OK' as const },
]

const newRoom = (): Room => ({
  id: uid(),
  name: '',
  fixtures: DEFAULT_FIXTURES.map(f => ({ ...f, id: uid() })),
  notes: '',
})

const statusToText: Record<string, string> = { OK: 'OK', Fair: 'Fair', Poor: 'Poor' }

export function PropertyHandoverCheckTool() {
  const [settings, set] = useToolSettings('property-handover-check', DEFAULTS)
  const [rooms, setRooms] = useState<Room[]>([newRoom()])
  const [signDate, setSignDate] = useState(() => new Date().toISOString().slice(0, 10))

  const updateRoom = useCallback((roomId: string, patch: Partial<Room>) => {
    setRooms(prev => prev.map(r => r.id === roomId ? { ...r, ...patch } : r))
  }, [])

  const updateFixture = useCallback((roomId: string, fixtureId: string, patch: Partial<Fixture>) => {
    setRooms(prev => prev.map(r => r.id === roomId ? {
      ...r,
      fixtures: r.fixtures.map(f => f.id === fixtureId ? { ...f, ...patch } : f),
    } : r))
  }, [])

  const addRoom = useCallback(() => setRooms(prev => [...prev, newRoom()]), [])
  const removeRoom = useCallback((roomId: string) => {
    setRooms(prev => prev.length > 1 ? prev.filter(r => r.id !== roomId) : prev)
  }, [])

  const addFixture = useCallback((roomId: string) => {
    setRooms(prev => prev.map(r => r.id === roomId ? {
      ...r,
      fixtures: [...r.fixtures, { id: uid(), name: '', status: 'OK' as const }],
    } : r))
  }, [])

  const removeFixture = useCallback((roomId: string, fixtureId: string) => {
    setRooms(prev => prev.map(r => r.id === roomId ? {
      ...r,
      fixtures: r.fixtures.filter(f => f.id !== fixtureId),
    } : r))
  }, [])

  const buildText = useCallback((): string => {
    const lines: string[] = []
    lines.push('PROPERTY HANDOVER CONDITION CHECKLIST')
    lines.push(`Property: ${settings.propertyName || '—'}`)
    lines.push(`Date: ${signDate}`)
    lines.push(`Party A (landlord/agent): ${settings.partyA || '—'}`)
    lines.push(`Party B (tenant): ${settings.partyB || '—'}`)
    lines.push('')
    rooms.forEach(room => {
      lines.push(`Room: ${room.name || 'Unnamed room'}`)
      room.fixtures.forEach(f => {
        lines.push(`  [${statusToText[f.status] || 'OK'}] ${f.name || 'Unnamed item'}`)
      })
      if (room.notes.trim()) {
        lines.push(`  Notes: ${room.notes.trim()}`)
      }
      lines.push('')
    })
    lines.push('Signatures:')
    lines.push('Party A: ______________________  Date: ____________')
    lines.push('Party B: ______________________  Date: ____________')
    return lines.join('\n')
  }, [rooms, settings, signDate])

  const downloadPng = useCallback(() => {
    const text = buildText()
    if (!text.trim()) {
      toast.error('Nothing to download yet — add a room or two.')
      return
    }
    const canvas = document.createElement('canvas')
    canvas.width = 1240
    canvas.height = 1754
    const ctx = canvas.getContext('2d')
    if (!ctx) { toast.error('Canvas not supported in this browser.'); return }
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.fillStyle = '#111827'
    ctx.font = 'bold 32px sans-serif'
    ctx.fillText('PROPERTY HANDOVER CONDITION CHECKLIST', 60, 80)
    ctx.font = '20px sans-serif'
    let y = 130
    const lines = text.split('\n').slice(1)
    lines.forEach(line => {
      ctx.fillText(line, 60, y)
      y += 34
    })
    canvas.toBlob(b => {
      if (!b) { toast.error('Could not generate image.'); return }
      downloadBlob(b, 'property-handover-checklist.png')
      toast.success('Checklist downloaded as PNG.')
    }, 'image/png')
  }, [buildText])

  const handleCopy = useCallback(() => {
    const text = buildText()
    if (!text.trim()) {
      toast.error('Nothing to copy yet — add a room or two.')
      return
    }
    copyWithFeedback(text)
  }, [buildText])

  const handleClear = useCallback(() => {
    setRooms([newRoom()])
    set({ propertyName: '', partyA: '', partyB: '' })
    setSignDate(new Date().toISOString().slice(0, 10))
    toast.success('Checklist reset.')
  }, [set])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All checklist data stays in this tab. Nothing is sent anywhere." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="property-name">Property name</Label>
          <Input
            id="property-name"
            value={settings.propertyName}
            onChange={e => set({ propertyName: e.target.value })}
            placeholder="e.g. 123 Maple St, Apt 4B"
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="sign-date">Inspection date</Label>
          <Input
            id="sign-date"
            type="date"
            value={signDate}
            onChange={e => setSignDate(e.target.value)}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="party-a">Party A (landlord/agent)</Label>
          <Input
            id="party-a"
            value={settings.partyA}
            onChange={e => set({ partyA: e.target.value })}
            placeholder="Name"
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="party-b">Party B (tenant)</Label>
          <Input
            id="party-b"
            value={settings.partyB}
            onChange={e => set({ partyB: e.target.value })}
            placeholder="Name"
            className="min-h-11"
          />
        </div>
      </div>

      {rooms.map(room => (
        <div key={room.id} className="rounded-lg border p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <Input
              value={room.name}
              onChange={e => updateRoom(room.id, { name: e.target.value })}
              placeholder="Room name (e.g. Kitchen)"
              aria-label={`Room name for ${room.name || 'unnamed room'}`}
              className="min-h-11 flex-1"
            />
            <Button variant="ghost" size="icon" onClick={() => removeRoom(room.id)} aria-label="Remove room" className="min-h-11 min-w-11 shrink-0">
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>

          <div className="space-y-2">
            {room.fixtures.map(fixture => (
              <div key={fixture.id} className="flex items-center gap-2">
                <Input
                  value={fixture.name}
                  onChange={e => updateFixture(room.id, fixture.id, { name: e.target.value })}
                  placeholder="Fixture item"
                  aria-label={`Fixture name in ${room.name || 'room'}`}
                  className="min-h-11 flex-1"
                />
                <Select
                  value={fixture.status}
                  onValueChange={(v: string) => updateFixture(room.id, fixture.id, { status: v as Fixture['status'] })}
                >
                  <SelectTrigger className="min-h-11 w-28 shrink-0" aria-label={`Status for ${fixture.name || 'fixture'}`}>
                    <SelectValue placeholder="Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="OK">OK</SelectItem>
                    <SelectItem value="Fair">Fair</SelectItem>
                    <SelectItem value="Poor">Poor</SelectItem>
                  </SelectContent>
                </Select>
                <Button variant="ghost" size="icon" onClick={() => removeFixture(room.id, fixture.id)} aria-label="Remove fixture" className="min-h-11 min-w-11 shrink-0">
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </div>

          <Button variant="outline" size="sm" onClick={() => addFixture(room.id)} className="min-h-11">
            <Plus className="mr-2 h-4 w-4" /> Add item
          </Button>

          <Textarea
            value={room.notes}
            onChange={e => updateRoom(room.id, { notes: e.target.value })}
            placeholder="Notes for this room (optional)"
            aria-label={`Notes for ${room.name || 'room'}`}
            className="min-h-20"
          />
        </div>
      ))}

      <Button variant="outline" onClick={addRoom} className="min-h-11 w-full sm:w-auto">
        <Plus className="mr-2 h-4 w-4" /> Add room
      </Button>

      <div className="flex flex-wrap gap-2 pt-2">
        <Button onClick={downloadPng} className="min-h-11">
          <Download className="mr-2 h-4 w-4" /> Download PNG
        </Button>
        <Button variant="outline" onClick={handleCopy} className="min-h-11">
          <Copy className="mr-2 h-4 w-4" /> Copy text
        </Button>
        <TwoStepClear
          question="Are you sure you want to clear all data?"
          onErase={handleClear}
          trigger={<Button variant="outline" className="min-h-11">Clear all</Button>}
        />
      </div>
    </div>
  )
}