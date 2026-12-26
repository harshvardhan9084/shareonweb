'use client'

// Percent Change — computes (new - original) / original × 100 with direction.
// All math is pure client-side; nothing leaves this tab.

import { useCallback, useState } from 'react'
import { ArrowRight, Check, Copy } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

interface PercentResult {
  percent: number
  direction: 'increase' | 'decrease' | 'same'
}

function computePercentChange(original: number, next: number): PercentResult {
  if (!Number.isFinite(original) || !Number.isFinite(next)) {
    throw new Error('Please enter valid numbers.')
  }
  if (original === 0) {
    throw new Error('Original value cannot be zero.')
  }
  const percent = ((next - original) / Math.abs(original)) * 100
  if (!Number.isFinite(percent)) {
    throw new Error('Result is too large to display.')
  }
  const direction = percent > 0 ? 'increase' : percent < 0 ? 'decrease' : 'same'
  return { percent, direction }
}

export function PercentChangeTool() {
  const [original, setOriginal] = useState('')
  const [next, setNext] = useState('')
  const [result, setResult] = useState<PercentResult | null>(null)
  const [copied, setCopied] = useState(false)
  const [settings, setSettings] = useToolSettings('percent-change', {
    decimals: 2,
  })

  const run = useCallback(() => {
    const origNum = Number(original)
    const nextNum = Number(next)

    if (original.trim() === '' || next.trim() === '') {
      toast.error('Enter both values first.')
      return
    }
    if (original.trim() === '-' || next.trim() === '-') {
      toast.error('Please enter valid numbers.')
      return
    }

    try {
      const res = computePercentChange(origNum, nextNum)
      setResult(res)
      setCopied(false)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Something went wrong.')
    }
  }, [original, next])

  const handleCopy = useCallback(() => {
    if (!result) return
    const text = `${result.percent.toFixed(settings.decimals)}% (${result.direction})`
    copyWithFeedback(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }, [result, settings.decimals])

  const handleClear = useCallback(() => {
    setOriginal('')
    setNext('')
    setResult(null)
    setCopied(false)
  }, [])

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'Enter') {
        e.preventDefault()
        run()
      }
    },
    [run]
  )

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All calculations happen on this device. Nothing leaves your browser." />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="original-value">Original value</Label>
          <Input
            id="original-value"
            type="number"
            inputMode="decimal"
            placeholder="e.g. 100"
            value={original}
            onChange={(e) => setOriginal(e.target.value)}
            onKeyDown={handleKeyDown}
            className="min-h-11"
            autoComplete="off"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="new-value">New value</Label>
          <Input
            id="new-value"
            type="number"
            inputMode="decimal"
            placeholder="e.g. 125"
            value={next}
            onChange={(e) => setNext(e.target.value)}
            onKeyDown={handleKeyDown}
            className="min-h-11"
            autoComplete="off"
          />
        </div>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <Button onClick={run} className="min-h-11 flex-1 sm:flex-none">
          Calculate
        </Button>
        <TwoStepClear onClear={handleClear} />
      </div>

      {result && (
        <div className="relative rounded-lg border border-border bg-background p-4">
          <div className="flex items-center gap-3">
            <div className="flex-1">
              <p className="text-sm text-muted-foreground">Percent change</p>
              <p className="mt-1 text-2xl font-semibold">
                {result.percent.toFixed(settings.decimals)}%
              </p>
              <p className="mt-1 flex items-center gap-1.5 text-sm">
                <ArrowRight
                  className={`h-4 w-4 ${
                    result.direction === 'increase'
                      ? 'rotate-0 text-green-600'
                      : result.direction === 'decrease'
                        ? 'rotate-180 text-red-600'
                        : 'text-muted-foreground'
                  }`}
                  aria-hidden="true"
                />
                <span
                  className={`font-medium ${
                    result.direction === 'increase'
                      ? 'text-green-600'
                      : result.direction === 'decrease'
                        ? 'text-red-600'
                        : 'text-muted-foreground'
                  }`}
                >
                  {result.direction === 'increase'
                    ? 'Increase'
                    : result.direction === 'decrease'
                      ? 'Decrease'
                      : 'No change'}
                </span>
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              className="min-h-11"
              onClick={handleCopy}
              aria-label="Copy result"
            >
              {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              <span className="ml-2">{copied ? 'Copied' : 'Copy'}</span>
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
