'use client'

// Day Rate Calculator — converts between hourly, daily, weekly, monthly, and
// annual rates based on billable days per year and overhead percent. All math
// happens in this tab via plain browser APIs; nothing leaves the device.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  billableDays: 220,
  overheadPercent: 0,
}

const UNITS = [
  { key: 'hourly', label: 'Hourly' },
  { key: 'daily', label: 'Daily' },
  { key: 'weekly', label: 'Weekly' },
  { key: 'monthly', label: 'Monthly' },
  { key: 'annual', label: 'Annual' },
] as const

type UnitKey = (typeof UNITS)[number]['key']

const HOURS_PER_DAY = 8
const DAYS_PER_WEEK = 5
const WEEKS_PER_MONTH = 4.33

function convertToAnnual(rate: number, unit: UnitKey, billableDays: number): number {
  switch (unit) {
    case 'hourly':
      return rate * HOURS_PER_DAY * billableDays
    case 'daily':
      return rate * billableDays
    case 'weekly':
      return rate * (billableDays / DAYS_PER_WEEK)
    case 'monthly':
      return rate * (billableDays / (WEEKS_PER_MONTH * DAYS_PER_WEEK))
    case 'annual':
      return rate
  }
}

function annualToUnit(annual: number, unit: UnitKey, billableDays: number): number {
  switch (unit) {
    case 'hourly':
      return annual / (HOURS_PER_DAY * billableDays)
    case 'daily':
      return annual / billableDays
    case 'weekly':
      return annual / (billableDays / DAYS_PER_WEEK)
    case 'monthly':
      return annual / (billableDays / (WEEKS_PER_MONTH * DAYS_PER_WEEK))
    case 'annual':
      return annual
  }
}

export function FreelanceDayRateConverterTool() {
  const [rate, setRate] = useState('')
  const [unit, setUnit] = useState<UnitKey>('daily')
  const [settings, set] = useToolSettings('freelance-day-rate-converter', DEFAULTS)

  const billableDays = Math.max(1, Math.round(Number(settings.billableDays) || 0))
  const overheadPercent = Math.min(99, Math.max(0, Number(settings.overheadPercent) || 0))

  const results = useMemo(() => {
    const parsed = Number(rate)
    if (!rate || Number.isNaN(parsed) || parsed <= 0 || !Number.isFinite(parsed)) return null
    const rawAnnual = convertToAnnual(parsed, unit, billableDays)
    const adjustedAnnual = rawAnnual * (1 - overheadPercent / 100)
    return UNITS.map(u => ({
      unit: u,
      value: annualToUnit(adjustedAnnual, u.key, billableDays),
    }))
  }, [rate, unit, billableDays, overheadPercent])

  const handleCopy = useCallback((value: number, label: string) => {
    copyWithFeedback(value.toFixed(2))
    toast.success(`${label} rate copied to clipboard`)
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. No data is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="rate-input">Rate</Label>
        <Input
          id="rate-input"
          type="number"
          min="0"
          step="0.01"
          placeholder="e.g. 450"
          value={rate}
          onChange={(e) => setRate(e.target.value)}
          className="min-h-11"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="rate-unit">Rate unit</Label>
        <Select value={unit} onValueChange={(v) => setUnit(v as UnitKey)}>
          <SelectTrigger id="rate-unit" className="min-h-11">
            <SelectValue placeholder="Select unit" />
          </SelectTrigger>
          <SelectContent>
            {UNITS.map(u => (
              <SelectItem key={u.key} value={u.key}>{u.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-2">
        <Label htmlFor="billable-days">Billable days per year</Label>
        <Input
          id="billable-days"
          type="number"
          min="1"
          max="366"
          value={settings.billableDays}
          onChange={(e) => set({ billableDays: Number(e.target.value) })}
          className="min-h-11"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="overhead-percent">Non-billable overhead (%)</Label>
        <Input
          id="overhead-percent"
          type="number"
          min="0"
          max="99"
          value={settings.overheadPercent}
          onChange={(e) => set({ overheadPercent: Number(e.target.value) })}
          className="min-h-11"
        />
      </div>
      {results && (
        <div className="space-y-2">
          <h3 className="text-sm font-medium">Equivalent rates</h3>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Period</TableHead>
                  <TableHead>Rate</TableHead>
                  <TableHead className="w-20"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {results.map(r => (
                  <TableRow key={r.unit.key}>
                    <TableCell>{r.unit.label}</TableCell>
                    <TableCell className="tabular-nums">${r.value.toFixed(2)}</TableCell>
                    <TableCell>
                      <Button
                        variant="outline"
                        size="sm"
                        className="min-h-11"
                        onClick={() => handleCopy(r.value, r.unit.label)}
                      >
                        Copy
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>
      )}
    </div>
  )
}
