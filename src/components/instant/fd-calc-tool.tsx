'use client'

// FD Calculator — computes fixed deposit maturity with monthly/quarterly compounding.
// All math happens in the browser; nothing is sent to a server.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { compounding: 'monthly' as 'monthly' | 'quarterly' }

function formatINR(n: number): string {
  if (!isFinite(n) || n < 0) return '₹0.00'
  const s = Math.round(n * 100) / 100
  const [int, dec] = s.toFixed(2).split('.')
  const last3 = int.slice(-3)
  const rest = int.slice(0, -3)
  const grouped = rest ? rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' + last3 : last3
  return `₹${grouped}.${dec}`
}

export function FdCalcTool() {
  const [principal, setPrincipal] = useState('100000')
  const [rate, setRate] = useState('6.5')
  const [years, setYears] = useState('5')
  const [settings, set] = useToolSettings('fd-calc', DEFAULTS)
  const [maturity, setMaturity] = useState<number | null>(null)
  const [interest, setInterest] = useState<number | null>(null)

  const run = useCallback(() => {
    const p = parseFloat(principal)
    const r = parseFloat(rate)
    const t = parseFloat(years)
    if (!principal.trim() || isNaN(p) || p <= 0) {
      toast.error('Enter a valid principal amount.')
      return
    }
    if (!rate.trim() || isNaN(r) || r < 0) {
      toast.error('Enter a valid interest rate.')
      return
    }
    if (!years.trim() || isNaN(t) || t <= 0) {
      toast.error('Enter a valid tenure in years.')
      return
    }
    const n = settings.compounding === 'monthly' ? 12 : 4
    const amount = p * Math.pow(1 + r / 100 / n, n * t)
    if (!isFinite(amount) || amount <= 0) {
      toast.error('The numbers are too large to calculate.')
      return
    }
    setMaturity(amount)
    setInterest(amount - p)
  }, [principal, rate, years, settings.compounding])

  const resultText = maturity !== null
    ? `Maturity: ${formatINR(maturity)} | Interest: ${formatINR(interest ?? 0)}`
    : ''

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All calculations run in this tab. Nothing is sent to a server." />
      <div className="space-y-2">
        <Label htmlFor="principal">Principal (₹)</Label>
        <Input
          id="principal"
          type="number"
          min="0"
          value={principal}
          onChange={(e) => setPrincipal(e.target.value)}
          className="min-h-11"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="rate">Annual interest rate (%)</Label>
        <Input
          id="rate"
          type="number"
          min="0"
          step="0.1"
          value={rate}
          onChange={(e) => setRate(e.target.value)}
          className="min-h-11"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="years">Tenure (years)</Label>
        <Input
          id="years"
          type="number"
          min="0"
          step="0.5"
          value={years}
          onChange={(e) => setYears(e.target.value)}
          className="min-h-11"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="compounding">Compounding frequency</Label>
        <Select
          value={settings.compounding}
          onValueChange={(v: string) => set({ compounding: v as 'monthly' | 'quarterly' })}
        >
          <SelectTrigger id="compounding" className="min-h-11 w-full">
            <span>{settings.compounding === 'monthly' ? 'Monthly' : 'Quarterly'}</span>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="monthly">Monthly</SelectItem>
            <SelectItem value="quarterly">Quarterly</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <Button onClick={run} className="min-h-11 w-full sm:w-auto">
        Calculate
      </Button>
      {maturity !== null && (
        <div className="rounded-md border bg-background p-4 space-y-3">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-sm text-muted-foreground">Maturity amount</p>
              <p className="text-2xl font-semibold">{formatINR(maturity)}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Total interest</p>
              <p className="text-2xl font-semibold">{formatINR(interest ?? 0)}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <code className="flex-1 break-all rounded-md border bg-muted p-3 text-sm">{resultText}</code>
            <Button
              variant="outline"
              size="sm"
              className="min-h-11"
              onClick={() => copyWithFeedback(resultText)}
            >
              Copy
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
