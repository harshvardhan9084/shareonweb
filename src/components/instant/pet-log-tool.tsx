'use client'

// Pet Care Log — a fully client-side tracker for feedings, walks, and vet visits.
// Entries are kept in browser local storage, so no data ever leaves this device.

import { useCallback, useState } from 'react'
import { Dog, Download } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { downloadBlob, safeFilename, PrivacyStrip, localYMD, todayYMD } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

type EntryType = 'feeding' | 'walk' | 'vet'

interface LogEntry {
  id: string
  type: EntryType
  date: string
  time: string
  note: string
}

const TYPE_LABEL: Record<EntryType, string> = {
  feeding: 'Feeding',
  walk: 'Walk',
  vet: 'Vet visit',
}

export function PetLogTool() {
  const [entries, setEntries] = useState<LogEntry[]>(() => {
    try {
      const raw = localStorage.getItem('pet-log-entries-v1')
      return raw ? (JSON.parse(raw) as LogEntry[]) : []
    } catch {
      return []
    }
  })
  const [type, setType] = useState<EntryType>('feeding')
  const [date, setDate] = useState(todayYMD())
  const [time, setTime] = useState('')
  const [note, setNote] = useState('')
  const [settings, setSettings] = useToolSettings('pet-log', { petName: 'My pet' })

  const persist = useCallback((next: LogEntry[]) => {
    setEntries(next)
    localStorage.setItem('pet-log-entries-v1', JSON.stringify(next))
  }, [])

  const addEntry = useCallback(() => {
    if (!date) {
      toast.error('Pick a date for this entry.')
      return
    }
    if (!time) {
      toast.error('Enter a time for this entry.')
      return
    }
    const entry: LogEntry = {
      id: crypto.randomUUID(),
      type,
      date,
      time,
      note: note.trim(),
    }
    persist([entry, ...entries])
    setNote('')
    setTime('')
    toast.success(`${TYPE_LABEL[type]} logged for ${date}.`)
  }, [date, time, note, type, entries, persist])

  const downloadLog = useCallback(() => {
    if (entries.length === 0) {
      toast.error('Nothing to download yet — add an entry first.')
      return
    }
    const lines = entries.map(
      (e) => `[${TYPE_LABEL[e.type]}] ${e.date} ${e.time}${e.note ? ` — ${e.note}` : ''}`,
    )
    const text = `${settings.petName} care log — generated ${localYMD(new Date())}\n\n${lines.join('\n')}\n`
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, safeFilename(`${settings.petName}-care-log.txt`))
  }, [entries, settings.petName])

  const clearAll = useCallback(() => {
    persist([])
    toast.success('All entries cleared.')
  }, [persist])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your pet's records never leave this device." />
      <div className="rounded-lg border bg-background p-4">
        <h3 className="mb-3 text-sm font-medium">Add an entry</h3>
        <div className="space-y-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="entry-type">Type</Label>
              <Select id="entry-type" value={type} onChange={(e) => setType(e.target.value as EntryType)} className="min-h-11">
                <option value="feeding">Feeding</option>
                <option value="walk">Walk</option>
                <option value="vet">Vet visit</option>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="entry-date">Date</Label>
              <Input id="entry-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} className="min-h-11" />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="entry-time">Time</Label>
            <Input id="entry-time" type="time" value={time} onChange={(e) => setTime(e.target.value)} className="min-h-11" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="entry-note">Note (optional)</Label>
            <Textarea id="entry-note" value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. 2 cups kibble, 30 min walk, annual checkup" className="min-h-20" />
          </div>
          <Button onClick={addEntry} className="min-h-11 w-full">Add entry</Button>
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-medium">Recent entries ({entries.length})</h3>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={downloadLog} className="min-h-11">
            <Download className="mr-1 h-4 w-4" /> Download
          </Button>
          <TwoStepClear onConfirm={clearAll} />
        </div>
      </div>
      {entries.length === 0 ? (
        <div className="rounded-md border border-dashed p-6 text-center text-sm text-muted-foreground">
          <Dog className="mx-auto mb-2 h-8 w-8" />
          No entries yet. Add your first feeding, walk, or vet visit above.
        </div>
      ) : (
        <ul className="space-y-2">
          {entries.slice(0, 10).map((e) => (
            <li key={e.id} className="rounded-md border bg-background p-3 text-sm">
              <span className="font-medium">{TYPE_LABEL[e.type]}</span>
              <span className="text-muted-foreground"> — {e.date} at {e.time}</span>
              {e.note && <p className="mt-1 text-muted-foreground">{e.note}</p>}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
