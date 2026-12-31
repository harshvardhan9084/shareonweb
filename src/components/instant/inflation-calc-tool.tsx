'use client'

// Inflation Calculator — computes the real value of money across years
// using a configurable annual inflation rate. All math runs in this tab.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { rate: '3', startYear: '2010', endYear: '2025' }

const CURRENT_YEAR = new Date().getFullYear()
const YEARS = Array.from({ length: 101 }, (_, i) => CURRENT_YEAR - 100 + i)

export function InflationCalcTool() {
  const [amount, setAmount] = useState('1000')
  const [settings, set] = useToolSettings('inflation-calc', DEFAULTS)

  const rate = parseFloat(settings.rate)
  const startYear = parseInt(settings.startYear, 10)
  const endYear = parseInt(settings.endYear, 10)
  const principal = parseFloat(amount)

  const result = useMemo(() => {
    if (!amount.trim() || isNaN(principal) || principal <= 0) return null
    if (isNaN(rate) || rate < 0) return null
    if (isNaN(startYear) || isNaN(endYear)) return null

    const years = endYear - startYear
    if (years === 0) return null

    const factor = Math.pow(1 + rate / 100, Math.abs(years))
    const futureValue = years > 0 ? principal * factor : principal / factor
    const pastValue = years > 0 ? principal / factor : principal * factor
    const pctChange = (Math.abs(futureValue - principal) / principal) * 100

    return { futureValue, pastValue, years: Math.abs(years), pctChange }
  }, [amount, rate, startYear, endYear, principal])

  const formatMoney = useCallback((n: number) => {
    return n.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 2 })
  }, [])

  const handleCopy = useCallback(() => {
    if (!result) return
    const text = `$${formatMoney(result.futureValue)} in ${endYear} is worth ${formatMoney(result.pastValue)} in ${startYear} (at ${rate}% inflation)`
    copyWithFeedback(text)
  }, [result, endYear, startYear, rate, formatMoney])

  const clearAll = useCallback(() => {
    setAmount('')
    set({ rate: '3', startYear: '2010', endYear: '2025' })
    toast.info('Cleared all fields.')
  }, [set])

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="All calculations happen in this tab. Your numbers never leave your device." />

      <div className="space-y-2">
        <Label htmlFor="amount">Amount</Label>
        <Input
          id="amount"
          type="number"
          inputMode="decimal"
          min="0"
          step="0.01"
          placeholder="e.g. 1000"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          className="min-h-11"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="rate">Inflation rate (%)</Label>
          <Input
            id="rate"
            type="number"
            inputMode="decimal"
            min="0"
            max="100"
            step="0.1"
            value={settings.rate}
            onChange={(e) => set({ rate: e.target.value })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="start-year">From year</Label>
          <Select value={settings.startYear} onValueChange={(v) => set({ startYear: v })}>
            <SelectTrigger id="start-year" className="min-h-11 w-full"><span>{settings.startYear}</span></SelectTrigger>
            <SelectContent>
              {YEARS.map((y) => (
                <SelectItem key={y} value={String(y)}>{y}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="end-year">To year</Label>
          <Select value={settings.endYear} onValueChange={(v) => set({ endYear: v })}>
            <SelectTrigger id="end-year" className="min-h-11 w-full"><span>{settings.endYear}</span></SelectTrigger>
            <SelectContent>
              {YEARS.map((y) => (
                <SelectItem key={y} value={String(y)}>{y}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {result && (
        <div className="space-y-3 rounded-lg border bg-background p-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">{formatMoney(principal)} in {startYear}</p>
              <p className="text-lg font-semibold">is worth {formatMoney(result.futureValue)} in {endYear}</p>
            </div>
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">{formatMoney(principal)} in {endYear}</p>
              <p className="text-lg font-semibold">equals {formatMoney(result.pastValue)} in {startYear}</p>
            </div>
          </div>
          <p className="text-sm text-muted-foreground">
            Total change over {result.years} year{result.years === 1 ? '' : 's'}: {result.pctChange.toFixed(1)}%
          </p>
        </div>
      )}

      <div className="flex flex-col gap-3 sm:flex-row">
        <Button className="min-h-11 flex-1" onClick={() => {
          if (!result) {
            toast.error('Enter a valid amount and check your years.')
            return
          }
          handleCopy()
        }}>
          Copy result
        </Button>
        <TwoStepClear
          question="Clear all fields?"
          onErase={clearAll}
          confirmLabel="Clear"
          keepLabel="Keep"
          className="min-h-11"
        />
      </div>
    </div>
  )
}
