'use client'

// Budget Variance Report — compares planned vs. actual spending per category
// across multiple months, flags over/under budget, and outputs a copyable report.
// All math and rendering happen in this tab with plain browser APIs.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = {
  months: 1,
  categories: [{ name: 'Rent', planned: [1200], actual: [1200] }],
}

interface CategoryRow {
  name: string
  planned: number[]
  actual: number[]
}

const MONTH_OPTIONS = [
  { value: '1', label: '1 month' },
  { value: '2', label: '2 months' },
  { value: '3', label: '3 months' },
]

const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

function variance(planned: number, actual: number) {
  return actual - planned
}

function variancePct(planned: number, actual: number) {
  if (planned === 0) return actual === 0 ? 0 : 100
  return ((actual - planned) / Math.abs(planned)) * 100
}

function fmtMoney(n: number) {
  return n.toLocaleString('en-US', { style: 'currency', currency: 'USD' })
}

function fmtPct(n: number) {
  return `${n >= 0 ? '+' : ''}${n.toFixed(1)}%`
}

export function BudgetVarianceReportTool() {
  const [settings, set] = useToolSettings('budget-variance-report', DEFAULTS)
  const [monthCount, setMonthCount] = useState(settings.months)
  const [rows, setRows] = useState<CategoryRow[]>(settings.categories)

  const updateRow = useCallback((idx: number, patch: Partial<CategoryRow>) => {
    setRows(prev => prev.map((r, i) => i === idx ? { ...r, ...patch } : r))
  }, [])

  const updateCell = useCallback((idx: number, monthIdx: number, field: 'planned' | 'actual', value: string) => {
    const num = value === '' ? 0 : parseFloat(value)
    if (isNaN(num)) return
    setRows(prev => prev.map((r, i) => {
      if (i !== idx) return r
      const arr = [...r[field]]
      arr[monthIdx] = num
      return { ...r, [field]: arr }
    }))
  }, [])

  const addCategory = useCallback(() => {
    setRows(prev => {
      if (prev.length >= 8) {
        toast.error('Maximum of 8 categories.')
        return prev
      }
      return [...prev, { name: `Category ${prev.length + 1}`, planned: Array(monthCount).fill(0), actual: Array(monthCount).fill(0) }]
    })
  }, [monthCount])

  const removeCategory = useCallback((idx: number) => {
    setRows(prev => prev.filter((_, i) => i !== idx))
  }, [])

  const changeMonths = useCallback((v: string) => {
    const n = parseInt(v, 10)
    setMonthCount(n)
    set({ months: n })
    setRows(prev => prev.map(r => ({
      ...r,
      planned: Array(n).fill(0).map((_, i) => r.planned[i] ?? 0),
      actual: Array(n).fill(0).map((_, i) => r.actual[i] ?? 0),
    })))
  }, [set])

  const totalPlanned = rows.reduce((s, r) => s + r.planned.reduce((a, b) => a + b, 0), 0)
  const totalActual = rows.reduce((s, r) => s + r.actual.reduce((a, b) => a + b, 0), 0)
  const totalVar = variance(totalPlanned, totalActual)
  const totalPct = variancePct(totalPlanned, totalActual)

  const buildReport = useCallback(() => {
    const lines: string[] = []
    lines.push('BUDGET VARIANCE REPORT')
    lines.push(`Period: ${MONTH_NAMES.slice(0, monthCount).join(', ')}`)
    lines.push('')
    lines.push('Category | Planned | Actual | Variance | %')
    lines.push('---')
    rows.forEach(r => {
      r.planned.forEach((p, i) => {
        const a = r.actual[i] ?? 0
        const v = variance(p, a)
        const pct = variancePct(p, a)
        lines.push(`${r.name} (${MONTH_NAMES[i]}) | ${fmtMoney(p)} | ${fmtMoney(a)} | ${fmtMoney(v)} | ${fmtPct(pct)}`)
      })
    })
    lines.push('---')
    lines.push(`TOTAL | ${fmtMoney(totalPlanned)} | ${fmtMoney(totalActual)} | ${fmtMoney(totalVar)} | ${fmtPct(totalPct)}`)
    return lines.join('\n')
  }, [rows, monthCount, totalPlanned, totalActual, totalVar, totalPct])

  const copyReport = useCallback(() => {
    if (rows.length === 0 || rows.every(r => r.name.trim() === '')) {
      toast.error('Add at least one category with a name first.')
      return
    }
    copyWithFeedback(buildReport())
  }, [rows, buildReport])

  const downloadReport = useCallback(() => {
    if (rows.length === 0 || rows.every(r => r.name.trim() === '')) {
      toast.error('Add at least one category with a name first.')
      return
    }
    const blob = new Blob([buildReport()], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, 'budget-variance-report.txt')
  }, [rows, buildReport])

  const maxAbsVar = Math.max(...rows.flatMap(r => r.planned.map((p, i) => Math.abs(variance(p, r.actual[i] ?? 0)))), 1)

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="All numbers are computed in this tab. Nothing is uploaded or stored." />

      <div className="flex flex-wrap items-end gap-4">
        <div className="space-y-2">
          <Label htmlFor="months">Months</Label>
          <Select value={String(monthCount)} onValueChange={changeMonths}>
            <SelectTrigger id="months" className="min-h-11 w-40">
              {MONTH_OPTIONS.find(o => o.value === String(monthCount))?.label}
            </SelectTrigger>
            <SelectContent>
              {MONTH_OPTIONS.map(o => (
                <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <Button variant="outline" onClick={addCategory} className="min-h-11">Add Category</Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Categories</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {rows.length === 0 && (
            <p className="text-sm text-muted-foreground">No categories yet. Add one to begin.</p>
          )}
          {rows.map((row, idx) => (
            <div key={idx} className="rounded-md border p-3 space-y-3">
              <div className="flex items-center gap-2">
                <Input
                  value={row.name}
                  onChange={e => updateRow(idx, { name: e.target.value })}
                  className="min-h-11 flex-1"
                  aria-label={`Category ${idx + 1} name`}
                />
                <Button variant="ghost" size="sm" className="min-h-11" onClick={() => removeCategory(idx)} aria-label={`Remove ${row.name}`}>
                  Remove
                </Button>
              </div>
              <div className="grid grid-cols-2 gap-3">
                {Array.from({ length: monthCount }).map((_, m) => (
                  <div key={m} className="space-y-2 col-span-2 sm:col-span-1">
                    <p className="text-xs font-medium text-muted-foreground">{MONTH_NAMES[m]}</p>
                    <div className="grid grid-cols-2 gap-2">
                      <div className="space-y-1">
                        <Label htmlFor={`planned-${idx}-${m}`} className="text-xs">Planned</Label>
                        <Input
                          id={`planned-${idx}-${m}`}
                          type="number"
                          min="0"
                          step="0.01"
                          value={row.planned[m] ?? 0}
                          onChange={e => updateCell(idx, m, 'planned', e.target.value)}
                          className="min-h-11"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label htmlFor={`actual-${idx}-${m}`} className="text-xs">Actual</Label>
                        <Input
                          id={`actual-${idx}-${m}`}
                          type="number"
                          min="0"
                          step="0.01"
                          value={row.actual[m] ?? 0}
                          onChange={e => updateCell(idx, m, 'actual', e.target.value)}
                          className="min-h-11"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Variance Summary</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-2 pr-4">Category</th>
                  {Array.from({ length: monthCount }).map((_, m) => (
                    <th key={m} className="text-left py-2 pr-4">{MONTH_NAMES[m]}</th>
                  ))}
                  <th className="text-left py-2">Total</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row, idx) => {
                  const rowTotalPlanned = row.planned.reduce((a, b) => a + b, 0)
                  const rowTotalActual = row.actual.reduce((a, b) => a + b, 0)
                  const rowVar = variance(rowTotalPlanned, rowTotalActual)
                  const rowPct = variancePct(rowTotalPlanned, rowTotalActual)
                  return (
                    <tr key={idx} className="border-b">
                      <td className="py-2 pr-4 font-medium">{row.name}</td>
                      {Array.from({ length: monthCount }).map((_, m) => {
                        const v = variance(row.planned[m] ?? 0, row.actual[m] ?? 0)
                        const pct = variancePct(row.planned[m] ?? 0, row.actual[m] ?? 0)
                        return (
                          <td key={m} className="py-2 pr-4">
                            <span className="block">{fmtMoney(v)}</span>
                            <span className={`text-xs ${v > 0 ? 'text-red-500' : v < 0 ? 'text-green-600' : 'text-muted-foreground'}`}>
                              {fmtPct(pct)}
                            </span>
                          </td>
                        )
                      })}
                      <td className="py-2">
                        <Badge variant={rowVar > 0 ? 'destructive' : rowVar < 0 ? 'default' : 'outline'}>
                          {rowVar > 0 ? 'Over' : rowVar < 0 ? 'Under' : 'On track'}
                        </Badge>
                        <span className="block mt-1 text-xs text-muted-foreground">{fmtMoney(rowVar)} ({fmtPct(rowPct)})</span>
                      </td>
                    </tr>
                  )
 })}
              </tbody>
              <tfoot>
                <tr className="font-semibold">
                  <td className="py-2 pr-4">Total</td>
                  {Array.from({ length: monthCount }).map((_, m) => {
                    const p = rows.reduce((s, r) => s + (r.planned[m] ?? 0), 0)
                    const a = rows.reduce((s, r) => s + (r.actual[m] ?? 0), 0)
                    const v = variance(p, a)
                    const pct = variancePct(p, a)
                    return (
                      <td key={m} className="py-2 pr-4">
                        <span className="block">{fmtMoney(v)}</span>
                        <span className={`text-xs ${v > 0 ? 'text-red-500' : v < 0 ? 'text-green-600' : 'text-muted-foreground'}`}>
                          {fmtPct(pct)}
                        </span>
                      </td>
                    )
                  })}
                  <td className="py-2">
                    <Badge variant={totalVar > 0 ? 'destructive' : totalVar < 0 ? 'default' : 'outline'}>
                      {totalVar > 0 ? 'Over' : totalVar < 0 ? 'Under' : 'On track'}
                    </Badge>
                    <span className="block mt-1 text-xs text-muted-foreground">{fmtMoney(totalVar)} ({fmtPct(totalPct)})</span>
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>

          <div className="space-y-2">
            <p className="text-sm font-medium">Variance by Category (Total)</p>
            <div className="space-y-2">
              {rows.map((row, idx) => {
                const rowTotalPlanned = row.planned.reduce((a, b) => a + b, 0)
                const rowTotalActual = row.actual.reduce((a, b) => a + b, 0)
                const v = variance(rowTotalPlanned, rowTotalActual)
                const width = Math.max(2, (Math.abs(v) / maxAbsVar) * 100)
                return (
                  <div key={idx} className="flex items-center gap-3">
                    <span className="w-32 text-xs truncate">{row.name}</span>
                    <div className="flex-1 h-4 bg-muted rounded overflow-hidden">
                      <div
                        className={`h-full rounded ${v > 0 ? 'bg-red-500' : v < 0 ? 'bg-green-600' : 'bg-muted-foreground'}`}
                        style={{ width: `${width}%` }}
                      />
                    </div>
                    <span className={`text-xs w-24 text-right ${v > 0 ? 'text-red-500' : v < 0 ? 'text-green-600' : 'text-muted-foreground'}`}>
                      {fmtMoney(v)}
                    </span>
                  </div>
                )
              })}
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="flex flex-wrap gap-3">
        <Button onClick={copyReport} className="min-h-11">Copy Report</Button>
        <Button variant="outline" onClick={downloadReport} className="min-h-11">Download .txt</Button>
      </div>
    </div>
  )
}
