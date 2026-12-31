'use client'

// ISBN Validator — validates ISBN-10 and ISBN-13 numbers by computing
// their checksums locally. Shows the step-by-step math for each format.
// Everything runs in this tab; no data leaves the device.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { TwoStepClear } from '@/components/instant/two-step-clear'

const DEFAULTS = { clearOnRun: false }

interface IsbnResult {
  valid: boolean
  format: string
  steps: string[]
  verdict: string
}

function normalizeIsbn(raw: string): string {
  return raw.replace(/[^0-9Xx]/g, '').toUpperCase()
}

function validateIsbn10(digits: string): IsbnResult | null {
  if (digits.length !== 10) return null
  const steps: string[] = []
  steps.push('ISBN-10 check: multiply each of the first 9 digits by its position (1–9) and sum them.')
  let sum = 0
  for (let i = 0; i < 9; i++) {
    const d = parseInt(digits[i], 10)
    sum += d * (i + 1)
    steps.push(`${d} × ${i + 1} = ${d * (i + 1)} (running total ${sum})`)
  }
  const checkChar = digits[9]
  const check = checkChar === 'X' ? 10 : parseInt(checkChar, 10)
  if (isNaN(check)) return { valid: false, format: 'ISBN-10', steps, verdict: 'Invalid check character.' }
  sum += check * 10
  steps.push(`Check digit ${checkChar} × 10 = ${check * 10} (total ${sum})`)
  const valid = sum % 11 === 0
  steps.push(`Total ${sum} ÷ 11 leaves remainder ${sum % 11} → ${valid ? 'valid' : 'invalid'}.`)
  return { valid, format: 'ISBN-10', steps, verdict: valid ? 'Valid ISBN-10' : 'Invalid ISBN-10' }
}

function validateIsbn13(digits: string): IsbnResult | null {
  if (digits.length !== 13) return null
  const steps: string[] = []
  steps.push('ISBN-13 check: multiply digits in odd positions by 1 and even positions by 3, then sum.')
  let sum = 0
  for (let i = 0; i < 12; i++) {
    const d = parseInt(digits[i], 10)
    const w = i % 2 === 0 ? 1 : 3
    sum += d * w
    steps.push(`${d} × ${w} = ${d * w} (running total ${sum})`)
  }
  const check = parseInt(digits[12], 10)
  if (isNaN(check)) return { valid: false, format: 'ISBN-13', steps, verdict: 'Invalid check digit.' }
  const mod = sum % 10
  const expected = (10 - mod) % 10
  steps.push(`Sum ${sum} mod 10 = ${mod}; expected check digit = ${expected}.`)
  const valid = check === expected
  steps.push(`Your check digit is ${check} → ${valid ? 'matches' : 'does not match'}.`)
  return { valid, format: 'ISBN-13', steps, verdict: valid ? 'Valid ISBN-13' : 'Invalid ISBN-13' }
}

export function IsbnCheckTool() {
  const [value, setValue] = useState('')
  const [result, setResult] = useState<IsbnResult | null>(null)
  const [settings, set] = useToolSettings('isbn-check', DEFAULTS)

  const normalized = useMemo(() => normalizeIsbn(value), [value])

  const run = useCallback(() => {
    if (!value.trim()) {
      toast.error('Enter an ISBN number first.')
      return
    }
    const digits = normalizeIsbn(value)
    if (!digits) {
      toast.error('ISBN must contain only digits (and X for ISBN-10).')
      return
    }
    const r = digits.length === 10 ? validateIsbn10(digits) : digits.length === 13 ? validateIsbn13(digits) : null
    if (!r) {
      toast.error('ISBN must be 10 or 13 digits.')
      return
    }
    setResult(r)
    if (settings.clearOnRun) setValue('')
  }, [value, settings.clearOnRun])

  const clearAll = useCallback(() => {
    setValue('')
    setResult(null)
  }, [])

  const copyResult = useCallback(() => {
    if (!result) return
    const text = `${result.verdict}\n${result.steps.join('\n')}`
    copyWithFeedback(text)
  }, [result])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Checksum math runs entirely in this tab — no ISBN is ever transmitted." />
      <div className="space-y-2">
        <Label htmlFor="isbn-input">ISBN number</Label>
        <Input
          id="isbn-input"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="e.g. 9780306406157"
          className="min-h-11 font-mono"
          inputMode="text"
          autoComplete="off"
        />
        <p className="text-xs text-muted-foreground">
          {normalized ? `${normalized.length} digits detected` : 'Type or paste an ISBN-10 or ISBN-13.'}
        </p>
      </div>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <Button onClick={run} className="min-h-11 w-full sm:w-auto">
          Validate
        </Button>
        <TwoStepClear
          question="Clear the input and result?"
          onErase={clearAll}
          trigger={<Button variant="outline" className="min-h-11 w-full sm:w-auto">Clear</Button>}
        />
      </div>
      {result && (
        <div className="space-y-3 rounded-lg border bg-background p-4">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={result.valid ? 'default' : 'destructive'}>{result.verdict}</Badge>
            <Badge variant="outline">{result.format}</Badge>
          </div>
          <Separator />
          <ol className="space-y-1 text-sm text-muted-foreground">
            {result.steps.map((s, i) => (
              <li key={i} className="flex gap-2">
                <span className="shrink-0 font-mono text-xs">{i + 1}.</span>
                <span className="break-words">{s}</span>
              </li>
            ))}
          </ol>
          <Separator />
          <Button variant="outline" size="sm" className="min-h-11 w-full sm:w-auto" onClick={copyResult}>
            Copy result
          </Button>
        </div>
      )}
    </div>
  )
}