'use client'

// EMI Calculator — computes loan EMI, total interest and a full amortization
// schedule using plain browser math. All calculations happen in this tab.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { PrivacyStrip, copyWithFeedback } from '@/components/instant/instant-kit'
import { downloadBlob } from '@/lib/download'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { tenureUnit: 'months' }

interface ScheduleRow {
  month: number
  payment: number
  principal: number
  interest: number
  balance: number
}

function emiSchedule(amount: number, annualRate: number, tenureMonths: number): ScheduleRow[] {
  const monthlyRate = annualRate / 100 / 12
  if (monthlyRate === 0) {
    const perMonth = amount / tenureMonths
    return Array.from({ length: tenureMonths }, (_, i) => {
      const balance = amount - perMonth * (i + 1)
      return {
        month: i + 1,
        payment: perMonth,
        principal: perMonth,
        interest: 0,
        balance: Math.max(0, balance),
      }
    })
  }
  const factor = Math.pow(1 + monthlyRate, tenureMonths)
  const emi = (amount * monthlyRate * factor) / (factor - 1)
  let balance = amount
  const rows: ScheduleRow[] = []
  for (let m = 1; m <= tenureMonths; m++) {
    const interest = balance * monthlyRate
    const principal = emi - interest
    balance -= principal
    rows.push({
      month: m,
      payment: emi,
      principal,
      interest,
      balance: Math.max(0, balance),
    })
  }
  return rows
}

export function EmiCalcTool() {
  const [settings, set] = useToolSettings('emi-calc', DEFAULTS)
  const [amountInput, setAmountInput] = useState('500000')
  const [rateInput, setRateInput] = useState('8.5')
  const [tenureInput, setTenureInput] = useState('60')

  const amount = parseFloat(amountInput)
  const rate = parseFloat(rateInput)
  const tenure = parseInt(tenureInput, 10)
  const tenureMonths = settings.tenureUnit === 'years' ? tenure * 12 : tenure

  const schedule = useMemo(() => {
    if (!isFinite(amount) || amount <= 0 || !isFinite(rate) || rate < 0 || !isFinite(tenure) || tenure <= 0 || tenure > 1200) {
      return []
    }
    return emiSchedule(amount, rate, tenureMonths)
  }, [amount, rate, tenure, tenureMonths])

  const emi = schedule.length > 0 ? schedule[0].payment : 0
  const totalPayment = emi * tenureMonths
  const totalInterest = totalPayment - amount

  const run = useCallback(() => {
    if (!isFinite(amount) || amount <= 0) {
      toast.error('Enter a loan amount greater than zero.')
      return
    }
    if (!isFinite(rate) || rate < 0) {
      toast.error('Enter a non-negative annual interest rate.')
      return
    }
    if (!isFinite(tenure) || tenure <= 0) {
      toast.error('Enter a tenure greater than zero.')
      return
    }
    if (tenure > 1200) {
      toast.error('Tenure must be 1200 months (100 years) or less.')
      return
    }
  }, [amount, rate, tenure])

  const copySchedule = useCallback(() => {
    if (schedule.length === 0) return
    const header = 'Month,Payment,Principal,Interest,Balance'
    const lines = schedule.map(r => `${r.month},${r.payment.toFixed(2)},${r.principal.toFixed(2)},${r.interest.toFixed(2)},${r.balance.toFixed(2)}`)
    copyWithFeedback([header, ...lines].join('\n'))
  }, [schedule])

  const downloadSchedule = useCallback(() => {
    if (schedule.length === 0) return
    const header = 'Month,Payment,Principal,Interest,Balance'
    const lines = schedule.map(r => `${r.month},${r.payment.toFixed(2)},${r.principal.toFixed(2)},${r.interest.toFixed(2)},${r.balance.toFixed(2)}`)
    const csv = [header, ...lines].join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
    downloadBlob(blob, 'emi-schedule.csv')
  }, [schedule])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="All calculations happen in this tab. No loan data leaves your device." />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="emi-amount">Loan Amount</Label>
          <Input id="emi-amount" type="number" min="0" step="1000" value={amountInput} onChange={e => setAmountInput(e.target.value)} className="min-h-11" placeholder="500000" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="emi-rate">Annual Interest Rate (%)</Label>
          <Input id="emi-rate" type="number" min="0" step="0.1" value={rateInput} onChange={e => setRateInput(e.target.value)} className="min-h-11" placeholder="8.5" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="emi-tenure">Tenure</Label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Input id="emi-tenure" type="number" min="1" step="1" value={tenureInput} onChange={e => setTenureInput(e.target.value)} className="min-h-11 flex-1" placeholder="60" />
            <Select value={settings.tenureUnit} onValueChange={v => set({ tenureUnit: v })}>
              <SelectTrigger id="emi-tenure-unit" className="min-h-11 w-full sm:w-32">
                <span>{settings.tenureUnit === 'years' ? 'Years' : 'Months'}</span>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="months">Months</SelectItem>
                <SelectItem value="years">Years</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      <Button onClick={run} className="min-h-11 w-full sm:w-auto">Calculate</Button>

      {schedule.length > 0 && (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-lg border p-4">
              <p className="text-sm text-muted-foreground">Monthly EMI</p>
              <p className="text-2xl font-bold">₹{emi.toFixed(2)}</p>
            </div>
            <div className="rounded-lg border p-4">
              <p className="text-sm text-muted-foreground">Total Interest</p>
              <p className="text-2xl font-bold">₹{totalInterest.toFixed(2)}</p>
            </div>
            <div className="rounded-lg border p-4">
              <p className="text-sm text-muted-foreground">Total Payment</p>
              <p className="text-2xl font-bold">₹{totalPayment.toFixed(2)}</p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button variant="outline" className="min-h-11" onClick={copySchedule}>Copy Schedule</Button>
            <Button variant="outline" className="min-h-11" onClick={downloadSchedule}>Download CSV</Button>
          </div>

          <div className="max-h-80 overflow-auto rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Month</TableHead>
                  <TableHead>Payment</TableHead>
                  <TableHead>Principal</TableHead>
                  <TableHead>Interest</TableHead>
                  <TableHead>Balance</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {schedule.map(r => (
                  <TableRow key={r.month}>
                    <TableCell>{r.month}</TableCell>
                    <TableCell>₹{r.payment.toFixed(2)}</TableCell>
                    <TableCell>₹{r.principal.toFixed(2)}</TableCell>
                    <TableCell>₹{r.interest.toFixed(2)}</TableCell>
                    <TableCell>₹{r.balance.toFixed(2)}</TableCell>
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
