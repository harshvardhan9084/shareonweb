'use client'

// Room Lottery Scheduler — runs a stable matching auction to assign rooms of
// unequal size/rent based on roommate preferences. Everything stays on-device.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { copyWithFeedback, PrivacyStrip, DownloadAllButton } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { Trash2, Plus } from 'lucide-react'

const DEFAULTS = {}

interface Room { name: string; rent: number }
interface Person { name: string; prefs: string[] }
interface Assignment { person: string; room: string; rent: number }

function stableMatch(rooms: Room[], people: Person[]): Assignment[] {
  const roomNames = rooms.map(r => r.name)
  const prefMap = new Map<string, string[]>()
  people.forEach(p => {
    prefMap.set(p.name, p.prefs.filter(pr => roomNames.includes(pr)))
  })
  const freePeople = people.map(p => p.name)
  const currentRoom = new Map<string, string>()
  const nextPref = new Map<string, number>()
  const roomOccupant = new Map<string, string>()

  while (freePeople.length > 0) {
    const person = freePeople.shift()!
    const prefs = prefMap.get(person) || []
    const idx = nextPref.get(person) || 0
    if (idx >= prefs.length) continue
    const room = prefs[idx]
    nextPref.set(person, idx + 1)
    const current = roomOccupant.get(room)
    if (!current) {
      roomOccupant.set(room, person)
      currentRoom.set(person, room)
    } else {
      const currentPrefs = prefMap.get(current) || []
      const currentRank = currentPrefs.indexOf(room)
      const newRank = prefs.indexOf(room)
      if (newRank < currentRank || (newRank === currentRank && people.find(p => p.name === person)!.prefs.indexOf(room) < people.find(p => p.name === current)!.prefs.indexOf(room))) {
        roomOccupant.set(room, person)
        currentRoom.set(person, room)
        freePeople.push(current)
        currentRoom.delete(current)
      } else {
        freePeople.push(person)
      }
    }
  }

  const rents = new Map<string, number>()
  const totalRent = rooms.reduce((s, r) => s + r.rent, 0)
  const n = people.length
  rooms.forEach(r => {
    const occ = roomOccupant.get(r.name)
    if (occ) {
      const prefIdx = (prefMap.get(occ) || []).indexOf(r.name)
      const base = r.rent
      const bonus = prefIdx >= 0 ? Math.max(0, 50 - prefIdx * 25) : 0
      rents.set(occ, base + bonus)
    }
  })
  people.forEach(p => {
    if (!rents.has(p.name)) {
      const room = currentRoom.get(p.name)
      if (room) {
        const r = rooms.find(r => r.name === room)!
        rents.set(p.name, r.rent)
      }
    }
  })

  return people.map(p => ({
    person: p.name,
    room: currentRoom.get(p.name) || 'Unassigned',
    rent: rents.get(p.name) || 0,
  }))
}

export function RoomShuffleSchedulerTool() {
  const [settings, set] = useToolSettings('room-shuffle-scheduler', DEFAULTS)
  const [rooms, setRooms] = useState<Room[]>([{ name: 'Master', rent: 1200 }, { name: 'Bedroom 2', rent: 900 }, { name: 'Bedroom 3', rent: 700 }])
  const [people, setPeople] = useState<Person[]>([{ name: 'Alex', prefs: ['Master', 'Bedroom 2', 'Bedroom 3'] }, { name: 'Sam', prefs: ['Bedroom 2', 'Master', 'Bedroom 3'] }, { name: 'Jordan', prefs: ['Bedroom 3', 'Bedroom 2', 'Master'] }])
  const [assignments, setAssignments] = useState<Assignment[]>([])

  const updateRoom = (i: number, patch: Partial<Room>) => {
    setRooms(rs => rs.map((r, j) => j === i ? { ...r, ...patch } : r))
  }

  const updatePerson = (i: number, patch: Partial<Person>) => {
    setPeople(ps => ps.map((p, j) => j === i ? { ...p, ...patch } : p))
  }

  const updatePref = (i: number, slot: number, val: string) => {
    setPeople(ps => ps.map((p, j) => {
      if (j !== i) return p
      const prefs = [...p.prefs]
      prefs[slot] = val
      return { ...p, prefs }
    }))
  }

  const run = useCallback(() => {
    if (rooms.length < 2 || people.length < 2) {
      toast.error('Add at least 2 rooms and 2 roommates.')
      return
    }
    if (rooms.some(r => !r.name.trim() || r.rent <= 0)) {
      toast.error('Every room needs a name and a positive rent.')
      return
    }
    if (people.some(p => !p.name.trim() || p.prefs.filter(x => x.trim()).length === 0)) {
      toast.error('Every roommate needs a name and at least one preference.')
      return
    }
    const result = stableMatch(rooms, people)
    setAssignments(result)
    toast.success('Auction complete — rooms assigned!')
  }, [rooms, people])

  const csvBlob = useMemo(() => {
    if (assignments.length === 0) return null
    const header = 'Person,Room,Rent\n'
    const rows = assignments.map(a => `${a.person.replace(/,/g, ' ').replace(/\n/g, ' ')},${a.room.replace(/,/g, ' ').replace(/\n/g, ' ')},${a.rent}`).join('\n')
    return new Blob([header + rows], { type: 'text/csv' })
  }, [assignments])

  const copyText = assignments.length > 0 ? assignments.map(a => `${a.person},${a.room},$${a.rent}`).join('\n') : ''

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your rooms, rents, and preferences never leave this device." />

      <div className="grid gap-6 md:grid-cols-2">
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-medium">Rooms</h3>
            <Button variant="outline" size="icon" className="min-h-11 min-w-11" onClick={() => setRooms(rs => [...rs, { name: '', rent: 0 }])} aria-label="Add room">
              <Plus className="h-4 w-4" />
            </Button>
          </div>
          {rooms.map((r, i) => (
            <div key={i} className="flex items-center gap-2">
              <Input value={r.name} onChange={e => updateRoom(i, { name: e.target.value })} placeholder="Room name" aria-label={`Room ${i + 1} name`} className="min-h-11 flex-1" />
              <Input type="number" value={r.rent || ''} onChange={e => updateRoom(i, { rent: Number(e.target.value) })} placeholder="Rent" aria-label={`Room ${i + 1} rent`} className="min-h-11 w-24" />
              <Button variant="ghost" size="icon" className="min-h-11 min-w-11" onClick={() => setRooms(rs => rs.filter((_, j) => j !== i))} aria-label={`Remove room ${r.name}`}>
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          ))}
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-medium">Roommates</h3>
            <Button variant="outline" size="icon" className="min-h-11 min-w-11" onClick={() => setPeople(ps => [...ps, { name: '', prefs: ['', '', ''] }])} aria-label="Add roommate">
              <Plus className="h-4 w-4" />
            </Button>
          </div>
          {people.map((p, i) => (
            <div key={i} className="space-y-1 rounded-md border p-2">
              <div className="flex items-center gap-2">
                <Input value={p.name} onChange={e => updatePerson(i, { name: e.target.value })} placeholder="Name" aria-label={`Roommate ${i + 1} name`} className="min-h-11 flex-1" />
                <Button variant="ghost" size="icon" className="min-h-11 min-w-11" onClick={() => setPeople(ps => ps.filter((_, j) => j !== i))} aria-label={`Remove ${p.name}`}>
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
              <div className="flex items-center gap-1">
                {[0, 1, 2].map(slot => (
                  <Input key={slot} value={p.prefs[slot] || ''} onChange={e => updatePref(i, slot, e.target.value)} placeholder={`#${slot + 1}`} aria-label={`${p.name} preference ${slot + 1}`} className="min-h-11 flex-1" />
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      <Button onClick={run} className="min-h-11 w-full sm:w-auto">Run Auction</Button>

      {assignments.length > 0 && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-medium">Assignments</h3>
            <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(copyText)}>Copy</Button>
            {csvBlob && <DownloadAllButton files={[{ name: 'room-assignments.csv', blob: csvBlob }]} archiveName="room-assignments.csv" />}
          </div>
          <div className="overflow-x-auto rounded-md border">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted">
                  <th className="px-3 py-2 text-left font-medium">Person</th>
                  <th className="px-3 py-2 text-left font-medium">Room</th>
                  <th className="px-3 py-2 text-left font-medium">New Rent</th>
                </tr>
              </thead>
              <tbody>
                {assignments.map((a, i) => (
                  <tr key={i} className="border-b last:border-0">
                    <td className="px-3 py-2">{a.person}</td>
                    <td className="px-3 py-2">{a.room}</td>
                    <td className="px-3 py-2">${a.rent}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
