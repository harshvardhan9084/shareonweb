'use client'

// Library Fine Calculator — computes late fines from due and return dates,
// item type, and daily rate. All date math happens in the browser with the
// native Date API, so nothing ever leaves this device.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { TwoStepClear } from '@/components/instant/two-step-clear'

const DEFAULTS = {
  dueDate: '',
  returnDate: '',
  itemType: 'book',
  rateType: 'preset',
  presetRate: '0.25',
  customRate: '0.25',
}

const ITEM_DEFAULT_RATES: Record<string, string> = {
  book: '0.25',
  dvd: '1.00',
  audiobook: '0.50',
}

const PRESETS: Record<string, { label: string; rate: string }> = {
  '0.10': { label: '$0.10/day', rate: '0.10' },
  '0.25': { label: '$0.25/day', rate: '0.25' },
  '0.50': { label: '$0.50/day', rate: '0.50' },
  '1.00': { label: '$1.00/day', rate: '1.00' },
  '2.00': { label: '$2.00/day', rate: '2.00' },
}

function daysBetween(start: Date, end: Date): number {
  const msPerDay = 24 * 60 * 60 * 1000
  const startUtc = Date.UTC(start.getFullYear(), start.getMonth(), start.getDate())
  const endUtc = Date.UTC(end.getFullYear(), end.getMonth(), end.getDate())
  return Math.round((endUtc - startUtc) / msPerDay)
}

export function LibraryFineCalculatorTool() {
  const [settings, set] = useToolSettings('library-fine-calculator', DEFAULTS)
  const [result, setResult] = useState<{ daysLate: number; rate: number; fine: number } | null>(null)

  const effectiveRate = useMemo(() => {
    if (settings.rateType === 'preset') {
      return parseFloat(settings.presetRate) || 0
    }
    return parseFloat(settings.customRate) || 0
  }, [settings.rateType, settings.presetRate, settings.customRate])

  const handleItemTypeChange = useCallback(
    (value: string) => {
      const defaultRate = ITEM_DEFAULT_RATES[value] ?? '0.25'
      set({
        itemType: value,
        presetRate: defaultRate,
        customRate: defaultRate,
      })
    },
    [set],
  )

  const run = useCallback(() => {
    if (!settings.dueDate || !settings.returnDate) {
      toast.error('Please enter both a due date and a return date.')
      setResult(null)
      return
    }

    const due = new Date(settings.dueDate + 'T00:00:00')
    const ret = new Date(settings.returnDate + 'T00:00:00')

    if (isNaN(due.getTime()) || isNaN(ret.getTime())) {
      toast.error('One of the dates is invalid.')
      setResult(null)
      return
    }

    if (effectiveRate < 0) {
      toast.error('Daily rate cannot be negative.')
      setResult(null)
      return
    }

    const daysLate = Math.max(0, daysBetween(due, ret))
    const fine = Math.round(daysLate * effectiveRate * 100) / 100
    setResult({ daysLate, rate: effectiveRate, fine })
  }, [settings.dueDate, settings.returnDate, effectiveRate])

  const handleClear = useCallback(() => {
    set({ dueDate: '', returnDate: '', itemType: 'book', rateType: 'preset', presetRate: '0.25', customRate: '0.25' })
    setResult(null)
  }, [set])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="This calculator runs entirely in this tab. Your dates and rates never leave your device." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="due-date">Due date</Label>
          <Input
            id="due-date"
            type="date"
            value={settings.dueDate}
            onChange={(e) => set({ dueDate: e.target.value })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="return-date">Return date</Label>
          <Input
            id="return-date"
            type="date"
            value={settings.returnDate}
            onChange={(e) => set({ returnDate: e.target.value })}
            className="min-h-11"
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="item-type">Item type</Label>
          <Select value={settings.itemType} onValueChange={handleItemTypeChange}>
            <SelectTrigger id="item-type" className="min-h-11 w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="book">Book</SelectItem>
              <SelectItem value="dvd">DVD</SelectItem>
              <SelectItem value="audiobook">Audiobook</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label>Daily fine rate</Label>
          <div className="flex gap-2">
            <Select value={settings.rateType} onValueChange={(v) => set({ rateType: v })}>
              <SelectTrigger className="min-h-11 w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="preset">Preset</SelectItem>
                <SelectItem value="custom">Custom</SelectItem>
              </SelectContent>
            </Select>
            {settings.rateType === 'preset' ? (
              <Select value={settings.presetRate} onValueChange={(v) => set({ presetRate: v })}>
                <SelectTrigger className="min-h-11 w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(PRESETS).map(([value, preset]) => (
                    <SelectItem key={value} value={value}>
                      {preset.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : (
              <div className="relative flex-1">
                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">$</span>
                <Input
                  type="number"
                  min="0"
                  step="0.01"
                  value={settings.customRate}
                  onChange={(e) => set({ customRate: e.target.value })}
                  placeholder="0.25"
                  className="min-h-11 pl-7"
                  aria-label="Custom daily fine rate in dollars"
                />
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={run} className="min-h-11 flex-1 sm:flex-none">
          Calculate fine
        </Button>
        <TwoStepClear question="Clear all inputs?" onErase={handleClear} />
      </div>

      {result && (
        <div className="rounded-lg border border-border bg-background p-4">
          <dl className="grid grid-cols-3 gap-4 text-center">
            <div>
              <dt className="text-sm text-muted-foreground">Days late</dt>
              <dd className="text-2xl font-semibold">{result.daysLate}</dd>
            </div>
            <div>
              <dt className="text-sm text-muted-foreground">Daily rate</dt>
              <dd className="text-2xl font-semibold">{`$${result.rate.toFixed(2)}`}</dd>
            </div>
            <div>
              <dt className="text-sm text-muted-foreground">Total fine</dt>
              <dd className="text-2xl font-semibold text-primary">{`$${result.fine.toFixed(2)}`}</dd>
            </div>
          </dl>
          <div className="mt-4 flex justify-end">
            <Button
              variant="outline"
              size="sm"
              className="min-h-11"
              onClick={() =>
                copyWithFeedback(
                  `Library fine: ${result.daysLate} day(s) late at $${result.rate.toFixed(2)}/day = $${result.fine.toFixed(2)}`,
                )
              }
            >
              Copy result
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
