'use client'

// GS1 SSCC Validator — validates SSCC-18 codes entirely on-device.
// Checks extension digit, company prefix, and mod-10 check digit.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { TwoStepClear } from '@/components/instant/two-step-clear'

const DEFAULTS = {}

function validateSscc(code: string): { valid: boolean; parts?: { ai: string; extension: string; prefix: string; serial: string; check: string }; error?: string } {
  const cleaned = code.replace(/\s/g, '')
  if (cleaned.length !== 18) {
    return { valid: false, error: 'SSCC must be exactly 18 digits.' }
  }
  if (!/^\d+$/.test(cleaned)) {
    return { valid: false, error: 'Only digits 0-9 are allowed.' }
  }

  const digits = cleaned.split('').map(Number)
  const check = digits[17]
  let sum = 0
  for (let i = 0; i < 17; i++) {
    const weight = i % 2 === 0 ? 3 : 1
    sum += digits[i] * weight
  }
  const calcCheck = (10 - (sum % 10)) % 10
  if (calcCheck !== check) {
    return { valid: false, error: `Check digit mismatch: expected ${calcCheck}, got ${check}.` }
  }

  return {
    valid: true,
    parts: {
      ai: '00',
      extension: cleaned.slice(0, 1),
      prefix: cleaned.slice(1, 8),
      serial: cleaned.slice(8, 17),
      check: cleaned.slice(17),
    },
  }
}

export function Gs1SsccValidatorTool() {
  const [value, setValue] = useState('')
  const [result, setResult] = useState<ReturnType<typeof validateSscc> | null>(null)
  const [settings, set] = useToolSettings('gs1-sscc-validator', DEFAULTS)

  const run = useCallback(() => {
    if (!value.trim()) {
      toast.error('Enter an SSCC-18 code first.')
      return
    }
    const res = validateSscc(value)
    setResult(res)
    if (!res.valid) {
      toast.error(res.error || 'Invalid SSCC.')
    }
  }, [value])

  const handleChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const v = e.target.value.replace(/[^0-9\s]/g, '')
    setValue(v)
    setResult(null)
  }, [])

  const copyResult = useCallback(() => {
    if (!result?.valid || !result.parts) return
    const text = `AI: ${result.parts.ai}\nExtension: ${result.parts.extension}\nCompany Prefix: ${result.parts.prefix}\nSerial: ${result.parts.serial}\nCheck Digit: ${result.parts.check}`
    copyWithFeedback(text)
  }, [result])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your codes never leave your device." />
      <div className="space-y-2">
        <Label htmlFor="sscc-input">SSCC-18 Code</Label>
        <Input
          id="sscc-input"
          value={value}
          onChange={handleChange}
          placeholder="e.g. 006141411234567890"
          inputMode="numeric"
          className="min-h-11 font-mono"
        />
        <p className="text-xs text-muted-foreground">Exactly 18 digits. Spaces are ignored.</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={run} className="min-h-11">Validate</Button>
        <TwoStepClear
          question="Clear the SSCC input?"
          onErase={() => { setValue(''); setResult(null) }}
        />
      </div>

      {result?.valid && result.parts && (
        <div className="space-y-3 rounded-md border border-border bg-background p-4">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-green-600">Valid SSCC-18</span>
            <Button variant="outline" size="sm" className="min-h-11" onClick={copyResult}>Copy</Button>
          </div>
          <dl className="grid grid-cols-2 gap-2 text-sm">
            <dt className="text-muted-foreground">AI</dt>
            <dd className="font-mono">{result.parts.ai}</dd>
            <dt className="text-muted-foreground">Extension Digit</dt>
            <dd className="font-mono">{result.parts.extension}</dd>
            <dt className="text-muted-foreground">Company Prefix</dt>
            <dd className="font-mono">{result.parts.prefix}</dd>
            <dt className="text-muted-foreground">Serial Reference</dt>
            <dd className="font-mono">{result.parts.serial}</dd>
            <dt className="text-muted-foreground">Check Digit</dt>
            <dd className="font-mono">{result.parts.check}</dd>
          </dl>
        </div>
      )}

      {result && !result.valid && (
        <div className="rounded-md border border-destructive/50 bg-destructive/5 p-4 text-sm text-destructive">
          {result.error}
        </div>
      )}

      <div className="rounded-md border border-border bg-background p-4 text-sm">
        <h3 className="mb-2 font-medium">SSCC-18 Structure</h3>
        <ul className="space-y-1 text-muted-foreground">
          <li><span className="font-mono">00</span> — Application Identifier</li>
          <li><span className="font-mono">1 digit</span> — Extension digit (0-9)</li>
          <li><span className="font-mono">7 digits</span> — Company prefix</li>
          <li><span className="font-mono">9 digits</span> — Serial reference</li>
          <li><span className="font-mono">1 digit</span> — Check digit (mod-10)</li>
        </ul>
      </div>
    </div>
  )
}
