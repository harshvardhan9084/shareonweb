'use client'

// Simple Interest — calculates simple interest (P * R * T) and shows a
// year-by-year table. All math happens in this tab with plain numbers.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { copyWithFeedback, downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { TwoStepClear } from '@/components/instant/two-step-clear'

const DEFAULTS = {
  principal: '10000',
  rate: '5',
  years: '3',
}

export function SimpleInterestTool() {
  const [settings, set] = useToolSettings('simple-interest', DEFAULTS)
  const [result, setResult] = useState<{ interest: number; total: number } | null>(null)

  const parsed = useMemo(() => ({
    principal: parseFloat(settings.principal),
    rate: parseFloat(settings.rate),
    years: parseInt(settings.years, 10),
  }), [settings])

  const run = useCallback(() => {
    const { principal, rate, years } = parsed
    if (!Number.isFinite(principal) || principal <= 0) {
      toast.error('Enter a valid principal amount greater than zero.')
      return
    }
    if (!Number.isFinite(rate) || rate < 0) {
      toast.error('Enter a valid annual rate as a percentage.')
      return
    }
    if (!Number.isFinite(years) || years <= 0 || years > 100) {
      toast.error('Enter a valid time between 1 and 100 years.')
      return
    }
    const annual = principal * (rate / 100)
    const interest = annual * years
    setResult({ interest, total: principal + interest })
  }, [parsed])

  const rows = useMemo(() => {
    if (!result) return []
    const { principal, rate, years } = parsed
    const annual = principal * (rate / 100)
    return Array.from({ length: years }, (_, i) => {
      const year = i + 1
      return {
        year,
        interest: annual * year,
        balance: principal + annual * year,
      }
    })
  }, [result, parsed])

  const downloadCsv = useCallback(() => {
    if (rows.length === 0) return
    const header = 'Year,Interest,Balance\n'
    const body = rows.map((r) => `${r.year},${r.interest.toFixed(2)},${r.balance.toFixed(2)}`).join('\n')
    const blob = new Blob([header + body], { type: 'text/csv;charset=utf-8' })
    downloadBlob(blob, 'simple-interest-table.csv')
  }, [rows])

  const clearAll = useCallback(() => {
    set({ principal: '', rate: '', years: '' })
    setResult(null)
  }, [set])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="All calculations happen in this tab. Your numbers never leave your device." />
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="principal">Principal ($)</Label>
          <Input
            id="principal"
            type="number"
            min="0"
            step="0.01"
            value={settings.principal}
            onChange={(e) => set({ principal: e.target.value })}
            placeholder="10000"
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="rate">Annual rate (%)</Label>
          <Input
            id="rate"
            type="number"
            min="0"
            step="0.01"
            value={settings.rate}
            onChange={(e) => set({ rate: e.target.value })}
            placeholder="5"
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="years">Time (years)</Label>
          <Input
            id="years"
            type="number"
            min="1"
            max="100"
            step="1"
            value={settings.years}
            onChange={(e) => set({ years: e.target.value })}
            placeholder="3"
            className="min-h-11"
          />
        </div>
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={run} className="min-h-11 w-full sm:w-auto">Calculate</Button>
        <TwoStepClear
          question="Clear all inputs?"
          onErase={clearAll}
          confirmLabel="Clear all"
          keepLabel="Cancel"
        />
      </div>
      {result && (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-lg border bg-background p-4">
              <p className="text-sm text-muted-foreground">Total interest</p>
              <p className="text-2xl font-bold">${result.interest.toFixed(2)}</p>
            </div>
            <div className="rounded-lg border bg-background p-4">
              <p className="text-sm text-muted-foreground">Final amount</p>
              <p className="text-2xl font-bold">${result.total.toFixed(2)}</p>
            </div>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button variant="outline" className="min-h-11" onClick={() => copyWithFeedback(`Simple interest: $${result.interest.toFixed(2)} | Final amount: $${result.total.toFixed(2)}`)}>
              Copy summary
            </Button>
            <Button variant="outline" className="min-h-11" onClick={downloadCsv}>
              Download table (CSV)
            </Button>
          </div>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Year</TableHead>
                  <TableHead>Interest</TableHead>
                  <TableHead>Balance</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((r) => (
                  <TableRow key={r.year}>
                    <TableCell>{r.year}</TableCell>
                    <TableCell>${r.interest.toFixed(2)}</TableCell>
                    <TableCell>${r.balance.toFixed(2)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </>
      )}
    </div>
  )
}