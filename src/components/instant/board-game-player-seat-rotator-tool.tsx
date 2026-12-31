'use client'

// Seat Rotator — generates fair seating rotations for board game groups.
// All logic runs in the browser via plain JavaScript, so player names
// never leave this device.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip, downloadBlob } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table'

const DEFAULTS = { seats: 4, sessions: 4 }

function buildSchedule(players: string[], seats: number, sessions: number): string[][] | null {
  if (players.length === 0 || seats < 2 || sessions < 1) return null
  const active = players.slice(0, seats)
  const spares = players.slice(seats)
  const schedule: string[][] = []
  const posCount = new Map<string, number[]>()
  for (const p of active) posCount.set(p, new Array(seats).fill(0))
  const usedPairs = new Set<string>()

  for (let s = 0; s < sessions; s++) {
    const row = new Array(seats).fill('')
    const shift = s % seats
    for (let i = 0; i < seats; i++) {
      const idx = (i + shift) % seats
      row[i] = active[idx]
    }

    // Try to swap adjacent seats to break repeated neighbor pairs
    for (let i = 0; i < seats - 1; i++) {
      const a = row[i]
      const b = row[i + 1]
      const key = [a, b].sort().join('|')
      if (usedPairs.has(key) && i + 2 < seats) {
        const c = row[i + 2]
        const key2 = [a, c].sort().join('|')
        if (!usedPairs.has(key2)) {
          row[i + 1] = c
          row[i + 2] = b
          usedPairs.add(key2)
          usedPairs.add([b, c].sort().join('|'))
          continue
        }
      }
      usedPairs.add(key)
    }

    // Track position counts
    row.forEach((p, i) => {
      const counts = posCount.get(p)
      if (counts) counts[i]++
    })

    // Add a spare if more players than seats
    if (spares.length > 0) {
      const spare = spares[s % spares.length]
      row.push(`(${spare} — in)`)
    }
    schedule.push(row)
  }
  return schedule
}

export function BoardGamePlayerSeatRotatorTool() {
  const [playersText, setPlayersText] = useState('')
  const [schedule, setSchedule] = useState<string[][] | null>(null)
  const [settings, set] = useToolSettings('board-game-player-seat-rotator', DEFAULTS)

  const run = useCallback(() => {
    const players = playersText.split(',').map(s => s.trim()).filter(Boolean)
    if (players.length < settings.seats) {
      toast.error(`Need at least ${settings.seats} players for ${settings.seats} seats.`)
      return
    }
    const sched = buildSchedule(players, settings.seats, settings.sessions)
    if (!sched) {
      toast.error('Check your inputs — seats must be at least 2 and sessions at least 1.')
      return
    }
    setSchedule(sched)
  }, [playersText, settings.seats, settings.sessions])

  const downloadCsv = useCallback(() => {
    if (!schedule) return
    const header = ['Session', ...Array.from({ length: schedule[0].length }, (_, i) => `Seat ${i + 1}`)].join(',')
    const rows = schedule.map((row, i) => [i + 1, ...row].join(','))
    const csv = [header, ...rows].join('\n')
    downloadBlob(new Blob([csv], { type: 'text/csv' }), 'seat-rotations.csv')
  }, [schedule])

  const copySchedule = useCallback(() => {
    if (!schedule) return
    const header = ['Session', ...Array.from({ length: schedule[0].length }, (_, i) => `Seat ${i + 1}`)].join('\t')
    const rows = schedule.map((row, i) => [i + 1, ...row].join('\t'))
    copyWithFeedback([header, ...rows].join('\n'))
  }, [schedule])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. No player data is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="players">Player names (comma-separated)</Label>
        <Input
          id="players"
          value={playersText}
          onChange={(e) => setPlayersText(e.target.value)}
          placeholder="Alice, Bob, Charlie, Dana"
          className="min-h-11"
        />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="seats">Seats</Label>
          <Select value={String(settings.seats)} onValueChange={(v) => set({ seats: parseInt(v) })}>
            <SelectTrigger id="seats" className="min-h-11"><SelectValue /></SelectTrigger>
            <SelectContent>
              {[2, 3, 4, 5, 6, 7, 8].map(n => (
                <SelectItem key={n} value={String(n)}>{n}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="sessions">Sessions</Label>
          <Select value={String(settings.sessions)} onValueChange={(v) => set({ sessions: parseInt(v) })}>
            <SelectTrigger id="sessions" className="min-h-11"><SelectValue /></SelectTrigger>
            <SelectContent>
              {[1, 2, 3, 4, 5, 6, 8, 10, 12].map(n => (
                <SelectItem key={n} value={String(n)}>{n}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      <Button onClick={run} className="min-h-11 w-full sm:w-auto">Generate Schedule</Button>
      {schedule && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" className="min-h-11" onClick={copySchedule}>Copy</Button>
            <Button variant="outline" size="sm" className="min-h-11" onClick={downloadCsv}>Download CSV</Button>
          </div>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Session</TableHead>
                  {Array.from({ length: schedule[0].length }, (_, i) => (
                    <TableHead key={i}>Seat {i + 1}</TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {schedule.map((row, i) => (
                  <TableRow key={i}>
                    <TableCell>{i + 1}</TableCell>
                    {row.map((cell, j) => (
                      <TableCell key={j}>{cell}</TableCell>
                    ))}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>
      )}
    </div>
  )
}
