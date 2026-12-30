'use client'

// Pantry Expiry Radar — track shared groceries with roommates.
// Everything stays on this device: items are stored in localStorage and
// exported via CSV or clipboard text. No server, no upload.

import { useCallback, useEffect, useMemo, useState } from 'react'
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

export function SharedPantryExpiryRadarTool() {
  const [items, setItems] = useState<PantryItem[]>([])

  useEffect(() => {
    const t = setTimeout(() => {
      try {
        const raw = localStorage.getItem('shared-pantry-expiry-radar-items')
        if (raw) setItems(JSON.parse(raw) as PantryItem[])
      } catch {
        /* a blocked store means an empty list, never an error */
      }
    }, 0)
    return () => clearTimeout(t)
  }, [])
  const [name, setName] = useState('')
  const [date, setDate] = useState('')
  const [dateType, setDateType] = useState<'expiry' | 'opened'>('expiry')
  const [owner, setOwner] = useState(DEFAULTS.owner)
  const [volume, setVolume] = useState('')
  const [traveledOwner, setTraveledOwner] = useState(false)
  const [settings, set] = useToolSettings('shared-pantry-expiry-radar', DEFAULTS)

  const persist = useCallback((next: PantryItem[]) => {
    setItems(next)
    try {
      localStorage.setItem('shared-pantry-expiry-radar-items', JSON.stringify(next))
    } catch {
      // storage full — still keep in-memory state
    }
  }, [])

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
    persist([...items, item])
    setName('')
    setDate('')
    setVolume('')
    setTraveledOwner(false)
    toast.success(`Added ${trimmed}.`)
  }, [name, date, dateType, owner, volume, traveledOwner, items, persist])

  const mark = useCallback((id: string, status: 'finished' | 'restocked') => {
    persist(items.map(i => i.id === id ? { ...i, status } : i))
    toast.success(status === 'finished' ? 'Marked finished.' : 'Marked restocked.')
  }, [items, persist])

  const remove = useCallback((id: string) => {
    persist(items.filter(i => i.id !== id))
  }, [items, persist])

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
          onErase={() => persist([])}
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