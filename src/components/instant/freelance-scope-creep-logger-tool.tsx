'use client'

// Scope Creep Logger — logs out-of-scope requests and calculates cumulative
// extra hours and billable value at your hourly rate. All data stays on-device.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectTrigger } from '@/components/ui/select'
import { downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { hourlyRate: 100 }

type LogEntry = {
  client: string
  date: string
  description: string
  hours: number
  status: 'approved' | 'declined'
}

export function FreelanceScopeCreepLoggerTool() {
  const [settings, set] = useToolSettings('freelance-scope-creep-logger', DEFAULTS)
  const [entries, setEntries] = useState<LogEntry[]>([])
  const [client, setClient] = useState('')
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10))
  const [description, setDescription] = useState('')
  const [hours, setHours] = useState('')
  const [status, setStatus] = useState<'approved' | 'declined'>('approved')

  const addEntry = useCallback(() => {
    const parsedHours = parseFloat(hours)
    if (!client.trim()) {
      toast.error('Enter a client name.')
      return
    }
    if (!date) {
      toast.error('Pick a date.')
      return
    }
    if (!description.trim()) {
      toast.error('Describe the request.')
      return
    }
    if (isNaN(parsedHours) || parsedHours <= 0) {
      toast.error('Enter a positive number of hours.')
      return
    }
    setEntries((prev) => [
      ...prev,
      { client: client.trim(), date, description: description.trim(), hours: parsedHours, status },
    ])
    setClient('')
    setDescription('')
    setHours('')
    setStatus('approved')
    toast.success('Request logged.')
  }, [client, date, description, hours, status])

  const totalHours = entries.reduce((sum, e) => sum + e.hours, 0)
  const totalValue = totalHours * settings.hourlyRate

  const exportCsv = useCallback(() => {
    if (entries.length === 0) {
      toast.error('Add at least one entry before exporting.')
      return
    }
    const header = 'Client,Date,Description,Hours,Status,Value\n'
    const rows = entries
      .map((e) => [
        `"${e.client.replace(/"/g, '""')}"`,
        e.date,
        `"${e.description.replace(/"/g, '""')}"`,
        e.hours.toString(),
        e.status,
        (e.hours * settings.hourlyRate).toFixed(2),
      ].join(','))
      .join('\n')
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' })
    downloadBlob(blob, 'scope-creep-log.csv')
  }, [entries, settings.hourlyRate])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your log and hourly rate stay in this browser. Nothing is sent anywhere." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="hourly-rate">Hourly rate ($)</Label>
          <Input
            id="hourly-rate"
            type="number"
            min="0"
            step="1"
            value={settings.hourlyRate}
            onChange={(e) => set({ hourlyRate: Math.max(0, parseFloat(e.target.value) || 0) })}
            className="min-h-11"
          />
        </div>
        <div className="flex items-end">
          <div className="grid flex-1 grid-cols-2 gap-3 rounded-md border bg-background p-3">
            <div>
              <p className="text-xs text-muted-foreground">Total hours</p>
              <p className="text-lg font-semibold">{totalHours.toFixed(1)}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Billable value</p>
              <p className="text-lg font-semibold">${totalValue.toFixed(2)}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="client">Client</Label>
        <Input
          id="client"
          value={client}
          onChange={(e) => setClient(e.target.value)}
          placeholder="Client name"
          className="min-h-11"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="date">Date</Label>
          <Input
            id="date"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="hours">Estimated extra hours</Label>
          <Input
            id="hours"
            type="number"
            min="0"
            step="0.5"
            value={hours}
            onChange={(e) => setHours(e.target.value)}
            placeholder="e.g. 2.5"
            className="min-h-11"
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="description">Description</Label>
        <Textarea
          id="description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="What was requested outside scope?"
          rows={3}
          className="min-h-11"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="status-select">Status</Label>
        <Select value={status} onValueChange={(v) => setStatus(v as 'approved' | 'declined')}>
          <SelectTrigger id="status-select" className="min-h-11 w-full">
            <span>{status === 'approved' ? 'Approved' : 'Declined'}</span>
          </SelectTrigger>
        </Select>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={addEntry} className="min-h-11 flex-1">Add request</Button>
        <Button variant="outline" onClick={exportCsv} className="min-h-11 flex-1">Export CSV</Button>
      </div>

      {entries.length > 0 && (
        <div className="space-y-2">
          <h2 className="text-sm font-medium">Logged requests</h2>
          <div className="max-h-64 space-y-2 overflow-y-auto rounded-md border p-2">
            {entries.map((e, i) => (
              <div key={i} className="flex items-start justify-between gap-2 rounded-md bg-background p-2 text-sm">
                <div className="min-w-0">
                  <p className="font-medium">{e.client} — {e.date}</p>
                  <p className="text-muted-foreground">{e.description}</p>
                </div>
                <div className="text-right text-xs">
                  <p>{e.hours}h</p>
                  <p className={e.status === 'approved' ? 'text-green-600' : 'text-red-600'}>{e.status}</p>
                </div>
              </div>
            ))}
          </div>
          <TwoStepClear
            question="Clear all logged requests?"
            onErase={() => setEntries([])}
            confirmLabel="Clear"
            keepLabel="Keep"
          />
        </div>
      )}
    </div>
  )
}