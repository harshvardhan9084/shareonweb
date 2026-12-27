'use client'

// Date Add — add or subtract days, months, and years from any date.
// The calculation uses the browser's native Date object in this tab,
// so the input never leaves your device.

import { useCallback, useMemo } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { TwoStepClear } from '@/components/instant/two-step-clear'

const DEFAULTS = { days: '', months: '', years: '' }

export function DateAddTool() {
  const [settings, set] = useToolSettings('date-add', DEFAULTS)

  const parseNum = (s: string): number => {
    const n = Number(s.trim())
    return Number.isFinite(n) ? n : 0
  }

  const compute = useCallback(() => {
    const startEl = document.getElementById('start-date') as HTMLInputElement | null
    if (!startEl || !startEl.value) {
      toast.error('Pick a start date first.')
      return null
    }
    const start = new Date(startEl.value + 'T12:00:00')
    if (Number.isNaN(start.getTime())) {
      toast.error('That date is not valid.')
      return null
    }
    const d = parseNum(settings.days)
    const m = parseNum(settings.months)
    const y = parseNum(settings.years)
    if (d === 0 && m === 0 && y === 0) {
      toast.error('Enter at least one amount to add or subtract.')
      return null
    }
    const result = new Date(start)
    result.setFullYear(result.getFullYear() + y)
    result.setMonth(result.getMonth() + m)
    result.setDate(result.getDate() + d)
    return result
  }, [settings])

  const result = useMemo(() => compute(), [compute, settings])

  const fmt = (dt: Date | null): string => {
    if (!dt) return ''
    const wd = dt.toLocaleDateString(undefined, { weekday: 'long' })
    const date = dt.toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    })
    return `${wd}, ${date}`
  }

  const copyResult = useCallback(async () => {
    const text = fmt(result)
    if (!text) {
      toast.error('Nothing to copy yet — pick a date and enter amounts.')
      return
    }
    const ok = await copyWithFeedback(text)
    if (!ok) toast.error('Copy failed — please copy manually.')
  }, [result])

  const clearAll = useCallback(() => {
    const startEl = document.getElementById('start-date') as HTMLInputElement | null
    if (startEl) startEl.value = ''
    set({ days: '', months: '', years: '' })
  }, [set])

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="This runs entirely in your browser — your dates are never sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="start-date">Start date</Label>
        <Input id="start-date" type="date" className="min-h-11" />
      </div>

      <div className="grid grid-cols-3 gap-3">
        <div className="space-y-2">
          <Label htmlFor="days">Days</Label>
          <Input
            id="days"
            type="number"
            placeholder="0"
            value={settings.days}
            onChange={(e) => set({ days: e.target.value })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="months">Months</Label>
          <Input
            id="months"
            type="number"
            placeholder="0"
            value={settings.months}
            onChange={(e) => set({ months: e.target.value })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="years">Years</Label>
          <Input
            id="years"
            type="number"
            placeholder="0"
            value={settings.years}
            onChange={(e) => set({ years: e.target.value })}
            className="min-h-11"
          />
        </div>
      </div>

      <p className="text-xs text-muted-foreground">
        Use negative numbers to subtract. The result updates as you type.
      </p>

      {result && (
        <div className="rounded-lg border bg-background p-4 space-y-3">
          <div>
            <div className="text-xs uppercase tracking-wide text-muted-foreground">Result</div>
            <div className="text-lg font-semibold break-words">{fmt(result)}</div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={copyResult} className="min-h-11">
              Copy
            </Button>
            <TwoStepClear
              question="Clear everything?"
              onErase={clearAll}
            />
          </div>
        </div>
      )}
    </div>
  )
}
