'use client'

// Event Volunteer Signup — build a volunteer slot grid for an event, assign
// names, and share a plain-text summary. All data stays in this browser tab.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { copyWithFeedback, PrivacyStrip, downloadBlob } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { Plus, Trash2, Copy, Download } from 'lucide-react'

const DEFAULTS = {
  eventName: 'Community Event',
  eventDate: '',
  eventTime: '',
  slots: [{ id: 1, label: 'Setup', name: '' }],
}

interface Slot {
  id: number
  label: string
  name: string
}

export function EventVolunteerSignupTool() {
  const [settings, set] = useToolSettings('event-volunteer-signup', DEFAULTS)
  const [nextId, setNextId] = useState(2)

  const addSlot = useCallback(() => {
    set({ slots: [...settings.slots, { id: nextId, label: '', name: '' }] })
    setNextId(nextId + 1)
  }, [settings.slots, nextId, set])

  const removeSlot = useCallback(
    (id: number) => {
      const slot = settings.slots.find((s) => s.id === id)
      if (slot?.name) {
        if (!window.confirm(`Remove "${slot.label}" and clear ${slot.name}?`)) return
      }
      set({ slots: settings.slots.filter((s) => s.id !== id) })
    },
    [settings.slots, set]
  )

  const updateSlot = useCallback(
    (id: number, patch: Partial<Slot>) => {
      set({ slots: settings.slots.map((s) => (s.id === id ? { ...s, ...patch } : s)) })
    },
    [settings.slots, set]
  )

  const assignName = useCallback(
    (id: number, name: string) => {
      const trimmed = name.trim()
      const taken = settings.slots.some((s) => s.name.toLowerCase() === trimmed.toLowerCase() && s.id !== id)
      if (taken) {
        toast.error('That name is already in another slot.')
        return
      }
      updateSlot(id, { name: trimmed })
    },
    [settings.slots, updateSlot]
  )

  const filled = useMemo(() => settings.slots.filter((s) => s.name).length, [settings.slots])
  const fillRate = settings.slots.length ? Math.round((filled / settings.slots.length) * 100) : 0

  const buildSummary = useCallback(() => {
    const lines = [
      `${settings.eventName || 'Event'} Volunteer Signup`,
      settings.eventDate ? `Date: ${settings.eventDate}` : '',
      settings.eventTime ? `Time: ${settings.eventTime}` : '',
      '',
    ]
    settings.slots.forEach((s, i) => {
      lines.push(`${i + 1}. ${s.label || 'Untitled slot'} — ${s.name || 'OPEN'}`)
    })
    lines.push('', `Fill rate: ${fillRate}%`)
    return lines.filter((l) => l !== '').join('\n')
  }, [settings, fillRate])

  const copyShare = useCallback(async () => {
    const ok = await copyWithFeedback(buildSummary())
    if (!ok) toast.error('Could not copy to clipboard.')
  }, [buildSummary])

  const exportCsv = useCallback(() => {
    const header = 'Slot,Name\n'
    const rows = settings.slots.map((s) => `${s.label.replace(/,/g, ' ')},${s.name}`).join('\n')
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8' })
    downloadBlob(blob, `${settings.eventName.replace(/\s+/g, '-').toLowerCase() || 'event'}-volunteers.csv`)
  }, [settings])

  const handleClear = useCallback(() => {
    set({ slots: [{ id: 1, label: '', name: '' }], eventName: 'Community Event', eventDate: '', eventTime: '' })
  }, [set])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. No data is sent anywhere." />

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Event Details</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="space-y-1">
              <Label htmlFor="event-name">Event name</Label>
              <Input
                id="event-name"
                value={settings.eventName}
                onChange={(e) => set({ eventName: e.target.value })}
                className="min-h-11"
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="event-date">Date</Label>
              <Input
                id="event-date"
                type="date"
                value={settings.eventDate}
                onChange={(e) => set({ eventDate: e.target.value })}
                className="min-h-11"
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="event-time">Time</Label>
              <Input
                id="event-time"
                type="time"
                value={settings.eventTime}
                onChange={(e) => set({ eventTime: e.target.value })}
                className="min-h-11"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-lg">Volunteer Slots</CardTitle>
          <Badge variant="secondary" className="text-sm">
            {filled}/{settings.slots.length} filled
          </Badge>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-1">
            <Progress value={fillRate} className="h-2" aria-label={`Fill rate ${fillRate}%`} />
            <p className="text-sm text-muted-foreground">{fillRate}% filled</p>
          </div>

          <div className="space-y-2">
            {settings.slots.map((slot) => (
              <div key={slot.id} className="flex flex-col gap-2 rounded-md border p-3 sm:flex-row sm:items-center">
                <Input
                  value={slot.label}
                  onChange={(e) => updateSlot(slot.id, { label: e.target.value })}
                  placeholder="Slot label (e.g. Setup)"
                  className="min-h-11 sm:w-48"
                  aria-label={`Slot ${slot.id} label`}
                />
                <Input
                  value={slot.name}
                  onChange={(e) => assignName(slot.id, e.target.value)}
                  placeholder="Volunteer name"
                  className="min-h-11 flex-1"
                  aria-label={`Slot ${slot.id} volunteer name`}
                />
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => removeSlot(slot.id)}
                  className="min-h-11 min-w-11 shrink-0"
                  aria-label={`Remove slot ${slot.label || slot.id}`}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </div>

          <Button variant="outline" onClick={addSlot} className="min-h-11 w-full sm:w-auto">
            <Plus className="mr-2 h-4 w-4" /> Add slot
          </Button>
        </CardContent>
      </Card>

      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        <Button onClick={copyShare} className="min-h-11">
          <Copy className="mr-2 h-4 w-4" /> Copy share link
        </Button>
        <Button variant="outline" onClick={exportCsv} className="min-h-11">
          <Download className="mr-2 h-4 w-4" /> Download CSV
        </Button>
        <TwoStepClear question="Clear all volunteer signup data?" onErase={handleClear} />
      </div>
    </div>
  )
}
