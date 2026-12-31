'use client'

// Pantry Expiry Radar — track shared groceries with roommates.
// Everything stays on this device: items are stored in localStorage and
// exported via CSV or clipboard text. No server, no upload.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Copy, Download, Plus, Trash2 } from 'lucide-react'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { downloadBlob } from '@/lib/download'

interface PantryItem {
  id: string
  name: string
  date: string // ISO yyyy-mm-dd
  dateType: 'expiry' | 'opened'
  owner: string
  volume: string
  status: 'active' | 'finished' | 'restocked'
  traveledOwner: boolean
}

const DEFAULTS = {
  owner: 'Alex',
  travelAlertDays: 3,
}

const OWNERS = ['Alex', 'Jamie', 'Sam', 'Taylor', 'Morgan', 'Riley']

function daysLeft(item: PantryItem): number {
  const d = new Date(item.date)
  const now = new Date()
  now.setHours(0, 0, 0, 0)
  return Math.round((d.getTime() - now.getTime()) / 86400000)
}

function urgencyColor(days: number): string {
  if (days < 0) return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-100'
  if (days <= 3) return 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-100'
  if (days <= 7) return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-100'
  return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-100'
}

const STORAGE_KEY = 'kontivo-shared-pantry-expiry-radar-v1'
// The pre-wire build saved under a bare key; kept as a read-only fallback so
// existing pantries survive the move to the versioned key.
const LEGACY_KEY = 'shared-pantry-expiry-radar-items'
const MAX_ITEMS = 500

function isYMD(value: unknown): value is string {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(new Date(`${value}T00:00:00`).getTime())
}

/** Read the pantry back, the house way: validate every field, drop items
 *  whose id, name, date or flags are not real, clamp the free text. */
function loadStored(): PantryItem[] | null {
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
    const items: PantryItem[] = []
    for (const item of list.slice(0, MAX_ITEMS)) {
      if (typeof item !== 'object' || item === null || Array.isArray(item)) continue
      const p = item as Record<string, unknown>
      if (typeof p.id !== 'string' || p.id.length === 0 || p.id.length > 64) continue
      if (typeof p.name !== 'string' || p.name.length === 0) continue
      if (!isYMD(p.date)) continue
      if (p.dateType !== 'expiry' && p.dateType !== 'opened') continue
      if (p.status !== 'active' && p.status !== 'finished' && p.status !== 'restocked') continue
      items.push({
        id: p.id,
        name: p.name.slice(0, 120),
        date: p.date,
        dateType: p.dateType,
        owner: typeof p.owner === 'string' ? p.owner.slice(0, 40) : '',
        volume: typeof p.volume === 'string' ? p.volume.slice(0, 40) : '',
        status: p.status,
        traveledOwner: p.traveledOwner === true,
      })
    }
    return items
  } catch {
    return null
  }
}

export function SharedPantryExpiryRadarTool() {
  const [items, setItems] = useState<PantryItem[]>([])
  const [loaded, setLoaded] = useState(false)
  const skipSaveRef = useRef(false)

  // Load once after mount, via the house deferred probe: the first render
  // shows an empty list on both server and client, and saved items land a
  // tick later, so hydration matches exactly.
  useEffect(() => {
    const t = window.setTimeout(() => {
      const stored = loadStored()
      if (stored) setItems(stored)
      setLoaded(true)
    }, 0)
    return () => window.clearTimeout(t)
  }, [])

  // Persist the whole pantry once the deferred load has landed; before that,
  // a save would echo the empty first render back down into storage.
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

  const [name, setName] = useState('')
  const [date, setDate] = useState('')
  const [dateType, setDateType] = useState<'expiry' | 'opened'>('expiry')
  const [owner, setOwner] = useState(DEFAULTS.owner)
  const [volume, setVolume] = useState('')
  const [traveledOwner, setTraveledOwner] = useState(false)
  const [settings, set] = useToolSettings('shared-pantry-expiry-radar', DEFAULTS)

  const addItem = useCallback(() => {
    const trimmed = name.trim()
    if (!trimmed) {
      toast.error('Enter an item name.')
      return
    }
    if (!date) {
      toast.error('Pick a date.')
      return
    }
    const item: PantryItem = {
      id: crypto.randomUUID(),
      name: trimmed,
      date,
      dateType,
      owner,
      volume: volume.trim(),
      status: 'active',
      traveledOwner,
    }
    setItems([...items, item])
    setName('')
    setDate('')
    setVolume('')
    setTraveledOwner(false)
    toast.success(`Added ${trimmed}.`)
  }, [name, date, dateType, owner, volume, traveledOwner, items])

  const mark = useCallback((id: string, status: 'finished' | 'restocked') => {
    setItems(items.map(i => i.id === id ? { ...i, status } : i))
    toast.success(status === 'finished' ? 'Marked finished.' : 'Marked restocked.')
  }, [items])

  const remove = useCallback((id: string) => {
    setItems(items.filter(i => i.id !== id))
  }, [items])

  const clearAll = useCallback(() => {
    skipSaveRef.current = true
    setItems([])
    try {
      window.localStorage.removeItem(STORAGE_KEY)
    } catch {
      /* storage blocked; the in-memory clear still happens */
    }
  }, [])

  const sorted = useMemo(() => {
    return [...items]
      .filter(i => i.status === 'active')
      .sort((a, b) => daysLeft(a) - daysLeft(b))
  }, [items])

  const urgentTravelers = useMemo(() => {
    return sorted.filter(i => i.traveledOwner && daysLeft(i) <= settings.travelAlertDays)
  }, [sorted, settings.travelAlertDays])

  const exportCSV = useCallback(() => {
    if (items.length === 0) {
      toast.error('No items to export.')
      return
    }
    const header = 'Name,Date,Type,Owner,Volume,DaysLeft,Status\n'
    const rows = items.map(i => {
      const dl = daysLeft(i)
      return [i.name, i.date, i.dateType, i.owner, i.volume, String(dl), i.status]
        .map(v => `"${String(v).replace(/"/g, '""')}"`)
        .join(',')
    }).join('\n')
    const csv = header + rows
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
    downloadBlob(blob, `pantry-expiry-radar-${new Date().toISOString().slice(0, 10)}.csv`)
    toast.success('CSV downloaded.')
  }, [items])

  const exportClipboard = useCallback(async () => {
    if (items.length === 0) {
      toast.error('No items to copy.')
      return
    }
    const lines = items.map(i => {
      const dl = daysLeft(i)
      return `${i.name} | ${i.date} (${i.dateType}) | ${i.owner} | ${i.volume || '—'} | ${dl} days | ${i.status}`
    })
    const text = ['Pantry Inventory', ...lines].join('\n')
    const ok = await copyWithFeedback(text)
    if (ok) toast.success('Copied to clipboard.')
  }, [items])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All pantry data stays in this browser tab — nothing is sent to any server." />

      {urgentTravelers.length > 0 && (
        <div className="rounded-md border border-red-300 bg-red-50 p-3 text-sm dark:border-red-800 dark:bg-red-950" role="alert">
          <p className="font-semibold text-red-800 dark:text-red-200">
            ⚠ Traveling owner alert — {urgentTravelers.length} item{urgentTravelers.length > 1 ? 's' : ''} expiring soon:
          </p>
          <ul className="mt-1 list-inside list-disc text-red-700 dark:text-red-300">
            {urgentTravelers.map(i => (
              <li key={i.id}>
                {i.name} — {i.owner} ({daysLeft(i)} days)
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="rounded-lg border border-border bg-card p-4 space-y-3">
        <h2 className="text-sm font-medium">Add an item</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1">
            <Label htmlFor="item-name">Item name</Label>
            <Input
              id="item-name"
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="e.g. Oat milk"
              className="min-h-11"
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="item-date">Date</Label>
            <Input
              id="item-date"
              type="date"
              value={date}
              onChange={e => setDate(e.target.value)}
              className="min-h-11"
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="item-type">Date type</Label>
            <Select value={dateType} onValueChange={(v: string) => setDateType(v as 'expiry' | 'opened')}>
              <SelectTrigger id="item-type" className="min-h-11">
                <span>{dateType === 'expiry' ? 'Expiry date' : 'Opened date'}</span>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="expiry">Expiry date</SelectItem>
                <SelectItem value="opened">Opened date</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <Label htmlFor="item-owner">Owner</Label>
            <Select value={owner} onValueChange={setOwner}>
              <SelectTrigger id="item-owner" className="min-h-11">
                <span>{owner}</span>
              </SelectTrigger>
              <SelectContent>
                {OWNERS.map(o => (
                  <SelectItem key={o} value={o}>{o}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <Label htmlFor="item-volume">Volume (optional)</Label>
            <Input
              id="item-volume"
              value={volume}
              onChange={e => setVolume(e.target.value)}
              placeholder="e.g. 1L"
              className="min-h-11"
            />
          </div>
          <div className="flex items-end gap-2">
            <Button onClick={addItem} className="min-h-11 flex-1">
              <Plus className="mr-2 h-4 w-4" /> Add
            </Button>
          </div>
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={traveledOwner}
            onChange={e => setTraveledOwner(e.target.checked)}
            className="h-4 w-4"
          />
          This owner is traveling
        </label>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={exportCSV} className="min-h-11">
          <Download className="mr-2 h-4 w-4" /> Export CSV
        </Button>
        <Button variant="outline" onClick={exportClipboard} className="min-h-11">
          <Copy className="mr-2 h-4 w-4" /> Copy list
        </Button>
        <TwoStepClear
          question="Clear all pantry items?"
          onErase={clearAll}
          className="min-h-11"
          confirmLabel="Clear all"
        />
      </div>

      <div className="space-y-2">
        {sorted.length === 0 ? (
          <p className="text-sm text-muted-foreground">No active items yet — add your first shared grocery above.</p>
        ) : (
          sorted.map(item => {
            const dl = daysLeft(item)
            const urgent = dl <= settings.travelAlertDays && item.traveledOwner
            return (
              <div
                key={item.id}
                className={`flex flex-wrap items-center gap-2 rounded-md border p-3 text-sm ${urgent ? 'border-red-400 bg-red-50 dark:border-red-800 dark:bg-red-950' : 'border-border bg-card'}`}
              >
                <Badge className={urgencyColor(dl)}>
                  {dl < 0 ? `Expired ${Math.abs(dl)}d ago` : dl === 0 ? 'Due today' : `${dl} days left`}
                </Badge>
                <span className="font-medium">{item.name}</span>
                <span className="text-muted-foreground">{item.owner}</span>
                {item.volume && <span className="text-muted-foreground">{item.volume}</span>}
                <span className="text-muted-foreground">
                  {item.date} ({item.dateType})
                </span>
                {urgent && <Badge variant="destructive">Traveling</Badge>}
                <div className="ml-auto flex gap-1">
                  <Button size="sm" variant="ghost" onClick={() => mark(item.id, 'finished')} className="min-h-11">
                    Finished
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => mark(item.id, 'restocked')} className="min-h-11">
                    Restocked
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => remove(item.id)} className="min-h-11">
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}