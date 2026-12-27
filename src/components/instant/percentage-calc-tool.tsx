'use client'

// Percentage Calculator — solves all four percentage cases (of, is-what-%,
// increase, decrease) with live results. Pure client-side math, nothing leaves
// this device.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { mode: 'of' as 'of' | 'is' | 'increase' | 'decrease' }

const MODES = [
  { value: 'of', label: 'What is X% of Y?' },
  { value: 'is', label: 'X is what % of Y?' },
  { value: 'increase', label: 'Increase Y by X%' },
  { value: 'decrease', label: 'Decrease Y by X%' },
]

export function PercentageCalcTool() {
  const [settings, set] = useToolSettings('percentage-calc', DEFAULTS)
  const [first, setFirst] = useState('')
  const [second, setSecond] = useState('')

  const result = useMemo(() => {
    const a = parseFloat(first)
    const b = parseFloat(second)
    if (Number.isNaN(a) || Number.isNaN(b)) return null

    switch (settings.mode) {
      case 'of':
        return a / 100 * b
      case 'is':
        if (b === 0) return null
        return a / b * 100
      case 'increase':
        return b * (1 + a / 100)
      case 'decrease':
        return b * (1 - a / 100)
    }
  }, [first, second, settings.mode])

  const isInvalid = useMemo(() => {
    if (!first.trim() || !second.trim()) return 'Enter both numbers to see the result.'
    const a = parseFloat(first)
    const b = parseFloat(second)
    if (Number.isNaN(a) || Number.isNaN(b)) return 'Please enter valid numbers.'
    if (settings.mode === 'is' && b === 0) return 'Second number cannot be zero in this mode.'
    if (settings.mode === 'increase' || settings.mode === 'decrease') {
      if (b === 0) return 'Second number cannot be zero.'
    }
    return null
  }, [first, second, settings.mode])

  const formatResult = useCallback((value: number) => {
    const formatted = new Intl.NumberFormat('en-US', {
      maximumFractionDigits: 6,
    }).format(value)
    if (settings.mode === 'is') return `${formatted}%`
    return formatted
  }, [settings.mode])

  const copyResult = useCallback(() => {
    if (result === null) {
      toast.error(isInvalid ?? 'No result to copy.')
      return
    }
    void copyWithFeedback(formatResult(result))
  }, [result, formatResult, isInvalid])

  const handleClear = useCallback(() => {
    setFirst('')
    setSecond('')
    toast.success('Fields cleared.')
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All calculations happen right in this browser tab. Your numbers never leave your device." />

      <div className="space-y-2">
        <Label htmlFor="mode-select">Case</Label>
        <Select value={settings.mode} onValueChange={(v) => set({ mode: v as typeof DEFAULTS.mode })}>
          <SelectTrigger id="mode-select" className="min-h-11 w-full">
            <span>{MODES.find((m) => m.value === settings.mode)?.label}</span>
          </SelectTrigger>
        </Select>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="first-number">
            {settings.mode === 'of' ? 'Percentage (X%)' :
             settings.mode === 'is' ? 'First number (X)' :
             'Percentage change (X%)'}
          </Label>
          <Input
            id="first-number"
            type="number"
            inputMode="decimal"
            placeholder={settings.mode === 'of' ? 'e.g. 15' : settings.mode === 'is' ? 'e.g. 30' : 'e.g. 10'}
            value={first}
            onChange={(e) => setFirst(e.target.value)}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="second-number">
            {settings.mode === 'of' || settings.mode === 'is' ? 'Second number (Y)' : 'Original value (Y)'}
          </Label>
          <Input
            id="second-number"
            type="number"
            inputMode="decimal"
            placeholder="e.g. 200"
            value={second}
            onChange={(e) => setSecond(e.target.value)}
            className="min-h-11"
          />
        </div>
      </div>

      {isInvalid ? (
        <p className="text-sm text-muted-foreground" role="status">{isInvalid}</p>
      ) : result !== null ? (
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="rounded-md border bg-background p-3">
            <p className="text-xs text-muted-foreground">Result</p>
            <p className="text-lg font-semibold" data-testid="result">{formatResult(result)}</p>
          </div>
          <div className="flex gap-2">
            <Button onClick={copyResult} variant="outline" className="min-h-11 flex-1 sm:flex-none">
              Copy
            </Button>
            <TwoStepClear
              question="Clear both numbers?"
              onErase={handleClear}
              className="min-h-11 flex-1 sm:flex-none"
            />
          </div>
        </div>
      ) : (
        <div className="flex justify-end">
          <TwoStepClear
            question="Clear both numbers?"
            onErase={handleClear}
            className="min-h-11"
          />
        </div>
      )}
    </div>
  )
}
