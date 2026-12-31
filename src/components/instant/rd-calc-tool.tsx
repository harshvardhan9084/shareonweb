'use client'

// RD Calculator — computes recurring deposit maturity value and shows a
// month-by-month schedule. All math happens in this tab; nothing is sent
// anywhere.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  monthly: '5000',
  months: '60',
  rate: '7.0',
}

interface Row {
  month: number
  deposit: number
  interest: number
  balance: number
}

function calcSchedule(monthly: number, months: number, annualRate: number): Row[] {
  const r = annualRate / 1200 // monthly rate
  const rows: Row[] = []
  let balance = 0
  for (let m = 1; m <= months; m++) {
    balance += monthly
    const interest = balance * r
    balance += interest
    rows.push({ month: m, deposit: monthly, interest, balance })
  }
  return rows
}

function fmtMoney(n: number): string {
  return '₹' + n.toLocaleString('en-IN', { maximumFractionDigits: 2 })
}

function rowsToText(rows: Row[], monthly: number, months: number, rate: number): string {
  const lines = [
    `RD Schedule — ₹${monthly}/month for ${months} months at ${rate}% p.a.`,
    'Month, Deposit, Interest, Balance',
  ]
  for (const row of rows) {
    lines.push(`${row.month}, ${fmtMoney(row.deposit)}, ${fmtMoney(row.interest)}, ${fmtMoney(row.balance)}`)
  }
  const total = rows[rows.length - 1]?.balance ?? 0
  lines.push(`Maturity Value: ${fmtMoney(total)}`)
  return lines.join('\n')
}

function rowsToCsv(rows: Row[]): string {
  const lines = ['Month,Deposit,Interest,Balance']
  for (const row of rows) {
    lines.push(`${row.month},${row.deposit.toFixed(2)},${row.interest.toFixed(2)},${row.balance.toFixed(2)}`)
  }
  return lines.join('\n')
}

export function RdCalcTool() {
  const [settings, set] = useToolSettings('rd-calc', DEFAULTS)
  const [copied, setCopied] = useState(false)

  const monthly = parseFloat(settings.monthly)
  const months = parseInt(settings.months, 10)
  const rate = parseFloat(settings.rate)

  const valid = useMemo(
    () => Number.isFinite(monthly) && monthly > 0 && Number.isInteger(months) && months > 0 && Number.isFinite(rate) && rate >= 0,
    [monthly, months, rate]
  )

  const rows = useMemo(() => (valid ? calcSchedule(monthly, months, rate) : []), [valid, monthly, months, rate])
  const maturity = rows.length ? rows[rows.length - 1].balance : 0
  const totalDeposits = monthly * months
  const totalInterest = maturity - totalDeposits

  const handleCopy = useCallback(() => {
    if (!valid) {
      toast.error('Please enter valid numbers first.')
      return
    }
    copyWithFeedback(rowsToText(rows, monthly, months, rate)).then((ok) => setCopied(ok))
  }, [valid, rows, monthly, months, rate])

  const handleDownload = useCallback(() => {
    if (!valid) {
      toast.error('Please enter valid numbers first.')
      return
    }
    const blob = new Blob([rowsToCsv(rows)], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'rd-schedule.csv'
    a.click()
    URL.revokeObjectURL(url)
    toast.success('Schedule downloaded as CSV.')
  }, [valid, rows])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All calculations happen in this tab. Your numbers never leave your device." />
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="monthly">Monthly deposit (₹)</Label>
          <Input
            id="monthly"
            type="number"
            min="1"
            step="100"
            value={settings.monthly}
            onChange={(e) => set({ monthly: e.target.value })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="months">Tenure (months)</Label>
          <Input
            id="months"
            type="number"
            min="1"
            step="1"
            value={settings.months}
            onChange={(e) => set({ months: e.target.value })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="rate">Annual rate (%)</Label>
          <Input
            id="rate"
            type="number"
            min="0"
            step="0.1"
            value={settings.rate}
            onChange={(e) => set({ rate: e.target.value })}
            className="min-h-11"
          />
        </div>
      </div>

      {valid && (
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-lg border bg-background p-4">
            <p className="text-sm text-muted-foreground">Maturity value</p>
            <p className="text-2xl font-bold">{fmtMoney(maturity)}</p>
          </div>
          <div className="rounded-lg border bg-background p-4">
            <p className="text-sm text-muted-foreground">Total deposits</p>
            <p className="text-2xl font-bold">{fmtMoney(totalDeposits)}</p>
          </div>
          <div className="rounded-lg border bg-background p-4">
            <p className="text-sm text-muted-foreground">Interest earned</p>
            <p className="text-2xl font-bold">{fmtMoney(totalInterest)}</p>
          </div>
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        <Button onClick={handleCopy} className="min-h-11" disabled={!valid}>
          {copied ? 'Copied!' : 'Copy schedule'}
        </Button>
        <Button onClick={handleDownload} variant="outline" className="min-h-11" disabled={!valid}>
          Download CSV
        </Button>
      </div>

      {valid && rows.length > 0 && (
        <div className="max-h-80 overflow-auto rounded-lg border">
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-background">
              <tr>
                <th className="px-3 py-2 text-left">Month</th>
                <th className="px-3 py-2 text-right">Deposit</th>
                <th className="px-3 py-2 text-right">Interest</th>
                <th className="px-3 py-2 text-right">Balance</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.month} className="border-t">
                  <td className="px-3 py-2">{row.month}</td>
                  <td className="px-3 py-2 text-right">{fmtMoney(row.deposit)}</td>
                  <td className="px-3 py-2 text-right">{fmtMoney(row.interest)}</td>
                  <td className="px-3 py-2 text-right font-medium">{fmtMoney(row.balance)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
