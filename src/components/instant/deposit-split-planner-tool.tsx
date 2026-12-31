'use client'

// Deposit Split Planner — split a security deposit among roommates by
// fixed amounts, percentages, or move-in dates (with partial months).
// All math happens in this tab; no data ever leaves the device.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { copyWithFeedback, downloadBlob, PrivacyStrip, safeFilename } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { daysInMonth: '30', deposit: '1200' }

interface Roommate {
  id: number
  name: string
  type: 'amount' | 'percent' | 'date'
  value: string
  moveInDay: string
}

let nextId = 1

function computeShares(roommates: Roommate[], deposit: number, daysInMonth: number) {
  const weights = roommates.map((r) => {
    if (r.type === 'amount') return { r, raw: parseFloat(r.value) || 0 }
    if (r.type === 'percent') return { r, raw: parseFloat(r.value) || 0 }
    const day = Math.min(Math.max(parseInt(r.moveInDay, 10) || 1, 1), daysInMonth)
    return { r, raw: daysInMonth - day + 1 }
  })

  const percentTotal = weights.reduce((s, w) => s + (w.r.type === 'percent' ? w.raw : 0), 0)
  const amountTotal = weights.reduce((s, w) => s + (w.r.type === 'amount' ? w.raw : 0), 0)

  const remaining = Math.max(deposit - amountTotal, 0)
  const propTotal = weights.reduce((s, w) => s + (w.r.type !== 'amount' ? w.raw : 0), 0)

  return weights.map((w) => {
    if (w.r.type === 'amount') return { ...w, share: w.raw }
    const share = propTotal > 0 ? (w.raw / propTotal) * remaining : 0
    return { ...w, share }
  })
}

export function DepositSplitPlannerTool() {
  const [settings, set] = useToolSettings('deposit-split-planner', DEFAULTS)
  const [roommates, setRoommates] = useState<Roommate[]>([
    { id: nextId++, name: '', type: 'percent', value: '50', moveInDay: '1' },
    { id: nextId++, name: '', type: 'percent', value: '50', moveInDay: '1' },
  ])

  const deposit = parseFloat(settings.deposit) || 0
  const daysInMonth = Math.max(1, parseInt(String(settings.daysInMonth), 10) || 30)

  const shares = useMemo(() => computeShares(roommates, deposit, daysInMonth), [roommates, deposit, daysInMonth])
  const totalAllocated = shares.reduce((s, x) => s + x.share, 0)
  const diff = deposit - totalAllocated
  const hasNames = roommates.some((r) => r.name.trim())

  const updateRoommate = useCallback((id: number, patch: Partial<Roommate>) => {
    setRoommates((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)))
  }, [])

  const addRoommate = useCallback(() => {
    setRoommates((prev) => [...prev, { id: nextId++, name: '', type: 'amount', value: '', moveInDay: '1' }])
  }, [])

  const removeRoommate = useCallback((id: number) => {
    setRoommates((prev) => prev.filter((r) => r.id !== id))
  }, [])

  const adjustProportionally = useCallback(() => {
    if (!deposit || totalAllocated <= 0) return
    const factor = deposit / totalAllocated
    const currentShares = computeShares(roommates, deposit, daysInMonth)
    setRoommates((prev) =>
      prev.map((r) => {
        const w = currentShares.find((x) => x.r.id === r.id)
        const newValue = w ? (w.share * factor).toFixed(2) : r.value
        return r.type === 'amount' ? { ...r, value: newValue } : r
      })
    )
    toast.success('Shares adjusted proportionally to match the total.')
  }, [deposit, totalAllocated, roommates, daysInMonth])

  const agreementText = useMemo(() => {
    if (!hasNames || !deposit) return ''
    const date = new Date().toLocaleDateString()
    const lines = [
      'SECURITY DEPOSIT SPLIT AGREEMENT',
      `Date: ${date}`,
      `Total deposit: $${deposit.toFixed(2)}`,
      '',
      ...shares.map((s) => {
        const name = s.r.name.trim() || 'Roommate'
        return `- ${name}: $${s.share.toFixed(2)}`
      }),
      '',
      `Total allocated: $${totalAllocated.toFixed(2)}`,
      ...(Math.abs(diff) > 0.01 ? [`Note: Difference of $${diff.toFixed(2)} — adjust proportionally if needed.`] : []),
      '',
      'Signatures:',
      ...shares.map((s) => `${s.r.name.trim() || 'Roommate'}: ____________________`),
    ]
    return lines.join('\n')
  }, [hasNames, deposit, shares, totalAllocated, diff])

  const downloadCsv = useCallback(() => {
    if (!hasNames) {
      toast.error('Add at least one roommate name first.')
      return
    }
    if (!deposit) {
      toast.error('Enter a total deposit amount first.')
      return
    }
    const header = 'Name,Share Type,Input,Calculated Amount\n'
    const rows = shares
      .map((s) => {
        const name = s.r.name.trim() || 'Roommate'
        const input = s.r.type === 'date' ? `Move-in day ${s.r.moveInDay}` : s.r.value
        return `${name},${s.r.type},${input},${s.share.toFixed(2)}`
      })
      .join('\n')
    const blob = new Blob([header + rows + '\n'], { type: 'text/csv' })
    downloadBlob(blob, safeFilename('deposit-split', 'csv'))
    toast.success('CSV downloaded.')
  }, [hasNames, deposit, shares])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. No data leaves your device." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="deposit">Total deposit ($)</Label>
          <Input
            id="deposit"
            type="number"
            min="0"
            step="0.01"
            value={settings.deposit}
            onChange={(e) => set({ deposit: e.target.value })}
            className="min-h-11"
            placeholder="1200"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="days">Days in month</Label>
          <Input
            id="days"
            type="number"
            min="1"
            max="31"
            value={settings.daysInMonth}
            onChange={(e) => set({ daysInMonth: e.target.value })}
            className="min-h-11"
          />
        </div>
      </div>

      <Separator />

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium">Roommates</span>
          <Button variant="outline" size="sm" onClick={addRoommate} className="min-h-11">
            Add roommate
          </Button>
        </div>

        {roommates.map((r, idx) => (
          <div key={r.id} className="rounded-lg border p-3 space-y-3">
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground">{idx + 1}.</span>
              <Input
                aria-label={`Roommate ${idx + 1} name`}
                placeholder="Name"
                value={r.name}
                onChange={(e) => updateRoommate(r.id, { name: e.target.value })}
                className="min-h-11 flex-1"
              />
              {roommates.length > 1 && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => removeRoommate(r.id)}
                  className="min-h-11 shrink-0"
                  aria-label={`Remove roommate ${idx + 1}`}
                >
                  ✕
                </Button>
              )}
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <Select
                value={r.type}
                onValueChange={(v) => updateRoommate(r.id, { type: v as Roommate['type'] })}
              >
                <SelectTrigger id={`type-${r.id}`} className="min-h-11">
                  <SelectValue placeholder="Share type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="amount">Fixed amount</SelectItem>
                  <SelectItem value="percent">Percentage</SelectItem>
                  <SelectItem value="date">Move-in date</SelectItem>
                </SelectContent>
              </Select>

              {r.type === 'date' ? (
                <div className="space-y-1">
                  <Label htmlFor={`day-${r.id}`} className="text-xs">Move-in day (1–{daysInMonth})</Label>
                  <Input
                    id={`day-${r.id}`}
                    type="number"
                    min="1"
                    max={daysInMonth}
                    value={r.moveInDay}
                    onChange={(e) => updateRoommate(r.id, { moveInDay: e.target.value })}
                    className="min-h-11"
                  />
                </div>
              ) : (
                <div className="space-y-1">
                  <Label htmlFor={`value-${r.id}`} className="text-xs">
                    {r.type === 'percent' ? 'Percentage (%)' : 'Amount ($)'}
                  </Label>
                  <Input
                    id={`value-${r.id}`}
                    type="number"
                    min="0"
                    step="0.01"
                    value={r.value}
                    onChange={(e) => updateRoommate(r.id, { value: e.target.value })}
                    className="min-h-11"
                    placeholder={r.type === 'percent' ? '50' : '300'}
                  />
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      <Separator />

      <div className="rounded-lg border bg-card p-4 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium">Live breakdown</span>
          {Math.abs(diff) > 0.01 && (
            <Badge variant="destructive" className="text-xs">
              Off by ${diff.toFixed(2)}
            </Badge>
          )}
        </div>
        {shares.map((s, i) => (
          <div key={s.r.id} className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">{s.r.name.trim() || `Roommate ${i + 1}`}</span>
            <span className="font-medium">${s.share.toFixed(2)}</span>
          </div>
        ))}
        <div className="flex items-center justify-between border-t pt-2 text-sm font-semibold">
          <span>Total allocated</span>
          <span>${totalAllocated.toFixed(2)}</span>
        </div>
        {Math.abs(diff) > 0.01 && (
          <Button variant="outline" size="sm" onClick={adjustProportionally} className="min-h-11 w-full">
            Adjust proportionally to match ${deposit.toFixed(2)}
          </Button>
        )}
      </div>

      {hasNames && agreementText && (
        <div className="space-y-2">
          <Label>Agreement snippet</Label>
          <pre className="max-h-64 overflow-auto rounded-md border bg-background p-3 text-xs whitespace-pre-wrap">
            {agreementText}
          </pre>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => copyWithFeedback(agreementText)} className="min-h-11">
              Copy agreement
            </Button>
            <Button variant="outline" onClick={downloadCsv} className="min-h-11">
              Download CSV
            </Button>
            <TwoStepClear
              question="Clear all roommates?"
              onErase={() => setRoommates([{ id: nextId++, name: '', type: 'percent', value: '50', moveInDay: '1' }])}
            />
          </div>
        </div>
      )}
    </div>
  )
}