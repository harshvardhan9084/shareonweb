'use client'

// Discount Calculator — computes final price after one or more stacked discounts,
// total savings, and the effective combined discount rate. All math happens in
// this browser tab; nothing leaves the device.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Plus, Trash2, Copy } from 'lucide-react'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { TwoStepClear } from '@/components/instant/two-step-clear'

const DEFAULTS = {}

interface DiscountRow {
  id: number
  percent: string
}

function parsePercent(value: string): number {
  const n = parseFloat(value)
  if (!Number.isFinite(n) || n <= 0) return 0
  return Math.min(n, 100)
}

function computeDiscounts(price: number, percents: number[]): { final: number; totalSave: number; effective: number } {
  let current = price
  let saved = 0
  for (const p of percents) {
    const amt = (current * p) / 100
    saved += amt
    current -= amt
  }
  const effective = price > 0 ? (saved / price) * 100 : 0
  return { final: current, totalSave: saved, effective }
}

export function DiscountCalcTool() {
  const [price, setPrice] = useState('')
  const [rows, setRows] = useState<DiscountRow[]>([{ id: 1, percent: '10' }])
  const [result, setResult] = useState<{ final: string; save: string; effective: string } | null>(null)
  const [settings, set] = useToolSettings('discount-calc', DEFAULTS)

  const addRow = useCallback(() => {
    setRows((prev) => {
      if (prev.length >= 5) {
        toast.error('Maximum 5 stacked discounts.')
        return prev
      }
      const nextId = prev.reduce((max, r) => Math.max(max, r.id), 0) + 1
      return [...prev, { id: nextId, percent: '' }]
    })
  }, [])

  const removeRow = useCallback((id: number) => {
    setRows((prev) => (prev.length > 1 ? prev.filter((r) => r.id !== id) : prev))
  }, [])

  const updateRow = useCallback((id: number, value: string) => {
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, percent: value } : r)))
  }, [])

  const clear = useCallback(() => {
    setPrice('')
    setRows([{ id: 1, percent: '10' }])
    setResult(null)
  }, [])

  const run = useCallback(() => {
    const base = parseFloat(price)
    if (!Number.isFinite(base) || base <= 0) {
      toast.error('Enter a valid original price.')
      return
    }
    const percents = rows.map((r) => parsePercent(r.percent))
    if (percents.length === 0 || percents.every((p) => p === 0)) {
      toast.error('Add at least one discount percentage.')
      return
    }
    const { final, totalSave, effective } = computeDiscounts(base, percents)
    setResult({
      final: final.toFixed(2),
      save: totalSave.toFixed(2),
      effective: effective.toFixed(1),
    })
  }, [price, rows])

  const copyResult = useCallback(() => {
    if (!result) return
    const text = `Final price: $${result.final}\nTotal savings: $${result.save}\nEffective discount: ${result.effective}%`
    copyWithFeedback(text)
  }, [result])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All calculations happen on this device. Nothing is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="price">Original price</Label>
        <Input
          id="price"
          type="number"
          min="0"
          step="0.01"
          placeholder="0.00"
          value={price}
          onChange={(e) => setPrice(e.target.value)}
          className="min-h-11"
        />
      </div>
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label>Discounts</Label>
          <Button variant="outline" size="sm" className="min-h-11" onClick={addRow}>
            <Plus className="h-4 w-4 mr-1" /> Add
          </Button>
        </div>
        {rows.map((row, i) => (
          <div key={row.id} className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground w-6">{i + 1}.</span>
            <Input
              type="number"
              min="0"
              max="100"
              placeholder="% off"
              value={row.percent}
              onChange={(e) => updateRow(row.id, e.target.value)}
              className="min-h-11 flex-1"
              aria-label={`Discount ${i + 1} percentage`}
            />
            <Button
              variant="ghost"
              size="icon"
              className="min-h-11 min-w-11"
              onClick={() => removeRow(row.id)}
              aria-label={`Remove discount ${i + 1}`}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        ))}
      </div>
      <Button onClick={run} className="min-h-11 w-full sm:w-auto">
        Calculate
      </Button>
      <TwoStepClear
        question="Clear all inputs?"
        onErase={clear}
      />
      {result && (
        <div className="rounded-lg border border-border bg-background p-4 space-y-2">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <p className="text-sm text-muted-foreground">Final price</p>
              <p className="text-2xl font-bold">${result.final}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Total savings</p>
              <p className="text-2xl font-bold text-green-600">${result.save}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Effective discount</p>
              <p className="text-2xl font-bold">{result.effective}%</p>
            </div>
          </div>
          <Button variant="outline" size="sm" className="min-h-11 w-full sm:w-auto" onClick={copyResult}>
            <Copy className="h-4 w-4 mr-1" /> Copy results
          </Button>
        </div>
      )}
    </div>
  )
}
