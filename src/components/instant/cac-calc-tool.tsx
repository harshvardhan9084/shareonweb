'use client'

// CAC Calculator — customer acquisition cost from spend and signups.
// Runs entirely in this tab; no server, no upload.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { currency: '$' }

const CURRENCIES = ['$', '€', '£', '¥', '₹']

export function CacCalcTool() {
  const [spend, setSpend] = useState('')
  const [signups, setSignups] = useState('')
  const [result, setResult] = useState<number | null>(null)
  const [settings, set] = useToolSettings('cac-calc', DEFAULTS)

  const calculate = useCallback(() => {
    const s = parseFloat(spend)
    const n = parseInt(signups, 10)
    if (!spend.trim() || !signups.trim()) {
      toast.error('Enter both spend and signups.')
      setResult(null)
      return
    }
    if (isNaN(s) || s < 0) {
      toast.error('Spend must be a positive number.')
      setResult(null)
      return
    }
    if (isNaN(n) || n < 0) {
      toast.error('Signups must be a positive whole number.')
      setResult(null)
      return
    }
    if (n === 0) {
      toast.error('Signups cannot be zero.')
      setResult(null)
      return
    }
    if (s === 0) {
      setResult(0)
      return
    }
    setResult(s / n)
  }, [spend, signups])

  const handleSpendChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setSpend(e.target.value)
    setResult(null)
  }, [])

  const handleSignupsChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setSignups(e.target.value)
    setResult(null)
  }, [])

  const handleClear = useCallback(() => {
    setSpend('')
    setSignups('')
    setResult(null)
  }, [])

  const handleCopy = useCallback(() => {
    if (result === null) return
    const text = `${settings.currency}${result.toFixed(2)}`
    copyWithFeedback(text)
  }, [result, settings.currency])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="cac-spend">Marketing & Sales Spend</Label>
        <div className="flex gap-2 flex-col sm:flex-row">
          <select
            id="cac-currency"
            className="h-11 w-full sm:w-16 rounded-md border border-border bg-background px-2 text-sm"
            value={settings.currency}
            onChange={(e) => set({ currency: e.target.value })}
            aria-label="Currency"
          >
            {CURRENCIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <Input
            id="cac-spend"
            type="number"
            min="0"
            step="any"
            placeholder="0.00"
            className="min-h-11 flex-1"
            value={spend}
            onChange={handleSpendChange}
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="cac-signups">New Customers</Label>
        <Input
          id="cac-signups"
          type="number"
          min="0"
          step="1"
          placeholder="0"
          className="min-h-11"
          value={signups}
          onChange={handleSignupsChange}
        />
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <Button onClick={calculate} className="min-h-11 w-full sm:w-auto">
          Calculate CAC
        </Button>
        <TwoStepClear
          question="Clear all values?"
          onErase={handleClear}
          confirmLabel="Clear"
          keepLabel="Keep"
        />
      </div>

      {result !== null && (
        <div className="rounded-md border border-border bg-background p-4">
          <p className="text-sm text-muted-foreground">Customer Acquisition Cost</p>
          <div className="flex items-center gap-2 flex-col sm:flex-row">
            <p className="flex-1 text-2xl font-semibold">
              {settings.currency}{result.toFixed(2)}
            </p>
            <Button
              variant="outline"
              size="sm"
              className="min-h-11 w-full sm:w-auto"
              onClick={handleCopy}
            >
              Copy
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}