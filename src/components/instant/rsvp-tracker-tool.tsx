'use client'

// RSVP Tracker — track invitations, responses, and headcount.
// All data lives in this tab via localStorage; nothing is sent anywhere.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { PrivacyStrip, copyWithFeedback } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { TwoStepClear } from '@/components/instant/two-step-clear'

const DEFAULTS = {}

interface Guest {
  id: number
  name: string
  status: 'attending' | 'declined' | 'pending'
  note: string
}

export function RsvpTrackerTool() {
  const [guests, setGuests] = useState<Guest[]>([])
  const [name, setName] = useState('')
  const [status, setStatus] = useState<'attending' | 'declined' | 'pending'>('pending')
  const [note, setNote] = useState('')
  const [settings] = useToolSettings('rsvp-tracker', DEFAULTS)

  const addGuest = useCallback(() => {
    const trimmed = name.trim()
    if (!trimmed) {
      toast.error('Enter a guest name first.')
      return
    }
    setGuests((prev) => [
      ...prev,
      { id: Date.now(), name: trimmed, status, note: note.trim() },
    ])
    setName('')
    setNote('')
    setStatus('pending')
  }, [name, status, note])

  const updateStatus = useCallback((id: number, newStatus: Guest['status']) => {
    setGuests((prev) => prev.map((g) => (g.id === id ? { ...g, status: newStatus } : g)))
  }, [])

  const removeGuest = useCallback((id: number) => {
    setGuests((prev) => prev.filter((g) => g.id !== id))
  }, [])

  const clearAll = useCallback(() => {
    setGuests([])
    toast.success('Guest list cleared.')
  }, [])

  const attending = guests.filter((g) => g.status === 'attending').length
  const declined = guests.filter((g) => g.status === 'declined').length
  const pending = guests.filter((g) => g.status === 'pending').length

  const buildSummary = useCallback(() => {
    const lines = [
      `RSVP Summary — ${guests.length} total`,
      `Attending: ${attending}`,
      `Declined: ${declined}`,
      `Pending: ${pending}`,
      '',
      ...guests.map((g) => `${g.name} — ${g.status}${g.note ? ` (${g.note})` : ''}`),
    ]
    return lines.join('\n')
  }, [guests, attending, declined, pending])

  const handleCopy = useCallback(async () => {
    if (guests.length === 0) {
      toast.error('Add at least one guest first.')
      return
    }
    const ok = await copyWithFeedback(buildSummary())
    if (!ok) toast.error('Copy failed — try again.')
  }, [guests, buildSummary])

  const handleDownload = useCallback(() => {
    if (guests.length === 0) {
      toast.error('Add at least one guest first.')
      return
    }
    const blob = new Blob([buildSummary()], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'rsvp-summary.txt'
    a.click()
    URL.revokeObjectURL(url)
  }, [guests, buildSummary])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your guest list stays in this tab and never leaves your device." />

      <div className="space-y-2">
        <Label htmlFor="guest-name">Guest name</Label>
        <Input
          id="guest-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. Alex"
          className="min-h-11"
          onKeyDown={(e) => {
            if (e.key === 'Enter') addGuest()
          }}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="guest-status">Response</Label>
        <Select value={status} onValueChange={(v) => setStatus(v as Guest['status'])}>
          <SelectTrigger id="guest-status" className="min-h-11 w-full">
            <span>{status === 'attending' ? 'Attending' : status === 'declined' ? 'Declined' : 'Pending'}</span>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="attending">Attending</SelectItem>
            <SelectItem value="declined">Declined</SelectItem>
            <SelectItem value="pending">Pending</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="guest-note">Note (optional)</Label>
        <Input
          id="guest-note"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="e.g. +1"
          className="min-h-11"
        />
      </div>

      <Button onClick={addGuest} className="min-h-11 w-full sm:w-auto">
        Add Guest
      </Button>

      {guests.length > 0 && (
        <div className="grid grid-cols-3 gap-2 rounded-lg border p-3 text-center">
          <div>
            <div className="text-2xl font-bold">{attending}</div>
            <div className="text-xs text-muted-foreground">Attending</div>
          </div>
          <div>
            <div className="text-2xl font-bold">{declined}</div>
            <div className="text-xs text-muted-foreground">Declined</div>
          </div>
          <div>
            <div className="text-2xl font-bold">{pending}</div>
            <div className="text-xs text-muted-foreground">Pending</div>
          </div>
        </div>
      )}

      {guests.length > 0 && (
        <ul className="space-y-2">
          {guests.map((g) => (
            <li key={g.id} className="flex flex-wrap items-center gap-2 rounded-md border p-3">
              <div className="min-w-0 flex-1">
                <div className="truncate font-medium">{g.name}</div>
                {g.note && <div className="truncate text-xs text-muted-foreground">{g.note}</div>}
              </div>
              <Select value={g.status} onValueChange={(v) => updateStatus(g.id, v as Guest['status'])}>
                <SelectTrigger className="min-h-11 h-9 w-32">
                  <span>{g.status === 'attending' ? 'Attending' : g.status === 'declined' ? 'Declined' : 'Pending'}</span>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="attending">Attending</SelectItem>
                  <SelectItem value="declined">Declined</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                </SelectContent>
              </Select>
              <Button
                variant="outline"
                size="sm"
                className="min-h-11"
                onClick={() => removeGuest(g.id)}
              >
                Remove
              </Button>
            </li>
          ))}
        </ul>
      )}

      {guests.length > 0 && (
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" className="min-h-11" onClick={handleCopy}>
            Copy Summary
          </Button>
          <Button variant="outline" className="min-h-11" onClick={handleDownload}>
            Download .txt
          </Button>
        </div>
      )}

      {guests.length > 0 && (
        <TwoStepClear
          question="Clear all guests?"
          onErase={clearAll}
          trigger={<Button variant="outline" className="min-h-11">Clear all guests</Button>}
        />
      )}
    </div>
  )
}