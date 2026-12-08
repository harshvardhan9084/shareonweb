'use client'

// Inventory Manager — a shop-sized stock register in the browser. Items with
// SKU, unit, cost, quantity, reorder level; stock in/out as one tap; the
// low-stock list and total value update instantly; CSV export. House
// localStorage store shape (useSyncExternalStore, server snapshot = sample).

import { useCallback, useMemo, useState, useSyncExternalStore } from 'react'
import { ArrowDownToLine, ArrowUpFromLine, Download, Minus, Plus, Search, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { cn } from '@/lib/utils'

interface Item {
  id: string
  name: string
  sku: string
  unit: string // e.g. pcs, kg, box
  cost: string // per unit
  qty: number
  reorderAt: number
  note: string
  updatedAt: number
}

const LS_KEY = 'sow-inventory-v1'

function load(): Item[] | null {
  try {
    const raw = window.localStorage.getItem(LS_KEY)
    if (raw) {
      const p = JSON.parse(raw) as { items?: unknown }
      if (Array.isArray(p.items)) {
        // Defensive loader (todo-tool pattern): drop rows whose shape broke —
        // a bad qty, cost or reorderAt would poison the totals, the low-stock
        // list and the CSV export.
        const items: Item[] = []
        for (const e of p.items) {
          const it = e as Item
          if (
            typeof e === 'object' && e !== null &&
            typeof it.id === 'string' &&
            typeof it.name === 'string' &&
            typeof it.sku === 'string' &&
            typeof it.unit === 'string' &&
            typeof it.cost === 'string' &&
            typeof it.qty === 'number' && Number.isFinite(it.qty) &&
            typeof it.reorderAt === 'number' && Number.isFinite(it.reorderAt) &&
            typeof it.note === 'string' &&
            typeof it.updatedAt === 'number' && Number.isFinite(it.updatedAt)
          ) {
            items.push(it)
          }
        }
        return items
      }
    }
  } catch {
    /* storage unavailable — start with the samples */
  }
  return null
}

const SAMPLE: Item[] = [
  { id: 's1', name: 'Notebooks (200 pages)', sku: 'NB-200', unit: 'pcs', cost: '42', qty: 120, reorderAt: 30, note: 'Classmate-style, sells weekly', updatedAt: Date.now() - 86400000 },
  { id: 's2', name: 'Ball pens blue', sku: 'PEN-BLU', unit: 'pcs', cost: '8', qty: 18, reorderAt: 50, note: 'Order 200 when low', updatedAt: Date.now() - 3600000 },
  { id: 's3', name: 'A4 copier paper', sku: 'PPR-A4', unit: 'ream', cost: '210', qty: 9, reorderAt: 10, note: '', updatedAt: Date.now() - 7200000 },
  { id: 's4', name: 'Stapler pins', sku: 'STP-26', unit: 'box', cost: '25', qty: 44, reorderAt: 12, note: '', updatedAt: Date.now() - 172800000 },
]

let cache: Item[] | null = null
const listeners = new Set<() => void>()

function read(): Item[] {
  if (cache) return cache
  cache = load() ?? SAMPLE
  return cache
}

function write(next: Item[]) {
  cache = next
  try {
    window.localStorage.setItem(LS_KEY, JSON.stringify({ items: next }))
  } catch {
    /* storage full or blocked — the tab still works, it just won't persist */
  }
  for (const l of listeners) l()
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  // Cross-tab 'storage' events are not free: notifying while the cache still
  // holds the old object makes getSnapshot return the same reference, so
  // useSyncExternalStore bails out and the other tab's write never renders
  // (the next local write would then silently overwrite it). Drop the cache
  // first — the next getSnapshot re-reads storage and returns a fresh object.
  const onStorage = () => {
    cache = null
    listener()
  }
  window.addEventListener('storage', onStorage)
  return () => {
    listeners.delete(listener)
    window.removeEventListener('storage', onStorage)
  }
}

function money(n: number): string {
  return n.toLocaleString('en-IN', { maximumFractionDigits: 2 })
}

interface FormState {
  editing: string | null
  name: string
  sku: string
  unit: string
  cost: string
  reorderAt: string
  note: string
}

const emptyForm: FormState = { editing: null, name: '', sku: '', unit: 'pcs', cost: '', reorderAt: '10', note: '' }

export function InventoryManagerTool() {
  const items = useSyncExternalStore(subscribe, read, () => SAMPLE)
  const [form, setForm] = useState<FormState>(emptyForm)
  const [formOpen, setFormOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [moveQty, setMoveQty] = useState('1')

  const openForm = useCallback((item?: Item) => {
    setFormOpen(true)
    setForm(
      item
        ? { editing: item.id, name: item.name, sku: item.sku, unit: item.unit, cost: item.cost, reorderAt: String(item.reorderAt), note: item.note }
        : emptyForm,
    )
  }, [])

  const submit = useCallback(() => {
    if (!form.name.trim()) return
    const reorder = Math.max(0, Math.round(Number(form.reorderAt) || 0))
    if (form.editing) {
      write(
        items.map((it) =>
          it.id === form.editing
            ? { ...it, name: form.name.trim().slice(0, 80), sku: form.sku.trim().slice(0, 24), unit: form.unit.trim().slice(0, 12) || 'pcs', cost: form.cost.trim(), reorderAt: reorder, note: form.note.trim().slice(0, 120), updatedAt: Date.now() }
            : it,
        ),
      )
    } else {
      const item: Item = {
        id: `i${Date.now().toString(36)}`,
        name: form.name.trim().slice(0, 80),
        sku: form.sku.trim().slice(0, 24),
        unit: form.unit.trim().slice(0, 12) || 'pcs',
        cost: form.cost.trim(),
        qty: 0,
        reorderAt: reorder,
        note: form.note.trim().slice(0, 120),
        updatedAt: Date.now(),
      }
      write([item, ...items])
    }
    setFormOpen(false)
    setForm(emptyForm)
  }, [form, items])

  const move = useCallback(
    (id: string, delta: number) => {
      const step = Math.max(1, Math.round(Number(moveQty) || 1))
      write(items.map((it) => (it.id === id ? { ...it, qty: Math.max(0, it.qty + delta * step), updatedAt: Date.now() } : it)))
    },
    [items, moveQty],
  )

  const remove = useCallback(() => {
    if (!form.editing) return
    write(items.filter((it) => it.id !== form.editing))
    setFormOpen(false)
    setForm(emptyForm)
  }, [form.editing, items])

  // clear-all for the whole register
  const eraseAll = useCallback(() => write([]), [])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    const list = q
      ? items.filter((it) => it.name.toLowerCase().includes(q) || it.sku.toLowerCase().includes(q))
      : items
    // low stock surfaces on top, then freshest touches
    return [...list].sort((a, b) => {
      const la = a.qty <= a.reorderAt ? 0 : 1
      const lb = b.qty <= b.reorderAt ? 0 : 1
      if (la !== lb) return la - lb
      return b.updatedAt - a.updatedAt
    })
  }, [items, query])

  const totalValue = items.reduce((s, it) => s + it.qty * (Number(it.cost) || 0), 0)
  const lowCount = items.filter((it) => it.qty <= it.reorderAt).length

  const exportCsv = useCallback(() => {
    const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`
    const rows = items
      .slice()
      .sort((a, b) => a.name.localeCompare(b.name))
      .map((it) => [it.name, it.sku, it.qty, it.unit, it.cost, it.reorderAt, it.qty <= it.reorderAt ? 'LOW' : 'OK', it.note].map(esc).join(','))
    downloadBlob(
      new Blob(['Item,SKU,Quantity,Unit,Cost per unit,Reorder at,Status,Note\n' + rows.join('\n')], { type: 'text/csv' }),
      'inventory.csv',
    )
  }, [items])

  return (
    <div>
      {/* ------------------------------------------------------ toolbar */}
      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" className="h-9 gap-1.5" onClick={() => openForm()}>
          <Plus className="size-4" aria-hidden="true" /> Add item
        </Button>
        <Button size="sm" variant="ghost" className="h-9 gap-1.5" onClick={exportCsv} disabled={items.length === 0}>
          <Download className="size-4" aria-hidden="true" /> CSV
        </Button>
        <div className="relative ml-auto">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name or SKU"
            className="h-9 w-48 pl-8 text-sm"
            aria-label="Search items"
          />
        </div>
      </div>

      {/* ------------------------------------------------- summary strip */}
      <div className="mt-4 grid grid-cols-3 gap-3">
        <div className="rounded-xl border bg-card p-3.5">
          <p className="text-xs text-muted-foreground">Items</p>
          <p className="mt-0.5 text-lg font-bold tabular-nums">{items.length}</p>
        </div>
        <div className="rounded-xl border bg-card p-3.5">
          <p className="text-xs text-muted-foreground">Stock value</p>
          <p className="mt-0.5 text-lg font-bold tabular-nums">{money(totalValue)}</p>
        </div>
        <div className={cn('rounded-xl border bg-card p-3.5', lowCount > 0 && 'border-amber-500/50 bg-amber-500/10')}>
          <p className="text-xs text-muted-foreground">Low stock</p>
          <p className={cn('mt-0.5 text-lg font-bold tabular-nums', lowCount > 0 && 'text-amber-600')}>{lowCount}</p>
        </div>
      </div>

      {/* ------------------------------------------------------- the form */}
      {formOpen && (
        <div className="mt-4 rounded-xl border bg-card p-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <div className="sm:col-span-2 lg:col-span-1">
              <Label htmlFor="inv-name" className="text-xs font-medium text-muted-foreground">Item name</Label>
              <Input
                id="inv-name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                onKeyDown={(e) => { if (e.key === 'Enter') submit() }}
                placeholder="e.g. Ball pens blue"
                className="mt-1.5"
              />
            </div>
            <div>
              <Label htmlFor="inv-sku" className="text-xs font-medium text-muted-foreground">SKU / code</Label>
              <Input id="inv-sku" value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} placeholder="PEN-BLU" className="mt-1.5" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="inv-unit" className="text-xs font-medium text-muted-foreground">Unit</Label>
                <Input id="inv-unit" value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })} placeholder="pcs" className="mt-1.5" />
              </div>
              <div>
                <Label htmlFor="inv-cost" className="text-xs font-medium text-muted-foreground">Cost / unit</Label>
                <Input id="inv-cost" inputMode="decimal" value={form.cost} onChange={(e) => setForm({ ...form, cost: e.target.value })} placeholder="8" className="mt-1.5" />
              </div>
            </div>
            <div>
              <Label htmlFor="inv-re" className="text-xs font-medium text-muted-foreground">Reorder at (qty)</Label>
              <Input id="inv-re" inputMode="numeric" value={form.reorderAt} onChange={(e) => setForm({ ...form, reorderAt: e.target.value })} placeholder="10" className="mt-1.5" />
            </div>
            <div className="sm:col-span-2">
              <Label htmlFor="inv-note" className="text-xs font-medium text-muted-foreground">Note (optional)</Label>
              <Input id="inv-note" value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} placeholder="Supplier, shelf, ordering rule…" className="mt-1.5" />
            </div>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button size="sm" className="h-9" onClick={submit} disabled={!form.name.trim()}>
              {form.editing ? 'Save item' : 'Add item'}
            </Button>
            {form.editing && (
              <Button size="sm" variant="ghost" className="h-9 gap-1.5 text-destructive hover:text-destructive" onClick={remove}>
                <Trash2 className="size-4" aria-hidden="true" /> Delete item
              </Button>
            )}
            <Button size="sm" variant="ghost" className="h-9" onClick={() => { setFormOpen(false); setForm(emptyForm) }}>
              Cancel
            </Button>
          </div>
        </div>
      )}

      {/* ------------------------------------------------- movement size */}
      <div className="mt-4 flex items-center gap-2 text-xs text-muted-foreground">
        <span>Each tap moves</span>
        <Input
          inputMode="numeric"
          value={moveQty}
          onChange={(e) => setMoveQty(e.target.value)}
          className="h-8 w-16 text-sm"
          aria-label="Quantity per tap"
        />
        <span>units.</span>
      </div>

      {/* ---------------------------------------------------- item list */}
      {filtered.length === 0 ? (
        <p className="mt-4 rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">
          {items.length === 0 ? 'No items yet — add the first one above.' : 'Nothing matches that search.'}
        </p>
      ) : (
        <ul className="mt-4 space-y-2.5">
          {filtered.map((it) => {
            const low = it.qty <= it.reorderAt
            return (
              <li key={it.id} className={cn('rounded-xl border bg-card p-3.5', low && 'border-amber-500/50')}>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                  <div className="min-w-0 flex-1">
                    <button type="button" className="text-left text-sm font-semibold hover:underline" onClick={() => openForm(it)}>
                      {it.name}
                    </button>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {it.sku && <span className="font-mono">{it.sku} · </span>}
                      cost {money(Number(it.cost) || 0)} / {it.unit}
                      {it.note && ` · ${it.note}`}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className={cn('text-lg font-bold leading-none tabular-nums', low && 'text-amber-600')}>
                      {it.qty}
                      <span className="ml-1 text-xs font-medium text-muted-foreground">{it.unit}</span>
                    </p>
                    {low && <p className="mt-0.5 text-[11px] font-semibold text-amber-600">low — reorder at {it.reorderAt}</p>}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Button size="sm" variant="outline" className="h-9 gap-1" onClick={() => move(it.id, -1)} aria-label={`Stock out ${it.name}`}>
                      <ArrowUpFromLine className="size-3.5" aria-hidden="true" /><Minus className="size-3" aria-hidden="true" />
                    </Button>
                    <Button size="sm" variant="outline" className="h-9 gap-1" onClick={() => move(it.id, 1)} aria-label={`Stock in ${it.name}`}>
                      <ArrowDownToLine className="size-3.5" aria-hidden="true" /><Plus className="size-3" aria-hidden="true" />
                    </Button>
                  </div>
                </div>
              </li>
            )
          })}
        </ul>
      )}
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <p className="text-xs text-muted-foreground">
          Tap an item name to edit it. Low-stock items always surface on top. The register auto-saves in this browser.
        </p>
        {items.length > 0 && (
          <span className="ml-auto">
            <TwoStepClear
              question="Erase every item in the register?"
              onErase={eraseAll}
              testId="inventory-clear-all"
            />
          </span>
        )}
      </div>

      <PrivacyStrip detail="The stock register lives in this browser's localStorage — no account, no server. The CSV export is how it survives a cleared browser or reaches your accountant." />
    </div>
  )
}
