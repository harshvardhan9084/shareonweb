'use client'

// Loan Compare — compares two loan offers side by side on total cost, monthly
// payment, and total interest. All math is done locally with plain browser APIs.

import { useCallback, useMemo, useState } from 'react'
import { ArrowRightLeft, Copy, Download } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import {
  PrivacyStrip,
  copyWithFeedback,
  downloadBlob,
  safeFilename,
  localYMD,
} from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

interface LoanResult {
  monthly: number
  totalInterest: number
  totalCost: number
}

function computeLoan(principal: number, annualRatePct: number, years: number): LoanResult {
  const monthlyRate = annualRatePct / 100 / 12
  const months = Math.round(years * 12)
  if (months <= 0) {
    return { monthly: 0, totalInterest: 0, totalCost: principal }
  }
  if (monthlyRate === 0) {
    const monthly = principal / months
    return { monthly, totalInterest: 0, totalCost: principal }
  }
  const factor = Math.pow(1 + monthlyRate, months)
  const monthly = (principal * monthlyRate * factor) / (factor - 1)
  const totalCost = monthly * months
  return { monthly, totalInterest: totalCost - principal, totalCost }
}

const fmt = (n: number) => {
  if (!Number.isFinite(n)) return '—'
  return n.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 2 })
}

const fmtPct = (n: number) => `${n.toFixed(2)}%`

export function LoanCompareTool() {
  const [principal, setPrincipal] = useState(25000)
  const [years, setYears] = useState(5)
  const [rateA, setRateA] = useState(6.5)
  const [rateB, setRateB] = useState(7.2)

  const [settings, setSettings] = useToolSettings('loan-compare', {
    principal: 25000,
    years: 5,
    rateA: 6.5,
    rateB: 7.2,
  })

  const applySettings = useCallback(() => {
    setPrincipal(settings.principal)
    setYears(settings.years)
    setRateA(settings.rateA)
    setRateB(settings.rateB)
  }, [settings])

  const safePrincipal = Number.isFinite(principal) && principal > 0 ? principal : 0
  const safeYears = Number.isFinite(years) && years > 0 ? years : 0
  const safeRateA = Number.isFinite(rateA) && rateA >= 0 ? rateA : 0
  const safeRateB = Number.isFinite(rateB) && rateB >= 0 ? rateB : 0

  const resultA = useMemo(() => computeLoan(safePrincipal, safeRateA, safeYears), [safePrincipal, safeRateA, safeYears])
  const resultB = useMemo(() => computeLoan(safePrincipal, safeRateB, safeYears), [safePrincipal, safeRateB, safeYears])

  const diffMonthly = resultB.monthly - resultA.monthly
  const diffTotal = resultB.totalCost - resultA.totalCost
  const cheaper = diffTotal >= 0 ? 'Offer A' : 'Offer B'
  const savings = Math.abs(diffTotal)

  const summary = useMemo(() => {
    const lines = [
      `Loan Compare — ${localYMD(new Date())}`,
      `Loan amount: ${fmt(safePrincipal)}`,
      `Term: ${safeYears} years`,
      '',
      `Offer A (${fmtPct(safeRateA)}):`,
      `  Monthly payment: ${fmt(resultA.monthly)}`,
      `  Total interest: ${fmt(resultA.totalInterest)}`,
      `  Total cost: ${fmt(resultA.totalCost)}`,
      '',
      `Offer B (${fmtPct(safeRateB)}):`,
      `  Monthly payment: ${fmt(resultB.monthly)}`,
      `  Total interest: ${fmt(resultB.totalInterest)}`,
      `  Total cost: ${fmt(resultB.totalCost)}`,
      '',
      `Difference in monthly payment: ${fmt(Math.abs(diffMonthly))}`,
      `${cheaper} is cheaper by ${fmt(savings)} in total cost.`,
    ]
    return lines.join('\n')
  }, [safePrincipal, safeYears, safeRateA, safeRateB, resultA, resultB, diffMonthly, diffTotal, cheaper, savings])

  const copySummary = useCallback(() => {
    copyWithFeedback(summary)
  }, [summary])

  const downloadSummary = useCallback(() => {
    const blob = new Blob([summary], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, safeFilename(`loan-compare-${localYMD(new Date())}.txt`))
  }, [summary])

  const validateAndApply = useCallback(
    (setter: (v: number) => void, value: number, label: string, min = 0) => {
      if (Number.isNaN(value) || value < min) {
        toast.error(`${label} must be a number ≥ ${min}.`)
        return
      }
      setter(value)
    },
    []
  )

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything runs in this tab. No data leaves your device." />

      <div className="space-y-4">
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="principal">Loan amount</Label>
            <span className="text-sm text-muted-foreground">{fmt(safePrincipal)}</span>
          </div>
          <Input
            id="principal"
            type="number"
            min={1000}
            step={500}
            value={principal}
            onChange={(e) => validateAndApply(setPrincipal, Number(e.target.value), 'Loan amount', 1000)}
            className="min-h-11"
          />
          <Slider
            min={1000}
            max={100000}
            step={500}
            value={[safePrincipal]}
            onValueChange={(v) => setPrincipal(v[0])}
          />
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="years">Term</Label>
            <span className="text-sm text-muted-foreground">{safeYears} years</span>
          </div>
          <Input
            id="years"
            type="number"
            min={1}
            max={30}
            step={1}
            value={years}
            onChange={(e) => validateAndApply(setYears, Number(e.target.value), 'Term', 1)}
            className="min-h-11"
          />
          <Slider
            min={1}
            max={30}
            step={1}
            value={[safeYears]}
            onValueChange={(v) => setYears(v[0])}
          />
        </div>

        <Separator />

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="rateA">Offer A — annual rate</Label>
            <Input
              id="rateA"
              type="number"
              min={0}
              step={0.05}
              value={rateA}
              onChange={(e) => validateAndApply(setRateA, Number(e.target.value), 'Offer A rate', 0)}
              className="min-h-11"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="rateB">Offer B — annual rate</Label>
            <Input
              id="rateB"
              type="number"
              min={0}
              step={0.05}
              value={rateB}
              onChange={(e) => validateAndApply(setRateB, Number(e.target.value), 'Offer B rate', 0)}
              className="min-h-11"
            />
          </div>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Offer A — {fmtPct(safeRateA)}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-1 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Monthly</span>
              <span className="font-medium">{fmt(resultA.monthly)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Total interest</span>
              <span className="font-medium">{fmt(resultA.totalInterest)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Total cost</span>
              <span className="font-semibold">{fmt(resultA.totalCost)}</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Offer B — {fmtPct(safeRateB)}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-1 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Monthly</span>
              <span className="font-medium">{fmt(resultB.monthly)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Total interest</span>
              <span className="font-medium">{fmt(resultB.totalInterest)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Total cost</span>
              <span className="font-semibold">{fmt(resultB.totalCost)}</span>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="border-primary/40 bg-primary/5">
        <CardContent className="flex flex-wrap items-center gap-3 py-4">
          <ArrowRightLeft className="h-5 w-5 text-primary" />
          <p className="text-sm">
            <Badge variant="secondary" className="mr-1">{cheaper}</Badge>
            saves <span className="font-semibold">{fmt(savings)}</span> in total cost.
          </p>
        </CardContent>
      </Card>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Button variant="outline" onClick={copySummary} className="min-h-11 flex-1">
          <Copy className="mr-2 h-4 w-4" /> Copy summary
        </Button>
        <Button variant="outline" onClick={downloadSummary} className="min-h-11 flex-1">
          <Download className="mr-2 h-4 w-4" /> Download
        </Button>
      </div>
    </div>
  )
}
