'use client'

// Week Number — calculates the ISO week number and weekday of any date
// entirely in the browser using native Date APIs. Nothing leaves this device.

import { useCallback, useMemo } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { date: '' }

function getISOWeek(date: Date): { week: number; year: number } {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()))
  const dayNum = d.getUTCDay() || 7
  d.setUTCDate(d.getUTCDate() + 4 - dayNum)
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1))
  const week = Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7)
  return { week, year: d.getUTCFullYear() }
}

export function WeekNumberTool() {
  const [settings, set] = useToolSettings('week-number', DEFAULTS)

  const result = useMemo(() => {
    if (!settings.date) return null
    const date = new Date(settings.date + 'T00:00:00')
    if (isNaN(date.getTime())) return null
    const { week, year } = getISOWeek(date)
    const weekday = date.toLocaleDateString('en-US', { weekday: 'long' })
    const formatted = date.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
    return { formatted, week, year, weekday }
  }, [settings.date])

  const copyResult = useCallback(() => {
    if (!result) return
    const text = `${result.formatted} — Week ${result.week} (ISO year ${result.year}), ${result.weekday}`
    copyWithFeedback(text)
  }, [result])

  const handleChange = useCallback((value: string) => {
    set({ date: value })
    if (value && isNaN(new Date(value + 'T00:00:00').getTime())) {
      toast.error('Please enter a valid date.')
    }
  }, [set])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your date is processed entirely in this tab using the browser's built-in date APIs." />
      <div className="space-y-2">
        <Label htmlFor="week-date">Date</Label>
        <Input
          id="week-date"
          type="date"
          value={settings.date}
          onChange={(e) => handleChange(e.target.value)}
          className="min-h-11"
        />
      </div>
      {result ? (
        <div className="space-y-3">
          <div className="rounded-md border bg-background p-4 space-y-2">
            <p className="text-sm text-muted-foreground">{result.formatted}</p>
            <p className="text-2xl font-semibold">Week {result.week}</p>
            <p className="text-sm text-muted-foreground">ISO year {result.year}</p>
            <p className="text-sm">{result.weekday}</p>
          </div>
          <Button variant="outline" className="min-h-11 w-full sm:w-auto" onClick={copyResult}>
            Copy result
          </Button>
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">Pick a date to see its ISO week number and weekday.</p>
      )}
    </div>
  )
}
