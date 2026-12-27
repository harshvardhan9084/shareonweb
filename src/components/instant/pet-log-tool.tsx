'use client'

// Pet Care Log — track feedings, walks and vet visits for your pet.
// All data lives in this browser via localStorage; nothing leaves the device.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { Copy, Eraser, Plus, Zap } from 'lucide-react'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { entries: [] as { id: string; type: string; note: string; ts: number }[] }

const TYPE_LABELS: Record<string, string> = {
  feed: '🍽️ Feeding',
  walk: '🚶 Walk',
  vet: '🏥 Vet visit'
}

const TYPE_COLORS: Record<string, string> = {
  feed: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-100',
  walk: 'bg-sky-100 text-sky-800 dark:bg-sky-900 dark:text-sky-100',
  vet: 'bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-100'
}

function toLocalYMD(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function PetLogTool() {
  const [settings, set] = useToolSettings('pet-log', DEFAULTS)
  const [type, setType] = useState('feed')
  const [note, setNote] = useState('')

  const entries = useMemo(() => {
    return [...settings.entries].sort((a, b) => b.ts - a.ts)
  }, [settings.entries])

  const todayKey = toLocalYMD(new Date())

  const grouped = useMemo(() => {
    const map = new Map<string, typeof entries>()
    for (const entry of entries) {
      const key = toLocalYMD(new Date(entry.ts))
      if (!map.has(key)) map.set(key, [])
      map.get(key)!.push(entry)
    }
    return Array.from(map.entries())
  }, [entries])

  const todayEntries = useMemo(() => {
    return entries.filter((e) => toLocalYMD(new Date(e.ts)) === todayKey)
  }, [entries, todayKey])

  const todayFeedings = todayEntries.filter((e) => e.type === 'feed').length
  const todayWalks = todayEntries.filter((e) => e.type === 'walk').length
  const todayVets = todayEntries.filter((e) => e.type === 'vet').length

  const addEntry = useCallback(() => {
    if (!note.trim() && type === 'vet') {
      toast.error('Add a note for the vet visit.')
      return
    }
    const entry = { id: crypto.randomUUID(), type, note: note.trim(), ts: Date.now() }
    set({ entries: [...settings.entries, entry] })
    setNote('')
    toast.success(`${TYPE_LABELS[type]} added`)
  }, [type, note, settings.entries, set])

  const clearAll = useCallback(() => {
    set({ entries: [] })
    toast.success('Pet log cleared')
  }, [set])

  const exportLog = useCallback(() => {
    if (grouped.length === 0) {
      toast.error('Nothing to copy yet.')
      return
    }
    const lines = grouped.map(([date, list]) => {
      const header = `📅 ${date}`
      const rows = list.map((e) => `  ${new Date(e.ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} — ${TYPE_LABELS[e.type]}${e.note ? `: ${e.note}` : ''}`)
      return [header, ...rows].join('\n')
    })
    const text = `Pet Care Log\n${'='.repeat(30)}\n\n${lines.join('\n\n')}`
    void navigator.clipboard.writeText(text)
    toast.success('Log copied to clipboard')
  }, [grouped])

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="All entries stay in this browser on your device. Nothing is uploaded." />

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-lg border bg-card p-4 text-center">
          <p className="text-sm text-muted-foreground">Feedings today</p>
          <p className="text-2xl font-bold">{todayFeedings}</p>
        </div>
        <div className="rounded-lg border bg-card p-4 text-center">
          <p className="text-sm text-muted-foreground">Walks today</p>
          <p className="text-2xl font-bold">{todayWalks}</p>
        </div>
        <div className="rounded-lg border bg-card p-4 text-center">
          <p className="text-sm text-muted-foreground">Vet visits today</p>
          <p className="text-2xl font-bold">{todayVets}</p>
        </div>
      </div>

      <div className="space-y-3 rounded-lg border bg-card p-4">
        <div className="grid gap-3 sm:grid-cols-[1fr_2fr]">
          <div className="space-y-2">
            <Label htmlFor="pet-type">Activity</Label>
            <Select value={type} onValueChange={setType}>
              <SelectTrigger id="pet-type" className="min-h-11 w-full">
                <SelectValue placeholder="Choose type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="feed">🍽️ Feeding</SelectItem>
                <SelectItem value="walk">🚶 Walk</SelectItem>
                <SelectItem value="vet">🏥 Vet visit</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="pet-note">Note (optional)</Label>
            <Input
              id="pet-note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g. 2 cups food, 15 min walk"
              className="min-h-11"
              onKeyDown={(e) => { if (e.key === 'Enter') addEntry() }}
            />
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button onClick={addEntry} className="min-h-11 flex-1 sm:flex-none">
            <Plus className="mr-2 size-4" /> Add entry
          </Button>
          <Button variant="outline" onClick={exportLog} className="min-h-11 flex-1 sm:flex-none">
            <Copy className="mr-2 size-4" /> Copy log
          </Button>
        </div>
      </div>

      {grouped.length > 0 ? (
        <div className="space-y-4">
          {grouped.map(([date, list]) => (
            <div key={date} className="rounded-lg border bg-card p-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold">{date}</h3>
                <Badge variant="secondary" className="text-xs">{list.length} entries</Badge>
              </div>
              <Separator className="my-3" />
              <ul className="space-y-2">
                {list.map((entry) => (
                  <li key={entry.id} className="flex items-start gap-3 text-sm">
                    <span className="text-xs text-muted-foreground pt-0.5">
                      {new Date(entry.ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                    <Badge className={TYPE_COLORS[entry.type]}>{TYPE_LABELS[entry.type]}</Badge>
                    {entry.note && <span className="flex-1 break-words">{entry.note}</span>}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      ) : (
        <div className="rounded-lg border border-dashed p-8 text-center">
          <Zap className="mx-auto size-8 text-muted-foreground" />
          <p className="mt-2 text-sm text-muted-foreground">No entries yet. Add your first feeding, walk or vet visit.</p>
        </div>
      )}

      {grouped.length > 0 && (
        <div className="flex justify-end">
          <TwoStepClear
            question="Clear all pet log entries?"
            onErase={clearAll}
            confirmLabel="Clear"
            keepLabel="Cancel"
          />
        </div>
      )}
    </div>
  )
}