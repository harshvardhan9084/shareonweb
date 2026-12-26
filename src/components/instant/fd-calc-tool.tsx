'use client'

// FD Calculator — computes fixed deposit maturity with monthly or quarterly
// compounding entirely in the browser using the standard compound interest
// formula. No server calls, no data leaves this tab.

import { useCallback, useState } from 'react'
import { Banknote, Copy, Check } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function FdCalcTool() {
  const [settings, setSettings] = useToolSettings('fd-calc', {
    principal: '100000',
    rate: '6.5',
    years: '5',
    frequency: 'quarterly',
  })

  const [principal, setPrincipal] = useState(settings.principal)
  const [rate, setRate] = useState(settings.rate)
  const [years, setYears] = useState(settings.years)
  const [frequency, setFrequency] = useState(settings.frequency)
  const [result, setResult] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)

  const calculate = useCallback(() => {
    const p = Number(principal)
    const r = Number(rate)
    const y = Number(years)
    if (!principal.trim() || !rate.trim() || !years.trim()) {
      toast.error('Please fill in all fields.')
      return
    }
    if (!Number.isFinite(p) || !Number.isFinite(r) || !Number.isFinite(y) || p <= 0 || r <= 0 || y <= 0) {
      toast.error('Enter valid positive numbers.')
      return
    }
    const n = frequency === 'monthly' ? 12 : 4
    const amount = p * Math.pow(1 + r / 100 / n, n * y)
    if (!Number.isFinite(amount)) {
      toast.error('Result is too large to compute.')
      return
    }
    const interest = amount - p
    setResult(`Maturity: ₹${amount.toFixed(2)} | Interest: ₹${interest.toFixed(2)}`)
    setSettings({ principal, rate, years, frequency })
  }, [principal, rate, years, frequency, settings])

  const handleCopy = useCallback(() => {
    if (!result) return
    copyWithFeedback(result)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }, [result])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="principal">Principal (₹)</Label>
        <Input
          id="principal"
          type="number"
          min="0"
          step="any"
          value={principal}
          onChange={(e) => setPrincipal(e.target.value)}
          className="min-h-11"
          placeholder="e.g. 100000"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="rate">Annual Interest Rate (%)</Label>
        <Input
          id="rate"
          type="number"
          min="0"
          step="any"
          value={rate}
          onChange={(e) => setRate(e.target.value)}
          className="min-h-11"
          placeholder="e.g. 6.5"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="years">Tenure (years)</Label>
        <Input
          id="years"
          type="number"
          min="0"
          step="any"
          value={years}
          onChange={(e) => setYears(e.target.value)}
          className="min-h-11"
          placeholder="e.g. 5"
        />
      </div>
      <div className="space-y-2">
        <Label>Compounding Frequency</Label>
        <RadioGroup
          value={frequency}
          onValueChange={(v) => setFrequency(v)}
          className="flex gap-4"
        >
          <div className="flex items-center gap-2">
            <RadioGroupItem value="monthly" id="monthly" className="min-h-11 min-w-11" />
            <Label htmlFor="monthly" className="cursor-pointer">Monthly</Label>
          </div>
          <div className="flex items-center gap-2">
            <RadioGroupItem value="quarterly" id="quarterly" className="min-h-11 min-w-11" />
            <Label htmlFor="quarterly" className="cursor-pointer">Quarterly</Label>
          </div>
        </RadioGroup>
      </div>
      <Button onClick={calculate} className="min-h-11 w-full sm:w-auto">
        <Banknote className="mr-2 h-4 w-4" />
        Calculate
      </Button>
      {result && (
        <div className="flex items-center gap-2">
          <code className="flex-1 break-all rounded-md border bg-background p-3 text-sm">{result}</code>
          <Button
            variant="outline"
            size="sm"
            className="min-h-11"
            onClick={handleCopy}
          >
            {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
          </Button>
        </div>
      )}
    </div>
  )
}
