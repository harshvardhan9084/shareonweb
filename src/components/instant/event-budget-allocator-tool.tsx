'use client'

// Event Budget Allocator — plan an event budget by category, see live percentages,
// adjust weights with sliders, and export a printable one-page summary.
// All math happens in this tab; nothing is sent anywhere.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { ArrowRight, Download, Plus, Trash2 } from 'lucide-react'
import { downloadBlob, copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  totalBudget: 5000,
  categories: [
    { id: 'venue', name: 'Venue', amount: 2000 },
    { id: 'food', name: 'Food', amount: 1500 },
    { id: 'printing', name: 'Printing', amount: 500 },
    { id: 'misc', name: 'Misc', amount: 500 },
  ],
}

const CATEGORY_COLORS = ['bg-blue-500', 'bg-emerald-500', 'bg-amber-500', 'bg-rose-500', 'bg-violet-500', 'bg-cyan-500']

export function EventBudgetAllocatorTool() {
  const [settings, set] = useToolSettings('event-budget-allocator', DEFAULTS)
  const [totalInput, setTotalInput] = useState(String(settings.totalBudget))

  const totalBudget = useMemo(() => {
    const n = parseFloat(totalInput)
    return isNaN(n) || n < 0 ? 0 : n
  }, [totalInput])

  const allocated = useMemo(
    () => settings.categories.reduce((sum, c) => sum + (c.amount || 0), 0),
    [settings.categories]
  )

  const remainder = useMemo(() => totalBudget - allocated, [totalBudget, allocated])

  const updateAmount = useCallback(
    (id: string, amount: number) => {
      if (isNaN(amount) || amount < 0) return
      set({
        categories: settings.categories.map((c) => (c.id === id ? { ...c, amount } : c)),
      })
    },
    [settings.categories, set]
  )

  const updateWeight = useCallback(
    (id: string, weight: number) => {
      // Convert a 0-100 weight into an actual dollar amount proportional to total.
      const amount = Math.round((weight / 100) * totalBudget)
      set({
        categories: settings.categories.map((c) => (c.id === id ? { ...c, amount } : c)),
      })
    },
    [settings.categories, totalBudget, set]
  )

  const addCategory = useCallback(() => {
    const id = `cat-${Date.now()}`
    set({ categories: [...settings.categories, { id, name: 'New', amount: 0 }] })
  }, [settings.categories, set])

  const removeCategory = useCallback(
    (id: string) => {
      set({ categories: settings.categories.filter((c) => c.id !== id) })
    },
    [settings.categories, set]
  )

  const renameCategory = useCallback(
    (id: string, name: string) => {
      set({
        categories: settings.categories.map((c) => (c.id === id ? { ...c, name } : c)),
      })
    },
    [settings.categories, set]
  )

  const exportSummary = useCallback(() => {
    if (totalBudget <= 0) {
      toast.error('Enter a total budget first.')
      return
    }
    if (settings.categories.length === 0) {
      toast.error('Add at least one category.')
      return
    }

    const lines = [
      'Event Budget Allocation Summary',
      `Total budget: $${totalBudget.toFixed(2)}`,
      `Allocated: $${allocated.toFixed(2)} (${totalBudget > 0 ? ((allocated / totalBudget) * 100).toFixed(1) : 0}%)`,
      `Remaining: $${remainder.toFixed(2)}`,
      '',
      'Category | Amount | % | Status',
      '--------------------------------',
      ...settings.categories.map((c) => {
        const pct = totalBudget > 0 ? ((c.amount / totalBudget) * 100).toFixed(1) : '0.0'
        const status = c.amount > totalBudget ? 'OVER' : 'ok'
        return `${c.name} | $${c.amount.toFixed(2)} | ${pct}% | ${status}`
      }),
    ]

    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, 'event-budget-summary.txt')
    toast.success('Summary downloaded.')
  }, [totalBudget, allocated, remainder, settings.categories])

  const copySummary = useCallback(() => {
    if (totalBudget <= 0) {
      toast.error('Enter a total budget first.')
      return
    }
    const lines = [
      `Event Budget — Total $${totalBudget.toFixed(2)}`,
      ...settings.categories.map((c) => {
        const pct = totalBudget > 0 ? ((c.amount / totalBudget) * 100).toFixed(1) : '0.0'
        return `${c.name}: $${c.amount.toFixed(2)} (${pct}%)`
      }),
      `Remaining: $${remainder.toFixed(2)}`,
    ]
    copyWithFeedback(lines.join('\n'))
  }, [totalBudget, remainder, settings.categories])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="All math happens in this tab. Nothing is sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="total-budget">Total budget ($)</Label>
        <Input
          id="total-budget"
          type="number"
          min="0"
          step="100"
          value={totalInput}
          onChange={(e) => setTotalInput(e.target.value)}
          className="min-h-11"
          aria-describedby="total-budget-hint"
        />
        <p id="total-budget-hint" className="text-sm text-muted-foreground">
          Allocated: ${allocated.toFixed(2)} · Remaining: ${remainder.toFixed(2)}
        </p>
      </div>

      <div className="space-y-4">
        {settings.categories.map((cat, index) => {
          const pct = totalBudget > 0 ? (cat.amount / totalBudget) * 100 : 0
          const over = cat.amount > totalBudget
          return (
            <Card key={cat.id}>
              <CardContent className="space-y-3 pt-6">
                <div className="flex items-center gap-2">
                  <div className={`h-3 w-3 shrink-0 rounded-full ${CATEGORY_COLORS[index % CATEGORY_COLORS.length]}`} />
                  <Input
                    value={cat.name}
                    onChange={(e) => renameCategory(cat.id, e.target.value)}
                    className="min-h-11 flex-1"
                    aria-label={`Category ${index + 1} name`}
                  />
                  <Badge variant={over ? 'destructive' : 'secondary'} className="whitespace-nowrap">
                    {over ? 'OVER' : pct.toFixed(1) + '%'}
                  </Badge>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="min-h-11 min-w-11"
                    onClick={() => removeCategory(cat.id)}
                    aria-label={`Remove ${cat.name}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>

                <div className="flex items-center gap-3">
                  <Input
                    type="number"
                    min="0"
                    value={cat.amount}
                    onChange={(e) => updateAmount(cat.id, parseFloat(e.target.value) || 0)}
                    className="min-h-11 w-32"
                    aria-label={`${cat.name} amount`}
                  />
                  <Slider
                    value={[Math.min(pct, 100)]}
                    onValueChange={([v]) => updateWeight(cat.id, v)}
                    max={100}
                    step={1}
                    className="flex-1"
                    aria-label={`${cat.name} weight`}
                  />
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>

      <div className="flex flex-wrap gap-2">
        <Button variant="outline" className="min-h-11" onClick={addCategory}>
          <Plus className="mr-2 h-4 w-4" /> Add category
        </Button>
        <Button variant="outline" className="min-h-11" onClick={copySummary}>
          Copy summary
        </Button>
        <Button className="min-h-11" onClick={exportSummary}>
          <Download className="mr-2 h-4 w-4" /> Export printable summary
        </Button>
      </div>

      <Separator />

      <div className="space-y-2 text-sm">
        <div className="flex justify-between">
          <span className="text-muted-foreground">Total budget</span>
          <span className="font-medium">${totalBudget.toFixed(2)}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-muted-foreground">Allocated</span>
          <span className="font-medium">${allocated.toFixed(2)}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-muted-foreground">Remaining</span>
          <span className={`font-medium ${remainder < 0 ? 'text-destructive' : ''}`}>
            ${remainder.toFixed(2)}
          </span>
        </div>
        <div className="flex flex-wrap gap-1 pt-2">
          {settings.categories.map((cat, index) => (
            <span
              key={cat.id}
              className={`inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs ${CATEGORY_COLORS[index % CATEGORY_COLORS.length]} text-white`}
            >
              {cat.name} {totalBudget > 0 ? ((cat.amount / totalBudget) * 100).toFixed(0) : 0}%
            </span>
          ))}
        </div>
      </div>
    </div>
  )
}
