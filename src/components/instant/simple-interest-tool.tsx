'use client'

// Simple Interest Tool — computes simple interest and shows a yearly breakdown.
// Everything runs locally in the browser; no data leaves this tab.

import { useCallback, useMemo, useState } from 'react'
import { Copy, Download, RotateCcw } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function SimpleInterestTool() {
  const [principal, setPrincipal] = useState('10000')
  const [rate, setRate] = useState('5')
  const [years, setYears] = useState('3')
  const [months, setMonths] = useState('0')
  const [days, setDays] = useState('0')

  const [settings, setSettings] = useToolSettings('simple-interest', { decimals: 2 })

  const parsed = useMemo(() => {
    const p = parseFloat(principal)
    const r = parseFloat(rate)
    const y = parseFloat(years) || 0
    const m = parseFloat(months) || 0
    const d = parseFloat(days) || 0
    return { p, r, y, m, d }
  }, [principal, rate, years, months, days])

  const { p, r, y, m, d } = parsed

  const totalYears = y + m / 12 + d / 365
  const annualRate = r / 100
  const totalInterest = p * annualRate * totalYears
  const totalAmount = p + totalInterest

  const yearlyRows = useMemo(() => {
    if (!isFinite(p) || !isFinite(r) || !isFinite(totalYears) || p <= 0 || r < 0 || totalYears <= 0) {
      return []
    }
    const fullYears = Math.floor(totalYears)
    const rows: { year: number; interest: number; balance: number }[] = []
    for (let i = 1; i <= fullYears; i++) {
      const interest = p * annualRate * i
      rows.push({ year: i, interest, balance: p + interest })
    }
    const rem = totalYears - fullYears
    if (rem > 0.0001) {
      const interest = p * annualRate * totalYears
      rows.push({ year: fullYears + 1, interest, balance: p + interest })
    }
    return rows
  }, [p, r, totalYears, annualRate])

  const isInvalid = !isFinite(p) || !isFinite(r) || !isFinite(totalYears) || p <= 0 || r < 0 || totalYears <= 0

  const reset = useCallback(() => {
    setPrincipal('10000')
    setRate('5')
    setYears('3')
    setMonths('0')
    setDays('0')
    toast.success('Reset to defaults.')
  }, [])

  const copyTable = useCallback(() => {
    if (isInvalid || yearlyRows.length === 0) {
      toast.error('Enter valid numbers first.')
      return
    }
    const header = 'Year\tInterest\tBalance\n'
    const body = yearlyRows
      .map((row) => `${row.year}\t${row.interest.toFixed(settings.decimals)}\t${row.balance.toFixed(settings.decimals)}`)
      .join('\n')
    copyWithFeedback(header + body)
  }, [isInvalid, yearlyRows, settings.decimals])

  const downloadCsv = useCallback(() => {
    if (isInvalid || yearlyRows.length === 0) {
      toast.error('Enter valid numbers first.')
      return
    }
    const header = 'Year,Interest,Balance\n'
    const body = yearlyRows
      .map((row) => `${row.year},${row.interest.toFixed(settings.decimals)},${row.balance.toFixed(settings.decimals)}`)
      .join('\n')
    const csv = header + body
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    downloadBlob(blob, safeFilename('simple-interest-table.csv'))
  }, [isInvalid, yearlyRows, settings.decimals])

  const fmt = (n: number) =>
    isFinite(n) ? n.toLocaleString('en-US', { minimumFractionDigits: settings.decimals, maximumFractionDigits: settings.decimals }) : '—'

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />

      <Card>
        <CardContent className="space-y-4 pt-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="principal">Principal (currency)</Label>
              <Input
                id="principal"
                type="number"
                min="0"
                step="any"
                inputMode="decimal"
                value={principal}
                onChange={(e) => setPrincipal(e.target.value)}
                className="min-h-11"
                placeholder="e.g. 10000"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="rate">Annual interest rate (%)</Label>
              <Input
                id="rate"
                type="number"
                min="0"
                step="any"
                inputMode="decimal"
                value={rate}
                onChange={(e) => setRate(e.target.value)}
                className="min-h-11"
                placeholder="e.g. 5"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label htmlFor="years">Years</Label>
              <Input
                id="years"
                type="number"
                min="0"
                step="any"
                inputMode="decimal"
                value={years}
                onChange={(e) => setYears(e.target.value)}
                className="min-h-11"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="months">Months</Label>
              <Input
                id="months"
                type="number"
                min="0"
                step="any"
                inputMode="decimal"
                value={months}
                onChange={(e) => setMonths(e.target.value)}
                className="min-h-11"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="days">Days</Label>
              <Input
                id="days"
                type="number"
                min="0"
                step="any"
                inputMode="decimal"
                value={days}
                onChange={(e) => setDays(e.target.value)}
                className="min-h-11"
              />
            </div>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <Button variant="outline" onClick={reset} className="min-h-11 sm:w-auto">
              <RotateCcw className="mr-2 h-4 w-4" />
              Reset
            </Button>
          </div>
        </CardContent>
      </Card>

      {!isInvalid && (
        <Card>
          <CardContent className="space-y-4 pt-6">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="rounded-md border p-4 text-center">
                <p className="text-sm text-muted-foreground">Total Interest</p>
                <p className="mt-1 text-2xl font-semibold">{fmt(totalInterest)}</p>
              </div>
              <div className="rounded-md border p-4 text-center">
                <p className="text-sm text-muted-foreground">Final Balance</p>
                <p className="mt-1 text-2xl font-semibold">{fmt(totalAmount)}</p>
              </div>
              <div className="rounded-md border p-4 text-center">
                <p className="text-sm text-muted-foreground">Time Period</p>
                <p className="mt-1 text-2xl font-semibold">{totalYears.toFixed(2)} yrs</p>
              </div>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <Button variant="outline" onClick={copyTable} className="min-h-11 sm:w-auto">
                <Copy className="mr-2 h-4 w-4" />
                Copy Table
              </Button>
              <Button variant="outline" onClick={downloadCsv} className="min-h-11 sm:w-auto">
                <Download className="mr-2 h-4 w-4" />
                Download CSV
              </Button>
            </div>

            {yearlyRows.length > 0 && (
              <div className="max-h-80 overflow-auto rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Year</TableHead>
                      <TableHead>Interest</TableHead>
                      <TableHead>Balance</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {yearlyRows.map((row) => (
                      <TableRow key={row.year}>
                        <TableCell>{row.year}</TableCell>
                        <TableCell>{fmt(row.interest)}</TableCell>
                        <TableCell>{fmt(row.balance)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {isInvalid && (
        <p className="text-sm text-muted-foreground">
          Enter a positive principal, a rate, and a time period to see results.
        </p>
      )}
    </div>
  )
}
