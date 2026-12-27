'use client'

// Rent Payment Splitter — splits a monthly rent among tenants evenly, by
// percentage, or by custom amounts, with a copyable summary line. All math
// happens in this tab; nothing is sent anywhere.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { TwoStepClear } from '@/components/instant/two-step-clear'

const DEFAULTS = { rent: '', tenants: 2, utilities: '' }

interface TenantSplit {
  id: number
  percent: string
  amount: string
}

export function RentPaymentSplittingTool() {
  const [settings, set] = useToolSettings('rent-payment-splitting', DEFAULTS)
  const [splits, setSplits] = useState<TenantSplit[]>([
    { id: 1, percent: '', amount: '' },
    { id: 2, percent: '', amount: '' },
  ])

  const tenantCount = Math.max(1, Math.min(100, settings.tenants || 2))

  const syncTenantCount = useCallback(
    (count: number) => {
      const clamped = Math.max(1, Math.min(100, count))
      set({ tenants: clamped })
      setSplits((prev) => {
        const next = [...prev]
        while (next.length < clamped) {
          next.push({ id: next.length + 1, percent: '', amount: '' })
        }
        return next.slice(0, clamped)
      })
    },
    [set]
  )

  const updateSplit = useCallback((id: number, field: 'percent' | 'amount', value: string) => {
    setSplits((prev) => prev.map((s) => (s.id === id ? { ...s, [field]: value } : s)))
  }, [])

  const totalRent = parseFloat(settings.rent)
  const totalUtilities = parseFloat(settings.utilities) || 0
  const baseTotal = totalRent + totalUtilities

  const result = useMemo(() => {
    if (!settings.rent || isNaN(totalRent) || totalRent < 0) return null

    const validSplits = splits.filter((s) => s.percent || s.amount)
    const customAmounts = validSplits.filter((s) => s.amount).map((s) => parseFloat(s.amount))
    const hasCustomAmounts = customAmounts.length > 0
    const customSum = customAmounts.reduce((a, b) => a + (isNaN(b) ? 0 : b), 0)

    const rows = splits.map((s) => {
      let amount = 0
      let percent = 0

      if (hasCustomAmounts) {
        if (s.amount) {
          amount = parseFloat(s.amount) || 0
          percent = baseTotal > 0 ? (amount / baseTotal) * 100 : 0
        } else {
          const remaining = baseTotal - customSum
          const remainingTenants = splits.length - customAmounts.length
          if (remainingTenants > 0 && remaining >= 0) {
            amount = remaining / remainingTenants
            percent = baseTotal > 0 ? (amount / baseTotal) * 100 : 0
          }
        }
      } else if (s.percent) {
        percent = parseFloat(s.percent) || 0
        amount = (percent / 100) * baseTotal
      } else {
        amount = baseTotal / splits.length
        percent = 100 / splits.length
      }

      return { id: s.id, amount, percent }
    })

    const totalShare = rows.reduce((acc, r) => acc + r.percent, 0)
    const totalAmount = rows.reduce((acc, r) => acc + r.amount, 0)

    return { rows, totalShare, totalAmount }
  }, [settings.rent, settings.utilities, splits, baseTotal, totalRent])

  const summaryLine = useMemo(() => {
    if (!result) return ''
    const parts = result.rows.map(
      (r, i) => `Tenant ${i + 1}: $${r.amount.toFixed(2)} (${r.percent.toFixed(1)}%)`
    )
    return `Rent split: ${parts.join(', ')} | Total: $${result.totalAmount.toFixed(2)}`
  }, [result])

  const handleCopy = useCallback(async () => {
    if (!summaryLine) {
      toast.error('Enter a valid rent amount first.')
      return
    }
    const ok = await copyWithFeedback(summaryLine)
    if (!ok) toast.error('Could not copy summary.')
  }, [summaryLine])

  const resetAll = useCallback(() => {
    set({ rent: '', tenants: 2, utilities: '' })
    setSplits([
      { id: 1, percent: '', amount: '' },
      { id: 2, percent: '', amount: '' },
    ])
    toast.success('Cleared everything.')
  }, [set])

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="All rent math happens in this tab — nothing is sent anywhere." />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="rent-total">Total monthly rent ($)</Label>
          <Input
            id="rent-total"
            type="number"
            min="0"
            step="0.01"
            placeholder="0.00"
            value={settings.rent}
            onChange={(e) => set({ rent: e.target.value })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="tenant-count">Number of tenants</Label>
          <Input
            id="tenant-count"
            type="number"
            min="1"
            max="100"
            step="1"
            value={tenantCount}
            onChange={(e) => syncTenantCount(parseInt(e.target.value) || 1)}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="utilities-total">Utilities (optional, $)</Label>
          <Input
            id="utilities-total"
            type="number"
            min="0"
            step="0.01"
            placeholder="0.00"
            value={settings.utilities}
            onChange={(e) => set({ utilities: e.target.value })}
            className="min-h-11"
          />
        </div>
      </div>

      {splits.map((s, idx) => (
        <div key={s.id} className="rounded-lg border border-border p-3">
          <div className="mb-2 text-sm font-medium">Tenant {idx + 1}</div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label htmlFor={`percent-${s.id}`}>Percent (%)</Label>
              <Input
                id={`percent-${s.id}`}
                type="number"
                min="0"
                max="100"
                step="0.1"
                placeholder="Auto"
                value={s.percent}
                onChange={(e) => updateSplit(s.id, 'percent', e.target.value)}
                className="min-h-11"
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor={`amount-${s.id}`}>Custom amount ($)</Label>
              <Input
                id={`amount-${s.id}`}
                type="number"
                min="0"
                step="0.01"
                placeholder="Auto"
                value={s.amount}
                onChange={(e) => updateSplit(s.id, 'amount', e.target.value)}
                className="min-h-11"
              />
            </div>
          </div>
        </div>
      ))}

      {result && (
        <div className="space-y-3">
          <div className="rounded-lg border border-border bg-background p-4">
            <div className="grid grid-cols-3 gap-2 text-sm font-medium">
              <div>Tenant</div>
              <div className="text-right">Amount</div>
              <div className="text-right">Share</div>
            </div>
            {result.rows.map((r, i) => (
              <div key={r.id} className="grid grid-cols-3 gap-2 border-t border-border py-2 text-sm">
                <div>Tenant {i + 1}</div>
                <div className="text-right">${r.amount.toFixed(2)}</div>
                <div className="text-right">{r.percent.toFixed(1)}%</div>
              </div>
            ))}
            <div className="grid grid-cols-3 gap-2 border-t border-border pt-2 text-sm font-semibold">
              <div>Total</div>
              <div className="text-right">${result.totalAmount.toFixed(2)}</div>
              <div className="text-right">{result.totalShare.toFixed(1)}%</div>
            </div>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <code className="flex-1 break-all rounded-md border border-border bg-background p-3 text-xs">
              {summaryLine}
            </code>
            <Button
              variant="outline"
              size="sm"
              className="min-h-11 sm:min-h-10"
              onClick={handleCopy}
            >
              Copy summary
            </Button>
          </div>
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        <TwoStepClear
          question="Clear all rent split data?"
          onErase={resetAll}
          confirmLabel="Yes, clear"
          keepLabel="Cancel"
        />
      </div>
    </div>
  )
}