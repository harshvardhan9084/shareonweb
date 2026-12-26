'use client'

// RD Calculator — computes recurring deposit maturity value with a full schedule.
// All math is done client-side with plain browser APIs; no data leaves this tab.

import { useCallback, useMemo, useState } from 'react'
import { Download } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { downloadBlob, safeFilename, PrivacyStrip, copyWithFeedback } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

interface ScheduleRow {
  month: number
  installment: number
  interest: number
  balance: number
}

function calcSchedule(monthly: number, annualRate: number, months: number): ScheduleRow[] {
  const r = annualRate / 1200
  const rows: ScheduleRow[] = []
  let balance = 0
  for (let m = 1; m <= months; m++) {
    const interest = balance * r
    balance += monthly + interest
    rows.push({ month: m, installment: monthly, interest, balance: Math.round(balance * 100) / 100 })
  }
  return rows
}

function fmtINR(n: number): string {
  if (!isFinite(n)) return '₹0'
  return '₹' + n.toLocaleString('en-IN', { maximumFractionDigits: 2 })
}

export function RdCalcTool() {
  const [monthly, setMonthly] = useState('5000')
  const [rate, setRate] = useState(6.5)
  const [months, setMonths] = useState(24)
  const [settings, setSettings] = useToolSettings('rd-calc', { rate: 6.5, months: 24 })

  const monthlyNum = useMemo(() => parseFloat(monthly), [monthly])
  const schedule = useMemo(() => {
    if (!isFinite(monthlyNum) || monthlyNum <= 0 || months < 6) return []
    return calcSchedule(monthlyNum, rate, months)
  }, [monthlyNum, rate, months])

  const maturity = schedule.length ? schedule[schedule.length - 1].balance : 0
  const totalInvested = monthlyNum * months
  const totalInterest = maturity - totalInvested

  const handleRate = useCallback((v: number[]) => {
    setRate(v[0])
    settings.rate = v[0]
  }, [settings])

  const handleMonths = useCallback((v: number[]) => {
    setMonths(v[0])
    settings.months = v[0]
  }, [settings])

  const handleMonthlyChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value
    if (raw === '' || /^\d*\.?\d*$/.test(raw)) {
      setMonthly(raw)
    } else {
      toast.error('Enter a valid number for monthly installment.')
    }
  }, [])

  const downloadCSV = useCallback(() => {
    if (!schedule.length) {
      toast.error('Enter a valid monthly amount first.')
      return
    }
    const header = 'Month,Installment,Interest,Balance\n'
    const body = schedule.map(r => `${r.month},${r.installment.toFixed(2)},${r.interest.toFixed(2)},${r.balance.toFixed(2)}`).join('\n')
    const blob = new Blob([header + body], { type: 'text/csv;charset=utf-8' })
    downloadBlob(blob, safeFilename('rd-schedule.csv'))
    toast.success('Schedule downloaded.')
  }, [schedule])

  const copySummary = useCallback(() => {
    if (!schedule.length) {
      toast.error('Enter a valid monthly amount first.')
      return
    }
    const text = `RD Summary\nMonthly: ${fmtINR(monthlyNum)}\nRate: ${rate}%\nTenure: ${months} months\nInvested: ${fmtINR(totalInvested)}\nInterest: ${fmtINR(totalInterest)}\nMaturity: ${fmtINR(maturity)}`
    copyWithFeedback(text)
  }, [schedule, monthlyNum, rate, months, totalInvested, totalInterest, maturity])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="monthly">Monthly installment (₹)</Label>
          <Input
            id="monthly"
            type="text"
            inputMode="decimal"
            placeholder="5000"
            value={monthly}
            onChange={handleMonthlyChange}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label>Annual interest rate: {rate}%</Label>
          <Slider value={[rate]} min={1} max={15} step={0.1} onValueChange={handleRate} className="py-3" />
        </div>
        <div className="space-y-2">
          <Label>Tenure: {months} months</Label>
          <Slider value={[months]} min={6} max={120} step={1} onValueChange={handleMonths} className="py-3" />
        </div>
      </div>

      {schedule.length > 0 && (
        <div className="space-y-4">
          <div className="grid grid-cols-3 gap-3">
            <Card><CardContent className="p-3 space-y-1">
              <span className="text-xs text-muted-foreground">Invested</span>
              <p className="text-lg font-semibold">{fmtINR(totalInvested)}</p>
            </CardContent></Card>
            <Card><CardContent className="p-3 space-y-1">
              <span className="text-xs text-muted-foreground">Interest</span>
              <p className="text-lg font-semibold text-green-600">{fmtINR(totalInterest)}</p>
            </CardContent></Card>
            <Card><CardContent className="p-3 space-y-1">
              <span className="text-xs text-muted-foreground">Maturity</span>
              <p className="text-lg font-semibold">{fmtINR(maturity)}</p>
            </CardContent></Card>
          </div>

          <div className="flex gap-2 flex-wrap">
            <Button variant="outline" onClick={copySummary} className="min-h-11">Copy Summary</Button>
            <Button variant="outline" onClick={downloadCSV} className="min-h-11">
              <Download className="mr-2 h-4 w-4" /> Download CSV
            </Button>
          </div>

          <div className="rounded-md border">
            <ScrollArea className="h-64">
              <table className="w-full text-sm">
                <thead className="bg-muted/50 sticky top-0">
                  <tr>
                    <th className="px-3 py-2 text-left font-medium">Month</th>
                    <th className="px-3 py-2 text-right font-medium">Installment</th>
                    <th className="px-3 py-2 text-right font-medium">Interest</th>
                    <th className="px-3 py-2 text-right font-medium">Balance</th>
                  </tr>
                </thead>
                <tbody>
                  {schedule.map(r => (
                    <tr key={r.month} className="border-t">
                      <td className="px-3 py-1.5">{r.month}</td>
                      <td className="px-3 py-1.5 text-right">{fmtINR(r.installment)}</td>
                      <td className="px-3 py-1.5 text-right">{fmtINR(r.interest)}</td>
                      <td className="px-3 py-1.5 text-right font-medium">{fmtINR(r.balance)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </ScrollArea>
          </div>
        </div>
      )}

      {!schedule.length && (
        <Badge variant="secondary" className="text-sm">Enter a valid monthly amount to see results.</Badge>
      )}
    </div>
  )
}
