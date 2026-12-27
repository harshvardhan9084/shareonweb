'use client'

// Wedding Budget Allocator — plan and track wedding spending by category,
// compare planned vs. actual, and download a CSV report. All on-device.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Progress } from '@/components/ui/progress'
import { Badge } from '@/components/ui/badge'
import { PrivacyStrip, downloadBlob, safeFilename } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { cn } from '@/lib/utils'

const CATEGORIES = ['Venue', 'Catering', 'Attire', 'Photography', 'Flowers', 'Entertainment', 'Other']

const DEFAULTS = { budget: '20000', planned: { Venue: '5000', Catering: '6000', Attire: '2000', Photography: '2500', Flowers: '1000', Entertainment: '1500', Other: '2000' } }

export function WeddingBudgetAllocatorTool() {
  const [settings, set] = useToolSettings('wedding-budget-allocator', DEFAULTS)
  const [actual, setActual] = useState<Record<string, string>>({})
  const [selectedCat, setSelectedCat] = useState(CATEGORIES[0])

  const totalBudget = parseFloat(settings.budget) || 0
  const totalPlanned = CATEGORIES.reduce((sum, cat) => sum + (parseFloat(settings.planned[cat]) || 0), 0)
  const totalActual = CATEGORIES.reduce((sum, cat) => sum + (parseFloat(actual[cat]) || 0), 0)

  const setPlanned = useCallback((cat: string, value: string) => {
    set({ planned: { ...settings.planned, [cat]: value } })
  }, [settings.planned, set])

  const run = useCallback(() => {
    if (!totalBudget || totalBudget <= 0) {
      toast.error('Enter a valid total budget.')
      return
    }
    if (totalPlanned <= 0) {
      toast.error('Enter at least one planned amount.')
      return
    }
    toast.success('Budget breakdown updated.')
  }, [totalBudget, totalPlanned])

  const downloadCSV = useCallback(() => {
    if (!totalBudget || totalBudget <= 0) {
      toast.error('Enter a valid total budget first.')
      return
    }
    const rows = [
      ['Category', 'Planned', 'Actual', 'Variance', 'Status'],
      ...CATEGORIES.map((cat) => {
        const planned = parseFloat(settings.planned[cat]) || 0
        const act = parseFloat(actual[cat]) || 0
        const variance = act - planned
        const status = variance > 0 ? 'Over' : variance < 0 ? 'Under' : 'On track'
        return [cat, planned.toFixed(2), act.toFixed(2), variance.toFixed(2), status]
      }),
      ['Total', totalPlanned.toFixed(2), totalActual.toFixed(2), (totalActual - totalPlanned).toFixed(2), '']
    ]
    const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    downloadBlob(blob, safeFilename('wedding-budget-report.csv'))
    toast.success('CSV report downloaded.')
  }, [totalBudget, totalPlanned, totalActual, settings.planned, actual])

  const resetAll = useCallback(() => {
    set({ ...DEFAULTS })
    setActual({})
    toast.success('All fields cleared.')
  }, [set])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="All budget math and report generation happen in this tab. Nothing is uploaded." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="total-budget">Total Budget ($)</Label>
          <Input
            id="total-budget"
            type="number"
            min="0"
            step="100"
            value={settings.budget}
            onChange={(e) => set({ budget: e.target.value })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="category-select">Category</Label>
          <Select value={selectedCat} onValueChange={setSelectedCat}>
            <SelectTrigger id="category-select" className="min-h-11 w-full">
              <SelectValue placeholder="Select category" />
            </SelectTrigger>
            <SelectContent>
              {CATEGORIES.map((cat) => (
                <SelectItem key={cat} value={cat}>{cat}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor={`planned-${selectedCat}`}>Planned — {selectedCat} ($)</Label>
          <Input
            id={`planned-${selectedCat}`}
            type="number"
            min="0"
            step="100"
            value={settings.planned[selectedCat]}
            onChange={(e) => setPlanned(selectedCat, e.target.value)}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor={`actual-${selectedCat}`}>Actual — {selectedCat} ($)</Label>
          <Input
            id={`actual-${selectedCat}`}
            type="number"
            min="0"
            step="100"
            value={actual[selectedCat] ?? ''}
            onChange={(e) => setActual((prev) => ({ ...prev, [selectedCat]: e.target.value }))}
            className="min-h-11"
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        <Button onClick={run} className="min-h-11">Update Breakdown</Button>
        <Button variant="outline" onClick={downloadCSV} className="min-h-11">Download CSV Report</Button>
        <TwoStepClear
          question="Clear all budget fields?"
          onErase={resetAll}
          confirmLabel="Clear all"
          keepLabel="Cancel"
        />
      </div>

      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-lg border p-4">
            <p className="text-sm text-muted-foreground">Total Budget</p>
            <p className="text-2xl font-semibold">${totalBudget.toLocaleString()}</p>
          </div>
          <div className="rounded-lg border p-4">
            <p className="text-sm text-muted-foreground">Planned</p>
            <p className="text-2xl font-semibold">${totalPlanned.toLocaleString()}</p>
          </div>
          <div className="rounded-lg border p-4">
            <p className="text-sm text-muted-foreground">Actual</p>
            <p className={cn('text-2xl font-semibold', totalActual > totalPlanned && 'text-destructive')}>
              ${totalActual.toLocaleString()}
            </p>
          </div>
        </div>

        <div className="space-y-3">
          {CATEGORIES.map((cat) => {
            const planned = parseFloat(settings.planned[cat]) || 0
            const act = parseFloat(actual[cat]) || 0
            const pct = totalPlanned > 0 ? Math.round((planned / totalPlanned) * 100) : 0
            const over = act > planned
            return (
              <div key={cat} className="rounded-lg border p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium">{cat}</span>
                  <span className="text-sm text-muted-foreground">{pct}%</span>
                </div>
                <Progress value={pct} className="mt-2" />
                <div className="mt-2 flex items-center justify-between gap-2 text-sm">
                  <span>Planned: ${planned.toLocaleString()}</span>
                  <span>Actual: ${act.toLocaleString()}</span>
                  {over && <Badge variant="destructive">Over</Badge>}
                  {!over && act > 0 && <Badge variant="secondary">On track</Badge>}
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
