'use client'

// Expense Tracker — the browser is the ledger. Expenses with category, date
// and note; month view with totals and category bars; a monthly budget with a
// live progress line; CSV export. House localStorage store shape
// (useSyncExternalStore, server snapshot = sample, cross-tab events free).

import { useCallback, useMemo, useState, useSyncExternalStore } from 'react'
import { ChevronLeft, ChevronRight, Download, Plus, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { cn } from '@/lib/utils'

interface Expense {
  id: string
  date: string // yyyy-mm-dd
  amount: number // rupees/whatever — plain number
  category: string
  note: string
}

const CATEGORIES = [
  { id: 'food', label: 'Food', color: '#0f766e' },
  { id: 'transport', label: 'Transport', color: '#b45309' },
  { id: 'bills', label: 'Bills', color: '#be185d' },
  { id: 'shopping', label: 'Shopping', color: '#7c3aed' },
  { id: 'health', label: 'Health', color: '#dc2626' },
  { id: 'education', label: 'Education', color: '#0e7490' },
  { id: 'fun', label: 'Fun', color: '#c2410c' },
  { id: 'home', label: 'Home', color: '#4d7c0f' },
  { id: 'gifts', label: 'Gifts', color: '#a21caf' },
  { id: 'travel', label: 'Travel', color: '#1d4ed8' },
  { id: 'fees', label: 'Fees & charges', color: '#57534e' },
  { id: 'other', label: 'Other', color: '#6b7280' },
] as const

const catColor = (id: string) => CATEGORIES.find((c) => c.id === id)?.color ?? '#6b7280'
const catLabel = (id: string) => CATEGORIES.find((c) => c.id === id)?.label ?? 'Other'

const LS_KEY = 'sow-expense-tracker-v1'

interface Stored { expenses: Expense[]; budget: number }

const today = () => new Date().toISOString().slice(0, 10)
const monthKey = (date: string) => date.slice(0, 7) // yyyy-mm

function monthLabel(key: string): string {
  const [y, m] = key.split('-').map(Number)
  return new Date(y, m - 1, 1).toLocaleString('en', { month: 'long', year: 'numeric' })
}

function shiftMonth(key: string, delta: number): string {
  const [y, m] = key.split('-').map(Number)
  const d = new Date(y, m - 1 + delta, 1)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

function load(): Stored | null {
  try {
    const raw = window.localStorage.getItem(LS_KEY)
    if (raw) {
      const p = JSON.parse(raw) as Stored
      if (Array.isArray(p.expenses)) return { expenses: p.expenses, budget: Number(p.budget) || 0 }
    }
  } catch {
    /* storage unavailable — start with the samples */
  }
  return null
}

const SAMPLE: Expense[] = [
  { id: 's1', date: today(), amount: 180, category: 'food', note: 'Lunch + chai' },
  { id: 's2', date: today(), amount: 60, category: 'transport', note: 'Auto to the office' },
  { id: 's3', date: today(), amount: 1499, category: 'bills', note: 'Broadband monthly' },
  { id: 's4', date: today(), amount: 450, category: 'fun', note: 'Movie night' },
]

let cache: Stored | null = null
const listeners = new Set<() => void>()

function read(): Stored {
  if (cache) return cache
  cache = load() ?? { expenses: SAMPLE, budget: 8000 }
  return cache
}

function write(next: Stored) {
  cache = next
  try {
    window.localStorage.setItem(LS_KEY, JSON.stringify(next))
  } catch {
    /* storage full or blocked — the tab still works, it just won't persist */
  }
  for (const l of listeners) l()
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  window.addEventListener('storage', listener)
  return () => {
    listeners.delete(listener)
    window.removeEventListener('storage', listener)
  }
}

function money(n: number): string {
  return n.toLocaleString('en-IN', { maximumFractionDigits: 0 })
}

export function ExpenseTrackerTool() {
  const store = useSyncExternalStore(subscribe, read, () => ({ expenses: SAMPLE, budget: 8000 }))
  const [amount, setAmount] = useState('')
  const [category, setCategory] = useState<string>('food')
  const [date, setDate] = useState(today())
  const [note, setNote] = useState('')
  const [budgetDraft, setBudgetDraft] = useState('')
  const [budgetOpen, setBudgetOpen] = useState(false)
  const [viewMonth, setViewMonth] = useState(monthKey(today()))

  const add = useCallback(() => {
    const amt = Number(amount)
    if (!amt || amt <= 0) return
    const e: Expense = {
      id: `e${Date.now().toString(36)}`,
      date: /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : today(),
      amount: Math.round(amt * 100) / 100,
      category,
      note: note.trim().slice(0, 120),
    }
    write({ ...store, expenses: [e, ...store.expenses] })
    setAmount('')
    setNote('')
  }, [amount, category, date, note, store])

  const remove = useCallback(
    (id: string) => write({ ...store, expenses: store.expenses.filter((e) => e.id !== id) }),
    [store],
  )

  const saveBudget = useCallback(() => {
    const b = Number(budgetDraft)
    write({ ...store, budget: b > 0 ? Math.round(b) : 0 })
    setBudgetOpen(false)
  }, [budgetDraft, store])

  const monthExpenses = useMemo(
    () =>
      store.expenses
        .filter((e) => monthKey(e.date) === viewMonth)
        .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0)),
    [store.expenses, viewMonth],
  )

  const total = monthExpenses.reduce((s, e) => s + e.amount, 0)

  const byCategory = useMemo(() => {
    const sums = new Map<string, number>()
    for (const e of monthExpenses) sums.set(e.category, (sums.get(e.category) ?? 0) + e.amount)
    return [...sums.entries()]
      .map(([cat, sum]) => ({ cat, sum, pct: total > 0 ? (sum / total) * 100 : 0 }))
      .sort((a, b) => b.sum - a.sum)
  }, [monthExpenses, total])

  const top = byCategory[0]
  const budgetPct = store.budget > 0 ? (total / store.budget) * 100 : 0
  const overBudget = store.budget > 0 && total > store.budget

  const exportCsv = useCallback(() => {
    const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`
    const rows = store.expenses
      .slice()
      .sort((a, b) => (a.date < b.date ? -1 : 1))
      .map((e) => [e.date, catLabel(e.category), e.amount, e.note].map(esc).join(','))
    downloadBlob(
      new Blob(['Date,Category,Amount,Note\n' + rows.join('\n')], { type: 'text/csv' }),
      'expenses.csv',
    )
  }, [store.expenses])

  return (
    <div>
      {/* ------------------------------------------------------ add form */}
      <div className="rounded-xl border bg-card p-4">
        <div className="grid gap-3 sm:grid-cols-[110px_1fr_150px_auto]">
          <div>
            <Label htmlFor="et-amount" className="text-xs font-medium text-muted-foreground">Amount</Label>
            <Input
              id="et-amount"
              inputMode="decimal"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') add() }}
              placeholder="0"
              className="mt-1.5"
              aria-label="Amount"
            />
          </div>
          <div>
            <Label htmlFor="et-cat" className="text-xs font-medium text-muted-foreground">Category</Label>
            <select
              id="et-cat"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="mt-1.5 h-10 w-full rounded-md border bg-background px-3 text-sm"
            >
              {CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>{c.label}</option>
              ))}
            </select>
          </div>
          <div>
            <Label htmlFor="et-date" className="text-xs font-medium text-muted-foreground">Date</Label>
            <Input
              id="et-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="mt-1.5"
              aria-label="Date"
            />
          </div>
          <div className="flex items-end">
            <Button className="h-10 w-full gap-1.5 sm:w-auto" onClick={add} disabled={!Number(amount)}>
              <Plus className="size-4" aria-hidden="true" /> Add
            </Button>
          </div>
        </div>
        <Input
          value={note}
          onChange={(e) => setNote(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') add() }}
          placeholder="Note (optional) — what was it for?"
          className="mt-3"
          maxLength={120}
          aria-label="Note (optional)"
        />
      </div>

      {/* --------------------------------------------- month + budget */}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-1">
          <Button size="sm" variant="outline" className="h-9 w-9 p-0" onClick={() => setViewMonth(shiftMonth(viewMonth, -1))} aria-label="Previous month">
            <ChevronLeft className="size-4" aria-hidden="true" />
          </Button>
          <span className="min-w-40 text-center text-sm font-semibold">{monthLabel(viewMonth)}</span>
          <Button size="sm" variant="outline" className="h-9 w-9 p-0" onClick={() => setViewMonth(shiftMonth(viewMonth, 1))} aria-label="Next month">
            <ChevronRight className="size-4" aria-hidden="true" />
          </Button>
        </div>
        <span className="ml-auto text-sm">
          Spent this month: <strong>{money(total)}</strong>
        </span>
        <Button size="sm" variant="outline" className="h-9" onClick={() => { setBudgetDraft(String(store.budget || '')); setBudgetOpen((o) => !o) }}>
          {store.budget > 0 ? `Budget ${money(store.budget)}` : 'Set budget'}
        </Button>
        <Button size="sm" variant="ghost" className="h-9 gap-1.5" onClick={exportCsv}>
          <Download className="size-3.5" aria-hidden="true" /> CSV
        </Button>
      </div>

      {budgetOpen && (
        <div className="mt-3 flex items-end gap-2 rounded-xl border bg-card p-4">
          <div className="w-48">
            <Label htmlFor="et-budget" className="text-xs font-medium text-muted-foreground">Monthly budget</Label>
            <Input
              id="et-budget"
              inputMode="decimal"
              value={budgetDraft}
              onChange={(e) => setBudgetDraft(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') saveBudget() }}
              placeholder="e.g. 8000"
              className="mt-1.5"
              aria-label="Monthly budget amount"
            />
          </div>
          <Button size="sm" className="h-10" onClick={saveBudget}>Save</Button>
          {store.budget > 0 && (
            <Button size="sm" variant="ghost" className="h-10" onClick={() => { write({ ...store, budget: 0 }); setBudgetOpen(false) }}>
              Remove
            </Button>
          )}
        </div>
      )}

      {store.budget > 0 && (
        <div className="mt-4">
          <div className="flex items-center justify-between text-xs">
            <span className="text-muted-foreground">
              {money(total)} of {money(store.budget)}
              {overBudget ? ` — over by ${money(total - store.budget)}` : ` — ${money(Math.max(store.budget - total, 0))} left`}
            </span>
            <span className={cn('font-semibold', overBudget && 'text-destructive')}>
              {Math.round(budgetPct)}%
            </span>
          </div>
          <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-muted">
            <div
              className={cn('h-full rounded-full transition-all', overBudget ? 'bg-destructive' : 'bg-primary')}
              style={{ width: `${Math.min(budgetPct, 100)}%` }}
              role="progressbar"
              aria-valuenow={Math.round(budgetPct)}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Budget used"
            />
          </div>
          {overBudget && (
            <p className="mt-1.5 text-xs font-medium text-destructive">Over budget for {monthLabel(viewMonth)}.</p>
          )}
        </div>
      )}

      {/* ------------------------------------------------ breakdown bars */}
      {byCategory.length > 0 && (
        <div className="mt-5 rounded-xl border bg-card p-4">
          <p className="text-sm font-semibold">Where it went</p>
          <div className="mt-3 space-y-2.5">
            {byCategory.map(({ cat, sum, pct }) => (
              <div key={cat}>
                <div className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-1.5">
                    <span className="size-2.5 rounded-full" style={{ backgroundColor: catColor(cat) }} aria-hidden="true" />
                    {catLabel(cat)}
                  </span>
                  <span className="text-muted-foreground">
                    {money(sum)} · {Math.round(pct)}%
                  </span>
                </div>
                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-muted">
                  <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: catColor(cat) }} />
                </div>
              </div>
            ))}
          </div>
          {top && (
            <p className="mt-3 text-xs text-muted-foreground">
              Top spend: {catLabel(top.cat)} — {money(top.sum)} this month.
            </p>
          )}
        </div>
      )}

      {/* ------------------------------------------------------ the list */}
      <div className="mt-5">
        {monthExpenses.length === 0 ? (
          <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">
            Nothing logged in {monthLabel(viewMonth)} yet. Add the first spend above — or browse other months with
            the arrows.
          </p>
        ) : (
          <ul className="divide-y rounded-xl border bg-card">
            {monthExpenses.map((e) => (
              <li key={e.id} className="flex items-center gap-3 px-4 py-3">
                <span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: catColor(e.category) }} aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm">
                    {e.note || catLabel(e.category)}
                    <span className="ml-2 text-xs text-muted-foreground">{catLabel(e.category)} · {e.date.slice(5)}</span>
                  </p>
                </div>
                <span className="text-sm font-semibold tabular-nums">{money(e.amount)}</span>
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-8 w-8 shrink-0 p-0 text-muted-foreground hover:text-destructive"
                  onClick={() => remove(e.id)}
                  aria-label={`Delete expense: ${e.note || catLabel(e.category)}, ${money(e.amount)}`}
                >
                  <Trash2 className="size-4" aria-hidden="true" />
                </Button>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-3 text-xs text-muted-foreground">
          {store.expenses.length} expenses in the ledger · auto-saves in this browser · CSV exports everything.
        </p>
      </div>

      <PrivacyStrip detail="The ledger lives in this browser's localStorage — no account, no sync, no server. The CSV export is how it survives a cleared browser or moves to another device." />
    </div>
  )
}
