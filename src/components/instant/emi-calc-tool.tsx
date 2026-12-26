'use client'

// EMI Calculator — computes loan EMI, total interest, and an amortization
// schedule entirely in the browser. No server calls; just math.

import { useCallback, useMemo, useState } from 'react'
import { Download, Copy } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { Card, CardContent } from '@/components/ui/card'
import {
  copyWithFeedback,
  downloadBlob,
  safeFilename,
  PrivacyStrip,
} from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function EmiCalcTool() {
  const [amount, setAmount] = useState('250000')
  const [rate, setRate] = useState('8.5')
  const [months, setMonths] = useState('60')
  const settings = useToolSettings('sow-emi-calc-settings-v1', {
    rate: '8.5',
    months: '60',
  })

  const parsed = useMemo(() => {
    const p = parseFloat(amount)
    const r = parseFloat(rate)
    const n = parseInt(months, 10)
    const valid = p > 0 && r > 0 && n > 0 && Number.isFinite(p) && Number.isFinite(r) && n <= 1200
    return { p, r, n, valid }
  }, [amount, rate, months])

  const result = useMemo(() => {
    if (!parsed.valid) return null
    const { p, r, n } = parsed
    const monthlyRate = r / 100 / 12
    const emi = monthlyRate === 0
      ? p / n
      : (p * monthlyRate * Math.pow(1 + monthlyRate, n)) / (Math.pow(1 + monthlyRate, n) - 1)
    const total = emi * n
    const interest = total - p
    const schedule = Array.from({ length: n }, (_, idx) => {
      const bal = p * Math.pow(1 + monthlyRate, idx) - emi * ((Math.pow(1 + monthlyRate, idx) - 1) / monthlyRate)
      const interestPart = bal * monthlyRate
      const principalPart = emi - interestPart
      return {
        num: idx + 1,
        interest: interestPart,
        principal: principalPart,
        balance: bal - principalPart,
      }
    })
    return { emi, total, interest, schedule }
  }, [parsed])

  const formatMoney = useCallback((v: number) =>
    v.toLocaleString('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 })
  , [])

  const csvText = useMemo(() => {
    if (!result) return ''
    const header = 'Payment,Principal,Interest,Balance\n'
    const rows = result.schedule.map(
      (row) => `${row.num},${row.principal.toFixed(2)},${row.interest.toFixed(2)},${row.balance.toFixed(2)}`
    ).join('\n')
    return header + rows
  }, [result])

  const downloadCsv = useCallback(() => {
    if (!result) {
      toast.error('Enter valid loan details first.')
      return
    }
    const blob = new Blob([csvText], { type: 'text/csv;charset=utf-8' })
    downloadBlob(blob, safeFilename('emi-schedule.csv'))
  }, [result, csvText])

  const handleAmountChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const v = e.target.value
    if (v === '' || /^\d*\.?\d*$/.test(v)) setAmount(v)
  }, [])

  const handleRateChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const v = e.target.value
    if (v === '' || /^\d*\.?\d*$/.test(v)) setRate(v)
  }, [])

  const handleMonthsChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const v = e.target.value
    if (v === '' || /^\d*$/.test(v)) setMonths(v)
  }, [])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="All math happens in this tab. Nothing is sent anywhere." />

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="loan-amount">Loan Amount (₹)</Label>
          <Input
            id="loan-amount"
            inputMode="decimal"
            value={amount}
            onChange={handleAmountChange}
            placeholder="250000"
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="interest-rate">Annual Interest Rate (%)</Label>
          <Input
            id="interest-rate"
            inputMode="decimal"
            value={rate}
            onChange={handleRateChange}
            placeholder="8.5"
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="loan-tenure">Tenure (months)</Label>
          <Input
            id="loan-tenure"
            inputMode="numeric"
            value={months}
            onChange={handleMonthsChange}
            placeholder="60"
            className="min-h-11"
          />
        </div>
      </div>

      {result ? (
        <>
          <Card>
            <CardContent className="pt-6">
              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <p className="text-sm text-muted-foreground">Monthly EMI</p>
                  <p className="text-2xl font-bold">{formatMoney(result.emi)}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Total Interest</p>
                  <p className="text-2xl font-bold">{formatMoney(result.interest)}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Total Payment</p>
                  <p className="text-2xl font-bold">{formatMoney(result.total)}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Separator />

          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              className="min-h-11"
              onClick={() => copyWithFeedback(csvText)}
            >
              <Copy className="mr-2 h-4 w-4" />
              Copy Schedule
            </Button>
            <Button
              variant="outline"
              className="min-h-11"
              onClick={downloadCsv}
            >
              <Download className="mr-2 h-4 w-4" />
              Download CSV
            </Button>
          </div>

          <div className="max-h-80 overflow-auto rounded-md border">
            <table className="w-full text-sm">
              <thead className="sticky top-0 bg-background">
                <tr className="border-b">
                  <th className="px-3 py-2 text-left font-medium">#</th>
                  <th className="px-3 py-2 text-right font-medium">Principal</th>
                  <th className="px-3 py-2 text-right font-medium">Interest</th>
                  <th className="px-3 py-2 text-right font-medium">Balance</th>
                </tr>
              </thead>
              <tbody>
                {result.schedule.map((row) => (
                  <tr key={row.num} className="border-b last:border-0">
                    <td className="px-3 py-2">{row.num}</td>
                    <td className="px-3 py-2 text-right">{formatMoney(row.principal)}</td>
                    <td className="px-3 py-2 text-right">{formatMoney(row.interest)}</td>
                    <td className="px-3 py-2 text-right">{formatMoney(row.balance)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : (
        <p className="text-sm text-muted-foreground">
          Enter a loan amount, interest rate, and tenure to see your EMI.
        </p>
      )}
    </div>
  )
}
