'use client'

// Property Tax Proration — splits annual property taxes between buyer and seller
// at closing based on the closing date and fiscal year. All math happens in the
// browser; nothing leaves the device.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { payer: 'buyer', annual: '7200', fiscalStart: '2025-01-01', fiscalEnd: '2025-12-31', closing: '2025-06-15' }

type MonthRow = {
  label: string
  days: number
  buyerDays: number
  buyerAmount: number
  sellerAmount: number
}

export function PropertyTaxProrationCalcTool() {
  const [settings, set] = useToolSettings('property-tax-proration-calc', DEFAULTS)
  const [copied, setCopied] = useState(false)

  const parsed = useMemo(() => {
    const annual = parseFloat(settings.annual)
    const start = new Date(settings.fiscalStart + 'T00:00:00')
    const end = new Date(settings.fiscalEnd + 'T00:00:00')
    const closing = new Date(settings.closing + 'T00:00:00')
    if (isNaN(annual) || isNaN(start.getTime()) || isNaN(end.getTime()) || isNaN(closing.getTime())) return null
    if (annual <= 0 || end <= start) return null
    const totalDays = Math.round((end.getTime() - start.getTime()) / 86400000) + 1
    const daysUsed = Math.round((closing.getTime() - start.getTime()) / 86400000) + 1
    if (daysUsed < 1 || daysUsed > totalDays) return null
    return { annual, start, end, closing, totalDays, daysUsed }
  }, [settings.annual, settings.fiscalStart, settings.fiscalEnd, settings.closing])

  const result = useMemo(() => {
    if (!parsed) return null
    const daily = parsed.annual / parsed.totalDays
    const buyerShare = settings.payer === 'buyer' ? daily * parsed.daysUsed : daily * (parsed.totalDays - parsed.daysUsed + 1)
    const sellerShare = parsed.annual - buyerShare
    const months: MonthRow[] = []
    const cursor = new Date(parsed.start)
    while (cursor <= parsed.end) {
      const monthStart = new Date(cursor.getFullYear(), cursor.getMonth(), 1)
      const monthEnd = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0)
      const clampedStart = monthStart < parsed.start ? parsed.start : monthStart
      const clampedEnd = monthEnd > parsed.end ? parsed.end : monthEnd
      const days = Math.round((clampedEnd.getTime() - clampedStart.getTime()) / 86400000) + 1
      const monthLabel = cursor.toLocaleString('en-US', { month: 'short', year: 'numeric' })
      const buyerDays = settings.payer === 'buyer' ? Math.min(Math.max(parsed.closing.getDate(), 0), days) : days - Math.min(Math.max(parsed.closing.getDate(), 0), days)
      const buyerAmount = buyerDays * daily
      months.push({ label: monthLabel, days, buyerDays, buyerAmount, sellerAmount: days * daily - buyerAmount })
      cursor.setMonth(cursor.getMonth() + 1)
    }
    return { daily, buyerShare, sellerShare, months }
  }, [parsed, settings.payer])

  const lineItem = useCallback(() => {
    if (!result || !parsed) return ''
    const payer = settings.payer === 'buyer' ? 'Buyer' : 'Seller'
    const other = settings.payer === 'buyer' ? 'Seller' : 'Buyer'
    const payerAmount = settings.payer === 'buyer' ? result.buyerShare : result.sellerShare
    const otherAmount = settings.payer === 'buyer' ? result.sellerShare : result.buyerShare
    return `Property Tax Proration — ${payer} pays $${payerAmount.toFixed(2)}, ${other} pays $${otherAmount.toFixed(2)} (${parsed.totalDays} days, $${result.daily.toFixed(2)}/day, closing ${parsed.closing.toLocaleDateString()})`
  }, [result, parsed, settings.payer])

  const handleCopy = useCallback(async () => {
    if (!lineItem()) return
    const ok = await copyWithFeedback(lineItem())
    setCopied(ok)
  }, [lineItem])

  const handleClear = useCallback(() => {
    set({ annual: DEFAULTS.annual, fiscalStart: DEFAULTS.fiscalStart, fiscalEnd: DEFAULTS.fiscalEnd, closing: DEFAULTS.closing, payer: DEFAULTS.payer })
    setCopied(false)
    toast.info('Reset to defaults.')
  }, [set])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All proration math runs on this device — nothing is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="annual">Annual tax amount ($)</Label>
        <Input id="annual" type="number" min="0" step="0.01" value={settings.annual} onChange={(e) => set({ annual: e.target.value })} className="min-h-11" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="fiscalStart">Fiscal year start</Label>
          <Input id="fiscalStart" type="date" value={settings.fiscalStart} onChange={(e) => set({ fiscalStart: e.target.value })} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="fiscalEnd">Fiscal year end</Label>
          <Input id="fiscalEnd" type="date" value={settings.fiscalEnd} onChange={(e) => set({ fiscalEnd: e.target.value })} className="min-h-11" />
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="closing">Closing date</Label>
          <Input id="closing" type="date" value={settings.closing} onChange={(e) => set({ closing: e.target.value })} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="payer">Who pays on closing day?</Label>
          <Select value={settings.payer} onValueChange={(v) => set({ payer: v })}>
            <SelectTrigger id="payer" className="min-h-11 w-full"><SelectValue placeholder="Select payer" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="buyer">Buyer</SelectItem>
              <SelectItem value="seller">Seller</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={handleCopy} disabled={!result} className="min-h-11 flex-1">{copied ? 'Copied!' : 'Copy line item'}</Button>
        <TwoStepClear
          question="Reset all fields to defaults?"
          trigger="Reset"
          confirmLabel="Reset"
          keepLabel="Cancel"
          onErase={handleClear}
        />
      </div>
      {!result && (
        <div className="rounded-md border border-dashed p-4 text-center text-sm text-muted-foreground">
          Enter a positive annual amount with valid fiscal and closing dates to see the proration.
        </div>
      )}
      {result && (
        <div className="space-y-4">
          <div className="grid gap-4 rounded-md border p-4 sm:grid-cols-3">
            <div>
              <p className="text-xs text-muted-foreground">Daily rate</p>
              <p className="text-lg font-semibold">${result.daily.toFixed(2)}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Buyer owes</p>
              <p className="text-lg font-semibold">${result.buyerShare.toFixed(2)}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Seller owes</p>
              <p className="text-lg font-semibold">${result.sellerShare.toFixed(2)}</p>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="py-2 pr-4 text-left font-medium">Month</th>
                  <th className="py-2 pr-4 text-right font-medium">Days</th>
                  <th className="py-2 pr-4 text-right font-medium">Buyer days</th>
                  <th className="py-2 pr-4 text-right font-medium">Buyer amount</th>
                  <th className="py-2 text-right font-medium">Seller amount</th>
                </tr>
              </thead>
              <tbody>
                {result.months.map((m) => (
                  <tr key={m.label} className="border-b last:border-0">
                    <td className="py-2 pr-4">{m.label}</td>
                    <td className="py-2 pr-4 text-right">{m.days}</td>
                    <td className="py-2 pr-4 text-right">{m.buyerDays}</td>
                    <td className="py-2 pr-4 text-right">${m.buyerAmount.toFixed(2)}</td>
                    <td className="py-2 text-right">${m.sellerAmount.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}