'use client'

// Dynamic Pricing UI — real-time single-field scenario calculator for subscription
// and SaaS pricing. All math runs on-device; no data leaves this tab.

import { useCallback, useMemo } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { TwoStepClear } from '@/components/instant/two-step-clear'

const DEFAULTS = {
  price: '49',
  cost: '10',
  conversion: '5',
  volume: '1000'
}

const parseNum = (value: string): number => {
  const n = parseFloat(value)
  return Number.isFinite(n) && n >= 0 ? n : 0
}

export function DynamicPricingUiTool() {
  const [settings, set] = useToolSettings('dynamic-pricing-ui', DEFAULTS)

  const price = parseNum(settings.price)
  const cost = parseNum(settings.cost)
  const conversion = parseNum(settings.conversion)
  const volume = parseNum(settings.volume)

  const rows = useMemo(() => {
    const start = Math.max(0, Math.floor(price) - 5)
    const end = Math.floor(price) + 5
    const out: { price: number; revenueDelta: number; grossProfit: number; contribution: number }[] = []
    for (let p = start; p <= end; p++) {
      const revenue = p * volume
      const baseRevenue = price * volume
      const revenueDelta = revenue - baseRevenue
      const grossProfit = (p - cost) * volume
      const contribution = grossProfit * (conversion / 100)
      out.push({ price: p, revenueDelta, grossProfit, contribution })
    }
    return out
  }, [price, cost, conversion, volume])

  const summary = useMemo(() => {
    if (rows.length === 0) return 'No data available.'
    const best = rows.reduce((a, b) => (b.contribution > a.contribution ? b : a), rows[0])
    return `Best price point in range: $${best.price} → $${best.contribution.toLocaleString()} total contribution ($${best.grossProfit.toLocaleString()} gross profit).`
  }, [rows])

  const handleCopy = useCallback(() => {
    copyWithFeedback(summary)
  }, [summary])

  const handleErase = useCallback(() => {
    set({ price: '', cost: '', conversion: '', volume: '' })
    toast.info('Fields cleared. Defaults will apply on next input.')
  }, [set])

  const handleChange = useCallback((field: keyof typeof DEFAULTS, value: string) => {
    if (value !== '' && !/^\d*\.?\d*$/.test(value)) {
      toast.error('Please enter a valid positive number.')
      return
    }
    set({ [field]: value } as Partial<typeof DEFAULTS>)
  }, [set])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All pricing math runs locally in this tab. Nothing leaves your device." />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {([
          ['price', 'Current price ($)', settings.price],
          ['cost', 'Base cost ($)', settings.cost],
          ['conversion', 'Conversion rate (%)', settings.conversion],
          ['volume', 'Monthly volume', settings.volume]
        ] as const).map(([field, label, value]) => (
          <div key={field} className="space-y-1">
            <Label htmlFor={field} className="text-sm">{label}</Label>
            <Input
              id={field}
              inputMode="decimal"
              placeholder="0"
              value={value}
              onChange={(e) => handleChange(field, e.target.value)}
              className="min-h-11"
            />
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button className="min-h-11" onClick={handleCopy}>
          Copy Summary
        </Button>
        <TwoStepClear
          question="Clear all pricing fields?"
          onErase={handleErase}
          confirmLabel="Yes, clear"
          keepLabel="Cancel"
        />
      </div>

      <div className="rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Price ($)</TableHead>
              <TableHead>Revenue Delta</TableHead>
              <TableHead>Gross Profit</TableHead>
              <TableHead>Customer Contribution</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => (
              <TableRow key={row.price} className={row.price === Math.floor(price) ? 'bg-muted/50' : ''}>
                <TableCell className="font-medium">${row.price}</TableCell>
                <TableCell className={row.revenueDelta >= 0 ? 'text-green-600' : 'text-red-600'}>
                  {row.revenueDelta >= 0 ? '+' : ''}{row.revenueDelta.toLocaleString()}
                </TableCell>
                <TableCell className={row.grossProfit >= 0 ? 'text-green-600' : 'text-red-600'}>
                  {row.grossProfit.toLocaleString()}
                </TableCell>
                <TableCell className={row.contribution >= 0 ? 'text-green-600' : 'text-red-600'}>
                  {row.contribution.toLocaleString()}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <p className="text-sm text-muted-foreground">{summary}</p>
    </div>
  )
}
