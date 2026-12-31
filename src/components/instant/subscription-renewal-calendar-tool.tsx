'use client'

// Subscription Renewal Calendar — track recurring costs and renewal dates
// across 12 months. All data stays in this tab on your device.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Plus, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { downloadBlob } from '@/lib/download'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {}

interface Sub {
  id: string
  name: string
  cost: string
  day: string
  term: 'monthly' | 'yearly'
  active: boolean
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

function makeSub(partial?: Partial<Sub>): Sub {
  return {
    id: Math.random().toString(36).slice(2),
    name: '',
    cost: '',
    day: '1',
    term: 'monthly',
    active: true,
    ...partial,
  }
}

export function SubscriptionRenewalCalendarTool() {
  const [subs, setSubs] = useState<Sub[]>([makeSub()])
  const [, set] = useToolSettings('subscription-renewal-calendar', DEFAULTS)

  const update = useCallback((id: string, patch: Partial<Sub>) => {
    setSubs((prev) => prev.map((s) => (s.id === id ? { ...s, ...patch } : s)))
  }, [])

  const add = useCallback(() => {
    setSubs((prev) => [...prev, makeSub()])
  }, [])

  const remove = useCallback((id: string) => {
    setSubs((prev) => prev.filter((s) => s.id !== id))
  }, [])

  const validSubs = useMemo(() => subs.filter((s) => s.name.trim() && s.cost.trim() && Number(s.cost) >= 0), [subs])

  const monthlyTotals = useMemo(() => {
    const totals = Array(12).fill(0)
    for (const s of validSubs) {
      if (!s.active) continue
      const cost = Number(s.cost) || 0
      const day = Math.min(28, Math.max(1, Number(s.day) || 1))
      const startMonth = Math.max(0, day - 1)
      if (s.term === 'monthly') {
        for (let m = 0; m < 12; m++) totals[m] += cost
      } else {
        for (let m = startMonth; m < 12; m += 12) totals[m] += cost
      }
    }
    return totals
  }, [validSubs])

  const yearlyTotal = useMemo(() => monthlyTotals.reduce((a, b) => a + b, 0), [monthlyTotals])

  const renewalCounts = useMemo(() => {
    const counts = Array(12).fill(0)
    for (const s of validSubs) {
      if (!s.active) continue
      const day = Math.min(28, Math.max(1, Number(s.day) || 1))
      const startMonth = Math.max(0, day - 1)
      if (s.term === 'monthly') {
        for (let m = 0; m < 12; m++) counts[m]++
      } else {
        for (let m = startMonth; m < 12; m += 12) counts[m]++
      }
    }
    return counts
  }, [validSubs])

  const exportCsv = useCallback(() => {
    if (!validSubs.length) {
      toast.error('Add at least one subscription with a name and cost.')
      return
    }
    const lines = ['Month,Total Cost']
    MONTHS.forEach((m, i) => lines.push(`${m},${monthlyTotals[i].toFixed(2)}`))
    lines.push(`Yearly Total,${yearlyTotal.toFixed(2)}`)
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8' })
    downloadBlob(blob, 'subscription-renewal-calendar.csv')
    toast.success('Calendar exported as CSV.')
  }, [validSubs.length, monthlyTotals, yearlyTotal])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Your subscriptions are processed in this tab and never leave your device." />

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">Subscriptions</h2>
          <Button variant="outline" size="sm" className="min-h-11" onClick={add}>
            <Plus className="size-4" /> Add
          </Button>
        </div>

        {subs.map((s) => (
          <Card key={s.id}>
            <CardContent className="pt-4 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Switch
                    checked={s.active}
                    onCheckedChange={(checked) => update(s.id, { active: checked })}
                    aria-label={`Toggle ${s.name || 'subscription'}`}
                  />
                  <span className="text-sm text-muted-foreground">{s.active ? 'Active' : 'Inactive'}</span>
                </div>
                <Button variant="ghost" size="icon" className="min-h-11 min-w-11" onClick={() => remove(s.id)} aria-label="Remove subscription">
                  <Trash2 className="size-4" />
                </Button>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5 col-span-2">
                  <Label htmlFor={`name-${s.id}`}>Name</Label>
                  <Input
                    id={`name-${s.id}`}
                    value={s.name}
                    onChange={(e) => update(s.id, { name: e.target.value })}
                    placeholder="e.g. Netflix"
                    className="min-h-11"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor={`cost-${s.id}`}>Monthly Cost ($)</Label>
                  <Input
                    id={`cost-${s.id}`}
                    type="number"
                    min="0"
                    step="0.01"
                    value={s.cost}
                    onChange={(e) => update(s.id, { cost: e.target.value })}
                    placeholder="9.99"
                    className="min-h-11"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor={`day-${s.id}`}>Billing Day</Label>
                  <Input
                    id={`day-${s.id}`}
                    type="number"
                    min="1"
                    max="28"
                    value={s.day}
                    onChange={(e) => update(s.id, { day: e.target.value })}
                    className="min-h-11"
                  />
                </div>
                <div className="space-y-1.5 col-span-2">
                  <Label htmlFor={`term-${s.id}`}>Term</Label>
                  <Select value={s.term} onValueChange={(v) => update(s.id, { term: v as Sub['term'] })}>
                    <SelectTrigger id={`term-${s.id}`} className="min-h-11 w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="monthly">Monthly</SelectItem>
                      <SelectItem value="yearly">Yearly</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <div className="p-4">
          <h3 className="text-base font-semibold mb-3">12-Month Renewal Calendar</h3>
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
            {MONTHS.map((m, i) => (
              <div key={m} className="rounded-md border p-2 text-center">
                <div className="text-xs text-muted-foreground">{m}</div>
                <div className="text-sm font-semibold">${monthlyTotals[i].toFixed(2)}</div>
                <div className="text-[10px] text-muted-foreground">{renewalCounts[i]} renewals</div>
              </div>
            ))}
          </div>
          <div className="mt-4 flex items-center justify-between gap-2 flex-wrap">
            <Badge variant="secondary" className="text-sm">Yearly Total: ${yearlyTotal.toFixed(2)}</Badge>
            <Button variant="outline" className="min-h-11" onClick={exportCsv}>
              Export CSV
            </Button>
          </div>
        </div>
      </Card>
    </div>
  )
}
