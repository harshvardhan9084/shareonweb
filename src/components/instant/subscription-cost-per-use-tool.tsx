'use client'

// Subscription Cost Per Use — list your subscriptions, estimate monthly uses,
// and see the cost per use plus annual total. Everything is computed in this tab
// with plain browser APIs — no data ever leaves your device.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Trash2, Copy } from 'lucide-react'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = { annualBilling: false as boolean }

type Sub = { id: number; name: string; monthlyCost: string; uses: string }

let nextId = 1

function parseNum(v: string): number | null {
  const n = Number(v)
  return Number.isFinite(n) ? n : null
}

function costPerUse(sub: Sub): number | null {
  const cost = parseNum(sub.monthlyCost)
  const uses = parseNum(sub.uses)
  if (cost === null || uses === null || cost < 0 || uses <= 0) return null
  return cost / uses
}

export function SubscriptionCostPerUseTool() {
  const [subs, setSubs] = useState<Sub[]>([])
  const [name, setName] = useState('')
  const [monthlyCost, setMonthlyCost] = useState('')
  const [uses, setUses] = useState('')
  const [settings, set] = useToolSettings('subscription-cost-per-use', DEFAULTS)

  const addSub = useCallback(() => {
    const trimmedName = name.trim()
    if (!trimmedName) {
      toast.error('Enter a subscription name.')
      return
    }
    const cost = parseNum(monthlyCost)
    if (cost === null || cost < 0) {
      toast.error('Enter a valid monthly cost.')
      return
    }
    const usesNum = parseNum(uses)
    if (usesNum === null || usesNum < 0) {
      toast.error('Enter valid uses per month.')
      return
    }
    setSubs((prev) => [...prev, { id: nextId++, name: trimmedName, monthlyCost: monthlyCost.trim(), uses: uses.trim() }])
    setName('')
    setMonthlyCost('')
    setUses('')
  }, [name, monthlyCost, uses])

  const removeSub = useCallback((id: number) => {
    setSubs((prev) => prev.filter((s) => s.id !== id))
  }, [])

  const updateSub = useCallback((id: number, patch: Partial<Sub>) => {
    setSubs((prev) => prev.map((s) => (s.id === id ? { ...s, ...patch } : s)))
  }, [])

  const clearAll = useCallback(() => {
    setSubs([])
    setName('')
    setMonthlyCost('')
    setUses('')
  }, [])

  const sorted = useMemo(() => {
    const withCost = subs.map((s) => ({ sub: s, cpu: costPerUse(s) }))
    const valid = withCost.filter((x) => x.cpu !== null)
    const invalid = withCost.filter((x) => x.cpu === null)
    valid.sort((a, b) => (a.cpu as number) - (b.cpu as number))
    return [...valid, ...invalid]
  }, [subs])

  const annualTotal = useMemo(() => {
    const factor = settings.annualBilling ? 10 : 12
    return subs.reduce((sum, s) => {
      const c = parseNum(s.monthlyCost)
      return sum + (c !== null && c > 0 ? c * factor : 0)
    }, 0)
  }, [subs, settings.annualBilling])

  const exportCsv = useCallback(() => {
    if (subs.length === 0) {
      toast.error('Nothing to export yet.')
      return
    }
    const header = 'Name,Monthly Cost,Uses per Month,Cost per Use,Annual Cost\n'
    const rows = sorted
      .map(({ sub, cpu }) => {
        const annual = (parseNum(sub.monthlyCost) ?? 0) * (settings.annualBilling ? 10 : 12)
        return `${sub.name},${sub.monthlyCost},${sub.uses},${cpu === null ? 'N/A' : cpu.toFixed(2)},${annual.toFixed(2)}`
      })
      .join('\n')
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8' })
    downloadBlob(blob, 'subscription-cost-per-use.csv')
  }, [subs, sorted, settings.annualBilling])

  const copySummary = useCallback(async () => {
    if (subs.length === 0) {
      toast.error('Add a subscription first.')
      return
    }
    const lines = sorted.map(({ sub, cpu }) => {
      const annual = (parseNum(sub.monthlyCost) ?? 0) * (settings.annualBilling ? 10 : 12)
      return `${sub.name}: $${sub.monthlyCost}/mo, ${sub.uses} uses, ${cpu === null ? 'N/A' : '$' + cpu.toFixed(2)} per use, $${annual.toFixed(2)}/yr`
    })
    const summary = `Annual total: $${annualTotal.toFixed(2)}\n` + lines.join('\n')
    await copyWithFeedback(summary)
  }, [subs, sorted, annualTotal, settings.annualBilling])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All calculations happen in this tab — your subscription data never leaves your device." />

      <div className="flex items-center justify-between gap-4">
        <Label htmlFor="annual-billing" className="text-sm font-medium">Annual billing (10 months)</Label>
        <Switch
          id="annual-billing"
          checked={settings.annualBilling}
          onCheckedChange={(v) => set({ annualBilling: v })}
          className="data-[state=checked]:bg-primary"
        />
      </div>

      <div className="rounded-lg border bg-background p-4 space-y-3">
        <div className="space-y-2">
          <Label htmlFor="sub-name">Subscription name</Label>
          <Input id="sub-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Netflix" className="min-h-11" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-2">
            <Label htmlFor="sub-cost">Monthly cost ($)</Label>
            <Input id="sub-cost" type="number" min="0" step="0.01" value={monthlyCost} onChange={(e) => setMonthlyCost(e.target.value)} placeholder="15.99" className="min-h-11" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="sub-uses">Uses / month</Label>
            <Input id="sub-uses" type="number" min="0" step="1" value={uses} onChange={(e) => setUses(e.target.value)} placeholder="12" className="min-h-11" />
          </div>
        </div>
        <Button onClick={addSub} className="min-h-11 w-full">Add subscription</Button>
      </div>

      {subs.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium">Annual total: <span className="font-bold">${annualTotal.toFixed(2)}</span></p>
            <TwoStepClear question="Clear all subscriptions?" onErase={clearAll} confirmLabel="Clear" keepLabel="Cancel" />
          </div>

          <div className="space-y-2">
            {sorted.map(({ sub, cpu }) => (
              <div key={sub.id} className="rounded-md border bg-background p-3 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-medium truncate">{sub.name}</p>
                  <div className="flex items-center gap-1">
                    <span className="text-xs text-muted-foreground">
                      {cpu === null ? 'N/A' : `$${cpu.toFixed(2)} / use`}
                    </span>
                    <Button variant="ghost" size="sm" className="h-8 w-8 p-0" onClick={() => removeSub(sub.id)} aria-label={`Remove ${sub.name}`}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <Label htmlFor={`cost-${sub.id}`} className="text-xs text-muted-foreground">Monthly cost</Label>
                    <Input id={`cost-${sub.id}`} type="number" min="0" step="0.01" value={sub.monthlyCost} onChange={(e) => updateSub(sub.id, { monthlyCost: e.target.value })} className="min-h-9 h-9 text-sm" />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor={`uses-${sub.id}`} className="text-xs text-muted-foreground">Uses / month</Label>
                    <Input id={`uses-${sub.id}`} type="number" min="0" step="1" value={sub.uses} onChange={(e) => updateSub(sub.id, { uses: e.target.value })} className="min-h-9 h-9 text-sm" />
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            <Button variant="outline" className="min-h-11 flex-1" onClick={copySummary}>
              <Copy className="h-4 w-4 mr-2" /> Copy summary
            </Button>
            <Button variant="outline" className="min-h-11 flex-1" onClick={exportCsv}>
              Export CSV
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}