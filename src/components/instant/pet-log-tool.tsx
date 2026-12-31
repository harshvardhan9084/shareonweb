'use client'

// Pet Care Log — track feedings, walks and vet visits for your pet.
// All data lives in this browser via localStorage; nothing leaves the device.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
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

interface PetEntry {
  id: string
  type: string
  note: string
  ts: number
}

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

const STORAGE_KEY = 'kontivo-pet-log-v1'
// Older builds kept the log inside the settings draft; read it once as a
// fallback so nobody's history is lost in the move to the versioned key.
const LEGACY_KEY = 'sow-pet-log-settings-v1'
const MAX_ENTRIES = 1000

function parseEntry(value: unknown): PetEntry | null {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return null
  const e = value as Record<string, unknown>
  if (typeof e.id !== 'string' || e.id.length === 0 || e.id.length > 64) return null
  if (typeof e.type !== 'string' || !(e.type in TYPE_LABELS)) return null
  if (typeof e.ts !== 'number' || !Number.isFinite(e.ts) || e.ts <= 0) return null
  return { id: e.id, type: e.type, note: typeof e.note === 'string' ? e.note.slice(0, 300) : '', ts: e.ts }
}

function entryListFrom(parsed: unknown): unknown[] | null {
  if (Array.isArray(parsed)) return parsed
  if (typeof parsed === 'object' && parsed !== null) {
    const entries = (parsed as Record<string, unknown>).entries
    if (Array.isArray(entries)) return entries
  }
  return null
}

/** Read the log back, the house way: validate every field, drop entries
 *  whose id, activity type or timestamp is not real, clamp the notes. */
function loadStored(): PetEntry[] | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    let list = raw ? entryListFrom(JSON.parse(raw) as unknown) : null
    if (list === null) {
      const legacy = window.localStorage.getItem(LEGACY_KEY)
      if (legacy) list = entryListFrom(JSON.parse(legacy) as unknown)
    }
    if (!Array.isArray(list)) return null
    const entries: PetEntry[] = []
    for (const item of list.slice(0, MAX_ENTRIES)) {
      const entry = parseEntry(item)
      if (entry) entries.push(entry)
    }
    return entries
  } catch {
    return null
  }
}

export function PetLogTool() {
  const [book, setBook] = useState<PetEntry[]>([])
  const [type, setType] = useState('feed')
  const [note, setNote] = useState('')
  const [loaded, setLoaded] = useState(false)
  const skipSaveRef = useRef(false)

  // Load once after mount, via the house deferred probe: the first render
  // shows an empty log on both server and client, and saved entries land a
  // tick later, so hydration matches exactly.
  useEffect(() => {
    const t = window.setTimeout(() => {
      const stored = loadStored()
      if (stored) setBook(stored)
      setLoaded(true)
    }, 0)
    return () => window.clearTimeout(t)
  }, [])

  // Persist the whole log once the deferred load has landed; before that, a
  // save would echo the empty first render back down into storage.
  useEffect(() => {
    if (!loaded) return
    if (skipSaveRef.current) {
      skipSaveRef.current = false
      return
    }
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ entries: book }))
    } catch {
      /* storage full or blocked; the tab still works, it just won't persist */
    }
  }, [book, loaded])

  const entries = useMemo(() => {
    return [...book].sort((a, b) => b.ts - a.ts)
  }, [book])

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
    setBook((prev) => [...prev, entry])
    setNote('')
    toast.success(`${TYPE_LABELS[type]} added`)
  }, [type, note])

  const clearAll = useCallback(() => {
    skipSaveRef.current = true
    setBook([])
    try {
      window.localStorage.removeItem(STORAGE_KEY)
    } catch {
      /* storage blocked; the in-memory clear still happens */
    }
    toast.success('Pet log cleared')
  }, [])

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