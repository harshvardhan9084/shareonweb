'use client'

// RSVP Tracker — a fully client-side tool for tracking invitations, responses,
// and headcount. All data lives in component state in this tab; nothing is
// transmitted or stored on any server.

import { useCallback, useState } from 'react'
import { CalendarCheck, Copy, Download, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

interface Guest {
  id: number
  name: string
  status: 'confirmed' | 'declined' | 'pending'
}

const STATUS_LABEL: Record<Guest['status'], string> = {
  confirmed: 'Confirmed',
  declined: 'Declined',
  pending: 'Pending',
}

export function RsvpTrackerTool() {
  const [guests, setGuests] = useState<Guest[]>([])
  const [name, setName] = useState('')
  const [status, setStatus] = useState<Guest['status']>('pending')
  const [settings, setSettings] = useToolSettings('rsvp-tracker', {
    defaultStatus: 'pending' as Guest['status'],
  })

  const addGuest = useCallback(() => {
    const trimmed = name.trim()
    if (!trimmed) {
      toast.error('Enter a guest name first.')
      return
    }
    if (trimmed.length > 100) {
      toast.error('Guest name is too long (max 100 characters).')
      return
    }
    const guest: Guest = {
      id: Date.now() + Math.floor(Math.random() * 1000),
      name: trimmed,
      status,
    }
    setGuests((prev) => [...prev, guest])
    setName('')
    setStatus(settings.defaultStatus)
  }, [name, status, settings.defaultStatus])

  const removeGuest = useCallback((id: number) => {
    setGuests((prev) => prev.filter((g) => g.id !== id))
  }, [])

  const changeStatus = useCallback((id: number, next: Guest['status']) => {
    setGuests((prev) => prev.map((g) => (g.id === id ? { ...g, status: next } : g)))
  }, [])

  const confirmedCount = guests.filter((g) => g.status === 'confirmed').length
  const pendingCount = guests.filter((g) => g.status === 'pending').length
  const declinedCount = guests.filter((g) => g.status === 'declined').length

  const buildSummary = useCallback(() => {
    const lines = [
      'RSVP Summary',
      '============',
      `Confirmed: ${confirmedCount}`,
      `Pending: ${pendingCount}`,
      `Declined: ${declinedCount}`,
      `Total: ${guests.length}`,
      '',
      'Guests:',
    ]
    guests.forEach((g, i) => {
      lines.push(`${i + 1}. ${g.name} — ${STATUS_LABEL[g.status]}`)
    })
    return lines.join('\n')
  }, [guests, confirmedCount, pendingCount, declinedCount])

  const copySummary = useCallback(() => {
    const summary = buildSummary()
    if (!guests.length) {
      toast.error('Add at least one guest first.')
      return
    }
    copyWithFeedback(summary)
  }, [buildSummary, guests.length])

  const downloadSummary = useCallback(() => {
    const summary = buildSummary()
    if (!guests.length) {
      toast.error('Add at least one guest first.')
      return
    }
    const blob = new Blob([summary], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, safeFilename('rsvp-summary.txt'))
  }, [buildSummary, guests.length])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your guest list never leaves your device." />

      <div className="space-y-2">
        <Label htmlFor="guest-name">Guest name</Label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Input
            id="guest-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') addGuest()
            }}
            placeholder="e.g. Alex Johnson"
            className="min-h-11 flex-1"
          />
          <div className="flex gap-2">
            <Select value={status} onValueChange={(v) => setStatus(v as Guest['status'])}>
              <SelectTrigger className="min-h-11 w-[140px]" aria-label="Response status">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="confirmed">Confirmed</SelectItem>
                <SelectItem value="declined">Declined</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
              </SelectContent>
            </Select>
            <Button onClick={addGuest} className="min-h-11">
              <Plus className="mr-2 h-4 w-4" />
              Add
            </Button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2">
        <div className="rounded-md border bg-background p-3 text-center">
          <p className="text-2xl font-bold text-green-600">{confirmedCount}</p>
          <p className="text-xs text-muted-foreground">Confirmed</p>
        </div>
        <div className="rounded-md border bg-background p-3 text-center">
          <p className="text-2xl font-bold text-amber-600">{pendingCount}</p>
          <p className="text-xs text-muted-foreground">Pending</p>
        </div>
        <div className="rounded-md border bg-background p-3 text-center">
          <p className="text-2xl font-bold text-red-600">{declinedCount}</p>
          <p className="text-xs text-muted-foreground">Declined</p>
        </div>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Button variant="outline" onClick={copySummary} className="min-h-11 flex-1">
          <Copy className="mr-2 h-4 w-4" />
          Copy summary
        </Button>
        <Button variant="outline" onClick={downloadSummary} className="min-h-11 flex-1">
          <Download className="mr-2 h-4 w-4" />
          Download
        </Button>
        <TwoStepClear
          onClear={() => setGuests([])}
          className="min-h-11 flex-1"
          confirmLabel="Clear all?"
        >
          <Trash2 className="mr-2 h-4 w-4" />
          Clear all
        </TwoStepClear>
      </div>

      {guests.length > 0 ? (
        <ul className="space-y-2">
          {guests.map((guest) => (
            <li
              key={guest.id}
              className="flex flex-col gap-2 rounded-md border bg-background p-3 sm:flex-row sm:items-center"
            >
              <div className="flex flex-1 items-center gap-2">
                <CalendarCheck className="h-4 w-4 shrink-0 text-muted-foreground" />
                <span className="break-all text-sm">{guest.name}</span>
              </div>
              <div className="flex items-center gap-2">
                <Select
                  value={guest.status}
                  onValueChange={(v) => changeStatus(guest.id, v as Guest['status'])}
                >
                  <SelectTrigger
                    className="min-h-11 w-[130px]"
                    aria-label={`Status for ${guest.name}`}
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="confirmed">Confirmed</SelectItem>
                    <SelectItem value="declined">Declined</SelectItem>
                    <SelectItem value="pending">Pending</SelectItem>
                  </SelectContent>
                </Select>
                <Button
                  variant="ghost"
                  size="sm"
                  className="min-h-11"
                  onClick={() => removeGuest(guest.id)}
                  aria-label={`Remove ${guest.name}`}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="rounded-md border border-dashed p-4 text-center text-sm text-muted-foreground">
          No guests yet. Add your first guest above.
        </p>
      )}
    </div>
  )
}
