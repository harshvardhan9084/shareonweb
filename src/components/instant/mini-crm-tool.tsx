'use client'

// Mini CRM — a freelancer-sized pipeline: deals as cards across five stages,
// values and notes on each, everything in localStorage. Deals move between
// stages by dragging a card onto another stage column (HTML5 drag events) or
// via the stage dropdown on each card — the dropdown is the keyboard- and
// touch-accessible fallback and stays the source of truth. No accounts, no
// server: the owner's own rule — this is exactly the kind of tool that must
// work offline and keep its data on the device. CSV export moves the data
// out when the freelancer outgrows it.

import { useCallback, useMemo, useState, useSyncExternalStore } from 'react'
import { Plus, Trash2, Download, Search, X } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { cn } from '@/lib/utils'

interface Deal {
  id: string
  name: string
  company: string
  contact: string
  value: string
  stage: Stage
  note: string
  createdAt: number
  updatedAt: number
}

type Stage = 'lead' | 'contacted' | 'proposal' | 'won' | 'lost'

const STAGES: Array<{ id: Stage; label: string; hint: string }> = [
  { id: 'lead', label: 'Lead', hint: 'came in, not yet talked' },
  { id: 'contacted', label: 'Contacted', hint: 'first conversation happened' },
  { id: 'proposal', label: 'Proposal', hint: 'quote or proposal is out' },
  { id: 'won', label: 'Won', hint: 'paid or signed' },
  { id: 'lost', label: 'Lost', hint: 'closed without a deal' },
]

const LS_KEY = 'sow-mini-crm-v1'

// Hard cap on writes (the quotes list has the same ceiling). New deals are
// prepended, so the slice keeps the freshest 500 when the cap is hit.
const MAX_DEALS = 500

// Storage is not trusted row-by-row: a deal missing a usable id/name or
// carrying a foreign stage would render in NO column (the board filters by
// stage) and its value could poison the totals — invalid rows are dropped.
function toDeal(d: unknown): Deal | null {
  if (typeof d !== 'object' || d === null) return null
  const o = d as Record<string, unknown>
  const stage = STAGES.find((s) => s.id === o.stage)?.id
  if (!stage) return null
  if (typeof o.id !== 'string' || !o.id.trim()) return null
  if (typeof o.name !== 'string' || !o.name.trim()) return null
  const value = typeof o.value === 'string' ? o.value.trim() : typeof o.value === 'number' ? String(o.value) : ''
  if (value !== '' && !Number.isFinite(Number(value.replace(/,/g, '')))) return null
  return {
    id: o.id,
    name: o.name,
    company: typeof o.company === 'string' ? o.company : '',
    contact: typeof o.contact === 'string' ? o.contact : '',
    value,
    stage,
    note: typeof o.note === 'string' ? o.note : '',
    createdAt: typeof o.createdAt === 'number' && Number.isFinite(o.createdAt) ? o.createdAt : 0,
    updatedAt: typeof o.updatedAt === 'number' && Number.isFinite(o.updatedAt) ? o.updatedAt : 0,
  }
}

function loadDeals(): Deal[] | null {
  try {
    const raw = window.localStorage.getItem(LS_KEY)
    if (raw) {
      const p = JSON.parse(raw) as { deals?: unknown }
      if (Array.isArray(p.deals)) {
        return p.deals.map(toDeal).filter((d): d is Deal => d !== null)
      }
    }
  } catch {
    /* storage unavailable — start with the samples */
  }
  return null
}

// The localStorage-backed store, in the house's React-19 shape: the server
// snapshot is the sample board (so SSR and a fresh client agree), the client
// snapshot reads the real storage after hydration, and every mutation writes
// through and notifies. Cross-tab is NOT free: a 'storage' event must drop
// the cached board before notifying, or getSnapshot keeps returning the
// stale array and the next local write clobbers the other tab's deals (see
// subscribeCrm).
let crmCache: Deal[] | null = null
const crmListeners = new Set<() => void>()

function readCrm(): Deal[] {
  if (crmCache) return crmCache
  crmCache = loadDeals() ?? SAMPLE
  return crmCache
}

function writeCrm(next: Deal[]) {
  crmCache = next.slice(0, MAX_DEALS)
  try {
    window.localStorage.setItem(LS_KEY, JSON.stringify({ deals: crmCache }))
  } catch {
    /* storage full or blocked — the tab still works, it just won't persist */
  }
  for (const l of crmListeners) l()
}

function subscribeCrm(listener: () => void) {
  // Cross-tab sync: a 'storage' event means ANOTHER tab wrote our key. Drop
  // the cached board BEFORE notifying, or getSnapshot hands React the stale
  // array (no re-render) and the next local write silently overwrites the
  // other tab's deals.
  const onStorage = (e: StorageEvent) => {
    if (e.key !== null && e.key !== LS_KEY) return
    crmCache = null
    listener()
  }
  crmListeners.add(listener)
  window.addEventListener('storage', onStorage)
  return () => {
    crmListeners.delete(listener)
    window.removeEventListener('storage', onStorage)
  }
}

function money(n: number): string {
  return n.toLocaleString('en-IN', { maximumFractionDigits: 0 })
}

const SAMPLE: Deal[] = [
  {
    id: 'sample-1', name: 'Website redesign', company: 'Sharma Textiles',
    contact: 'priya@sharmatextiles.in', value: '45000', stage: 'proposal',
    note: 'Sent quote on Monday; she wants it before the trade show.',
    createdAt: Date.now() - 6 * 86400000, updatedAt: Date.now() - 86400000,
  },
  {
    id: 'sample-2', name: 'Logo + visiting card', company: 'Cafe Araku',
    contact: '+91 90000 00000', value: '8000', stage: 'lead',
    note: 'Walked in, said will WhatsApp the references.',
    createdAt: Date.now() - 2 * 86400000, updatedAt: Date.now() - 2 * 86400000,
  },
  {
    id: 'sample-3', name: 'Monthly social media retainer', company: 'FitFirst Gym',
    contact: 'owner@fitfirst.in', value: '18000', stage: 'won',
    note: 'Month 2 of 6. Invoice on the 1st.',
    createdAt: Date.now() - 40 * 86400000, updatedAt: Date.now() - 10 * 86400000,
  },
]

export function MiniCrmTool() {
  const deals = useSyncExternalStore(subscribeCrm, readCrm, () => SAMPLE)
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Deal | null>(null)
  const [name, setName] = useState('')
  const [company, setCompany] = useState('')
  const [contact, setContact] = useState('')
  const [value, setValue] = useState('')
  const [stage, setStage] = useState<Stage>('lead')
  const [note, setNote] = useState('')
  const [query, setQuery] = useState('')
  const [confirming, setConfirming] = useState(false)

  const persist = writeCrm

  const openForm = useCallback((deal?: Deal) => {
    setEditing(deal ?? null)
    setName(deal?.name ?? '')
    setCompany(deal?.company ?? '')
    setContact(deal?.contact ?? '')
    setValue(deal?.value ?? '')
    setStage(deal?.stage ?? 'lead')
    setNote(deal?.note ?? '')
    setFormOpen(true)
  }, [])

  const submit = useCallback(() => {
    if (!name.trim()) return
    const now = Date.now()
    const list = deals
    if (editing) {
      persist(list.map((d) =>
        d.id === editing.id
          ? { ...d, name: name.trim(), company: company.trim(), contact: contact.trim(), value: value.trim(), stage, note: note.trim(), updatedAt: now }
          : d,
      ))
    } else {
      const deal: Deal = {
        id: `d-${now}`, name: name.trim(), company: company.trim(), contact: contact.trim(),
        value: value.trim(), stage, note: note.trim(), createdAt: now, updatedAt: now,
      }
      persist([deal, ...list])
    }
    setFormOpen(false)
    setEditing(null)
  }, [editing, name, company, contact, value, stage, note, deals, persist])

  const move = useCallback((id: string, next: Stage) => {
    persist(deals.map((d) => (d.id === id ? { ...d, stage: next, updatedAt: Date.now() } : d)))
  }, [deals, persist])

  // --- drag between stages (HTML5, desktop mouse/trackpad only) ---
  // The select on each card is the accessible fallback and works everywhere
  // (keyboard, touch); drag is a convenience layered on top, never the only
  // path. dragId drives the visuals; the DataTransfer payload is the source
  // of truth on drop so the drop works even if React state lagged.
  const [dragId, setDragId] = useState<string | null>(null)
  const [overStage, setOverStage] = useState<Stage | null>(null)

  const onDealDragStart = useCallback((id: string, e: React.DragEvent<HTMLDivElement>) => {
    setDragId(id)
    e.dataTransfer.setData('text/plain', id)
    e.dataTransfer.effectAllowed = 'move'
  }, [])

  const onStageDrop = useCallback(
    (stage: Stage, e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault()
      const id = e.dataTransfer.getData('text/plain') || dragId
      if (id) move(id, stage)
      setOverStage(null)
      setDragId(null)
    },
    [dragId, move],
  )

  const remove = useCallback((id: string) => {
    const idx = deals.findIndex((d) => d.id === id)
    if (idx < 0) return
    const removed = deals[idx]
    persist(deals.filter((d) => d.id !== id))
    toast('Deal removed', {
      action: {
        label: 'Undo',
        onClick: () => {
          // Re-insert at the original index; if the board moved on, the deal
          // lands as close to it as the shorter list allows. The board groups
          // by stage, so array order is cosmetic anyway.
          const cur = readCrm()
          if (cur.some((d) => d.id === removed.id)) return
          const next = [...cur]
          next.splice(Math.min(idx, next.length), 0, removed)
          writeCrm(next)
        },
      },
      duration: 6000,
    })
  }, [deals, persist])

  const stats = useMemo(() => {
    const list = deals
    const num = (v: string) => {
      const n = Number(v.replace(/,/g, ''))
      return Number.isFinite(n) && n > 0 ? n : 0
    }
    const open = list.filter((d) => d.stage !== 'won' && d.stage !== 'lost')
    const won = list.filter((d) => d.stage === 'won')
    return {
      openValue: open.reduce((a, d) => a + num(d.value), 0),
      openCount: open.length,
      wonValue: won.reduce((a, d) => a + num(d.value), 0),
      wonCount: won.length,
    }
  }, [deals])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    const list = [...deals].sort((a, b) => b.updatedAt - a.updatedAt)
    if (!q) return list
    return list.filter((d) =>
      [d.name, d.company, d.contact, d.note].some((f) => f.toLowerCase().includes(q)),
    )
  }, [deals, query])

  const exportCsv = useCallback(() => {
    const esc = (v: string) => `"${v.replace(/"/g, '""')}"`
    const rows = [
      ['Deal', 'Company', 'Contact', 'Value', 'Stage', 'Note', 'Updated'].join(','),
      ...deals.map((d) =>
        // Value and Stage are escaped like the rest: a value such as "45,000"
        // contains a comma and would shift every following column otherwise.
        [esc(d.name), esc(d.company), esc(d.contact), esc(d.value), esc(d.stage), esc(d.note), new Date(d.updatedAt).toISOString()].join(','),
      ),
    ]
    // UTF-8 BOM first, or Excel shows mojibake for non-ASCII names/notes
    // (same pattern as the word-frequency tool's export).
    downloadBlob(new Blob([`\uFEFF${rows.join('\n')}`], { type: 'text/csv' }), 'mini-crm.csv')
  }, [deals])

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        {STAGES.map((s) => {
          const n = deals.filter((d) => d.stage === s.id).length
          return (
            <span key={s.id} className="inline-flex items-center gap-1.5 rounded-full border bg-accent/60 px-3 py-1 text-xs font-medium text-muted-foreground">
              {s.label} · {n}
            </span>
          )
        })}
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border bg-card p-4">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Open pipeline</p>
          <p className="mt-1 font-display text-2xl font-semibold">{money(stats.openValue)}</p>
          <p className="text-xs text-muted-foreground">{stats.openCount} active deal{stats.openCount === 1 ? '' : 's'}</p>
        </div>
        <div className="rounded-xl border bg-card p-4">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Won</p>
          <p className="mt-1 font-display text-2xl font-semibold text-primary">{money(stats.wonValue)}</p>
          <p className="text-xs text-muted-foreground">{stats.wonCount} won deal{stats.wonCount === 1 ? '' : 's'}</p>
        </div>
        <div className="rounded-xl border bg-card p-4">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Actions</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <Button size="sm" className="h-9 gap-1.5" onClick={() => openForm()}>
              <Plus className="size-4" aria-hidden="true" /> Add deal
            </Button>
            <Button size="sm" variant="outline" className="h-9 gap-1.5" onClick={exportCsv}>
              <Download className="size-4" aria-hidden="true" /> CSV
            </Button>
          </div>
        </div>
      </div>

      <div className="mt-4 flex items-center gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search deals, companies, contacts…"
            aria-label="Search deals"
            className="pl-9"
          />
          {query && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => setQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          )}
        </div>
        {confirming ? (
          <span className="flex items-center gap-2 text-xs">
            Erase every deal?
            <Button size="sm" variant="destructive" className="h-9" onClick={() => { persist([]); setConfirming(false) }}>
              Erase
            </Button>
            <Button size="sm" variant="ghost" className="h-9" onClick={() => setConfirming(false)}>Keep</Button>
          </span>
        ) : (
          <Button size="sm" variant="ghost" className="h-9 text-muted-foreground" onClick={() => setConfirming(true)}>
            <Trash2 className="size-4" aria-hidden="true" /> Clear all
          </Button>
        )}
      </div>

      {formOpen && (
        <div className="mt-4 rounded-xl border bg-card p-4 sm:p-5" role="form" aria-label="Deal editor">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold">{editing ? 'Edit deal' : 'New deal'}</h3>
            <Button size="sm" variant="ghost" className="h-9" onClick={() => setFormOpen(false)} aria-label="Close deal editor">
              <X className="size-4" aria-hidden="true" />
            </Button>
          </div>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <Label htmlFor="crm-name" className="text-xs font-medium text-muted-foreground">Deal name *</Label>
              <Input
                id="crm-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Website redesign"
                className="mt-1.5"
                aria-required="true"
                aria-label="Deal name (required)"
              />
            </div>
            <div>
              <Label htmlFor="crm-company" className="text-xs font-medium text-muted-foreground">Client / company</Label>
              <Input id="crm-company" value={company} onChange={(e) => setCompany(e.target.value)} placeholder="Sharma Textiles" className="mt-1.5" />
            </div>
            <div>
              <Label htmlFor="crm-contact" className="text-xs font-medium text-muted-foreground">Contact</Label>
              <Input id="crm-contact" value={contact} onChange={(e) => setContact(e.target.value)} placeholder="email or phone" className="mt-1.5" />
            </div>
            <div>
              <Label htmlFor="crm-value" className="text-xs font-medium text-muted-foreground">Deal value</Label>
              <Input id="crm-value" value={value} onChange={(e) => setValue(e.target.value)} inputMode="numeric" placeholder="45000" className="mt-1.5 font-mono" />
            </div>
          </div>
          <div className="mt-3 grid gap-3 sm:grid-cols-[auto_1fr]">
            <div>
              <Label htmlFor="crm-stage" className="text-xs font-medium text-muted-foreground">Stage</Label>
              <select
                id="crm-stage"
                value={stage}
                onChange={(e) => setStage(e.target.value as Stage)}
                className="mt-1.5 h-9 rounded-md border bg-background px-3 text-sm"
              >
                {STAGES.map((s) => (
                  <option key={s.id} value={s.id}>{s.label}</option>
                ))}
              </select>
            </div>
            <div>
              <Label htmlFor="crm-note" className="text-xs font-medium text-muted-foreground">Note</Label>
              <Textarea id="crm-note" value={note} onChange={(e) => setNote(e.target.value)} rows={2} placeholder="What happened, what is next" className="mt-1.5" />
            </div>
          </div>
          <div className="mt-3 flex gap-2">
            <Button size="sm" className="h-9" onClick={submit} disabled={!name.trim()}>
              {editing ? 'Save changes' : 'Add to pipeline'}
            </Button>
            <Button size="sm" variant="ghost" className="h-9" onClick={() => setFormOpen(false)}>Cancel</Button>
          </div>
        </div>
      )}

      {/* ------------------------------------------------- the board */}
      <p className="mt-4 text-xs text-muted-foreground">
        Drag a card onto another stage to move it (desktop mouse or trackpad) — or use the stage dropdown
        on each card, which is the keyboard- and touch-friendly path. Both do the same thing; totals and
        the CSV update with either.
      </p>
      <div className="mt-2 grid gap-3 md:grid-cols-3 xl:grid-cols-5">
        {STAGES.map((s) => {
          const col = filtered.filter((d) => d.stage === s.id)
          const isOver = dragId !== null && overStage === s.id
          const dragTarget = dragId !== null && overStage !== s.id
          return (
            <div
              key={s.id}
              data-testid="crm-stage-drop"
              data-stage={s.id}
              onDragOver={(e) => {
                if (dragId === null) return
                e.preventDefault()
                e.dataTransfer.dropEffect = 'move'
                setOverStage(s.id)
              }}
              onDragLeave={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOverStage(null)
              }}
              onDrop={(e) => onStageDrop(s.id, e)}
              className={cn(
                'rounded-xl border bg-muted/20 p-2.5 transition-colors',
                dragTarget && 'border-dashed',
                isOver && 'border-primary bg-primary/5',
              )}
            >
              <p className="px-1 pt-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground" title={s.hint}>
                {s.label} · {col.length}
              </p>
              <div
                role="list"
                aria-label={`${s.label} deals`}
                className="mt-2 space-y-2"
              >
                {col.map((d) => (
                  <div
                    key={d.id}
                    role="listitem"
                    draggable
                    onDragStart={(e) => onDealDragStart(d.id, e)}
                    onDragEnd={() => { setDragId(null); setOverStage(null) }}
                    data-testid="crm-deal-drag"
                    data-deal={d.id}
                    className={cn(
                      'rounded-lg border bg-card p-3',
                      dragId === d.id ? 'opacity-50 ring-1 ring-primary' : '',
                    )}
                  >
                    <button
                      type="button"
                      onClick={() => openForm(d)}
                      className="block w-full cursor-grab text-left active:cursor-grabbing"
                      aria-label={`Edit deal ${d.name}`}
                    >
                      <p className="text-sm font-semibold leading-snug">{d.name || 'Untitled'}</p>
                      {d.company && <p className="mt-0.5 text-xs text-muted-foreground">{d.company}</p>}
                      {d.value && Number(d.value.replace(/,/g, '')) > 0 && (
                        <p className="mt-1 font-mono text-xs font-medium text-primary">{money(Number(d.value.replace(/,/g, '')))}</p>
                      )}
                      {d.note && <p className="mt-1 line-clamp-3 text-xs leading-relaxed text-muted-foreground">{d.note}</p>}
                    </button>
                    <div className="mt-2 flex items-center gap-1.5">
                      <select
                        aria-label={`Move ${d.name} to stage`}
                        value={d.stage}
                        onChange={(e) => move(d.id, e.target.value as Stage)}
                        className="h-9 flex-1 rounded border bg-background px-1.5 text-xs"
                      >
                        {STAGES.map((st) => (
                          <option key={st.id} value={st.id}>{st.label}</option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => remove(d.id)}
                        aria-label={`Delete deal ${d.name}`}
                        className="flex size-9 items-center justify-center rounded text-muted-foreground hover:text-destructive"
                      >
                        <Trash2 className="size-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                ))}
                {col.length === 0 && (
                  <p className="px-1 pb-1 text-xs text-muted-foreground">
                    {dragTarget ? 'Drop here' : '—'}
                  </p>
                )}
              </div>
            </div>
          )
        })}
      </div>

      {deals.length === 0 && !formOpen && (
        <div className="mt-4 rounded-xl border border-dashed bg-card p-8 text-center">
          <p className="text-sm font-medium">The pipeline is empty.</p>
          <p className="mt-1 text-xs text-muted-foreground">Add your first deal — a name is all it takes to start.</p>
        </div>
      )}

      <p className={cn('mt-4 text-xs leading-relaxed text-muted-foreground')}>
        Deals live in this browser&apos;s storage on this device — clearing site data clears them, so export
        the CSV now and then if the list matters. Loading a fresh browser shows the three sample deals;
        delete or overwrite them freely.
      </p>
      <PrivacyStrip detail="Every deal, note and value stays in this browser's localStorage on this device. Nothing is uploaded, synced or backed up anywhere — the CSV export is the backup." />
    </div>
  )
}
