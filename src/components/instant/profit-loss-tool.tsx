'use client'

// Profit & Loss Calculator — the statement, not the subscription. Revenue and
// expense lines (split into cost-of-goods and operating), computed gross /
// operating / net profit and margins, a period label that keeps the run
// honest, print + CSV. Lines persist in this browser (house store shape).

import { useCallback, useEffect, useState, useSyncExternalStore } from 'react'
import { Plus, Printer, Trash2, Download } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { cn } from '@/lib/utils'

interface Line {
  id: string
  name: string
  amount: string
}

const LS_KEY = 'sow-pl-v1'

interface Stored {
  period: string
  revenue: Line[]
  cogs: Line[]
  opex: Line[]
}

const DEFAULT_STATE: Stored = {
  // neutral in the static HTML — the real month is stamped from the device
  // clock after mount (see the effect in ProfitLossTool); a render-time
  // new Date() here would bake the BUILD month into the SSG page
  period: '',
  revenue: [
    { id: 'r1', name: 'Product sales', amount: '185000' },
    { id: 'r2', name: 'Service income', amount: '62000' },
  ],
  cogs: [
    { id: 'c1', name: 'Materials & purchase', amount: '96000' },
    { id: 'c2', name: 'Packaging & delivery', amount: '14000' },
  ],
  opex: [
    { id: 'o1', name: 'Rent', amount: '18000' },
    { id: 'o2', name: 'Salaries & payments', amount: '42000' },
    { id: 'o3', name: 'Marketing', amount: '12000' },
    { id: 'o4', name: 'Utilities & internet', amount: '4500' },
  ],
}

/** Keep only well-formed lines: id, name and amount must be strings. */
function validLines(v: unknown): Line[] {
  if (!Array.isArray(v)) return []
  const out: Line[] = []
  for (const e of v) {
    const l = e as Line
    if (
      typeof e === 'object' && e !== null &&
      typeof l.id === 'string' &&
      typeof l.name === 'string' &&
      typeof l.amount === 'string'
    ) {
      out.push(l)
    }
  }
  return out
}

function load(): Stored | null {
  try {
    const raw = window.localStorage.getItem(LS_KEY)
    if (raw) {
      const p = JSON.parse(raw) as Stored
      if (Array.isArray(p.revenue)) {
        // Defensive loader (todo-tool pattern): validate every line and the
        // period, dropping rows whose shape broke in storage — a non-string
        // amount would feed NaN straight into the statement.
        return {
          period: typeof p.period === 'string' ? p.period : '',
          revenue: validLines(p.revenue),
          cogs: validLines(p.cogs),
          opex: validLines(p.opex),
        }
      }
    }
  } catch {
    /* storage unavailable — start with the sample statement */
  }
  return null
}

let cache: Stored | null = null
const listeners = new Set<() => void>()

function read(): Stored {
  if (cache) return cache
  cache = load() ?? DEFAULT_STATE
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

function num(v: string): number {
  const n = Number(v)
  return Number.isFinite(n) && n > 0 ? n : 0
}

const pct = (part: number, whole: number) => (whole > 0 ? (part / whole) * 100 : 0)

export function ProfitLossTool() {
  const state = useSyncExternalStore(subscribe, read, () => DEFAULT_STATE)
  const [newLine, setNewLine] = useState<{ key: 'revenue' | 'cogs' | 'opex'; name: string }>({ key: 'revenue', name: '' })

  // Stamp the period from the device clock once, only when nothing is stored
  // yet — the static HTML ships the neutral label, never the build month.
  useEffect(() => {
    const cur = read()
    if (!cur.period) write({ ...cur, period: new Date().toLocaleString('en', { month: 'long', year: 'numeric' }) })
  }, [])

  const setPeriod = useCallback((period: string) => write({ ...state, period }), [state])

  const setLine = useCallback(
    (key: 'revenue' | 'cogs' | 'opex', id: string, patch: Partial<Line>) =>
      write({ ...state, [key]: state[key].map((l) => (l.id === id ? { ...l, ...patch } : l)) }),
    [state],
  )

  const removeLine = useCallback(
    (key: 'revenue' | 'cogs' | 'opex', id: string) =>
      write({ ...state, [key]: state[key].filter((l) => l.id !== id) }),
    [state],
  )

  const addLine = useCallback(() => {
    if (!newLine.name.trim()) return
    const line: Line = { id: `l${Date.now().toString(36)}`, name: newLine.name.trim().slice(0, 60), amount: '' }
    write({ ...state, [newLine.key]: [...state[newLine.key], line] })
    setNewLine({ ...newLine, name: '' })
  }, [newLine, state])

  // clear-all for the persisted statement: every line goes, the period label
  // the person typed stays
  const clearAll = useCallback(
    () => write({ period: state.period, revenue: [], cogs: [], opex: [] }),
    [state.period],
  )

  const totalRevenue = state.revenue.reduce((s, l) => s + num(l.amount), 0)
  const totalCogs = state.cogs.reduce((s, l) => s + num(l.amount), 0)
  const totalOpex = state.opex.reduce((s, l) => s + num(l.amount), 0)
  const grossProfit = totalRevenue - totalCogs
  const operatingProfit = grossProfit - totalOpex
  const netProfit = operatingProfit
  const profitable = netProfit >= 0

  const exportCsv = useCallback(() => {
    const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`
    const rows: string[] = ['Section,Line,Amount']
    for (const l of state.revenue) rows.push(['Revenue', l.name, num(l.amount)].map(esc).join(','))
    for (const l of state.cogs) rows.push(['Cost of goods', l.name, num(l.amount)].map(esc).join(','))
    for (const l of state.opex) rows.push(['Operating cost', l.name, num(l.amount)].map(esc).join(','))
    rows.push(['Summary', 'Gross profit', grossProfit].map(esc).join(','))
    rows.push(['Summary', 'Operating profit', operatingProfit].map(esc).join(','))
    rows.push(['Summary', 'Net profit', netProfit].map(esc).join(','))
    // BOM first, so Excel opens the CSV as UTF-8 and non-ASCII lines read cleanly
    downloadBlob(new Blob(['\uFEFF' + rows.join('\n')], { type: 'text/csv' }), 'profit-and-loss.csv')
  }, [state, grossProfit, operatingProfit, netProfit])

  const rows = (key: 'revenue' | 'cogs' | 'opex', label: string) => (
    <div>
      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{label}</p>
      <ul className="mt-2 space-y-2">
        {state[key].map((l) => (
          <li key={l.id} className="flex items-center gap-2">
            <Input
              value={l.name}
              onChange={(e) => setLine(key, l.id, { name: e.target.value })}
              className="h-9 flex-1 text-sm"
              aria-label={`${label} line name`}
              placeholder="Line name"
            />
            <Input
              inputMode="decimal"
              value={l.amount}
              onChange={(e) => setLine(key, l.id, { amount: e.target.value })}
              className="h-9 w-32 text-right text-sm tabular-nums"
              aria-label={`${label} line amount`}
              placeholder="0"
            />
            <Button
              size="sm"
              variant="ghost"
              className="h-9 w-9 shrink-0 p-0 text-muted-foreground hover:text-destructive"
              onClick={() => removeLine(key, l.id)}
              aria-label={`Remove ${l.name || 'line'}`}
            >
              <Trash2 className="size-4" aria-hidden="true" />
            </Button>
          </li>
        ))}
      </ul>
      <div className="mt-2 flex items-center gap-2">
        <Input
          value={newLine.key === key ? newLine.name : ''}
          onChange={(e) => setNewLine({ key, name: e.target.value })}
          onKeyDown={(e) => { if (e.key === 'Enter') addLine() }}
          className="h-9 flex-1 text-sm"
          placeholder={`Add a ${label.toLowerCase()} line`}
          aria-label={`New ${label.toLowerCase()} line name`}
        />
        <Button size="sm" variant="outline" className="h-9 gap-1" onClick={addLine} disabled={newLine.key !== key || !newLine.name.trim()}>
          <Plus className="size-3.5" aria-hidden="true" /> Add
        </Button>
      </div>
    </div>
  )

  return (
    <div>
      <style dangerouslySetInnerHTML={{ __html: `
@media print {
  body * { visibility: hidden !important; }
  #pl-sheet, #pl-sheet * { visibility: visible !important; }
  #pl-sheet { position: absolute !important; left: 0 !important; top: 0 !important; width: 100% !important; max-width: none !important; box-shadow: none !important; border: none !important; border-radius: 0 !important; }
  @page { margin: 14mm; }
}
` }} />

      <div className="grid gap-5 lg:grid-cols-[1fr_360px]">
        {/* ------------------------------------------------------ inputs */}
        <div className="space-y-4">
          <div className="flex flex-wrap items-end gap-3 rounded-xl border bg-card p-4">
            <div className="flex-1">
              <Label htmlFor="pl-period" className="text-xs font-medium text-muted-foreground">
                Period this statement covers
              </Label>
              <Input
                id="pl-period"
                value={state.period}
                onChange={(e) => setPeriod(e.target.value.slice(0, 40))}
                placeholder="e.g. March 2025 · Q3 · FY 2024-25"
                className="mt-1.5"
                aria-label="Period label"
              />
            </div>
            <Button variant="outline" className="h-10 gap-2" onClick={exportCsv}>
              <Download className="size-4" aria-hidden="true" /> CSV
            </Button>
            <Button className="h-10 gap-2" onClick={() => window.print()}>
              <Printer className="size-4" aria-hidden="true" /> Print
            </Button>
            <TwoStepClear
              question="Erase every line of this statement?"
              onErase={clearAll}
              testId="pl-clear-all"
            />
          </div>

          <div className="rounded-xl border bg-card p-4">{rows('revenue', 'Revenue')}</div>
          <div className="rounded-xl border bg-card p-4">{rows('cogs', 'Cost of goods sold — the costs tied to what you sell')}</div>
          <div className="rounded-xl border bg-card p-4">{rows('opex', 'Operating costs — rent, salaries, everything else')}</div>
        </div>

        {/* --------------------------------------------------- the sheet */}
        <div className="lg:sticky lg:top-4 lg:self-start">
          <div id="pl-sheet" className="rounded-xl border bg-white p-6 text-[#111827] shadow-sm" style={{ colorScheme: 'light' }}>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-[#6b7280]">Profit & Loss statement</p>
            <p className="text-lg font-bold">{state.period || '—'}</p>

            <div className="mt-4 space-y-1.5 text-[13px]">
              <div className="flex justify-between"><span>Total revenue</span><span className="font-semibold tabular-nums">{money(totalRevenue)}</span></div>
              <div className="flex justify-between text-[#4b5563]"><span>− Cost of goods sold</span><span className="tabular-nums">{money(totalCogs)}</span></div>
              <div className="flex justify-between border-t pt-1.5 font-semibold"><span>Gross profit</span><span className="tabular-nums">{money(grossProfit)}</span></div>
              <div className="text-[11px] text-[#6b7280]">gross margin · {Math.round(pct(grossProfit, totalRevenue))}%</div>
              <div className="flex justify-between pt-1 text-[#4b5563]"><span>− Operating costs</span><span className="tabular-nums">{money(totalOpex)}</span></div>
              <div className="flex justify-between border-t pt-1.5 font-semibold"><span>Operating profit</span><span className="tabular-nums">{money(operatingProfit)}</span></div>
              <div className="text-[11px] text-[#6b7280]">operating margin · {Math.round(pct(operatingProfit, totalRevenue))}%</div>
            </div>

            <div className={cn('mt-4 rounded-lg p-3', profitable ? 'bg-[#0f766e]/10' : 'bg-[#b91c1c]/10')}>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-[#6b7280]">Net profit</p>
              <p className={cn('text-2xl font-bold tabular-nums', profitable ? 'text-[#0f766e]' : 'text-[#b91c1c]')}>
                {profitable ? '' : '−'}{money(Math.abs(netProfit))}
              </p>
              <p className="mt-0.5 text-[11px] text-[#6b7280]">net margin · {Math.round(pct(netProfit, totalRevenue))}%</p>
            </div>

            <p className="mt-3 text-[11px] leading-relaxed text-[#6b7280]">
              {profitable
                ? 'Every rupee of revenue keeps about ' + Math.round(pct(netProfit, totalRevenue)) + ' paise after all costs.'
                : 'Costs exceed revenue for this period — check the biggest lines first.'}
            </p>
          </div>
          <p className="mt-3 text-xs text-muted-foreground">Print gives a clean statement — the dialog also offers “Save as PDF”.</p>
        </div>
      </div>

      <PrivacyStrip detail="The statement is computed and printed entirely in this tab; the lines persist in this browser's localStorage. Nothing is uploaded." />
    </div>
  )
}
