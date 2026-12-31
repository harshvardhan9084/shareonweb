'use client'

// School Lunch Cost Tracker — tracks per-day lunch cost, computes monthly and
// yearly totals, and compares against an estimated packed-lunch cost built
// from four lunchbox components. All math happens in this tab.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { DownloadAllButton, copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { TwoStepClear } from '@/components/instant/two-step-clear'

const DEFAULTS = {
  perDay: '4.50',
  daysPerWeek: '5',
  weeklyExtras: '2.00',
  sandwich: '2.25',
  fruit: '0.75',
  snack: '0.60',
  drink: '0.80'
}

const WEEKS_PER_YEAR = 40
const WEEKS_PER_MONTH = 4.33
const WEEKLY_CAP = 15

export function SchoolLunchCostTrackerTool() {
  const [settings, set] = useToolSettings('school-lunch-cost-tracker', DEFAULTS)
  const [summary, setSummary] = useState('')

  const parseNum = (v: string) => {
    const n = parseFloat(v)
    return isNaN(n) || n < 0 ? 0 : n
  }

  const packedWeekly = useMemo(() => {
    return (
      parseNum(settings.sandwich) +
      parseNum(settings.fruit) +
      parseNum(settings.snack) +
      parseNum(settings.drink)
    )
  }, [settings.sandwich, settings.fruit, settings.snack, settings.drink])

  const run = useCallback(() => {
    const perDay = parseNum(settings.perDay)
    const days = parseNum(settings.daysPerWeek)
    const extras = parseNum(settings.weeklyExtras)

    const weeklySchool = perDay * days + extras
    const monthlySchool = weeklySchool * WEEKS_PER_MONTH
    const yearlySchool = weeklySchool * WEEKS_PER_YEAR

    const weeklyPacked = packedWeekly
    const monthlyPacked = weeklyPacked * WEEKS_PER_MONTH
    const yearlyPacked = weeklyPacked * WEEKS_PER_YEAR

    const monthlyDiff = monthlySchool - monthlyPacked
    const yearlyDiff = yearlySchool - yearlyPacked

    if (weeklyPacked > WEEKLY_CAP) {
      toast.warning(`Packed lunch estimate exceeds $${WEEKLY_CAP}/week cap — check your components.`)
    }

    const lines = [
      'School Lunch Cost Summary',
      '------------------------',
      `School lunch: $${weeklySchool.toFixed(2)}/week`,
      `  Monthly: $${monthlySchool.toFixed(2)}`,
      `  Yearly: $${yearlySchool.toFixed(2)}`,
      '',
      `Packed lunch: $${weeklyPacked.toFixed(2)}/week`,
      `  Monthly: $${monthlyPacked.toFixed(2)}`,
      `  Yearly: $${yearlyPacked.toFixed(2)}`,
      '',
      `Difference: $${monthlyDiff > 0 ? '+' : ''}${monthlyDiff.toFixed(2)}/month`,
      `  $${yearlyDiff > 0 ? '+' : ''}${yearlyDiff.toFixed(2)}/year`,
      `  ${yearlyDiff >= 0 ? 'You save with packed lunch.' : 'School lunch is cheaper.'}`
    ].join('\n')

    setSummary(lines)
  }, [settings, packedWeekly])

  const handleDownload = useCallback(() => {
    if (!summary) {
      toast.error('Run the calculation first.')
      return []
    }
    const blob = new Blob([summary], { type: 'text/plain' })
    return [{ name: 'lunch-cost-summary.txt', blob }]
  }, [summary])

  const setField = (field: string, value: string) => {
    set({ [field]: value } as Record<string, string>)
  }

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All calculations happen in this tab. Your numbers never leave your device." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="per-day">Per-day lunch cost ($)</Label>
          <Input
            id="per-day"
            type="number"
            min="0"
            step="0.01"
            value={settings.perDay}
            onChange={(e) => setField('perDay', e.target.value)}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="days-per-week">Days per week</Label>
          <Select
            value={settings.daysPerWeek}
            onValueChange={(v) => setField('daysPerWeek', v)}
          >
            <SelectTrigger id="days-per-week" className="min-h-11">
              <span>{settings.daysPerWeek} days</span>
            </SelectTrigger>
            <SelectContent className="max-h-64">
            {[1, 2, 3, 4, 5].map((d) => (
              <SelectItem key={d} value={String(d)}>
                {d} {d === 1 ? 'day' : 'days'}
              </SelectItem>
            ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="extras">Weekly extras ($)</Label>
          <Input
            id="extras"
            type="number"
            min="0"
            step="0.01"
            value={settings.weeklyExtras}
            onChange={(e) => setField('weeklyExtras', e.target.value)}
            className="min-h-11"
          />
        </div>
      </div>

      <div className="rounded-lg border border-border p-4 space-y-3">
        <p className="text-sm font-medium">Packed lunch components (per week)</p>
        <div className="grid gap-3 sm:grid-cols-2">
          {[
            { key: 'sandwich', label: 'Sandwich ($)' },
            { key: 'fruit', label: 'Fruit ($)' },
            { key: 'snack', label: 'Snack ($)' },
            { key: 'drink', label: 'Drink ($)' }
          ].map(({ key, label }) => (
            <div key={key} className="space-y-1">
              <Label htmlFor={key}>{label}</Label>
              <Input
                id={key}
                type="number"
                min="0"
                step="0.01"
                value={settings[key as keyof typeof settings]}
                onChange={(e) => setField(key, e.target.value)}
                className="min-h-11"
              />
            </div>
          ))}
        </div>
        <p className="text-sm text-muted-foreground">
          Weekly packed estimate: <span className="font-medium text-foreground">${packedWeekly.toFixed(2)}</span>
          {packedWeekly > WEEKLY_CAP && (
            <span className="ml-2 text-destructive">exceeds ${WEEKLY_CAP} cap</span>
          )}
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={run} className="min-h-11">Calculate</Button>
        <TwoStepClear
          question="Clear all lunch cost data?"
          onErase={() => {
            set(DEFAULTS)
            setSummary('')
          }}
        />
      </div>

      {summary && (
        <div className="space-y-3">
          <pre className="rounded-md border border-border bg-background p-4 text-sm whitespace-pre-wrap font-mono">
            {summary}
          </pre>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              className="min-h-11"
              onClick={() => copyWithFeedback(summary)}
            >
              Copy summary
            </Button>
            <DownloadAllButton files={handleDownload()} archiveName="lunch-cost.zip" />
          </div>
        </div>
      )}
    </div>
  )
}