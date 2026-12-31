'use client'

// Expense Trend Outlier Detector — pasted or manually added transactions are
// aggregated per month and category. Any month that deviates beyond 2 standard
// deviations from the category mean is flagged with its deviation percentage.
// All math happens here with plain browser APIs — no data ever leaves this device.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { downloadBlob } from '@/lib/download'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { deviationThreshold: 2 }

interface Transaction {
  date: string
  category: string
  amount: number
}

interface Anomaly {
  category: string
  month: string
  total: number
  mean: number
  stdDev: number
  deviationPct: number
}

export function ExpenseTrendOutlierDetectorTool() {
  const [csv, setCsv] = useState('')
  const [rows, setRows] = useState<Transaction[]>([])
  const [date, setDate] = useState('')
  const [category, setCategory] = useState('')
  const [amount, setAmount] = useState('')
  const [anomalies, setAnomalies] = useState<Anomaly[]>([])
  const [chartData, setChartData] = useState<{ month: string; category: string; total: number }[]>([])
  const [settings, set] = useToolSettings('expense-trend-outlier-detector', DEFAULTS)

  const parseCsv = useCallback((text: string): Transaction[] => {
    const lines = text.split(/\r?\n/).filter((l) => l.trim())
    const txns: Transaction[] = []
    for (const line of lines.slice(1)) {
      const parts = line.split(',').map((p) => p.trim())
      if (parts.length < 3) continue
      const [d, cat, amt] = parts
      const num = parseFloat(amt)
      if (!d || !cat || isNaN(num)) continue
      txns.push({ date: d, category: cat, amount: num })
    }
    return txns
  }, [])

  const addRow = useCallback(() => {
    if (!date || !category || !amount) {
      toast.error('Fill in date, category, and amount.')
      return
    }
    const num = parseFloat(amount)
    if (isNaN(num)) {
      toast.error('Amount must be a number.')
      return
    }
    if (num < 0) {
      toast.info('Negative amounts are treated as income and skipped.')
      return
    }
    setRows((prev) => [...prev, { date, category, amount: num }])
    setDate('')
    setCategory('')
    setAmount('')
  }, [date, category, amount])

  const allTxns = useMemo(() => {
    const parsed = csv ? parseCsv(csv) : []
    return [...parsed, ...rows]
  }, [csv, rows, parseCsv])

  const runAnalysis = useCallback(() => {
    if (allTxns.length === 0) {
      toast.error('Add transactions first — paste a CSV or add rows.')
      return
    }
    // Group by category and month
    const monthlyTotals = new Map<string, Map<string, number>>()
    for (const t of allTxns) {
      if (t.amount < 0) continue // income, skip
      const m = t.date.slice(0, 7)
      if (!monthlyTotals.has(t.category)) monthlyTotals.set(t.category, new Map())
      const catMap = monthlyTotals.get(t.category)!
      catMap.set(m, (catMap.get(m) || 0) + t.amount)
    }

    const foundAnomalies: Anomaly[] = []
    const chart: { month: string; category: string; total: number }[] = []

    for (const [cat, months] of monthlyTotals) {
      const values = Array.from(months.values())
      if (values.length < 3) continue // skip categories with fewer than 3 data points
      const mean = values.reduce((a, b) => a + b, 0) / values.length
      const variance = values.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / values.length
      const stdDev = Math.sqrt(variance)
      if (stdDev === 0) continue

      for (const [month, total] of months) {
        chart.push({ month, category: cat, total })
        const z = (total - mean) / stdDev
        if (Math.abs(z) > settings.deviationThreshold) {
          foundAnomalies.push({
            category: cat,
            month,
            total,
            mean,
            stdDev,
            deviationPct: ((total - mean) / mean) * 100,
          })
        }
      }
    }

    foundAnomalies.sort((a, b) => a.month.localeCompare(b.month) || a.category.localeCompare(b.category))
    setAnomalies(foundAnomalies)
    setChartData(chart.sort((a, b) => a.month.localeCompare(b.month)))

    if (foundAnomalies.length === 0) {
      toast.success('No outliers at ' + settings.deviationThreshold + ' standard deviations.')
    } else {
      toast.success('Found ' + foundAnomalies.length + ' anomaly' + (foundAnomalies.length > 1 ? 'ies' : '') + '.')
    }
  }, [allTxns, settings.deviationThreshold])

  const downloadCsv = useCallback(() => {
    if (anomalies.length === 0) {
      toast.error('Nothing to download yet.')
      return
    }
    const header = 'category,month,total,mean,std_dev,deviation_pct\n'
    const body = anomalies
      .map((a) => `${a.category},${a.month},${a.total.toFixed(2)},${a.mean.toFixed(2)},${a.stdDev.toFixed(2)},${a.deviationPct.toFixed(2)}`)
      .join('\n')
    downloadBlob(new Blob([header + body], { type: 'text/csv' }), 'expense-anomalies.csv')
  }, [anomalies])

  const maxTotal = useMemo(() => Math.max(...chartData.map((d) => d.total), 1), [chartData])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="All transaction math happens in this tab. Nothing is sent anywhere." />

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Add transactions</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="csv-input">Paste CSV (date, category, amount)</Label>
            <Textarea
              id="csv-input"
              value={csv}
              onChange={(e) => setCsv(e.target.value)}
              placeholder="2025-01-15, Groceries, 82.40\n2025-01-20, Transport, 45.00"
              className="min-h-28"
            />
          </div>
          <Separator />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="space-y-2">
              <Label htmlFor="row-date">Date</Label>
              <Input id="row-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} className="min-h-11" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="row-category">Category</Label>
              <Input id="row-category" value={category} onChange={(e) => setCategory(e.target.value)} placeholder="Groceries" className="min-h-11" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="row-amount">Amount</Label>
              <Input id="row-amount" type="number" min="0" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="82.40" className="min-h-11" />
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Button onClick={addRow} className="min-h-11">Add row</Button>
            <TwoStepClear
              question="Clear all transactions?"
              onErase={() => { setCsv(''); setRows([]); setAnomalies([]); setChartData([]) }}
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Analysis settings</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <Label htmlFor="threshold-select" className="shrink-0">Deviation threshold</Label>
            <Select value={String(settings.deviationThreshold)} onValueChange={(v) => set({ deviationThreshold: parseFloat(v) })}>
              <SelectTrigger id="threshold-select" className="w-full sm:w-40 min-h-11">
                <span>{settings.deviationThreshold} std dev</span>
              </SelectTrigger>
            </Select>
            <Button onClick={runAnalysis} className="min-h-11 sm:ml-auto">Run analysis</Button>
          </div>
        </CardContent>
      </Card>

      {anomalies.length > 0 && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-lg">Flagged anomalies</CardTitle>
            <Button variant="outline" size="sm" onClick={downloadCsv} className="min-h-11">Download CSV</Button>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b">
                    <th className="text-left py-2 pr-4">Category</th>
                    <th className="text-left py-2 pr-4">Month</th>
                    <th className="text-right py-2 pr-4">Total</th>
                    <th className="text-right py-2 pr-4">Mean</th>
                    <th className="text-right py-2 pr-4">Deviation</th>
                  </tr>
                </thead>
                <tbody>
                  {anomalies.map((a) => (
                    <tr key={a.category + a.month} className="border-b">
                      <td className="py-2 pr-4 font-medium">{a.category}</td>
                      <td className="py-2 pr-4">{a.month}</td>
                      <td className="py-2 pr-4 text-right">${a.total.toFixed(2)}</td>
                      <td className="py-2 pr-4 text-right text-muted-foreground">${a.mean.toFixed(2)}</td>
                      <td className="py-2 pr-4 text-right">
                        <Badge variant={a.deviationPct > 0 ? 'default' : 'secondary'}>
                          {a.deviationPct > 0 ? '+' : ''}{a.deviationPct.toFixed(1)}%
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {chartData.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Category totals over time</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {Array.from(new Set(chartData.map((d) => d.category))).map((cat) => (
                <div key={cat} className="space-y-1">
                  <div className="text-sm font-medium">{cat}</div>
                  <div className="flex h-32 items-end gap-1">
                    {chartData.filter((d) => d.category === cat).map((d) => (
                      <div key={d.month} className="group relative flex-1">
                        <div
                          className="w-full rounded-t bg-primary/70 transition-colors hover:bg-primary"
                          style={{ height: `${(d.total / maxTotal) * 100}%`, minHeight: '2px' }}
                        />
                        <div className="pointer-events-none absolute bottom-full left-1/2 z-10 -translate-x-1/2 mb-1 hidden whitespace-nowrap rounded border bg-background px-2 py-1 text-xs group-hover:block">
                          {d.month}: ${d.total.toFixed(2)}
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>{chartData.filter((d) => d.category === cat)[0]?.month}</span>
                    <span>{chartData.filter((d) => d.category === cat).at(-1)?.month}</span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}