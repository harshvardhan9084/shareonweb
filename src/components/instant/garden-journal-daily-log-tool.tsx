'use client'

// Garden Daily Log — a local-first daily journal for garden notes, weather,
// tasks, and photo thumbnails. All data stays in the browser via localStorage
// and the Canvas API; nothing is uploaded.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Checkbox } from '@/components/ui/checkbox'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { downloadBlob, safeFilename } from '@/lib/download'
import { PrivacyStrip, useFilePick } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { Trash2, Download } from 'lucide-react'

const DEFAULTS = { lastExport: '' }

interface Entry {
  id: string
  date: string // YYYY-MM-DD
  time: string // ISO
  note: string
  weather: string
  temp: string
  tasks: string[]
  photoDataUrl?: string
}

const WEATHER_OPTIONS = ['Sunny', 'Cloudy', 'Rainy', 'Windy', 'Snowy', 'Humid']
const TASK_OPTIONS = ['Watered', 'Weeded', 'Fertilized', 'Harvested', 'Planted', 'Pruned']

const STORAGE_KEY = 'kontivo-garden-journal-daily-log-v1'
// The pre-wire build saved under a bare key; kept as a read-only fallback so
// existing journals survive the move to the versioned key.
const LEGACY_KEY = 'garden-journal-entries'
const MAX_ENTRIES = 500

function isYMD(value: unknown): value is string {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(new Date(`${value}T00:00:00`).getTime())
}

/** Read the journal back, the house way: validate every field, drop entries
 *  whose required fields are not real, clamp the strings to their caps. A
 *  broken or oversized photo thumbnail is stripped but the entry stays. */
function loadStored(): Entry[] | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY) ?? window.localStorage.getItem(LEGACY_KEY)
    if (!raw) return null
    const parsed: unknown = JSON.parse(raw)
    if (typeof parsed !== 'object' || parsed === null) return null
    const list = Array.isArray(parsed)
      ? parsed
      : (parsed as Record<string, unknown>).entries
    if (!Array.isArray(list)) return null
    const entries: Entry[] = []
    for (const item of list.slice(0, MAX_ENTRIES)) {
      if (typeof item !== 'object' || item === null || Array.isArray(item)) continue
      const e = item as Record<string, unknown>
      if (typeof e.id !== 'string' || e.id.length === 0 || e.id.length > 64) continue
      if (!isYMD(e.date)) continue
      if (typeof e.time !== 'string' || e.time.length > 40 || Number.isNaN(new Date(e.time).getTime())) continue
      if (typeof e.weather !== 'string' || !WEATHER_OPTIONS.includes(e.weather)) continue
      const photo = typeof e.photoDataUrl === 'string' && e.photoDataUrl.startsWith('data:image/') && e.photoDataUrl.length <= 40000
        ? e.photoDataUrl
        : undefined
      entries.push({
        id: e.id,
        date: e.date,
        time: e.time,
        note: typeof e.note === 'string' ? e.note.slice(0, 2000) : '',
        weather: e.weather,
        temp: typeof e.temp === 'string' ? e.temp.slice(0, 12) : '',
        tasks: Array.isArray(e.tasks)
          ? [...new Set(e.tasks.filter((t): t is string => typeof t === 'string' && TASK_OPTIONS.includes(t)))].slice(0, TASK_OPTIONS.length)
          : [],
        photoDataUrl: photo,
      })
    }
    return entries
  } catch {
    return null
  }
}

export function GardenJournalDailyLogTool() {
  const [entries, setEntries] = useState<Entry[]>([])
  const [loaded, setLoaded] = useState(false)
  const [note, setNote] = useState('')
  const [weather, setWeather] = useState('Sunny')
  const [temp, setTemp] = useState('')
  const [tasks, setTasks] = useState<string[]>([])
  const [photoDataUrl, setPhotoDataUrl] = useState<string | undefined>()
  const [selectedDate, setSelectedDate] = useState<string>(() => new Date().toISOString().slice(0, 10))
  const [settings, set] = useToolSettings('garden-journal-daily-log', DEFAULTS)

  const handleFiles = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      toast.error('Please pick an image file.')
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      const img = new Image()
      img.onload = () => {
        const size = 160
        const canvas = document.createElement('canvas')
        canvas.width = size
        canvas.height = size
        const ctx = canvas.getContext('2d')
        if (!ctx) return
        const scale = Math.min(size / img.width, size / img.height)
        const w = img.width * scale
        const h = img.height * scale
        ctx.drawImage(img, (size - w) / 2, (size - h) / 2, w, h)
        setPhotoDataUrl(canvas.toDataURL('image/jpeg', 0.7))
        toast.success('Photo added (thumbnail).')
      }
      img.src = reader.result as string
    }
    reader.readAsDataURL(file)
  }, [])

  const { pick, input } = useFilePick('image/*', false, false, handleFiles)

  // Load once after mount, via the house deferred probe: the first render
  // stays empty on both server and client, so hydration matches exactly, and
  // the journal is only filled in when the key actually holds one.
  useEffect(() => {
    const t = window.setTimeout(() => {
      const stored = loadStored()
      if (stored) setEntries(stored)
      setLoaded(true)
    }, 0)
    return () => window.clearTimeout(t)
  }, [])

  // Persist the whole journal once the deferred load has landed; before that,
  // a save would echo the empty first render back down into storage.
  useEffect(() => {
    if (!loaded) return
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ entries }))
    } catch {
      /* storage full or blocked; the tab still works, it just won't persist */
    }
  }, [entries, loaded])

  const today = new Date().toISOString().slice(0, 10)

  const saveEntry = useCallback(() => {
    if (!note.trim()) {
      toast.error('Write a note first.')
      return
    }
    const now = new Date()
    const entry: Entry = {
      id: `${Date.now()}`,
      date: today,
      time: now.toISOString(),
      note: note.trim(),
      weather,
      temp: temp.trim(),
      tasks: [...tasks],
      photoDataUrl,
    }
    const updated = [entry, ...entries]
    setEntries(updated)
    setNote('')
    setTemp('')
    setTasks([])
    setPhotoDataUrl(undefined)
    setSelectedDate(today)
    toast.success('Entry saved.')
  }, [note, weather, temp, tasks, photoDataUrl, entries, today])

  const deleteEntry = useCallback((id: string) => {
    setEntries(entries.filter((e) => e.id !== id))
    toast.success('Entry deleted.')
  }, [entries])

  const toggleTask = useCallback((task: string) => {
    setTasks((prev) => prev.includes(task) ? prev.filter((t) => t !== task) : [...prev, task])
  }, [])

  const exportJson = useCallback(() => {
    if (!entries.length) {
      toast.error('No entries to export.')
      return
    }
    const blob = new Blob([JSON.stringify(entries, null, 2)], { type: 'application/json' })
    downloadBlob(blob, safeFilename(`garden-journal-${today}.json`, 'garden-journal.json'))
    set({ lastExport: 'json' })
  }, [entries, today, set])

  const exportCsv = useCallback(() => {
    if (!entries.length) {
      toast.error('No entries to export.')
      return
    }
    const header = 'date,time,note,weather,temp,tasks,photo'
    const rows = entries.map((e) => [
      e.date,
      e.time,
      `"${e.note.replace(/"/g, '""')}"`,
      e.weather,
      e.temp,
      `"${e.tasks.join('; ')}"`,
      e.photoDataUrl ? 'yes' : '',
    ].join(','))
    const blob = new Blob([[header, ...rows].join('\n')], { type: 'text/csv' })
    downloadBlob(blob, safeFilename(`garden-journal-${today}.csv`, 'garden-journal.csv'))
    set({ lastExport: 'csv' })
  }, [entries, today, set])

  const daysWithEntries = useMemo(() => new Set(entries.map((e) => e.date)), [entries])

  const calendarDays = useMemo(() => {
    const [y, m] = selectedDate.split('-').map(Number)
    const first = new Date(y, m - 1, 1)
    const startDay = first.getDay()
    const daysInMonth = new Date(y, m, 0).getDate()
    const cells: (string | null)[] = Array(startDay).fill(null)
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push(`${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`)
    }
    return cells
  }, [selectedDate])

  const selectedEntries = useMemo(() => entries.filter((e) => e.date === selectedDate), [entries, selectedDate])

  const monthLabel = useMemo(() => {
    const [y, m] = selectedDate.split('-').map(Number)
    return new Date(y, m - 1, 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
  }, [selectedDate])

  const changeMonth = useCallback((delta: number) => {
    const [y, m] = selectedDate.split('-').map(Number)
    const d = new Date(y, m - 1 + delta, 1)
    setSelectedDate(d.toISOString().slice(0, 10))
  }, [selectedDate])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All entries, photos, and exports are generated in this tab and never leave your device." />

      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-4 rounded-lg border p-4">
          <h2 className="text-lg font-semibold">New Entry</h2>
          <div className="space-y-2">
            <Label htmlFor="note">Notes</Label>
            <Textarea id="note" value={note} onChange={(e) => setNote(e.target.value)} placeholder="What happened in the garden today?" className="min-h-24" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="weather">Weather</Label>
              <Select value={weather} onValueChange={setWeather}>
                <SelectTrigger id="weather" className="min-h-11">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {WEATHER_OPTIONS.map((w) => (
                    <SelectItem key={w} value={w}>{w}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="temp">Temp (°F)</Label>
              <Input id="temp" type="number" value={temp} onChange={(e) => setTemp(e.target.value)} placeholder="72" className="min-h-11" />
            </div>
          </div>
          <div className="space-y-2">
            <Label>Tasks Completed</Label>
            <div className="grid grid-cols-2 gap-2">
              {TASK_OPTIONS.map((task) => (
                <label key={task} className="flex items-center gap-2 rounded border p-2 text-sm">
                  <Checkbox checked={tasks.includes(task)} onCheckedChange={() => toggleTask(task)} />
                  {task}
                </label>
              ))}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" onClick={pick} className="min-h-11">
              {photoDataUrl ? 'Change Photo' : 'Add Photo'}
            </Button>
            {photoDataUrl && (
              <div className="relative">
                { }
                <img src={photoDataUrl} alt="Thumbnail preview" className="h-14 w-14 rounded object-cover" />
                <Button variant="ghost" size="icon" className="absolute -right-2 -top-2 h-6 w-6 rounded-full" onClick={() => setPhotoDataUrl(undefined)} aria-label="Remove photo">
                  <Trash2 className="h-3 w-3" />
                </Button>
              </div>
            )}
            <span className="text-xs text-muted-foreground">{photoDataUrl ? 'Thumbnail (160px)' : 'Optional photo'}</span>
          </div>
          {input}
          <Button onClick={saveEntry} className="min-h-11 w-full">Save Entry</Button>
        </div>

        <div className="space-y-4 rounded-lg border p-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Calendar</h2>
            <div className="flex items-center gap-1">
              <Button variant="outline" size="icon" className="min-h-11 min-w-11" onClick={() => changeMonth(-1)} aria-label="Previous month">‹</Button>
              <span className="min-w-28 text-center text-sm font-medium">{monthLabel}</span>
              <Button variant="outline" size="icon" className="min-h-11 min-w-11" onClick={() => changeMonth(1)} aria-label="Next month">›</Button>
            </div>
          </div>
          <div className="grid grid-cols-7 gap-1 text-center text-xs">
            {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((d) => (
              <div key={d} className="py-1 font-medium text-muted-foreground">{d}</div>
            ))}
            {calendarDays.map((date, i) => (
              <div key={i}>
                {date && (
                  <button
                    type="button"
                    onClick={() => setSelectedDate(date)}
                    className={`relative flex h-11 w-full items-center justify-center rounded-md text-sm transition-colors ${
                      date === selectedDate
                        ? 'bg-primary text-primary-foreground'
                        : 'hover:bg-muted'
                    }`}
                  >
                    {Number(date.slice(-2))}
                    {daysWithEntries.has(date) && (
                      <span className={`absolute bottom-1 h-1.5 w-1.5 rounded-full ${date === selectedDate ? 'bg-primary-foreground' : 'bg-primary'}`} />
                    )}
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="space-y-3 rounded-lg border p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-semibold">Entries for {selectedDate}</h2>
          <div className="flex gap-2">
            <Button variant="outline" onClick={exportJson} className="min-h-11">
              <Download className="mr-2 h-4 w-4" /> Export JSON
            </Button>
            <Button variant="outline" onClick={exportCsv} className="min-h-11">
              <Download className="mr-2 h-4 w-4" /> Export CSV
            </Button>
          </div>
        </div>
        {selectedEntries.length === 0 ? (
          <p className="text-sm text-muted-foreground">No entries for this day.</p>
        ) : (
          <div className="space-y-3">
            {selectedEntries.map((entry) => (
              <div key={entry.id} className="rounded-md border p-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-sm">
                      <span className="font-medium">{new Date(entry.time).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}</span>
                      <span className="rounded bg-muted px-1.5 py-0.5 text-xs">{entry.weather}</span>
                      {entry.temp && <span className="text-xs text-muted-foreground">{entry.temp}°F</span>}
                    </div>
                    {entry.tasks.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {entry.tasks.map((t) => (
                          <span key={t} className="rounded-full bg-primary/10 px-2 py-0.5 text-xs">{t}</span>
                        ))}
                      </div>
                    )}
                    <p className="text-sm">{entry.note}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    {entry.photoDataUrl && (
                       
                      <img src={entry.photoDataUrl} alt="Entry photo" className="h-12 w-12 rounded object-cover" />
                    )}
                    <Button variant="ghost" size="icon" className="min-h-11 min-w-11" onClick={() => deleteEntry(entry.id)} aria-label="Delete entry">
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span>{entries.length} total entries</span>
        {settings.lastExport && <span>Last export: {settings.lastExport}</span>}
      </div>
    </div>
  )
}
