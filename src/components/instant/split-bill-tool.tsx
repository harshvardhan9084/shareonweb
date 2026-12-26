'use client'

// Bill Splitter — splits a bill evenly, by item, or by percentage.
// All math happens in this tab; no data leaves the device.

import { useCallback, useMemo, useState } from 'react'
import { Copy, Download, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

type Mode = 'even' | 'items' | 'percent'

export function SplitBillTool() {
  const [settings, setSettings] = useToolSettings('split-bill', { mode: 'even' as Mode, people: 2 })
  const [mode, setMode] = useState<Mode>(settings.mode)
  const [people, setPeople] = useState(settings.people)
  const [total, setTotal] = useState('')
  const [items, setItems] = useState<{ name: string; amount: string; person: number }[]>([
    { name: '', amount: '', person: 1 },
  ])
  const [pcts, setPcts] = useState<number[]>(Array(people).fill(100 / people))

  const setPeopleCount = useCallback((n: number) => {
    const clamped = Number.isFinite(n) ? Math.max(1, Math.min(50, Math.floor(n))) : 1
    setPeople(clamped)
    setPcts((prev) => {
      const next = Array(clamped).fill(0)
      for (let i = 0; i < clamped; i++) next[i] = prev[i] ?? 0
      const sum = next.reduce((a, b) => a + b, 0)
      return next.map((v) => (sum > 0 ? (v / sum) * 100 : 100 / clamped))
    })
  }, [])

  const totalNum = useMemo(() => {
    const v = parseFloat(total)
    return Number.isFinite(v) && v > 0 ? v : 0
  }, [total])

  const itemTotal = useMemo(() => {
    return items.reduce((sum, it) => {
      const v = parseFloat(it.amount)
      return sum + (Number.isFinite(v) && v > 0 ? v : 0)
    }, 0)
  }, [items])

  const shares = useMemo(() => {
    if (mode === 'even') {
      const per = totalNum / people
      return Array(people).fill(per)
    }
    if (mode === 'items') {
      const out = Array(people).fill(0)
      items.forEach((it) => {
        const v = parseFloat(it.amount)
        if (Number.isFinite(v) && v > 0) {
          const idx = Math.min(people, Math.max(1, it.person)) - 1
          out[idx] += v
        }
      })
      return out
    }
    return pcts.map((p) => (totalNum * p) / 100)
  }, [mode, totalNum, people, items, pcts])

  const pctSum = useMemo(() => pcts.reduce((a, b) => a + b, 0), [pcts])

  const updatePct = useCallback((i: number, v: string) => {
    const n = parseFloat(v)
    setPcts((prev) => prev.map((p, idx) => (idx === i ? (Number.isFinite(n) && n >= 0 ? n : 0) : p)))
  }, [])

  const updateItem = useCallback((i: number, field: 'name' | 'amount' | 'person', value: string | number) => {
    setItems((prev) => prev.map((it, idx) => (idx === i ? { ...it, [field]: value } : it)))
  }, [])

  const formatMoney = useCallback((n: number) => {
    if (!Number.isFinite(n)) return '$0.00'
    return n.toLocaleString('en-US', { style: 'currency', currency: 'USD' })
  }, [])

  const buildOutput = useCallback(() => {
    const lines = ['Bill Splitter', '—'.repeat(24), '']
    if (mode === 'even') {
      lines.push(`Total: ${formatMoney(totalNum)}`)
      lines.push(`People: ${people}`)
      lines.push('')
      lines.push(`Each person pays: ${formatMoney(totalNum / people)}`)
    } else if (mode === 'items') {
      lines.push(`Total: ${formatMoney(itemTotal)}`)
      lines.push('')
      items
        .filter((it) => it.name.trim() || parseFloat(it.amount) > 0)
        .forEach((it) => {
          const amt = parseFloat(it.amount)
          lines.push(`${it.name.trim() || 'Item'} — ${formatMoney(Number.isFinite(amt) && amt > 0 ? amt : 0)} → Person ${it.person}`)
        })
      lines.push('')
      lines.push('Per person:')
      shares.forEach((s, i) => lines.push(`  Person ${i + 1}: ${formatMoney(s)}`))
    } else {
      lines.push(`Total: ${formatMoney(totalNum)}`)
      lines.push('')
      lines.push('Per person:')
      shares.forEach((s, i) => lines.push(`  Person ${i + 1}: ${pcts[i].toFixed(1)}% — ${formatMoney(s)}`))
    }
    return lines.join('\n')
  }, [mode, totalNum, people, items, shares, pcts, itemTotal, formatMoney])

  const handleCopy = useCallback(() => {
    if (mode === 'even' && totalNum <= 0) {
      toast.error('Enter a bill amount first.')
      return
    }
    if (mode === 'items' && itemTotal <= 0) {
      toast.error('Add at least one item with an amount.')
      return
    }
    if (mode === 'percent') {
      if (totalNum <= 0) {
        toast.error('Enter a bill amount first.')
        return
      }
      if (pctSum < 99.9 || pctSum > 100.1) {
        toast.error('Percentages must add up to 100%.')
        return
      }
    }
    copyWithFeedback(buildOutput())
  }, [totalNum, mode, itemTotal, pctSum, buildOutput])

  const handleDownload = useCallback(() => {
    if (mode === 'even' && totalNum <= 0) {
      toast.error('Enter a bill amount first.')
      return
    }
    if (mode === 'items' && itemTotal <= 0) {
      toast.error('Add at least one item with an amount.')
      return
    }
    if (mode === 'percent') {
      if (totalNum <= 0) {
        toast.error('Enter a bill amount first.')
        return
      }
      if (pctSum < 99.9 || pctSum > 100.1) {
        toast.error('Percentages must add up to 100%.')
        return
      }
    }
    downloadBlob(buildOutput(), safeFilename('bill-split.txt'), 'text/plain')
  }, [totalNum, mode, itemTotal, pctSum, buildOutput])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />

      <Tabs value={mode} onValueChange={(v) => setMode(v as Mode)}>
        <TabsList className="w-full grid-cols-3">
          <TabsTrigger value="even" className="min-h-11">Even</TabsTrigger>
          <TabsTrigger value="items" className="min-h-11">Items</TabsTrigger>
          <TabsTrigger value="percent" className="min-h-11">Percent</TabsTrigger>
        </TabsList>

        <TabsContent value="even" className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="bill-total">Total bill amount</Label>
            <Input
              id="bill-total"
              type="number"
              min="0"
              step="0.01"
              placeholder="0.00"
              value={total}
              onChange={(e) => setTotal(e.target.value)}
              className="min-h-11"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="people-count">Number of people</Label>
            <Input
              id="people-count"
              type="number"
              min="1"
              max="50"
              value={people}
              onChange={(e) => setPeopleCount(parseInt(e.target.value) || 1)}
              className="min-h-11"
            />
          </div>
          {totalNum > 0 && (
            <div className="rounded-md border border-border bg-background p-4">
              <p className="text-sm text-muted-foreground">Each person pays</p>
              <p className="text-2xl font-semibold">{formatMoney(totalNum / people)}</p>
            </div>
          )}
        </TabsContent>

        <TabsContent value="items" className="space-y-3">
          {items.map((it, i) => (
            <div key={i} className="flex flex-col gap-2 rounded-md border border-border p-3 sm:flex-row sm:items-center">
              <Input
                placeholder="Item name"
                value={it.name}
                onChange={(e) => updateItem(i, 'name', e.target.value)}
                className="min-h-11 flex-1"
                aria-label={`Item ${i + 1} name`}
              />
              <Input
                type="number"
                min="0"
                step="0.01"
                placeholder="Amount"
                value={it.amount}
                onChange={(e) => updateItem(i, 'amount', e.target.value)}
                className="min-h-11 w-full sm:w-28"
                aria-label={`Item ${i + 1} amount`}
              />
              <div className="flex items-center gap-2">
                <Label htmlFor={`item-person-${i}`} className="text-sm text-muted-foreground">Person</Label>
                <Input
                  id={`item-person-${i}`}
                  type="number"
                  min="1"
                  max={people}
                  value={it.person}
                  onChange={(e) => updateItem(i, 'person', Math.max(1, Math.min(people, parseInt(e.target.value) || 1)))}
                  className="min-h-11 w-16"
                />
                <Button
                  variant="ghost"
                  size="icon"
                  className="min-h-11 min-w-11"
                  onClick={() => setItems((prev) => prev.filter((_, idx) => idx !== i))}
                  aria-label={`Remove item ${i + 1}`}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
          ))}
          <Button
            variant="outline"
            className="min-h-11 w-full"
            onClick={() => setItems((prev) => [...prev, { name: '', amount: '', person: 1 }])}
          >
            <Plus className="mr-2 h-4 w-4" /> Add item
          </Button>
          {itemTotal > 0 && (
            <div className="flex flex-col gap-2 rounded-md border border-border bg-background p-4">
              <p className="text-sm text-muted-foreground">Total: {formatMoney(itemTotal)}</p>
              {shares.map((s, i) => (
                <p key={i} className="text-sm">Person {i + 1}: <span className="font-semibold">{formatMoney(s)}</span></p>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="percent" className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="bill-total-pct">Total bill amount</Label>
            <Input
              id="bill-total-pct"
              type="number"
              min="0"
              step="0.01"
              placeholder="0.00"
              value={total}
              onChange={(e) => setTotal(e.target.value)}
              className="min-h-11"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="people-count-pct">Number of people</Label>
            <Input
              id="people-count-pct"
              type="number"
              min="1"
              max="50"
              value={people}
              onChange={(e) => setPeopleCount(parseInt(e.target.value) || 1)}
              className="min-h-11"
            />
          </div>
          <div className="space-y-2">
            {pcts.map((p, i) => (
              <div key={i} className="flex items-center gap-2">
                <Label htmlFor={`pct-${i}`} className="w-16 text-sm">Person {i + 1}</Label>
                <Input
                  id={`pct-${i}`}
                  type="number"
                  min="0"
                  max="100"
                  step="0.1"
                  value={p.toFixed(1)}
                  onChange={(e) => updatePct(i, e.target.value)}
                  className="min-h-11 flex-1"
                />
                <span className="text-sm text-muted-foreground">%</span>
              </div>
            ))}
            <p className={`text-sm ${Math.abs(pctSum - 100) < 0.1 ? 'text-muted-foreground' : 'text-destructive'}`}>
              Total: {pctSum.toFixed(1)}% {Math.abs(pctSum - 100) < 0.1 ? '✓' : '(should be 100%)'}
            </p>
          </div>
          {totalNum > 0 && Math.abs(pctSum - 100) < 0.1 && (
            <div className="rounded-md border border-border bg-background p-4 space-y-1">
              {shares.map((s, i) => (
                <p key={i} className="text-sm">Person {i + 1}: <span className="font-semibold">{formatMoney(s)}</span></p>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={handleCopy} className="min-h-11 flex-1">
          <Copy className="mr-2 h-4 w-4" /> Copy breakdown
        </Button>
        <Button onClick={handleDownload} variant="outline" className="min-h-11 flex-1">
          <Download className="mr-2 h-4 w-4" /> Download
        </Button>
      </div>
    </div>
  )
}
