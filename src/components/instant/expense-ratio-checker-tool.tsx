'use client'

// Expense Ratio Checker — compares monthly spending categories against budget
// guidelines and shows a donut chart. All math happens in this tab; nothing is
// uploaded anywhere.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { TwoStepClear } from '@/components/instant/two-step-clear'

const DEFAULTS = { income: '', housing: '', food: '', transport: '', utilities: '', entertainment: '', other: '' }

const CATEGORIES = [
  { key: 'housing', label: 'Housing', limit: 30 },
  { key: 'food', label: 'Food', limit: 15 },
  { key: 'transport', label: 'Transport', limit: 15 },
  { key: 'utilities', label: 'Utilities', limit: 10 },
  { key: 'entertainment', label: 'Entertainment', limit: 10 },
  { key: 'other', label: 'Other', limit: 20 },
]

const COLORS = ['#2563eb', '#16a34a', '#f59e0b', '#8b5cf6', '#ec4899', '#64748b']

function Donut({ data }: { data: { label: string; pct: number; color: string }[] }) {
  const total = data.reduce((s, d) => s + d.pct, 0)
  const r = 40
  const c = 2 * Math.PI * r
  if (total <= 0) {
    return (
      <svg viewBox="0 0 100 100" className="h-48 w-48 mx-auto" role="img" aria-label="Donut chart of expense percentages">
        <circle cx="50" cy="50" r={r} fill="none" stroke="currentColor" strokeOpacity="0.1" strokeWidth="12" />
      </svg>
    )
  }
  return (
    <svg viewBox="0 0 100 100" className="h-48 w-48 mx-auto" role="img" aria-label="Donut chart of expense percentages">
      <circle cx="50" cy="50" r={r} fill="none" stroke="currentColor" strokeOpacity="0.1" strokeWidth="12" />
      {data.map((d, i) => {
        const len = (d.pct / 100) * c
        const offset = data.slice(0, i).reduce((s, p) => s + (p.pct / 100) * c, 0)
        return (
          <circle
            key={d.label}
            cx="50"
            cy="50"
            r={r}
            fill="none"
            stroke={d.color}
            strokeWidth="12"
            strokeDasharray={`${len} ${c - len}`}
            strokeDashoffset={-offset}
            transform="rotate(-90 50 50)"
          />
        )
      })}
    </svg>
  )
}

export function ExpenseRatioCheckerTool() {
  const [settings, set] = useToolSettings('expense-ratio-checker', DEFAULTS)
  const [summary, setSummary] = useState('')

  const parseNum = (s: string) => {
    const n = parseFloat(s)
    return Number.isFinite(n) && n > 0 ? n : 0
  }

  const income = parseNum(settings.income)
  const amounts = useMemo(
    () => CATEGORIES.map((c) => ({ ...c, amount: parseNum(settings[c.key as keyof typeof settings] as string) })),
    [settings]
  )

  const run = useCallback(() => {
    if (!income) {
      toast.error('Enter your monthly income first.')
      return
    }
    const anyAmount = amounts.some((a) => a.amount > 0)
    if (!anyAmount) {
      toast.error('Enter at least one expense amount.')
      return
    }
    const lines = amounts
      .filter((a) => a.amount > 0)
      .map((a) => {
        const pct = (a.amount / income) * 100
        const over = pct > a.limit
        return `${a.label}: ${pct.toFixed(1)}%${over ? ' (over guideline)' : ''}`
      })
    setSummary(`Income: $${income.toFixed(2)}\n` + lines.join('\n'))
  }, [income, amounts])

  const chartData = amounts
    .filter((a) => a.amount > 0)
    .map((a, i) => ({ label: a.label, pct: (a.amount / income) * 100, color: COLORS[i % COLORS.length] }))

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your income and expenses are calculated only in this tab — nothing is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="income">Monthly income ($)</Label>
        <Input
          id="income"
          type="number"
          min="0"
          step="0.01"
          placeholder="5000"
          value={settings.income}
          onChange={(e) => set({ income: e.target.value })}
          className="min-h-11"
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {CATEGORIES.map((c) => (
          <div key={c.key} className="space-y-2">
            <Label htmlFor={c.key}>{c.label} (${c.limit}% guideline)</Label>
            <Input
              id={c.key}
              type="number"
              min="0"
              step="0.01"
              placeholder="0"
              value={settings[c.key as keyof typeof settings] as string}
              onChange={(e) => set({ [c.key]: e.target.value })}
              className="min-h-11"
            />
          </div>
        ))}
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={run} className="min-h-11 flex-1">Calculate percentages</Button>
        <TwoStepClear
          question="Clear all inputs?"
          onErase={() => {
            set({ income: '', housing: '', food: '', transport: '', utilities: '', entertainment: '', other: '' })
            setSummary('')
          }}
        />
      </div>
      {chartData.length > 0 && income > 0 && (
        <div className="rounded-lg border bg-background p-4 space-y-4">
          <Donut data={chartData} />
          <ul className="space-y-1 text-sm">
            {chartData.map((d, i) => (
              <li key={d.label} className="flex items-center gap-2">
                <span className="h-3 w-3 rounded-full" style={{ backgroundColor: d.color }} />
                <span className="flex-1">{d.label}</span>
                <span className="font-medium">{d.pct.toFixed(1)}%</span>
                <span className={d.pct > amounts[i].limit ? 'text-red-600 font-semibold' : 'text-muted-foreground'}>
                  {d.pct > amounts[i].limit ? 'over' : 'ok'}
                </span>
              </li>
            ))}
          </ul>
          {summary && (
            <div className="flex items-center gap-2">
              <pre className="flex-1 rounded-md border bg-muted p-3 text-xs whitespace-pre-wrap">{summary}</pre>
              <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(summary)}>
                Copy
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}