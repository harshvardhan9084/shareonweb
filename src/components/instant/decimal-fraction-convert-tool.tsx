'use client'

// Decimal to Fraction Converter — Converts decimals and repeating decimals to
// simplest fractions, continued fractions, and percentages. Runs fully on-device.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { DownloadAllButton, PrivacyStrip, copyWithFeedback } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { precision: 12 }

interface FractionResult {
  fraction: string
  continued: string
  percent: string
}

interface HistoryEntry {
  name: string
  blob: Blob
}

function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b)
}

function parseDecimal(input: string): { numerator: number; denominator: number } | null {
  const trimmed = input.trim()
  if (!trimmed) return null

  // Repeating decimal with ellipsis or vinculum: 0.333… or 0.3̅
  const repeatMatch = trimmed.match(/^(\d+)?\.(\d*?)(\d)(?:…|\.\.\.|\u0305)$/)
  if (repeatMatch) {
    const whole = parseInt(repeatMatch[1] || '0', 10)
    const nonRepeat = repeatMatch[2]
    const repeatDigit = repeatMatch[3]
    const nonRepeatLen = nonRepeat.length
    const totalLen = nonRepeatLen + 1
    const numerator = whole * Math.pow(10, totalLen) + parseInt(nonRepeat + repeatDigit, 10) - (whole * Math.pow(10, nonRepeatLen) + (nonRepeat ? parseInt(nonRepeat, 10) : 0))
    const denominator = Math.pow(10, totalLen) - Math.pow(10, nonRepeatLen)
    return { numerator, denominator }
  }

  const decimalMatch = trimmed.match(/^-?\d+\.\d+$|^-?\d+$/)
  if (!decimalMatch) return null

  if (trimmed.includes('.')) {
    const [wholePart, fracPart] = trimmed.split('.')
    const sign = wholePart.startsWith('-') ? -1 : 1
    const whole = Math.abs(parseInt(wholePart, 10))
    const frac = parseInt(fracPart, 10)
    const denom = Math.pow(10, fracPart.length)
    const num = sign * (whole * denom + frac)
    return { numerator: num, denominator: denom }
  }

  return { numerator: parseInt(trimmed, 10), denominator: 1 }
}

function fractionToString(num: number, den: number): string {
  const g = gcd(Math.abs(num), den)
  const n = num / g
  const d = den / g
  return d === 1 ? `${n}` : `${n}/${d}`
}

function continuedFraction(num: number, den: number): string {
  const parts: number[] = []
  let n = Math.abs(num)
  let d = den
  while (d !== 0 && parts.length < 10) {
    const q = Math.floor(n / d)
    parts.push(q)
    const r = n % d
    n = d
    d = r
  }
  const prefix = num < 0 ? '-' : ''
  return prefix + '[' + parts.join('; ') + ']'
}

function convert(input: string): FractionResult | null {
  const parsed = parseDecimal(input)
  if (!parsed || parsed.denominator === 0) return null
  const { numerator, denominator } = parsed
  const fraction = fractionToString(numerator, denominator)
  const continued = continuedFraction(numerator, denominator)
  const percent = ((numerator / denominator) * 100).toFixed(2) + '%'
  return { fraction, continued, percent }
}

export function DecimalFractionConvertTool() {
  const [value, setValue] = useState('')
  const [result, setResult] = useState<FractionResult | null>(null)
  const [history, setHistory] = useState<HistoryEntry[]>([])
  const [settings] = useToolSettings('decimal-fraction-convert', DEFAULTS)

  const run = useCallback(() => {
    const out = convert(value)
    if (!out) {
      toast.error('Enter a valid decimal like 0.75 or 0.333…')
      setResult(null)
      return
    }
    setResult(out)
    const blob = new Blob([`${value} = ${out.fraction} (${out.percent})`], { type: 'text/plain' })
    setHistory((prev) => {
      const next = [...prev, { name: `${value}.txt`, blob }]
      return next.slice(-20)
    })
  }, [value])

  const clear = useCallback(() => {
    setValue('')
    setResult(null)
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All conversion math happens in this tab. Your numbers never leave your device." />
      <div className="space-y-2">
        <Label htmlFor="decimal-input">Decimal number</Label>
        <Input
          id="decimal-input"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="e.g. 0.75 or 0.333…"
          className="min-h-11 font-mono"
        />
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={run} className="min-h-11 flex-1">Convert</Button>
        <TwoStepClear
          question="Clear the input?"
          onErase={clear}
        />
      </div>
      {result && (
        <div className="space-y-3">
          <div className="rounded-md border bg-background p-4 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm text-muted-foreground">Fraction</span>
              <code className="text-lg font-semibold">{result.fraction}</code>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm text-muted-foreground">Continued fraction</span>
              <code className="text-sm">{result.continued}</code>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm text-muted-foreground">Approximate</span>
              <span className="text-sm">{result.percent}</span>
            </div>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button
              variant="outline"
              className="min-h-11 flex-1"
              onClick={() => copyWithFeedback(`${value} = ${result.fraction} (${result.percent})`)}
            >
              Copy
            </Button>
            {history.length > 0 && (
              <DownloadAllButton files={history} archiveName="decimal-fractions.zip" />
            )}
          </div>
        </div>
      )}
    </div>
  )
}
