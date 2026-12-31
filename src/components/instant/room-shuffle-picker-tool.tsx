'use client'

// Room Shuffle Picker — randomly assigns roommates to rooms with a fairness bias
// (no repeat rooms) and preference weights. Fully client-side.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { DownloadAllButton, PrivacyStrip } from '@/components/instant/instant-kit'
import { copyWithFeedback } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { safeFilename } from '@/lib/download'

const DEFAULTS = { historyCount: 5 }

interface Person { name: string; note: string }
interface Room { name: string; note: string }
interface Assign { person: string; room: string }

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

export function RoomShufflePickerTool() {
  const [peopleText, setPeopleText] = useState('')
  const [roomsText, setRoomsText] = useState('')
  const [current, setCurrent] = useState<Assign[] | null>(null)
  const [conflict, setConflict] = useState<string | null>(null)
  const [history, setHistory] = useState<Assign[][]>([])
  const [settings, set] = useToolSettings('room-shuffle-picker', DEFAULTS)

  const parsePeople = useCallback((): Person[] => {
    return peopleText.split('\n').map(l => l.trim()).filter(Boolean).map(l => {
      const [name, ...rest] = l.split(',')
      return { name: name.trim(), note: rest.join(',').trim() }
    })
  }, [peopleText])

  const parseRooms = useCallback((): Room[] => {
    return roomsText.split('\n').map(l => l.trim()).filter(Boolean).map(l => {
      const [name, ...rest] = l.split(',')
      return { name: name.trim(), note: rest.join(',').trim() }
    })
  }, [roomsText])

  const run = useCallback(() => {
    const people = parsePeople()
    const rooms = parseRooms()

    if (people.length === 0) {
      toast.error('Add at least one roommate.')
      return
    }
    if (rooms.length === 0) {
      toast.error('Add at least one room.')
      return
    }
    if (people.length > rooms.length) {
      setConflict(`${people.length - rooms.length} roommate(s) have no room.`)
      setCurrent(null)
      return
    }
    setConflict(null)

    const prevRooms = new Set(history[history.length - 1]?.map(a => a.room) ?? [])
    const roomPool = shuffle(rooms)
    const peoplePool = shuffle(people)
    const result: Assign[] = []
    const usedRooms = new Set<string>()

    for (const person of peoplePool) {
      const quiet = person.note.toLowerCase().includes('quiet')
      const pet = person.note.toLowerCase().includes('pet') || person.note.toLowerCase().includes('allerg')
      const candidates = roomPool.filter(r => !usedRooms.has(r.name))
      const scored = candidates.map(r => {
        let score = Math.random()
        if (prevRooms.has(r.name)) score += 0.4
        if (quiet && r.note.toLowerCase().includes('quiet')) score -= 0.3
        if (pet && r.note.toLowerCase().includes('pet')) score -= 0.3
        if (!quiet && r.note.toLowerCase().includes('quiet')) score += 0.2
        return { r, score }
      })
      scored.sort((a, b) => a.score - b.score)
      const pick = scored[0].r
      usedRooms.add(pick.name)
      result.push({ person: person.name, room: pick.name })
    }

    // Coin flip for ties (stable sort fallback)
    if (result.length > 1 && Math.random() < 0.5) {
      const i = Math.floor(Math.random() * result.length)
      const j = (i + 1) % result.length
      ;[result[i], result[j]] = [result[j], result[i]]
    }

    setCurrent(result)
    setHistory(prev => [...prev, result].slice(-settings.historyCount))
  }, [parsePeople, parseRooms, history, settings.historyCount])

  const download = useCallback(() => {
    if (!current) return
    const text = current.map(a => `${a.person} → ${a.room}`).join('\n')
    const blob = new Blob([text], { type: 'text/plain' })
    const files = [{ name: safeFilename('room-assignment.txt'), blob }]
    // DownloadAllButton handles actual download; here we just trigger via anchor
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = files[0].name
    a.click()
    URL.revokeObjectURL(url)
    toast.success('Assignment downloaded.')
  }, [current])

  const copy = useCallback(() => {
    if (!current) return
    copyWithFeedback(current.map(a => `${a.person} → ${a.room}`).join('\n'))
  }, [current])

  const clear = useCallback(() => {
    setPeopleText('')
    setRoomsText('')
    setCurrent(null)
    setConflict(null)
    setHistory([])
  }, [])

  const people = useMemo(() => parsePeople(), [parsePeople])
  const rooms = useMemo(() => parseRooms(), [parseRooms])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All names, rooms, and preferences stay in this tab — nothing is uploaded." />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="people">Roommates (one per line, comma + optional note)</Label>
          <Textarea
            id="people"
            value={peopleText}
            onChange={e => setPeopleText(e.target.value)}
            placeholder={'Alice, prefers quiet\nBob, allergic to pets'}
            className="min-h-24"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="rooms">Rooms (one per line, comma + optional note)</Label>
          <Textarea
            id="rooms"
            value={roomsText}
            onChange={e => setRoomsText(e.target.value)}
            placeholder={'Room 1, quiet\nRoom 2, has pet'}
            className="min-h-24"
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={run} className="min-h-11">Shuffle Rooms</Button>
        <Button variant="outline" onClick={copy} disabled={!current} className="min-h-11">Copy</Button>
        <Button variant="outline" onClick={download} disabled={!current} className="min-h-11">Download</Button>
        <Button variant="ghost" onClick={clear} className="min-h-11">Clear</Button>
      </div>

      {conflict && (
        <Card className="border-destructive">
          <CardContent className="pt-4">
            <p className="text-sm text-destructive">⚠ {conflict} Add more rooms or remove someone.</p>
          </CardContent>
        </Card>
      )}

      {current && !conflict && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Current Assignment</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {current.map((a, i) => (
              <div key={i} className="flex items-center justify-between rounded-md border bg-background p-3">
                <span className="font-medium">{a.person}</span>
                <span className="text-muted-foreground">→</span>
                <span>{a.room}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {history.length > 0 && (
        <div className="space-y-2">
          <Separator />
          <h3 className="text-sm font-semibold">Past Shuffles</h3>
          {history.map((round, i) => (
            <div key={i} className="rounded-md border p-2 text-xs">
              {round.map((a, j) => (
                <span key={j} className="mr-3">{a.person} → {a.room}</span>
              ))}
            </div>
          ))}
        </div>
      )}

      <div className="space-y-2">
        <Label htmlFor="hist">History Slots</Label>
        <Select value={String(settings.historyCount)} onValueChange={v => set({ historyCount: Number(v) })}>
          <SelectTrigger id="hist" className="min-h-11 w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {[3, 5, 10].map(n => (
              <SelectItem key={n} value={String(n)}>{n}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  )
}
