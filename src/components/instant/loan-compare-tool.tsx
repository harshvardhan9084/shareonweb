'use client'

// Loan Compare — compares two loan offers side by side on total cost.
// All math is done with plain browser APIs in this tab; no data leaves the device.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  amountA: 25000,
  rateA: 5.5,
  termA: 60,
  amountB: 25000,
  rateB: 6.5,
  termB: 60,
}

function calcLoan(amount: number, annualRate: number, months: number) {
  const r = annualRate / 100 / 12
  if (r === 0) {
    const payment = amount / months
    return { payment, totalInterest: 0, totalCost: amount }
  }
  const payment = (amount * r) / (1 - Math.pow(1 + r, -months))
  const totalCost = payment * months
  return { payment, totalInterest: totalCost - amount, totalCost }
}

function fmtMoney(n: number) {
  return n.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 2 })
}

export function LoanCompareTool() {
  const [settings, set] = useToolSettings('loan-compare', DEFAULTS)
  const [result, setResult] = useState<string | null>(null)

  const parseNum = (v: string) => {
    const n = parseFloat(v)
    return Number.isFinite(n) && n > 0 ? n : 0
  }

  const run = useCallback(() => {
    const a = parseNum(String(settings.amountA))
    const ra = parseNum(String(settings.rateA))
    const ta = Math.round(parseNum(String(settings.termA)))
    const b = parseNum(String(settings.amountB))
    const rb = parseNum(String(settings.rateB))
    const tb = Math.round(parseNum(String(settings.termB)))

    if (!a || !b || !ta || !tb) {
      toast.error('Enter a positive amount and term for each loan.')
      return
    }
    if (ra < 0 || rb < 0) {
      toast.error('Interest rates cannot be negative.')
      return
    }

    const loanA = calcLoan(a, ra, ta)
    const loanB = calcLoan(b, rb, tb)
    const winner = loanA.totalCost <= loanB.totalCost ? 'A' : 'B'

    setResult(
      `Loan A — Monthly: ${fmtMoney(loanA.payment)} | Total interest: ${fmtMoney(loanA.totalInterest)} | Total cost: ${fmtMoney(loanA.totalCost)}\n` +
        `Loan B — Monthly: ${fmtMoney(loanB.payment)} | Total interest: ${fmtMoney(loanB.totalInterest)} | Total cost: ${fmtMoney(loanB.totalCost)}\n` +
        `Cheaper offer: Loan ${winner}`
    )
  }, [settings])

  const field = (key: keyof typeof DEFAULTS, label: string, id: string) => (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        type="number"
        inputMode="decimal"
        value={settings[key]}
        onChange={(e) => set({ [key]: e.target.value })}
        className="min-h-11"
      />
    </div>
  )

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="All loan math runs in this tab. Nothing is sent anywhere." />

      <div className="grid gap-6 md:grid-cols-2">
        <div className="space-y-4 rounded-lg border p-4">
          <h3 className="font-medium">Loan A</h3>
          {field('amountA', 'Loan amount (USD)', 'amount-a')}
          {field('rateA', 'Annual interest rate (%)', 'rate-a')}
          {field('termA', 'Term (months)', 'term-a')}
        </div>
        <div className="space-y-4 rounded-lg border p-4">
          <h3 className="font-medium">Loan B</h3>
          {field('amountB', 'Loan amount (USD)', 'amount-b')}
          {field('rateB', 'Annual interest rate (%)', 'rate-b')}
          {field('termB', 'Term (months)', 'term-b')}
        </div>
      </div>

      <Button onClick={run} className="min-h-11 w-full sm:w-auto">
        Compare loans
      </Button>

      {result && (
        <div className="space-y-3">
          <pre className="whitespace-pre-wrap rounded-md border bg-background p-4 text-sm">{result}</pre>
          <Button
            variant="outline"
            className="min-h-11"
            onClick={() => copyWithFeedback(result)}
          >
            Copy comparison
          </Button>
        </div>
      )}
    </div>
  )
}
