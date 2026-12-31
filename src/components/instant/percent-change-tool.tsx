'use client'

// Percent Change — compute percent increase/decrease between two values,
// with direction, absolute difference, and live results. All math is plain
// JavaScript in this tab; nothing is sent anywhere.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { precision: '2' }

export function PercentChangeTool() {
  const [original, setOriginal] = useState('')
  const [next, setNext] = useState('')
  const [settings, set] = useToolSettings('percent-change', DEFAULTS)

  const parseNum = (s: string) => {
    const trimmed = s.trim().replace(/,/g, '.')
    if (trimmed === '') return null
    const n = Number(trimmed)
    return Number.isFinite(n) ? n : null
  }

  const originalNum = useMemo(() => parseNum(original), [original])
  const nextNum = useMemo(() => parseNum(next), [next])

  const result = useMemo(() => {
    if (originalNum === null || nextNum === null) return null
    if (originalNum === 0) return { error: 'Original value cannot be zero.' } as const
    const change = nextNum - originalNum
    const percent = (change / originalNum) * 100
    const direction = percent > 0 ? 'Increase' : percent < 0 ? 'Decrease' : 'No change'
    const absDiff = Math.abs(change)
    const p = Math.min(4, Math.max(0, Number(settings.precision) || 2))
    return { percent: percent.toFixed(p), direction, absDiff: absDiff.toFixed(p), change }
  }, [originalNum, nextNum, settings.precision])

  const run = useCallback(() => {
    if (original.trim() === '' || next.trim() === '') {
      toast.error('Please enter both values.')
      return
    }
    if (result === null) {
      toast.error('Enter valid numbers for both fields.')
      return
    }
    if ('error' in result) {
      toast.error(result.error)
      return
    }
    const text = `${result.percent}% ${result.direction.toLowerCase()} (from ${original.trim()} to ${next.trim()})`
    copyWithFeedback(text)
  }, [original, next, result])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your numbers stay on this device." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="original-value">Original value</Label>
          <Input
            id="original-value"
            type="text"
            inputMode="decimal"
            placeholder="e.g. 100"
            value={original}
            onChange={(e) => setOriginal(e.target.value)}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="new-value">New value</Label>
          <Input
            id="new-value"
            type="text"
            inputMode="decimal"
            placeholder="e.g. 150"
            value={next}
            onChange={(e) => setNext(e.target.value)}
            className="min-h-11"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-end gap-4">
        <div className="space-y-2">
          <Label htmlFor="precision-select">Precision</Label>
          <Select value={settings.precision} onValueChange={(v) => set({ precision: v })}>
            <SelectTrigger id="precision-select" className="min-h-11 w-28">
              <SelectValue placeholder="Digits" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="0">0</SelectItem>
              <SelectItem value="1">1</SelectItem>
              <SelectItem value="2">2</SelectItem>
              <SelectItem value="3">3</SelectItem>
              <SelectItem value="4">4</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="flex gap-2">
          <Button onClick={run} className="min-h-11">Copy result</Button>
          <TwoStepClear
            question="Clear both values?"
            onErase={() => {
              setOriginal('')
              setNext('')
            }}
          />
        </div>
      </div>

      {result && !('error' in result) && (
        <div className="rounded-lg border bg-background p-4 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-muted-foreground">Result</span>
            <span
              className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                result.direction === 'Increase'
                  ? 'bg-green-100 text-green-800'
                  : result.direction === 'Decrease'
                    ? 'bg-red-100 text-red-800'
                    : 'bg-gray-100 text-gray-800'
              }`}
            >
              {result.direction}
            </span>
          </div>
          <p className="text-3xl font-bold tracking-tight">
            {result.percent}%
          </p>
          <p className="text-sm text-muted-foreground">
            Absolute difference: {result.absDiff}
          </p>
        </div>
      )}

      {result && 'error' in result && (
        <div className="rounded-md border border-destructive/50 bg-destructive/10 p-3 text-sm text-destructive">
          {result.error}
        </div>
      )}
    </div>
  )
}
