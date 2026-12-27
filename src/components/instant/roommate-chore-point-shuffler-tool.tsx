'use client'

// Chore Point Shuffler — balances weekly chore points across roommates
// with a fair 4-week rotation. Runs fully client-side.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob, safeFilename } from '@/lib/download'

const DEFAULTS = { numberOfWeeks: 4 }

type Chore = { name: string; points: number; frequency: number }
type Roommate = { name: string; unavailable: boolean }

interface WeekEntry {
  week: number
  assignments: { chore: string; roommate: string }[]
  totals: Record<string, number>
}

function shuffleArray<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    const temp = a[i]
    a[i] = a[j]
    a[j] = temp
  }
  return a
}

function buildRotation(roommates: Roommate[], chores: Chore[], weeks: number): WeekEntry[] {
  const entries: WeekEntry[] = []
  for (let w = 1; w <= weeks; w++) {
    const available = roommates.filter((r) => !r.unavailable)
    if (available.length === 0) {
      entries.push({ week: w, assignments: [], totals: {} })
      continue
    }
    const assignments: { chore: string; roommate: string }[] = []
    const totals: Record<string, number> = {}
    available.forEach((r) => (totals[r.name] = 0))
    const choresPool: { chore: Chore; slot: number }[] = []
    chores.forEach((c) => {
      for (let i = 0; i < c.frequency; i++) {
        choresPool.push({ chore: c, slot: i })
      }
    })
    const shuffledChores = shuffleArray(choresPool)
    for (const item of shuffledChores) {
      const candidates = available
        .filter((r) => totals[r.name] < 5)
        .sort((a, b) => totals[a.name] - totals[b.name])
      if (candidates.length === 0) break
      const lowest = totals[candidates[0].name]
      const pool = candidates.filter((r) => totals[r.name] <= lowest + 1)
      const pick = pool[Math.floor(Math.random() * pool.length)]
      assignments.push({ chore: item.chore.name, roommate: pick.name })
      totals[pick.name] += item.chore.points
    }
    entries.push({ week: w, assignments, totals })
  }
  return entries
}

function rotationToMarkdown(entries: WeekEntry[], chores: Chore[]): string {
  const header = ['Week', ...chores.map((c) => c.name)].join(' | ')
  const sep = ['---', ...chores.map(() => '---')].join(' | ')
  const rows = entries.map((e) => {
    const cells = [`Week ${e.week}`]
    chores.forEach((c) => {
      const found = e.assignments.find((a) => a.chore === c.name)
      cells.push(found ? found.roommate : '—')
    })
    return cells.join(' | ')
  })
  return [header, sep, ...rows].join('\n')
}

function rotationToCSV(entries: WeekEntry[], chores: Chore[]): string {
  const lines = ['Week,Chore,Roommate,Points']
  entries.forEach((e) => {
    e.assignments.forEach((a) => {
      const chore = chores.find((c) => c.name === a.chore)
      lines.push(`${e.week},${a.chore},${a.roommate},${chore ? chore.points : ''}`)
    })
  })
  return lines.join('\n')
}

export function RoommateChorePointShufflerTool() {
  const [roommates, setRoommates] = useState<Roommate[]>([
    { name: 'Alex', unavailable: false },
    { name: 'Sam', unavailable: false },
    { name: 'Jordan', unavailable: false },
  ])
  const [choreList, setChoreList] = useState<Chore[]>([
    { name: 'Dishes', points: 2, frequency: 7 },
    { name: 'Vacuum', points: 3, frequency: 2 },
    { name: 'Bathroom', points: 4, frequency: 1 },
    { name: 'Trash', points: 1, frequency: 3 },
  ])
  const [rotation, setRotation] = useState<WeekEntry[] | null>(null)
  const [settings, set] = useToolSettings('roommate-chore-point-shuffler', DEFAULTS)

  const addRoommate = useCallback(() => {
    setRoommates((prev) => [...prev, { name: '', unavailable: false }])
  }, [])

  const updateRoommate = useCallback((index: number, name: string) => {
    setRoommates((prev) => prev.map((r, i) => (i === index ? { ...r, name } : r)))
  }, [])

  const toggleUnavailable = useCallback((index: number) => {
    setRoommates((prev) => prev.map((r, i) => (i === index ? { ...r, unavailable: !r.unavailable } : r)))
  }, [])

  const removeRoommate = useCallback((index: number) => {
    setRoommates((prev) => prev.filter((_, i) => i !== index))
  }, [])

  const addChore = useCallback(() => {
    setChoreList((prev) => [...prev, { name: '', points: 3, frequency: 1 }])
  }, [])

  const updateChore = useCallback((index: number, field: keyof Chore, value: string | number) => {
    setChoreList((prev) => prev.map((c, i) => (i === index ? { ...c, [field]: value } : c)))
  }, [])

  const removeChore = useCallback((index: number) => {
    setChoreList((prev) => prev.filter((_, i) => i !== index))
  }, [])

  const runShuffle = useCallback(() => {
    const validRoommates = roommates.map((r) => r.name.trim()).filter(Boolean)
    const validChores = choreList.filter((c) => c.name.trim() && c.points >= 1 && c.points <= 5 && c.frequency >= 1)
    if (validRoommates.length < 2) {
      toast.error('Add at least two roommate names.')
      return
    }
    if (validChores.length === 0) {
      toast.error('Add at least one chore with a name, points 1-5, and frequency 1+.')
      return
    }
    const cleanedRoommates = roommates.filter((r) => r.name.trim()).map((r) => ({ name: r.name.trim(), unavailable: r.unavailable }))
    const cleanedChores = validChores.map((c) => ({ name: c.name.trim(), points: c.points, frequency: c.frequency }))
    const result = buildRotation(cleanedRoommates, cleanedChores, settings.numberOfWeeks)
    setRotation(result)
    toast.success('Rotation generated!')
  }, [roommates, choreList, settings.numberOfWeeks])

  const handleCopy = useCallback(() => {
    if (!rotation) return
    const md = rotationToMarkdown(rotation, choreList)
    copyWithFeedback(md)
  }, [rotation, choreList])

  const handleDownload = useCallback(() => {
    if (!rotation) return
    const csv = rotationToCSV(rotation, choreList)
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
    downloadBlob(blob, safeFilename('chore-rotation.csv'))
  }, [rotation, choreList])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything runs in this tab. No data leaves your device." />

      <div className="space-y-2">
        <Label>Roommates</Label>
        {roommates.map((r, i) => (
          <div key={i} className="flex items-center gap-2">
            <Input
              value={r.name}
              onChange={(e) => updateRoommate(i, e.target.value)}
              placeholder={`Roommate ${i + 1}`}
              className="min-h-11 flex-1"
              aria-label={`Roommate ${i + 1}`}
            />
            <Button
              type="button"
              variant={r.unavailable ? 'default' : 'outline'}
              className="min-h-11"
              onClick={() => toggleUnavailable(i)}
            >
              {r.unavailable ? 'Away' : 'Available'}
            </Button>
            <Button type="button" variant="ghost" className="min-h-11" onClick={() => removeRoommate(i)}>
              ✕
            </Button>
          </div>
        ))}
        <Button type="button" variant="outline" className="min-h-11" onClick={addRoommate}>
          + Add roommate
        </Button>
      </div>

      <div className="space-y-2">
        <Label>Chores</Label>
        {choreList.map((c, i) => (
          <div key={i} className="flex flex-wrap items-center gap-2">
            <Input
              value={c.name}
              onChange={(e) => updateChore(i, 'name', e.target.value)}
              placeholder="Chore name"
              className="min-h-11 w-32 flex-1"
              aria-label={`Chore ${i + 1} name`}
            />
            <Select
              value={String(c.points)}
              onValueChange={(v) => updateChore(i, 'points', Number(v))}
            >
              <SelectTrigger className="min-h-11 w-24" id={`points-${i}`}>
                <span>{c.points} pts</span>
              </SelectTrigger>
              <SelectContent>
                {[1, 2, 3, 4, 5].map((p) => (
                  <SelectItem key={p} value={String(p)}>
                    {p} pts
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Input
              type="number"
              min={1}
              max={7}
              value={c.frequency}
              onChange={(e) => updateChore(i, 'frequency', Number(e.target.value))}
              className="min-h-11 w-20"
              aria-label={`Chore ${i + 1} frequency per week`}
            />
            <span className="text-sm text-muted-foreground">/week</span>
            <Button type="button" variant="ghost" className="min-h-11" onClick={() => removeChore(i)}>
              ✕
            </Button>
          </div>
        ))}
        <Button type="button" variant="outline" className="min-h-11" onClick={addChore}>
          + Add chore
        </Button>
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <div className="space-y-2">
          <Label htmlFor="weeks">Weeks</Label>
          <Select
            value={String(settings.numberOfWeeks)}
            onValueChange={(v) => set({ numberOfWeeks: Number(v) })}
          >
            <SelectTrigger id="weeks" className="min-h-11 w-28">
              <span>{settings.numberOfWeeks} weeks</span>
            </SelectTrigger>
            <SelectContent>
              {[2, 4, 8].map((w) => (
                <SelectItem key={w} value={String(w)}>
                  {w} weeks
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <Button onClick={runShuffle} className="min-h-11 mt-6">
          Shuffle
        </Button>
      </div>

      {rotation && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" className="min-h-11" onClick={handleCopy}>
              Copy markdown
            </Button>
            <Button variant="outline" className="min-h-11" onClick={handleDownload}>
              Download CSV
            </Button>
          </div>
          <div className="overflow-x-auto rounded-md border">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="p-2 text-left">Week</th>
                  {choreList.map((c) => (
                    <th key={c.name} className="p-2 text-left">
                      {c.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rotation.map((entry) => (
                  <tr key={entry.week} className="border-b">
                    <td className="p-2 font-medium">Week {entry.week}</td>
                    {choreList.map((c) => {
                      const found = entry.assignments.find((a) => a.chore === c.name)
                      return <td key={c.name} className="p-2">{found ? found.roommate : '—'}</td>
                    })}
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
