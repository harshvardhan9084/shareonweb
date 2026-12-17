'use client'

// Expense Tracker — the browser is the ledger. Expenses with category, date
// and note; month view with totals and category bars; a monthly budget with a
// live progress line; CSV export; and a Splitwise-style settle-up for shared
// costs (members, per-expense payer, equal-split net balances, minimal
// transfer suggestions). House localStorage store shape (useSyncExternalStore):
// the server snapshot is a clock-free constant (never the dated SAMPLE), and
// cross-tab 'storage' events drop the module cache before notifying — the
// next read re-loads storage, so the other tab's writes actually render.

import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import { ChevronLeft, ChevronRight, Download, Plus, Trash2, X } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { downloadBlob, PrivacyStrip, todayYMD } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { cn } from '@/lib/utils'

interface Expense {
  id: string
  date: string // yyyy-mm-dd
  amount: number // rupees/whatever — plain number
  category: string
  note: string
  /** Optional settle-up tag: which member paid. Undefined = personal expense
   *  that stays OUT of the settle-up math entirely. */
  payer?: string
}

/** Settle-up members — the people among whom payer-tagged expenses are split
 *  equally. Capped at 12; names are trimmed to 24 chars. */
type Members = string[]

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

const MAX_MEMBERS = 12

interface Stored { expenses: Expense[]; budget: number; members: Members }

const monthKey = (date: string) => date.slice(0, 7) // yyyy-mm

function monthLabel(key: string): string {
  if (!key) return '—' // neutral pre-fill — the real month fills after mount
  const [y, m] = key.split('-').map(Number)
  return new Date(y, m - 1, 1).toLocaleString('en', { month: 'long', year: 'numeric' })
}

function shiftMonth(key: string, delta: number): string {
  const [y, m] = key.split('-').map(Number)
  const d = new Date(y, m - 1 + delta, 1)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

function normalizeMembers(v: unknown): Members {
  if (!Array.isArray(v)) return []
  const seen = new Set<string>()
  for (const m of v) {
    if (typeof m !== 'string') continue
    const name = m.trim().slice(0, 24)
    if (name) seen.add(name)
  }
  return [...seen].slice(0, MAX_MEMBERS)
}

/** Storage is not trusted row-by-row: a foreign id/date/amount would crash
 *  monthKey or poison the totals — invalid rows are dropped. Categories keep
 *  their existing gray-"Other" fallback; members and payer are normalized
 *  by the caller. */
function toExpense(e: unknown): Expense | null {
  if (typeof e !== 'object' || e === null) return null
  const o = e as Record<string, unknown>
  if (typeof o.id !== 'string' || !o.id) return null
  if (typeof o.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(o.date)) return null
  const amount = typeof o.amount === 'number' ? o.amount : Number(o.amount)
  if (!Number.isFinite(amount) || amount <= 0) return null
  return {
    id: o.id,
    date: o.date,
    amount: Math.round(amount * 100) / 100,
    category: typeof o.category === 'string' ? o.category : 'other',
    note: typeof o.note === 'string' ? o.note : '',
    payer: typeof o.payer === 'string' && o.payer.trim() ? o.payer.trim() : undefined,
  }
}

function load(): Stored | null {
  try {
    const raw = window.localStorage.getItem(LS_KEY)
    if (raw) {
      const p = JSON.parse(raw) as Stored
      if (Array.isArray(p.expenses)) {
        // Older payloads predate `members` and `payer` — normalize, don't
        // trust; malformed rows are dropped outright (see toExpense).
        return {
          expenses: p.expenses.map(toExpense).filter((e): e is Expense => e !== null),
          budget: Number(p.budget) || 0,
          members: normalizeMembers(p.members),
        }
      }
    }
  } catch {
    /* storage unavailable — start with the samples */
  }
  return null
}

const SAMPLE: Expense[] = [
  { id: 's1', date: todayYMD(), amount: 180, category: 'food', note: 'Lunch + chai' },
  { id: 's2', date: todayYMD(), amount: 60, category: 'transport', note: 'Auto to the office' },
  { id: 's3', date: todayYMD(), amount: 1499, category: 'bills', note: 'Broadband monthly' },
  { id: 's4', date: todayYMD(), amount: 450, category: 'fun', note: 'Movie night' },
]

const SAMPLE_STATE: Stored = { expenses: SAMPLE, budget: 8000, members: [] }

// Server snapshot — a clock-free constant. SAMPLE evaluates todayYMD() at
// module scope, so handing it to getServerSnapshot baked build-day dates
// into the prerendered ledger ({e.date.slice(5)} on every row). The client
// snapshot may still fall back to SAMPLE_STATE (a fresh visitor gets the
// samples rendered with their own clock after hydration); only the server
// snapshot must stay neutral.
const EMPTY_STATE: Stored = { expenses: [], budget: 0, members: [] }

let cache: Stored | null = null
const listeners = new Set<() => void>()

function read(): Stored {
  if (cache) return cache
  cache = load() ?? SAMPLE_STATE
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
  // Cross-tab sync: a 'storage' event means ANOTHER tab wrote our key. Drop
  // the cached state BEFORE notifying, or getSnapshot hands React the stale
  // object (no re-render) and the next local write silently overwrites the
  // other tab's ledger.
  const onStorage = (e: StorageEvent) => {
    if (e.key !== null && e.key !== LS_KEY) return
    cache = null
    listener()
  }
  listeners.add(listener)
  window.addEventListener('storage', onStorage)
  return () => {
    listeners.delete(listener)
    window.removeEventListener('storage', onStorage)
  }
}

function money(n: number): string {
  return n.toLocaleString('en-IN', { maximumFractionDigits: 0 })
}

/** Settle-up amounts keep paise — shares divide, so whole-rupee display would
 *  hide real cents. Shows up to 2 decimals, none when whole. */
function money2(n: number): string {
  return n.toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 2 })
}

// ---------------------------------------------------------------- settle-up
//
// The Splitwise hook, rebuilt honestly:
//
// 1. SCOPE — every expense that HAS a payer (and whose payer is still a
//    member) is a shared cost; expenses without a payer are personal and stay
//    outside the math entirely. All months count — month tabs don't change
//    these numbers (stated in the UI too).
// 2. SPLIT — every shared cost is divided EQUALLY among ALL members; there is
//    no per-expense participant picking yet ("equal split — unequal shares are
//    not supported yet", as the UI says).
// 3. NET — net[member] = paid − share. Negative = that member owes the pot;
//    positive = the pot owes them.
// 4. SUGGESTIONS — greedy netting: repeatedly match the LARGEST outstanding
//    debt against the LARGEST outstanding credit and settle min(debt, credit)
//    between that pair, shrinking both, until all balances are ~0 (EPS = half
//    a paisa so float noise never produces a ghost transfer). This greedy
//    matching always finishes in at most members − 1 transfers, which is the
//    fewest transfers any settlement of these balances can need; the greedy
//    split of amounts across those transfers is not guaranteed to be the
//    globally minimum-money solution, but every line is a concrete, correct
//    "A pays B ₹X" that provably zeroes the books when all are honored.

const SETTLE_EPS = 0.005

interface Suggestion { from: string; to: string; amount: number }

function settleUp(
  expenses: Expense[],
  members: Members,
): { net: Array<{ member: string; net: number }>; suggestions: Suggestion[] } {
  const memberSet = new Set(members)
  const paid = new Map<string, number>(members.map((m) => [m, 0]))
  let sharedTotal = 0
  for (const e of expenses) {
    if (!e.payer || !memberSet.has(e.payer)) continue // no-payer: outside the math
    paid.set(e.payer, (paid.get(e.payer) ?? 0) + e.amount)
    sharedTotal += e.amount
  }
  const share = members.length > 0 ? sharedTotal / members.length : 0
  const net = members.map((m) => ({ member: m, net: (paid.get(m) ?? 0) - share }))

  const credits = net.filter((x) => x.net > SETTLE_EPS).map((x) => ({ ...x })).sort((a, b) => b.net - a.net)
  const debts = net.filter((x) => x.net < -SETTLE_EPS).map((x) => ({ ...x })).sort((a, b) => a.net - b.net)
  const suggestions: Suggestion[] = []
  let ci = 0
  let di = 0
  while (ci < credits.length && di < debts.length) {
    const credit = credits[ci]
    const debt = debts[di]
    const amount = Math.min(credit.net, -debt.net)
    if (amount > SETTLE_EPS) suggestions.push({ from: debt.member, to: credit.member, amount })
    credit.net -= amount
    debt.net += amount
    if (credit.net <= SETTLE_EPS) ci++
    if (-debt.net <= SETTLE_EPS) di++
  }
  return { net, suggestions }
}

export function ExpenseTrackerTool() {
  const store = useSyncExternalStore(subscribe, read, () => EMPTY_STATE)
  const [amount, setAmount] = useState('')
  const [category, setCategory] = useState<string>('food')
  // Device-clock defaults stay neutral until mount (jwt-tool pattern): a
  // render-time todayYMD() would bake the build date into the prerendered
  // date input and month header. add() already coerces an empty date to
  // today, so the neutral input is safe even in the first instant.
  const [date, setDate] = useState('')
  const [note, setNote] = useState('')
  const [budgetDraft, setBudgetDraft] = useState('')
  const [budgetOpen, setBudgetOpen] = useState(false)
  const [budgetError, setBudgetError] = useState<string | null>(null)
  const [viewMonth, setViewMonth] = useState('')
  const [memberDraft, setMemberDraft] = useState('')

  // fill the device-clock defaults after mount (see `date` above);
  // deferred probe so the effect body stays free of sync setState
  useEffect(() => {
    const t = window.setTimeout(() => {
      setDate(todayYMD())
      setViewMonth(monthKey(todayYMD()))
    }, 0)
    return () => window.clearTimeout(t)
  }, [])

  const add = useCallback(() => {
    const amt = Number(amount)
    if (!amt || amt <= 0) return
    const e: Expense = {
      id: `e${Date.now().toString(36)}`,
      date: /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : todayYMD(),
      amount: Math.round(amt * 100) / 100,
      category,
      note: note.trim().slice(0, 120),
    }
    write({ ...store, expenses: [e, ...store.expenses] })
    setAmount('')
    setNote('')
  }, [amount, category, date, note, store])

  const remove = useCallback(
    (id: string) => {
      const idx = store.expenses.findIndex((e) => e.id === id)
      if (idx === -1) return
      const record = store.expenses[idx]
      write({ ...store, expenses: store.expenses.filter((e) => e.id !== id) })
      // One-shot Undo. The handler reads the store fresh at click time (not
      // this closure's snapshot) so an Undo never resurrects stale ledger
      // state. The record goes back at its old position, clamped to the
      // current length — effectively appended when the ledger has since
      // shrunk. The month view sorts by date either way.
      toast('Expense removed', {
        description: `${catLabel(record.category)} · ${money(record.amount)}`,
        action: {
          label: 'Undo',
          onClick: () => {
            const cur = read()
            const next = cur.expenses.slice()
            next.splice(Math.min(idx, next.length), 0, record)
            write({ ...cur, expenses: next })
          },
        },
        duration: 6000,
      })
    },
    [store],
  )

  // clear-all for the whole ledger — members and budgets are untouched
  const eraseAll = useCallback(() => write({ ...store, expenses: [] }), [store])

  const saveBudget = useCallback(() => {
    const trimmed = budgetDraft.trim()
    // Only a plain number saves. "2,000" or any other non-numeric draft is
    // refused with an inline hint instead of silently writing budget: 0.
    if (trimmed !== '' && !/^\d+(\.\d+)?$/.test(trimmed)) {
      setBudgetError('Enter a number. “2,000” with a comma won’t parse.')
      return
    }
    setBudgetError(null)
    const b = Number(trimmed)
    write({ ...store, budget: b > 0 ? Math.round(b) : 0 })
    setBudgetOpen(false)
  }, [budgetDraft, store])

  // ---- settle-up controls (they never touch the month/category flows) ----

  const addMember = useCallback(() => {
    const name = memberDraft.trim().slice(0, 24)
    if (!name) return
    if (store.members.some((m) => m.toLowerCase() === name.toLowerCase())) return
    if (store.members.length >= MAX_MEMBERS) return
    write({ ...store, members: [...store.members, name] })
    setMemberDraft('')
  }, [memberDraft, store])

  const removeMember = useCallback(
    (name: string) => {
      write({
        ...store,
        members: store.members.filter((m) => m !== name),
        // Orphaned payer tags would silently break the math — clear them.
        expenses: store.expenses.map((e) => (e.payer === name ? { ...e, payer: undefined } : e)),
      })
    },
    [store],
  )

  const setPayer = useCallback(
    (id: string, payer: string) => {
      write({
        ...store,
        expenses: store.expenses.map((e) => (e.id === id ? { ...e, payer: payer || undefined } : e)),
      })
    },
    [store],
  )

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

  // Settle-up runs over the WHOLE ledger — month tabs deliberately don't
  // touch these numbers (the UI says so). Recomputed only when the ledger or
  // the member list changes.
  const settle = useMemo(() => settleUp(store.expenses, store.members), [store.expenses, store.members])

  const exportCsv = useCallback(() => {
    const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`
    const rows = store.expenses
      .slice()
      .sort((a, b) => (a.date < b.date ? -1 : 1))
      .map((e) => [e.date, catLabel(e.category), e.amount, e.note].map(esc).join(','))
    const csv = 'Date,Category,Amount,Note\n' + rows.join('\n')
    downloadBlob(
      // UTF-8 BOM first, or Excel shows mojibake for any non-ASCII note
      // (same pattern as the word-frequency tool's export).
      new Blob([`\uFEFF${csv}`], { type: 'text/csv' }),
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
          placeholder="Note (optional): what was it for?"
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
        <Button size="sm" variant="outline" className="h-9" onClick={() => { setBudgetDraft(String(store.budget || '')); setBudgetError(null); setBudgetOpen((o) => !o) }}>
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
              onChange={(e) => { setBudgetDraft(e.target.value); setBudgetError(null) }}
              onKeyDown={(e) => { if (e.key === 'Enter') saveBudget() }}
              placeholder="e.g. 8000"
              className="mt-1.5"
              aria-label="Monthly budget amount"
              aria-invalid={budgetError !== null || undefined}
            />
            {budgetError && (
              <p role="alert" className="mt-1.5 text-xs font-medium text-destructive">{budgetError}</p>
            )}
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
              {overBudget ? `, over by ${money(total - store.budget)}` : `, ${money(Math.max(store.budget - total, 0))} left`}
            </span>
            <span className={cn('font-semibold', overBudget && 'text-destructive')}>
              {Math.round(budgetPct)}%
            </span>
          </div>
          <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-muted">
            <div
              className={cn('h-full w-full origin-left rounded-full transition-transform motion-reduce:transition-none', overBudget ? 'bg-destructive' : 'bg-primary')}
              style={{ transform: `scaleX(${Math.min(1, Math.max(0, budgetPct / 100))})` }}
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
              Top spend: {catLabel(top.cat)}: {money(top.sum)} this month.
            </p>
          )}
        </div>
      )}

      {/* ------------------------------------------------------ the list */}
      <div className="mt-5">
        {monthExpenses.length === 0 ? (
          <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">
            Nothing logged in {monthLabel(viewMonth)} yet. Add the first spend above, or browse other months with
            the arrows.
          </p>
        ) : (
          <ul className="divide-y rounded-xl border bg-card">
            {monthExpenses.map((e) => {
              // A payer that is no longer a member (e.g. removed in another
              // tab) reads as "No payer" instead of breaking the select.
              const payerValue = e.payer && store.members.includes(e.payer) ? e.payer : ''
              return (
              <li key={e.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                <span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: catColor(e.category) }} aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm">
                    {e.note || catLabel(e.category)}
                    <span className="ml-2 text-xs text-muted-foreground">{catLabel(e.category)} · {e.date.slice(5)}</span>
                  </p>
                </div>
                {store.members.length > 0 && (
                  <select
                    data-testid={`et-payer-${e.id}`}
                    value={payerValue}
                    onChange={(ev) => setPayer(e.id, ev.target.value)}
                    aria-label={`Paid by, for ${e.note || catLabel(e.category)}, ${money(e.amount)}`}
                    title="Paid by (settle-up): “No payer” keeps this one out of the shared math"
                    className="h-9 max-w-32 shrink-0 rounded border bg-background px-1 text-xs"
                  >
                    <option value="">No payer</option>
                    {store.members.map((m) => (
                      <option key={m} value={m}>{m}</option>
                    ))}
                  </select>
                )}
                <span className="text-sm font-semibold tabular-nums">{money(e.amount)}</span>
                <Button
                  size="sm"
                  variant="ghost"
                  className="size-9 shrink-0 p-0 text-muted-foreground hover:text-destructive"
                  onClick={() => remove(e.id)}
                  aria-label={`Delete expense: ${e.note || catLabel(e.category)}, ${money(e.amount)}`}
                >
                  <Trash2 className="size-4" aria-hidden="true" />
                </Button>
              </li>
              )
            })}
          </ul>
        )}
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <p className="text-xs text-muted-foreground">
            {store.expenses.length} expenses in the ledger. Auto-saves in this browser; CSV exports everything.
          </p>
          {store.expenses.length > 0 && (
            <span className="ml-auto">
              <TwoStepClear
                question="Erase every expense in the ledger?"
                onErase={eraseAll}
                testId="expense-clear-all"
              />
            </span>
          )}
        </div>
      </div>

      {/* --------------------------------------- shared costs: settle-up */}
      <div className="mt-5 rounded-xl border bg-card p-4" data-testid="settle-up">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <p className="text-sm font-semibold">Shared costs: settle up</p>
          <p className="text-xs text-muted-foreground">covers every month · local only, nothing syncs</p>
        </div>
        <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
          Add the people who share costs, then set “Paid by” on any expense in the list above. Every
          payer-tagged expense is assumed split equally across all members (equal split; unequal shares
          are not supported yet), and expenses with no payer stay out of the math. Month tabs don't
          change these numbers; the ledger as a whole does.
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Input
            value={memberDraft}
            onChange={(e) => setMemberDraft(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') addMember() }}
            placeholder="Add a member, e.g. Roommate"
            className="h-10 w-56"
            maxLength={24}
            aria-label="New settle-up member name"
            data-testid="settle-member-input"
          />
          <Button
            size="sm"
            className="h-10 gap-1.5"
            onClick={addMember}
            disabled={!memberDraft.trim() || store.members.length >= MAX_MEMBERS}
          >
            <Plus className="size-4" aria-hidden="true" />
            Add member
          </Button>
          {store.members.length >= MAX_MEMBERS && (
            <span className="text-xs text-muted-foreground">Member cap ({MAX_MEMBERS}) reached.</span>
          )}
          <ul data-testid="settle-members" aria-label="Settle-up members" className="flex flex-wrap items-center gap-1.5">
            {store.members.map((m) => (
              <li
                key={m}
                className="inline-flex items-center gap-1 rounded-full border bg-accent/60 py-1 pl-2.5 pr-1 text-xs"
              >
                {m}
                <button
                  type="button"
                  onClick={() => removeMember(m)}
                  aria-label={`Remove member ${m}; their “Paid by” tags are cleared`}
                  className="-m-1.5 flex size-9 items-center justify-center rounded-full text-muted-foreground hover:text-destructive"
                >
                  <X className="size-3" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        </div>

        {store.members.length > 0 ? (
          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            <div>
              <p className="text-xs font-medium text-muted-foreground">
                Net balances: paid minus equal share (negative owes the pot)
              </p>
              <div className="mt-2 space-y-1">
                {settle.net.map((row) => (
                  <div
                    key={row.member}
                    data-testid={`settle-net-row-${row.member}`}
                    className="flex items-center justify-between rounded-md border px-3 py-1.5 text-sm"
                  >
                    <span className="font-medium">{row.member}</span>
                    <span
                      className={cn(
                        'font-mono tabular-nums',
                        row.net < -SETTLE_EPS ? 'text-destructive' : row.net > SETTLE_EPS ? 'text-primary' : 'text-muted-foreground',
                      )}
                    >
                      {row.net > SETTLE_EPS ? '+' : ''}{money2(row.net)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
            <div>
              <p className="text-xs font-medium text-muted-foreground">
                Fastest way to zero:{' '}
                {settle.suggestions.length === 0
                  ? 'everyone is already settled'
                  : `${settle.suggestions.length} transfer${settle.suggestions.length === 1 ? '' : 's'}`}
              </p>
              <ul className="mt-2 space-y-1">
                {settle.suggestions.map((s, i) => (
                  <li
                    key={`${s.from}-${s.to}-${i}`}
                    data-testid={`settle-suggestion-${i + 1}`}
                    className="rounded-md border border-amber-500/40 bg-amber-50 px-3 py-1.5 text-sm dark:bg-amber-950/30"
                  >
                    <strong>{s.from}</strong> owes <strong>{s.to}</strong> {money2(s.amount)}
                  </li>
                ))}
                {settle.suggestions.length === 0 && (
                  <li className="rounded-md border px-3 py-1.5 text-sm text-muted-foreground">
                    Nothing to transfer; net balances are zero (or only no-payer expenses exist).
                  </li>
                )}
              </ul>
              <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                Greedy netting: the largest debt pays the largest credit first, so no member is ever asked
                to make more than one payment here. Amounts round to 2 decimals; sub-paisa float residue
                counts as settled.
              </p>
            </div>
          </div>
        ) : (
          <p className="mt-3 rounded-md border border-dashed px-3 py-2 text-xs text-muted-foreground">
            No members yet; add at least two to see who owes whom. Until a member is tagged as a payer,
            every expense stays personal and nothing changes.
          </p>
        )}
      </div>

      <PrivacyStrip detail="The ledger lives in this browser's localStorage; no account, no sync, no server. The CSV export is how it survives a cleared browser or moves to another device." />
    </div>
  )
}
