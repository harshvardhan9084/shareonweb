'use client'

// Prayer Request Log — keep a simple, private log of prayer requests
// with status tracking, filtering, and export. All data stays in localStorage.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { downloadBlob } from '@/lib/download'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { filter: 'all' }

const STATUS_LABELS: Record<string, string> = {
  new: 'New',
  prayed: 'Prayed',
  answered: 'Answered',
}

const STATUS_COLORS: Record<string, string> = {
  new: 'bg-blue-500/10 text-blue-600 border-blue-500/20',
  prayed: 'bg-amber-500/10 text-amber-600 border-amber-500/20',
  answered: 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20',
}

type RequestItem = {
  id: string
  date: string
  name: string
  category: string
  request: string
  status: 'new' | 'prayed' | 'answered'
}

const STORAGE_KEY = 'kontivo-prayer-request-log-v1'
// The pre-wire build saved under a bare key; kept as a read-only fallback so
// existing requests survive the move to the versioned key.
const LEGACY_KEY = 'prayer-request-log-items'
const MAX_ITEMS = 500

function isYMD(value: unknown): value is string {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(new Date(`${value}T00:00:00`).getTime())
}

/** Read the log back, the house way: validate every field, drop requests
 *  whose id, date or status is not real, clamp the free-text fields. */
function loadStored(): RequestItem[] | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY) ?? window.localStorage.getItem(LEGACY_KEY)
    if (!raw) return null
    const parsed: unknown = JSON.parse(raw)
    const list = Array.isArray(parsed)
      ? parsed
      : (typeof parsed === 'object' && parsed !== null && Array.isArray((parsed as Record<string, unknown>).items)
        ? (parsed as Record<string, unknown>).items
        : null)
    if (!Array.isArray(list)) return null
    const items: RequestItem[] = []
    for (const item of list.slice(0, MAX_ITEMS)) {
      if (typeof item !== 'object' || item === null || Array.isArray(item)) continue
      const r = item as Record<string, unknown>
      if (typeof r.id !== 'string' || r.id.length === 0 || r.id.length > 64) continue
      if (!isYMD(r.date)) continue
      if (r.status !== 'new' && r.status !== 'prayed' && r.status !== 'answered') continue
      items.push({
        id: r.id,
        date: r.date,
        name: typeof r.name === 'string' ? r.name.slice(0, 120) : '',
        category: typeof r.category === 'string' ? r.category.slice(0, 80) : '',
        request: typeof r.request === 'string' ? r.request.slice(0, 2000) : '',
        status: r.status,
      })
    }
    return items
  } catch {
    return null
  }
}

export function PrayerRequestLogTool() {
  const [items, setItems] = useState<RequestItem[]>([])
  const [loaded, setLoaded] = useState(false)
  const skipSaveRef = useRef(false)
  const [name, setName] = useState('')
  const [category, setCategory] = useState('')
  const [requestText, setRequestText] = useState('')
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10))
  const [settings, set] = useToolSettings('prayer-request-log', DEFAULTS)

  // Load once after mount, via the house deferred probe: the first render
  // shows an empty timeline on both server and client, and saved requests
  // land a tick later, so hydration matches exactly.
  useEffect(() => {
    const t = window.setTimeout(() => {
      const stored = loadStored()
      if (stored) setItems(stored)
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
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ items }))
    } catch {
      /* storage full or blocked; the tab still works, it just won't persist */
    }
  }, [items, loaded])

  const saveItems = useCallback((next: RequestItem[]) => {
    setItems(next)
  }, [])

  const addItem = useCallback(() => {
    const trimmedName = name.trim()
    const trimmedCategory = category.trim()
    const trimmedRequest = requestText.trim()
    if (!trimmedRequest) {
      toast.error('Please write the prayer request.')
      return
    }
    if (!date) {
      toast.error('Please pick a date.')
      return
    }
    const item: RequestItem = {
      id: crypto.randomUUID(),
      date,
      name: trimmedName || 'Unnamed',
      category: trimmedCategory || 'General',
      request: trimmedRequest,
      status: 'new',
    }
    saveItems([item, ...items])
    setRequestText('')
    setName('')
    setCategory('')
    toast.success('Request added.')
  }, [name, category, requestText, date, items, saveItems])

  const updateStatus = useCallback((id: string, status: RequestItem['status']) => {
    saveItems(items.map((item) => item.id === id ? { ...item, status } : item))
  }, [items, saveItems])

  const deleteItem = useCallback((id: string) => {
    saveItems(items.filter((item) => item.id !== id))
    toast.success('Request removed.')
  }, [items, saveItems])

  const filtered = useMemo(() => {
    if (settings.filter === 'all') return items
    return items.filter((item) => item.status === settings.filter)
  }, [items, settings.filter])

  const sorted = useMemo(() => {
    return [...filtered].sort((a, b) => b.date.localeCompare(a.date))
  }, [filtered])

  const exportCSV = useCallback(() => {
    if (items.length === 0) {
      toast.error('No requests to export.')
      return
    }
    const header = 'Date,Name,Category,Status,Request\n'
    const rows = items.map((item) =>
      [item.date, `"${item.name.replace(/"/g, '""')}"`, `"${item.category.replace(/"/g, '""')}"`, item.status, `"${item.request.replace(/"/g, '""')}"`].join(',')
    ).join('\n')
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8' })
    downloadBlob(blob, 'prayer-requests.csv')
  }, [items])

  const exportText = useCallback(() => {
    if (items.length === 0) {
      toast.error('No requests to export.')
      return
    }
    const lines = items.map((item) =>
      `${item.date} [${item.status.toUpperCase()}] ${item.name} (${item.category}): ${item.request}`
    )
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, 'prayer-requests.txt')
  }, [items])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Your prayer log lives in this browser's localStorage. Nothing is sent anywhere." />

      <div className="space-y-3 rounded-lg border p-4">
        <h2 className="text-sm font-semibold">Add a Request</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="pr-date">Date</Label>
            <Input id="pr-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} className="min-h-11" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="pr-name">Name (optional)</Label>
            <Input id="pr-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Who is it for?" className="min-h-11" />
          </div>
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="pr-category">Category (optional)</Label>
            <Input id="pr-category" value={category} onChange={(e) => setCategory(e.target.value)} placeholder="e.g. Health, Family, Work" className="min-h-11" />
          </div>
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="pr-request">Prayer Request</Label>
            <Textarea id="pr-request" value={requestText} onChange={(e) => setRequestText(e.target.value)} placeholder="Write the request..." className="min-h-24" />
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button onClick={addItem} className="min-h-11">Add Request</Button>
          <TwoStepClear
            onErase={() => {
              skipSaveRef.current = true
              saveItems([])
              try {
                window.localStorage.removeItem(STORAGE_KEY)
              } catch {
                /* storage blocked; the in-memory clear still happens */
              }
              toast.success('All requests cleared.')
            }}
            question="Clear all prayer requests?"
          />
        </div>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <Label htmlFor="pr-filter" className="whitespace-nowrap">Filter</Label>
          <Select value={settings.filter} onValueChange={(value: string) => set({ filter: value })}>
            <SelectTrigger id="pr-filter" className="min-h-11 w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All</SelectItem>
              <SelectItem value="new">New</SelectItem>
              <SelectItem value="prayed">Prayed</SelectItem>
              <SelectItem value="answered">Answered</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={exportCSV} className="min-h-11">Export CSV</Button>
          <Button variant="outline" size="sm" onClick={exportText} className="min-h-11">Export Text</Button>
        </div>
      </div>

      <Separator />

      <div className="space-y-3">
        <h2 className="text-sm font-semibold">Timeline</h2>
        {sorted.length === 0 ? (
          <p className="text-sm text-muted-foreground">No requests yet. Add one above.</p>
        ) : (
          <div className="space-y-3">
            {sorted.map((item) => (
              <div key={item.id} className="rounded-lg border p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-medium">{item.name}</span>
                      <Badge variant="outline" className={STATUS_COLORS[item.status]}>{STATUS_LABELS[item.status]}</Badge>
                      <span className="text-xs text-muted-foreground">{item.date}</span>
                    </div>
                    <p className="text-sm">{item.request}</p>
                    <p className="text-xs text-muted-foreground">{item.category}</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {item.status === 'new' && (
                      <Button variant="outline" size="sm" onClick={() => updateStatus(item.id, 'prayed')} className="min-h-11">Prayed</Button>
                    )}
                    {item.status !== 'answered' && (
                      <Button variant="outline" size="sm" onClick={() => updateStatus(item.id, 'answered')} className="min-h-11">Answered</Button>
                    )}
                    <Button variant="ghost" size="sm" onClick={() => deleteItem(item.id)} className="min-h-11">Delete</Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}