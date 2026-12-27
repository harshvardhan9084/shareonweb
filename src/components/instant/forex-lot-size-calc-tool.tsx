'use client'

// Forex Lot Size Calc — computes a recommended lot size from balance, risk %,
// stop-loss pips, and pair. Pip value is derived from the pair's quote
// convention; unsupported pairs fall back to a 100,000 unit assumption.
// Everything runs in this tab — no input ever leaves the device.

import { useCallback, useMemo } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  currency: 'USD',
  balance: '10000',
  risk: '1',
  stopLoss: '50',
  pair: 'EUR/USD',
}

const PAIR_PIP: Record<string, number> = {
  'EUR/USD': 0.0001,
  'GBP/USD': 0.0001,
  'USD/JPY': 0.01,
  'USD/CHF': 0.0001,
  'AUD/USD': 0.0001,
  'USD/CAD': 0.0001,
  'NZD/USD': 0.0001,
  'EUR/GBP': 0.0001,
  'EUR/JPY': 0.01,
  'GBP/JPY': 0.01,
}

const PAIRS = Object.keys(PAIR_PIP)

const LOT_UNITS = [
  { label: 'Standard', units: 100000 },
  { label: 'Mini', units: 10000 },
  { label: 'Micro', units: 1000 },
]

function parseNum(s: string): number | null {
  const n = Number(s)
  return Number.isFinite(n) && n > 0 ? n : null
}

export function ForexLotSizeCalcTool() {
  const [settings, set] = useToolSettings('forex-lot-size-calc', DEFAULTS)

  const balance = parseNum(settings.balance)
  const riskPct = parseNum(settings.risk)
  const stopPips = parseNum(settings.stopLoss)

  const pipSize = PAIR_PIP[settings.pair] ?? 0.0001

  const result = useMemo(() => {
    if (!balance || !riskPct || !stopPips) return null
    const riskAmount = balance * (riskPct / 100)
    const pipValuePerLot = 100000 * pipSize
    const lotSize = riskAmount / (stopPips * pipValuePerLot)
    return { riskAmount, pipValuePerLot, lotSize }
  }, [balance, riskPct, stopPips, pipSize])

  const run = useCallback(() => {
    if (!settings.balance.trim() || !settings.risk.trim() || !settings.stopLoss.trim()) {
      toast.error('Fill in balance, risk, and stop-loss first.')
      return
    }
    if (!balance) { toast.error('Balance must be a positive number.'); return }
    if (!riskPct) { toast.error('Risk must be a positive percentage.'); return }
    if (!stopPips) {
      toast.error('Stop-loss must be greater than 0 pips.')
      return
    }
    if (!result) { toast.error('Could not compute lot size.'); return }
    toast.success(`Recommended lot size: ${result.lotSize.toFixed(2)} lots`)
  }, [balance, riskPct, stopPips, result, settings])

  const copyResult = useCallback(() => {
    if (!result) { toast.error('Nothing to copy yet.'); return }
    const lines = [
      `Pair: ${settings.pair}`,
      `Balance: ${settings.currency} ${settings.balance}`,
      `Risk: ${settings.risk}%`,
      `Stop-loss: ${settings.stopLoss} pips`,
      `Pip value: ${settings.currency} ${result.pipValuePerLot.toFixed(4)} per standard lot`,
      `Risk amount: ${settings.currency} ${result.riskAmount.toFixed(2)}`,
      `Recommended lot size: ${result.lotSize.toFixed(2)} lots`,
    ]
    copyWithFeedback(lines.join('\n'))
  }, [result, settings])

  const clearAll = useCallback(() => {
    set(DEFAULTS)
  }, [set])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All calculations happen in this tab. Your numbers never leave your device." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="acct-currency">Account currency</Label>
          <Select value={settings.currency} onValueChange={(v) => set({ currency: v })}>
            <SelectTrigger id="acct-currency" className="min-h-11"><SelectValue /></SelectTrigger>
            <SelectContent>
              {['USD', 'EUR', 'GBP', 'JPY', 'CHF', 'CAD', 'AUD', 'NZD'].map((c) => (
                <SelectItem key={c} value={c}>{c}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="balance">Account balance</Label>
          <Input
            id="balance"
            type="number"
            min="0"
            step="any"
            value={settings.balance}
            onChange={(e) => set({ balance: e.target.value })}
            className="min-h-11"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="risk">Risk per trade (%)</Label>
          <Input
            id="risk"
            type="number"
            min="0"
            max="100"
            step="0.1"
            value={settings.risk}
            onChange={(e) => set({ risk: e.target.value })}
            className="min-h-11"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="stop-loss">Stop-loss (pips)</Label>
          <Input
            id="stop-loss"
            type="number"
            min="0"
            step="any"
            value={settings.stopLoss}
            onChange={(e) => set({ stopLoss: e.target.value })}
            className="min-h-11"
          />
        </div>

        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="pair">Currency pair</Label>
          <Select value={settings.pair} onValueChange={(v) => set({ pair: v })}>
            <SelectTrigger id="pair" className="min-h-11"><SelectValue /></SelectTrigger>
            <SelectContent>
              {PAIRS.map((p) => (
                <SelectItem key={p} value={p}>{p}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        <Button onClick={run} className="min-h-11 flex-1 sm:flex-none">Calculate lot size</Button>
        <Button variant="outline" onClick={copyResult} className="min-h-11 flex-1 sm:flex-none">Copy results</Button>
        <TwoStepClear
          question="Clear all inputs?"
          onErase={clearAll}
        />
      </div>

      {result && (
        <div className="rounded-lg border bg-background p-4 space-y-3">
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <p className="text-xs text-muted-foreground">Recommended lot size</p>
              <p className="text-2xl font-bold">{result.lotSize.toFixed(2)} lots</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Pip value (per standard lot)</p>
              <p className="text-lg font-semibold">{settings.currency} {result.pipValuePerLot.toFixed(4)}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Risk amount</p>
              <p className="text-lg font-semibold">{settings.currency} {result.riskAmount.toFixed(2)}</p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-2 pr-4 font-medium">Lot type</th>
                  <th className="text-left py-2 pr-4 font-medium">Units</th>
                  <th className="text-left py-2 font-medium">Risk amount</th>
                </tr>
              </thead>
              <tbody>
                {LOT_UNITS.map((lot) => {
                  const riskForLot = result.pipValuePerLot * (lot.units / 100000) * stopPips!
                  return (
                    <tr key={lot.label} className="border-b last:border-0">
                      <td className="py-2 pr-4">{lot.label}</td>
                      <td className="py-2 pr-4">{lot.units.toLocaleString()}</td>
                      <td className="py-2">{settings.currency} {riskForLot.toFixed(2)}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}