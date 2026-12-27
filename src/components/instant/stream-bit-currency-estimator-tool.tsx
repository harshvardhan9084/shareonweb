'use client'

// Bit Currency Estimator — converts Twitch Bits to USD, shows the platform fee,
// and the net payout. All math runs in this tab; nothing leaves the device.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  rateType: 'twitch',
  customRate: '100',
}

const TWITCH_RATE = 100 // bits per USD
const TWITCH_FEE = 0.2 // 20%

export function StreamBitCurrencyEstimatorTool() {
  const [bits, setBits] = useState('')
  const [result, setResult] = useState<{ usd: string; fee: string; net: string; rate: number } | null>(null)
  const [settings, set] = useToolSettings('stream-bit-currency-estimator', DEFAULTS)

  const rate = settings.rateType === 'twitch' ? TWITCH_RATE : Number(settings.customRate)

  const calculate = useCallback(() => {
    const bitsNum = Number(bits)
    if (!bits.trim()) {
      toast.error('Enter the number of Bits first.')
      return
    }
    if (Number.isNaN(bitsNum)) {
      toast.error('Please enter a valid number.')
      return
    }
    if (bitsNum <= 0) {
      toast.error('Bits must be greater than zero.')
      return
    }
    const decimalMatch = bits.trim().match(/\.\d{3,}/)
    if (decimalMatch) {
      toast.error('Use at most 2 decimal places.')
      return
    }
    if (!Number.isFinite(rate) || rate <= 0) {
      toast.error('Set a valid custom rate.')
      return
    }
    const usd = bitsNum / rate
    const fee = usd * TWITCH_FEE
    const net = usd - fee
    setResult({ usd: usd.toFixed(2), fee: fee.toFixed(2), net: net.toFixed(2), rate })
  }, [bits, rate])

  const clearAll = useCallback(() => {
    setBits('')
    setResult(null)
  }, [])

  const onBitsChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setBits(e.target.value)
    setResult(null)
  }, [])

  const copyResult = useCallback(() => {
    if (!result) return
    const text = `Bits: ${bits}\nRate: ${result.rate} bits/USD\nUSD: $${result.usd}\nPlatform fee (20%): $${result.fee}\nNet payout: $${result.net}`
    copyWithFeedback(text)
  }, [result, bits])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All conversions happen in this tab. Your numbers never leave your device." />

      <div className="space-y-2">
        <Label htmlFor="bits-input">Number of Bits</Label>
        <Input
          id="bits-input"
          type="number"
          min="0.01"
          step="0.01"
          placeholder="e.g. 1500"
          value={bits}
          onChange={onBitsChange}
          className="min-h-11"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="rate-select">Platform Rate</Label>
        <Select value={settings.rateType} onValueChange={(v) => set({ rateType: v })}>
          <SelectTrigger id="rate-select" className="w-full min-h-11">
            <SelectValue placeholder="Select rate" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="twitch">Twitch standard — 100 bits = $1</SelectItem>
            <SelectItem value="custom">Custom rate</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {settings.rateType === 'custom' && (
        <div className="space-y-2">
          <Label htmlFor="custom-rate-input">Custom rate (bits per $1)</Label>
          <Input
            id="custom-rate-input"
            type="number"
            min="1"
            step="1"
            placeholder="e.g. 120"
            value={settings.customRate}
            onChange={(e) => set({ customRate: e.target.value })}
            className="min-h-11"
          />
        </div>
      )}

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <Button onClick={calculate} className="min-h-11 flex-1">Calculate</Button>
        <TwoStepClear
          question="Clear all inputs and results?"
          onErase={clearAll}
          confirmLabel="Clear"
          keepLabel="Keep"
        />
      </div>

      {result && (
        <div className="space-y-2 rounded-md border border-border bg-card p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm text-muted-foreground">Equivalent USD</span>
            <span className="text-lg font-semibold">${result.usd}</span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm text-muted-foreground">Platform fee (20%)</span>
            <span className="text-sm">-${result.fee}</span>
          </div>
          <div className="flex items-center justify-between gap-2 border-t border-border pt-2">
            <span className="text-sm text-muted-foreground">Net payout</span>
            <span className="text-lg font-semibold text-green-600">${result.net}</span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-muted-foreground">Rate used</span>
            <span className="text-xs text-muted-foreground">{result.rate} bits / $1</span>
          </div>
          <Button variant="outline" size="sm" className="min-h-11 w-full" onClick={copyResult}>
            Copy result
          </Button>
        </div>
      )}
    </div>
  )
}