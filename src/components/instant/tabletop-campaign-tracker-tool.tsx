'use client'

// Campaign Session Tracker — log session dates, attendance, and notes for a
// tabletop RPG campaign. Everything stays on this device; no data is sent anywhere.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Checkbox } from '@/components/ui/checkbox'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { ChevronDown, ChevronRight, Download, Plus, Trash2 } from 'lucide-react'
import { copyWithFeedback, downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  players: ['Player 1', 'Player 2', 'Player 3'],
  sessions: [] as Array<{
    id: string
    date: string
    duration: number
    notes: string
    attended: boolean[]
  }>,
}

interface Session {
  id: string
  date: string
  duration: number
  notes: string
  attended: boolean[]
}

export function TabletopCampaignTrackerTool() {
  const [settings, set] = useToolSettings('tabletop-campaign-tracker', DEFAULTS)
  const [expanded, setExpanded] = useState<string | null>(null)
  const [newDate, setNewDate] = useState(() => new Date().toISOString().slice(0, 10))
  const [newDuration, setNewDuration] = useState('3')
  const [newNotes, setNewNotes] = useState('')
  const [newAttendance, setNewAttendance] = useState<boolean[]>(
    Array(settings.players.length).fill(true),
  )

  const totalPlaytime = useMemo(() => {
    return settings.sessions.reduce((sum, s) => sum + (Number(s.duration) || 0), 0)
  }, [settings.sessions])

  const addSession = useCallback(() => {
    if (!newDate) {
      toast.error('Pick a date for the session.')
      return
    }
    const duration = Number(newDuration)
    if (!duration || duration <= 0) {
      toast.error('Enter a duration greater than zero.')
      return
    }
    const session: Session = {
      id: crypto.randomUUID(),
      date: newDate,
      duration,
      notes: newNotes.trim(),
      attended: newAttendance,
    }
    set({ sessions: [...settings.sessions, session] })
    setNewNotes('')
    setNewAttendance(Array(settings.players.length).fill(true))
    toast.success('Session added.')
  }, [newDate, newDuration, newNotes, newAttendance, settings.sessions, settings.players.length, set])

  const updateSession = useCallback(
    (id: string, patch: Partial<Session>) => {
      set({
        sessions: settings.sessions.map((s) => (s.id === id ? { ...s, ...patch } : s)),
      })
    },
    [settings.sessions, set],
  )

  const deleteSession = useCallback(
    (id: string) => {
      set({ sessions: settings.sessions.filter((s) => s.id !== id) })
      toast.success('Session deleted.')
    },
    [settings.sessions, set],
  )

  const toggleAttendance = useCallback(
    (sessionId: string, playerIndex: number) => {
      const session = settings.sessions.find((s) => s.id === sessionId)
      if (!session) return
      const attended = [...session.attended]
      attended[playerIndex] = !attended[playerIndex]
      updateSession(sessionId, { attended })
    },
    [settings.sessions, updateSession],
  )

  const exportJson = useCallback(() => {
    if (settings.sessions.length === 0) {
      toast.error('Add a session before exporting.')
      return
    }
    const payload = {
      exportedAt: new Date().toISOString(),
      players: settings.players,
      totalPlaytimeHours: totalPlaytime,
      sessions: settings.sessions.map((s, i) => ({
        sessionNumber: i + 1,
        date: s.date,
        durationHours: s.duration,
        notes: s.notes,
        attended: s.attended.filter((a, idx) => a && settings.players[idx]).length,
      })),
    }
    downloadBlob(
      new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }),
      'campaign-sessions.json',
    )
  }, [settings.sessions, settings.players, totalPlaytime])

  const printSummary = useCallback(() => {
    if (settings.sessions.length === 0) {
      toast.error('Add a session before printing.')
      return
    }
    const lines = [
      'Campaign Session Summary',
      '======================',
      `Total sessions: ${settings.sessions.length}`,
      `Total playtime: ${totalPlaytime} hours`,
      '',
      '---',
      '',
    ]
    settings.sessions.forEach((s, i) => {
      lines.push(`Session ${i + 1} — ${s.date} (${s.duration} hrs)`)
      const present = s.attended
        .map((a, idx) => (a ? settings.players[idx] : null))
        .filter(Boolean)
      lines.push(`Players: ${present.join(', ') || 'none'}`)
      if (s.notes) lines.push(`Notes: ${s.notes}`)
      lines.push('')
    })
    copyWithFeedback(lines.join('\n'))
  }, [settings.sessions, settings.players, totalPlaytime])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your campaign log never leaves this device — everything is stored in your browser." />

      <Card>
        <CardContent className="space-y-3 pt-4">
          <div className="flex items-center gap-2">
            <Label htmlFor="session-date" className="w-24 shrink-0">Date</Label>
            <Input
              id="session-date"
              type="date"
              value={newDate}
              onChange={(e) => setNewDate(e.target.value)}
              className="min-h-11 flex-1"
            />
          </div>
          <div className="flex items-center gap-2">
            <Label htmlFor="session-duration" className="w-24 shrink-0">Hours</Label>
            <Input
              id="session-duration"
              type="number"
              min="0.5"
              step="0.5"
              value={newDuration}
              onChange={(e) => setNewDuration(e.target.value)}
              className="min-h-11 flex-1"
            />
          </div>
          <div className="space-y-2">
            <Label>Players</Label>
            <div className="flex flex-wrap gap-2">
              {settings.players.map((player, i) => (
                <label key={player} className="flex items-center gap-2 rounded-md border border-border px-3 py-2">
                  <Checkbox
                    checked={newAttendance[i]}
                    onCheckedChange={(checked) => {
                      const next = [...newAttendance]
                      next[i] = checked === true
                      setNewAttendance(next)
                    }}
                  />
                  <span className="text-sm">{player}</span>
                </label>
              ))}
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="session-notes">Notes</Label>
            <Textarea
              id="session-notes"
              value={newNotes}
              onChange={(e) => setNewNotes(e.target.value)}
              placeholder="Key events, loot, cliffhangers…"
              className="min-h-11"
            />
          </div>
          <Button onClick={addSession} className="min-h-11 w-full sm:w-auto">
            <Plus className="mr-2 h-4 w-4" /> Add Session
          </Button>
        </CardContent>
      </Card>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Badge variant="secondary" className="text-sm">{settings.sessions.length} sessions</Badge>
          <Badge variant="secondary" className="text-sm">{totalPlaytime} hrs total</Badge>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" className="min-h-11" onClick={exportJson}>
            <Download className="mr-2 h-4 w-4" /> JSON
          </Button>
          <Button variant="outline" size="sm" className="min-h-11" onClick={printSummary}>
            Print Summary
          </Button>
        </div>
      </div>

      <Separator />

      <div className="space-y-2">
        <h2 className="text-lg font-semibold">Timeline</h2>
        {settings.sessions.length === 0 ? (
          <p className="text-sm text-muted-foreground">No sessions yet. Add your first one above.</p>
        ) : (
          <div className="space-y-2">
            {[...settings.sessions].reverse().map((session, reverseIndex) => {
              const sessionNumber = settings.sessions.length - reverseIndex
              const isOpen = expanded === session.id
              return (
                <Card key={session.id}>
                  <CardContent className="pt-4">
                    <button
                      type="button"
                      className="flex w-full items-center justify-between gap-2 text-left"
                      onClick={() => setExpanded(isOpen ? null : session.id)}
                    >
                      <div className="flex items-center gap-2">
                        {isOpen ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                        <span className="font-medium">Session {sessionNumber}</span>
                        <span className="text-sm text-muted-foreground">{session.date}</span>
                        <Badge variant="outline" className="text-xs">{session.duration} hrs</Badge>
                      </div>
                      <span className="text-sm text-muted-foreground">
                        {session.attended.filter(Boolean).length}/{settings.players.length} players
                      </span>
                    </button>
                    {isOpen && (
                      <div className="mt-3 space-y-3">
                        <div className="flex flex-wrap gap-2">
                          {settings.players.map((player, i) => (
                            <label key={player} className="flex items-center gap-1.5 rounded-md border border-border px-2 py-1.5 text-sm">
                              <Checkbox
                                checked={session.attended[i]}
                                onCheckedChange={() => toggleAttendance(session.id, i)}
                              />
                              {player}
                            </label>
                          ))}
                        </div>
                        <div className="flex items-center gap-2">
                          <Label htmlFor={`duration-${session.id}`} className="sr-only">Duration (hours)</Label>
                          <Input
                            id={`duration-${session.id}`}
                            type="number"
                            min="0.5"
                            step="0.5"
                            value={session.duration}
                            onChange={(e) => updateSession(session.id, { duration: Number(e.target.value) })}
                            className="min-h-11 w-24"
                          />
                          <span className="text-sm text-muted-foreground">hours</span>
                        </div>
                        <div className="space-y-1">
                          <Label htmlFor={`notes-${session.id}`}>Notes</Label>
                          <Textarea
                            id={`notes-${session.id}`}
                            value={session.notes}
                            onChange={(e) => updateSession(session.id, { notes: e.target.value })}
                            className="min-h-11"
                          />
                        </div>
                        <Button
                          variant="destructive"
                          size="sm"
                          className="min-h-11"
                          onClick={() => deleteSession(session.id)}
                        >
                          <Trash2 className="mr-2 h-4 w-4" /> Delete
                        </Button>
                      </div>
                    )}
                  </CardContent>
                </Card>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
