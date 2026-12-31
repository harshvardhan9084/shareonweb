'use client'

// Watchlist — track movies and shows to watch across platforms.
// Everything stays in this tab using this browser's local storage
// (kontivo-watchlist-tracker-v1); no server involved.

import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger } from '@/components/ui/select'
import { Trash2, Download, Copy } from 'lucide-react'
import { copyWithFeedback, PrivacyStrip, downloadBlob } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { TwoStepClear } from '@/components/instant/two-step-clear'

const DEFAULTS = { platform: 'All', priority: 'All' }

const PLATFORMS = ['Netflix', 'Amazon Prime', 'Disney+', 'HBO Max', 'Hulu', 'Apple TV+', 'YouTube', 'Cinema', 'Other']
const PRIORITIES = ['High', 'Medium', 'Low']

const STORAGE_KEY = 'kontivo-watchlist-tracker-v1'

// Read the list back: every item must be an object with a numeric id, a
// non-empty title of sane length, and a platform and priority the tool
// knows; a title that fails drops the item, an unknown platform or priority
// falls back to its default, and a book that is not an object with an items
// array counts as absent.
function loadStored(): WatchItem[] | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed: unknown = JSON.parse(raw)
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return null
    const e = parsed as Record<string, unknown>
    if (!Array.isArray(e.items)) return null
    const seenIds = new Set<number>()
    const items: WatchItem[] = []
    for (const v of e.items) {
      if (typeof v !== 'object' || v === null || Array.isArray(v)) continue
      const r = v as Record<string, unknown>
      if (typeof r.title !== 'string' || r.title.length === 0) continue
      const rawId = typeof r.id === 'number' && Number.isFinite(r.id) ? r.id : Date.now() + items.length
      const id = seenIds.has(rawId) ? Date.now() + items.length : rawId
      seenIds.add(id)
      items.push({
        id,
        title: r.title.slice(0, 200),
        platform: typeof r.platform === 'string' && PLATFORMS.includes(r.platform) ? r.platform : 'Other',
        priority: typeof r.priority === 'string' && PRIORITIES.includes(r.priority) ? r.priority : 'Medium',
      })
    }
    return items
  } catch {
    return null
  }
}

interface WatchItem {
  id: number
  title: string
  platform: string
  priority: string
}

export function WatchlistTrackerTool() {
  const [items, setItems] = useState<WatchItem[]>([])
  const [loaded, setLoaded] = useState(false)
  const [title, setTitle] = useState('')
  const [platform, setPlatform] = useState('Netflix')
  const [priority, setPriority] = useState('Medium')
  const [settings, set] = useToolSettings('watchlist-tracker', DEFAULTS)
  // Armed by the clear button: the save effect skips one round so the wiped
  // key stays dead instead of being immediately rewritten with an empty list.
  const skipSaveRef = useRef(false)

  // Load once after mount, via the house deferred probe: the empty first
  // render keeps SSR and hydration identical, and the list is only restored
  // when the key actually holds one.
  useEffect(() => {
    const t = window.setTimeout(() => {
      const stored = loadStored()
      if (stored) setItems(stored)
      setLoaded(true)
    }, 0)
    return () => window.clearTimeout(t)
  }, [])

  useEffect(() => {
    if (!loaded) return
    if (skipSaveRef.current) {
      skipSaveRef.current = false
      return
    }
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ items }))
    } catch {
      /* storage full or blocked, the tab still works, it just won't persist */
    }
  }, [items, loaded])

  const addItem = useCallback(() => {
    const trimmed = title.trim()
    if (!trimmed) {
      toast.error('Enter a title first.')
      return
    }
    if (trimmed.length > 200) {
      toast.error('Title is too long (max 200 characters).')
      return
    }
    const item: WatchItem = { id: Date.now(), title: trimmed, platform, priority }
    setItems([...items, item])
    setTitle('')
    toast.success('Added to watchlist.')
  }, [title, platform, priority, items])

  const removeItem = useCallback((id: number) => {
    setItems(items.filter((i) => i.id !== id))
  }, [items])

  const clearAll = useCallback(() => {
    skipSaveRef.current = true
    try {
      window.localStorage.removeItem(STORAGE_KEY)
    } catch {
      /* blocked, the state still clears */
    }
    setItems([])
    toast.success('Watchlist cleared.')
  }, [])

  const filtered = items.filter((i) => {
    const okPlatform = settings.platform === 'All' || i.platform === settings.platform
    const okPriority = settings.priority === 'All' || i.priority === settings.priority
    return okPlatform && okPriority
  })

  const buildText = useCallback(() => {
    if (!filtered.length) {
      toast.error('Nothing to copy yet.')
      return ''
    }
    return filtered.map((i, idx) => `${idx + 1}. ${i.title} — ${i.platform} (${i.priority})`).join('\n')
  }, [filtered])

  const handleCopy = useCallback(() => {
    const text = buildText()
    if (text) copyWithFeedback(text)
  }, [buildText])

  const handleDownload = useCallback(() => {
    const text = buildText()
    if (!text) return
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, 'watchlist.txt')
  }, [buildText])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your list is saved only in this browser — nothing leaves your device." />

      <div className="grid gap-3 sm:grid-cols-[1fr_auto_auto_auto]">
        <div className="space-y-2">
          <Label htmlFor="title-input">Title</Label>
          <Input
            id="title-input"
            placeholder="Movie or show title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') addItem() }}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="platform-select">Platform</Label>
          <Select value={platform} onValueChange={setPlatform}>
            <SelectTrigger id="platform-select" className="min-h-11 w-full sm:w-40">
              {platform}
            </SelectTrigger>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="priority-select">Priority</Label>
          <Select value={priority} onValueChange={setPriority}>
            <SelectTrigger id="priority-select" className="min-h-11 w-full sm:w-32">
              {priority}
            </SelectTrigger>
          </Select>
        </div>
        <div className="flex items-end">
          <Button onClick={addItem} className="min-h-11 w-full sm:w-auto">Add</Button>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="filter-platform">Filter by platform</Label>
          <Select value={settings.platform} onValueChange={(v) => set({ platform: v })}>
            <SelectTrigger id="filter-platform" className="min-h-11 w-full">
              {settings.platform}
            </SelectTrigger>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="filter-priority">Filter by priority</Label>
          <Select value={settings.priority} onValueChange={(v) => set({ priority: v })}>
            <SelectTrigger id="filter-priority" className="min-h-11 w-full">
              {settings.priority}
            </SelectTrigger>
          </Select>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button variant="outline" size="sm" className="min-h-11" onClick={handleCopy}>
          <Copy className="mr-2 h-4 w-4" /> Copy list
        </Button>
        <Button variant="outline" size="sm" className="min-h-11" onClick={handleDownload}>
          <Download className="mr-2 h-4 w-4" /> Download .txt
        </Button>
        <TwoStepClear
          question="Clear the entire watchlist?"
          onErase={clearAll}
          className="min-h-11"
        />
      </div>

      {filtered.length === 0 ? (
        <p className="text-sm text-muted-foreground">Nothing here yet — add a title above to get started.</p>
      ) : (
        <ul className="space-y-2">
          {filtered.map((item) => (
            <li
              key={item.id}
              className="flex items-center justify-between gap-3 rounded-md border border-border bg-background p-3"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">{item.title}</p>
                <p className="text-xs text-muted-foreground">
                  {item.platform} · {item.priority} priority
                </p>
              </div>
              <Button
                variant="ghost"
                size="icon"
                className="min-h-11 min-w-11 shrink-0"
                onClick={() => removeItem(item.id)}
                aria-label={`Remove ${item.title}`}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}