'use client'

// Lease Inventory Check — parses lease text for inventory clauses and builds
// a room-by-room checklist of fixtures and appliances. All parsing happens in
// this tab with plain browser APIs; nothing leaves the device.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { PrivacyStrip, useFilePick, copyWithFeedback } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = { includeNotes: true }

const ROOM_KEYWORDS = ['bedroom','bathroom','kitchen','living room','dining room','hallway','hall','closet','closets','balcony','garage','basement','attic','study','office','laundry','utility','entry','foyer','porch','patio','toilet','washroom','powder room','den','sunroom','mudroom','cellar','loft','studio','bedroom 1','bedroom 2','bedroom 3','bedroom 4','bedroom 5','master bedroom']

const FIXTURE_KEYWORDS = ['fridge','refrigerator','stove','oven','microwave','dishwasher','washer','dryer','washing machine','dryer machine','toilet','sink','bathtub','tub','shower','faucet','cabinet','cabinets','countertop','countertops','window','windows','door','doors','lock','locks','light','lights','fixture','fixtures','ceiling fan','ceiling fans','heater','heating','a/c','ac unit','air conditioner','air conditioning','hvac','boiler','radiator','radiators','water heater','garbage disposal','disposal','vent','vents','exhaust fan','exhaust fans','smoke detector','smoke detectors','carbon monoxide detector','carbon monoxide detectors','fire alarm','fire alarms','intercom','doorbell','deadbolt','deadbolts','curtain','curtains','blinds','shelving','shelves','closet rod','closet rods','drawer','drawers','cupboard','cupboards','wardrobe','wardrobes','couch','sofa','sofas','table','tables','chair','chairs','bed','beds','desk','desks','dresser','dressers','nightstand','nightstands','mirror','mirrors','rug','rugs','lamp','lamps','tv','television','televisions','carpet','carpets','floor','floors','tile','tiles','paint','painted','wallpaper','walls','ceiling','ceilings','outlet','outlets','switch','switches','thermostat','thermostats','alarm','alarms','security system','security systems','camera','cameras','doorbell camera','smoke','carbon monoxide','fire extinguisher','fire extinguishers','hose','hoses','showerhead','showerheads','toilet seat','toilet seats','vanity','vanities','medicine cabinet','medicine cabinets']

function normalize(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim()
}

function extractRooms(text: string): string[] {
  const norm = normalize(text)
  const rooms: string[] = []
  for (const kw of ROOM_KEYWORDS) {
    const re = new RegExp(`\\b${kw}\\b`, 'g')
    let m: RegExpExecArray | null
    while ((m = re.exec(norm)) !== null) {
      const start = Math.max(0, m.index - 40)
      const end = Math.min(norm.length, m.index + kw.length + 40)
      const snippet = norm.slice(start, end)
      if (!rooms.includes(kw) && /inventory|fixture|appliance|furnish|condition|item|include|list|fitted|equip|provided|supplied/.test(snippet)) {
        rooms.push(kw)
      }
    }
  }
  return rooms
}

function extractFixtures(text: string, room: string): string[] {
  const norm = normalize(text)
  const roomIdx = norm.indexOf(room)
  if (roomIdx === -1) return []
  const start = Math.max(0, roomIdx - 60)
  const end = Math.min(norm.length, roomIdx + room.length + 600)
  const segment = norm.slice(start, end)
  const found = new Set<string>()
  for (const kw of FIXTURE_KEYWORDS) {
    if (new RegExp(`\\b${kw}\\b`).test(segment)) {
      found.add(kw)
    }
  }
  return Array.from(found)
}

export function LeaseInventoryCheckTool() {
  const [text, setText] = useState('')
  const [notes, setNotes] = useState<Record<string, Record<string, string>>>({})
  const [checked, setChecked] = useState<Record<string, Record<string, boolean>>>({})
  const [settings, set] = useToolSettings('lease-inventory-check', DEFAULTS)

  const { pick, input } = useFilePick('.txt', false, false, (files) => {
    const file = files[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      const content = String(reader.result ?? '')
      setText(content)
      toast.success('Lease text loaded from file.')
    }
    reader.readAsText(file)
  })

  const rooms = useMemo(() => {
    if (!text.trim()) return []
    const extracted = extractRooms(text)
    if (extracted.length === 0) {
      toast.error('No inventory clauses found. Try pasting more lease text.')
      return []
    }
    return extracted
  }, [text])

  const roomFixtures = useMemo(() => {
    const map: Record<string, string[]> = {}
    for (const room of rooms) {
      map[room] = extractFixtures(text, room)
    }
    return map
  }, [rooms, text])

  const toggleItem = useCallback((room: string, item: string) => {
    setChecked((prev) => {
      const roomPrev = prev[room] ?? {}
      return { ...prev, [room]: { ...roomPrev, [item]: !roomPrev[item] } }
    })
  }, [])

  const setNote = useCallback((room: string, item: string, value: string) => {
    setNotes((prev) => {
      const roomPrev = prev[room] ?? {}
      return { ...prev, [room]: { ...roomPrev, [item]: value } }
    })
  }, [])

  const buildPlainText = useCallback(() => {
    let out = 'Lease Inventory Checklist\n'
    for (const room of rooms) {
      out += `\n${room.toUpperCase()}\n`
      const items = roomFixtures[room] ?? []
      if (items.length === 0) {
        out += '  (no fixtures detected)\n'
      } else {
        for (const item of items) {
          const mark = checked[room]?.[item] ? '[x]' : '[ ]'
          out += `  ${mark} ${item}`
          if (settings.includeNotes && notes[room]?.[item]) {
            out += ` — ${notes[room][item]}`
          }
          out += '\n'
        }
      }
    }
    return out
  }, [rooms, roomFixtures, checked, notes, settings.includeNotes])

  const buildCsv = useCallback(() => {
    const rows = [['Room', 'Item', 'Checked', 'Note']]
    for (const room of rooms) {
      const items = roomFixtures[room] ?? []
      if (items.length === 0) {
        rows.push([room, '(no fixtures detected)', 'false', ''])
      } else {
        for (const item of items) {
          rows.push([room, item, String(Boolean(checked[room]?.[item])), notes[room]?.[item] ?? ''])
        }
      }
    }
    return rows.map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(',')).join('\n')
  }, [rooms, roomFixtures, checked, notes])

  const handleDownloadCsv = useCallback(() => {
    const csv = buildCsv()
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
    downloadBlob(blob, 'lease-inventory-check.csv')
  }, [buildCsv])

  const handleCopyText = useCallback(() => {
    copyWithFeedback(buildPlainText())
  }, [buildPlainText])

  const handleCopyCsv = useCallback(() => {
    copyWithFeedback(buildCsv())
  }, [buildCsv])

  const clearAll = useCallback(() => {
    setText('')
    setNotes({})
    setChecked({})
  }, [])

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="Your lease text is parsed in this tab and never leaves your device." />
      <div className="space-y-2">
        <Label htmlFor="lease-text">Lease text</Label>
        <Textarea
          id="lease-text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Paste your lease text here, or upload a .txt file…"
          className="min-h-40"
        />
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={pick} variant="outline" className="min-h-11">Upload .txt</Button>
        <Button onClick={clearAll} variant="ghost" className="min-h-11">Clear</Button>
      </div>
      {input}
      <div className="flex items-center gap-2">
        <Checkbox
          id="include-notes"
          checked={settings.includeNotes}
          onCheckedChange={(v) => set({ includeNotes: Boolean(v) })}
        />
        <Label htmlFor="include-notes">Include notes in copied text</Label>
      </div>
      {rooms.length > 0 && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <Button onClick={handleCopyText} className="min-h-11">Copy text</Button>
            <Button onClick={handleCopyCsv} variant="outline" className="min-h-11">Copy CSV</Button>
            <Button onClick={handleDownloadCsv} variant="outline" className="min-h-11">Download CSV</Button>
          </div>
          {rooms.map((room) => (
            <div key={room} className="rounded-lg border border-border p-4">
              <h3 className="mb-3 text-sm font-semibold capitalize">{room}</h3>
              <div className="space-y-2">
                {(roomFixtures[room] ?? []).length === 0 ? (
                  <p className="text-sm text-muted-foreground">No fixtures detected.</p>
                ) : (
                  (roomFixtures[room] ?? []).map((item) => (
                    <div key={item} className="flex flex-col gap-1">
                      <div className="flex items-center gap-2">
                        <Checkbox
                          id={`${room}-${item}`}
                          checked={Boolean(checked[room]?.[item])}
                          onCheckedChange={() => toggleItem(room, item)}
                        />
                        <Label htmlFor={`${room}-${item}`} className="text-sm capitalize">{item}</Label>
                      </div>
                      {settings.includeNotes && (
                        <Input
                          value={notes[room]?.[item] ?? ''}
                          onChange={(e) => setNote(room, item, e.target.value)}
                          placeholder="Condition note…"
                          className="ml-6 min-h-11"
                        />
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
