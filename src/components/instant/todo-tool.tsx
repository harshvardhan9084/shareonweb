'use client'

// Checklist — a local to-do list that persists in this browser's
// localStorage. Inline editing, four filters, per-item priority flags with an
// optional sort-by-priority, drag-to-reorder plus button fallbacks for touch
// and keyboards, done-counter, clear-completed, and a "copy as Markdown"
// export. The list lives on this device only — there is no account, no sync,
// no server round-trip.

import { useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { ArrowDown, ArrowUp, Check, Copy, Flag, Pencil, Plus, Trash2 } from 'lucide-react'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { cn } from '@/lib/utils'

type Priority = 'high' | 'normal' | 'low'

interface Item {
  id: string
  text: string
  done: boolean
  createdAt: number
  priority: Priority
}

const STORAGE_KEY = 'kontivo-checklist-v1'
type Filter = 'all' | 'active' | 'done'

// Q1 settings memory — the ITEMS persist under the key above (their own
// store); what lives under sow-todo-settings-v1 is the UI preferences only:
// the active filter and the priority-sort toggle. Nothing about the item
// text is written to the settings key.
interface TodoSettings {
  filter: Filter
  sortByPriority: boolean
}

const DEFAULTS: TodoSettings = {
  filter: 'all',
  sortByPriority: false,
}

/** Sort order for the priority sort: high first, then normal, then low. */
const PRIORITY_RANK: Record<Priority, number> = { high: 0, normal: 1, low: 2 }

function loadItems(): Item[] | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return null
    const items: Item[] = []
    for (const e of parsed) {
      if (
        typeof e === 'object' && e !== null &&
        typeof (e as Item).id === 'string' &&
        typeof (e as Item).text === 'string' &&
        typeof (e as Item).done === 'boolean'
      ) {
        items.push({
          id: (e as Item).id,
          text: (e as Item).text,
          done: (e as Item).done,
          createdAt: typeof (e as Item).createdAt === 'number' ? (e as Item).createdAt : Date.now(),
          // items stored before priorities existed come back as 'normal'
          priority:
            (e as Item).priority === 'high' || (e as Item).priority === 'low' ? (e as Item).priority : 'normal',
        })
      }
    }
    return items
  } catch {
    return null
  }
}

// The localStorage-backed store. useSyncExternalStore is the React-19-correct
// way to read it: the server snapshot is an empty list (so SSR and the first
// client render agree), the client snapshot reads the real storage after
// hydration, and every mutation writes through and notifies. Cross-tab
// 'storage' events are wired in subscribe — they drop the cached snapshot
// first so the next read re-parses what the other tab wrote; without that
// invalidation React would compare against the stale object, bail out, and
// this tab's next write would persist its stale view over their change.
const EMPTY: Item[] = []
let cachedSnapshot: Item[] | null = null
const listeners = new Set<() => void>()

function readStore(): Item[] {
  if (cachedSnapshot) return cachedSnapshot
  cachedSnapshot = loadItems() ?? EMPTY
  return cachedSnapshot
}

function writeStore(items: Item[]) {
  cachedSnapshot = items
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items))
  } catch {
    /* storage full or blocked — the tab still works, it just won't persist */
  }
  for (const l of listeners) l()
}

function subscribeStore(listener: () => void) {
  listeners.add(listener)
  // A 'storage' event reaches this tab only when ANOTHER tab wrote the key:
  // invalidate the cache so getSnapshot does a fresh read, then notify.
  const onStorage = () => {
    cachedSnapshot = null
    listener()
  }
  window.addEventListener('storage', onStorage)
  return () => {
    listeners.delete(listener)
    window.removeEventListener('storage', onStorage)
  }
}

export function TodoTool() {
  // Server snapshot: the empty list (SSR and first client render match);
  // the real persisted list arrives with the client snapshot after hydration.
  const items = useSyncExternalStore(subscribeStore, readStore, () => EMPTY)
  const [settings, set] = useToolSettings<TodoSettings>('todo', DEFAULTS)
  const filter = settings.filter
  // display-order only — the stored order and manual reorder are untouched
  const sortByPriority = settings.sortByPriority
  const [draft, setDraft] = useState('')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editingText, setEditingText] = useState('')
  const [copied, setCopied] = useState(false)
  // The dragged item lives in state, not a ref — the className needs it at
  // render time and the react-hooks/refs rule is right about that.
  const [draggingId, setDraggingId] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const add = () => {
    const text = draft.trim()
    if (!text) return
    writeStore([
      ...items,
      { id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, text, done: false, createdAt: Date.now(), priority: 'normal' },
    ])
    setDraft('')
    inputRef.current?.focus()
  }

  const toggle = (id: string) =>
    writeStore(items.map((it) => (it.id === id ? { ...it, done: !it.done } : it)))

  const remove = (id: string) => writeStore(items.filter((it) => it.id !== id))

  // high → normal → low → high; a plain flag stored with the item
  const cyclePriority = (id: string) => {
    const next: Record<Priority, Priority> = { high: 'normal', normal: 'low', low: 'high' }
    writeStore(items.map((it) => (it.id === id ? { ...it, priority: next[it.priority] } : it)))
  }

  const startEdit = (it: Item) => {
    setEditingId(it.id)
    setEditingText(it.text)
  }

  const commitEdit = () => {
    const text = editingText.trim()
    if (editingId && text) writeStore(items.map((it) => (it.id === editingId ? { ...it, text } : it)))
    setEditingId(null)
    setEditingText('')
  }

  const move = (id: string, dir: -1 | 1) => {
    const idx = items.findIndex((it) => it.id === id)
    const to = idx + dir
    if (idx < 0 || to < 0 || to >= items.length) return
    const next = [...items]
    ;[next[idx], next[to]] = [next[to], next[idx]]
    writeStore(next)
  }

  const onDropOver = (targetId: string) => {
    const from = draggingId
    setDraggingId(null)
    if (!from || from === targetId) return
    const fromIdx = items.findIndex((it) => it.id === from)
    const toIdx = items.findIndex((it) => it.id === targetId)
    if (fromIdx < 0 || toIdx < 0) return
    const next = [...items]
    const [moved] = next.splice(fromIdx, 1)
    next.splice(toIdx, 0, moved)
    writeStore(next)
  }

  const visible = useMemo(() => {
    const base =
      filter === 'active' ? items.filter((it) => !it.done) : filter === 'done' ? items.filter((it) => it.done) : items
    if (!sortByPriority) return base
    // stable: high first, then normal, then low; createdAt breaks ties
    return [...base].sort(
      (a, b) => PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority] || a.createdAt - b.createdAt,
    )
  }, [items, filter, sortByPriority])

  const doneCount = items.filter((it) => it.done).length

  const copyMarkdown = async () => {
    const md = items.map((it) => `- [${it.done ? 'x' : ' '}] ${it.text}`).join('\n')
    try {
      await navigator.clipboard.writeText(md || '- [ ] (empty list)')
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1600)
    } catch {
      /* clipboard denied — items stay visible for manual copy */
    }
  }

  return (
    <div className="space-y-4">
      <div className="rounded-xl border bg-card p-4 sm:p-5">
        <div className="flex items-center gap-2">
          <div className="flex-1">
            <Label htmlFor="todo-input" className="sr-only">New item</Label>
            <input
              id="todo-input"
              ref={inputRef}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && add()}
              placeholder="What needs doing? Type and press Enter"
              className="h-11 w-full rounded-md border bg-background px-3.5 text-base"
              aria-label="New checklist item"
            />
          </div>
          <Button type="button" onClick={add} disabled={!draft.trim()}>
            <Plus className="size-4" aria-hidden="true" /> Add
          </Button>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          {(
            [
              ['all', 'All'],
              ['active', 'Active'],
              ['done', 'Done'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => set({ filter: key })}
              aria-pressed={filter === key}
              className={cn(
                'rounded-full border px-3 py-1.5 text-xs font-medium transition-colors',
                filter === key ? 'border-primary bg-primary text-primary-foreground' : 'bg-background hover:bg-muted',
              )}
            >
              {label === 'Done' ? `Done (${doneCount})` : label}
            </button>
          ))}
          <span className="ml-auto text-xs text-muted-foreground">
            {items.length === 0 ? 'empty' : `${items.length - doneCount} of ${items.length} open`}
          </span>
          <label className="flex items-center gap-2.5 text-xs text-muted-foreground">
            <Switch
              checked={sortByPriority}
              onCheckedChange={(v) => set({ sortByPriority: v })}
              data-testid="todo-sort-priority"
              aria-label="Sort by priority"
            />
            Sort by priority
          </label>
        </div>

        <ul className="mt-3 space-y-1.5" aria-label="Checklist">
          {visible.length === 0 ? (
            <li className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground" data-testid="todo-empty">
              {items.length === 0
                ? 'Nothing yet — add your first item above. The list is saved in this browser and survives reloads.'
                : filter === 'done'
                  ? 'Nothing completed yet — it will show up here as you tick things off.'
                  : 'Everything on the list is done. Clear the completed to start fresh.'}
            </li>
          ) : (
            visible.map((it) => (
              <li
                key={it.id}
                draggable={editingId !== it.id && !sortByPriority}
                onDragStart={() => setDraggingId(it.id)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => onDropOver(it.id)}
                className={cn(
                  'group flex items-center gap-2 rounded-lg border bg-background px-2 py-2',
                  draggingId === it.id && 'opacity-50',
                )}
                data-testid="todo-item"
              >
                <button
                  type="button"
                  onClick={() => toggle(it.id)}
                  aria-label={it.done ? `Mark ${it.text} as open` : `Mark ${it.text} as done`}
                  aria-pressed={it.done}
                  className={cn(
                    'flex size-5 shrink-0 items-center justify-center rounded-full border transition-colors',
                    it.done ? 'border-primary bg-primary text-primary-foreground' : 'hover:border-primary',
                  )}
                >
                  {it.done && <Check className="size-3" aria-hidden="true" />}
                </button>
                {editingId === it.id ? (
                  <input
                    autoFocus
                    value={editingText}
                    onChange={(e) => setEditingText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') commitEdit()
                      if (e.key === 'Escape') setEditingId(null)
                    }}
                    onBlur={commitEdit}
                    aria-label="Edit item text"
                    className="h-8 flex-1 rounded-md border bg-background px-2 text-sm"
                  />
                ) : (
                  <span
                    onDoubleClick={() => startEdit(it)}
                    className={cn(
                      'flex-1 cursor-default text-sm leading-relaxed',
                      it.done && 'text-muted-foreground line-through',
                    )}
                    title="Double-click to edit"
                  >
                    {it.text}
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => cyclePriority(it.id)}
                  data-testid={`todo-priority-${it.id}`}
                  aria-label={`${it.text}: priority ${it.priority} — click to change`}
                  title={`Priority ${it.priority} — click to change`}
                  className={cn(
                    'flex size-9 items-center justify-center rounded-md transition-colors hover:bg-muted',
                    it.priority === 'high' && 'text-destructive',
                    it.priority === 'low' && 'text-muted-foreground',
                  )}
                >
                  <Flag className={cn('size-3.5', it.priority === 'high' && 'fill-current')} aria-hidden="true" />
                </button>
                <span className="flex shrink-0 items-center gap-1.5 opacity-100 transition-opacity md:opacity-0 md:group-hover:opacity-100 md:focus-within:opacity-100">
                  {editingId !== it.id && (
                    <button type="button" onClick={() => startEdit(it)} aria-label={`Edit ${it.text}`} className="flex size-9 items-center justify-center rounded-md text-muted-foreground hover:bg-muted">
                      <Pencil className="size-3.5" aria-hidden="true" />
                    </button>
                  )}
                  {/* while the priority sort is on it owns the order, so the
                      manual move buttons step aside instead of pretending */}
                  {!sortByPriority && (
                    <>
                      <button type="button" onClick={() => move(it.id, -1)} aria-label={`Move ${it.text} up`} className="flex size-9 items-center justify-center rounded-md text-muted-foreground hover:bg-muted">
                        <ArrowUp className="size-3.5" aria-hidden="true" />
                      </button>
                      <button type="button" onClick={() => move(it.id, 1)} aria-label={`Move ${it.text} down`} className="flex size-9 items-center justify-center rounded-md text-muted-foreground hover:bg-muted">
                        <ArrowDown className="size-3.5" aria-hidden="true" />
                      </button>
                    </>
                  )}
                  <button type="button" onClick={() => remove(it.id)} aria-label={`Delete ${it.text}`} className="flex size-9 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-destructive">
                    <Trash2 className="size-3.5" aria-hidden="true" />
                  </button>
                </span>
              </li>
            ))
          )}
        </ul>

        <div className="mt-3 flex flex-wrap gap-2 border-t pt-3">
          <Button type="button" variant="outline" size="sm" onClick={() => writeStore(items.filter((it) => !it.done))} disabled={doneCount === 0}>
            Clear completed ({doneCount})
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={() => void copyMarkdown()} disabled={items.length === 0}>
            <Copy className="size-3.5" aria-hidden="true" />
            {copied ? 'Copied' : 'Copy as Markdown'}
          </Button>
          {items.length > 0 && (
            <TwoStepClear
              question="Delete every item on the list?"
              onErase={() => writeStore([])}
              trigger="Delete everything"
              testId="todo-clear-all"
            />
          )}
        </div>
      </div>

      <PrivacyStrip detail="The list persists in this browser's localStorage (key kontivo-checklist-v1) — that is the entire storage system for your items: no account, no sync, no server; clear your browser data or use Delete everything, and it is gone. Your view preferences (filter, sort by priority) persist separately as sow-todo-settings-v1 and contain no item text." />
    </div>
  )
}
