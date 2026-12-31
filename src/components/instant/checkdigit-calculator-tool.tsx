'use client'

// Check Digit Calculator — computes the final check digit for GS1 barcodes
// (GTIN-8/12/13/14, SSCC) and national IDs (NPI, SSN). All math happens
// right here in the browser with plain JavaScript.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { format: 'gtin13' }

const FORMATS = [
  { value: 'gtin8', label: 'GTIN-8', length: 7 },
  { value: 'gtin12', label: 'GTIN-12 (UPC-A)', length: 11 },
  { value: 'gtin13', label: 'GTIN-13 (EAN-13)', length: 12 },
  { value: 'gtin14', label: 'GTIN-14', length: 13 },
  { value: 'sscc', label: 'SSCC', length: 17 },
  { value: 'npi', label: 'NPI', length: 9 },
  { value: 'ssn', label: 'SSN', length: 8 },
]

function computeCheckDigit(digits: string, format: string): string {
  const nums = digits.split('').map(Number)
  let sum = 0
  if (format === 'npi') {
    for (let i = 0; i < nums.length; i++) {
      let d = nums[i]
      if ((i + 1) % 2 === 1) d *= 2
      if (d > 9) d -= 9
      sum += d
    }
    return String((10 - (sum % 10)) % 10)
  }
  if (format === 'ssn') {
    sum = nums.reduce((a, b) => a + b, 0)
    return String((10 - (sum % 10)) % 10)
  }
  for (let i = 0; i < nums.length; i++) {
    const weight = (nums.length - i) % 2 === 0 ? 3 : 1
    sum += nums[i] * weight
  }
  return String((10 - (sum % 10)) % 10)
}

function formatDigits(raw: string): string {
  return raw.replace(/\D/g, '').slice(0, 17)
}

export function CheckdigitCalculatorTool() {
  const [digits, setDigits] = useState('')
  const [settings, set] = useToolSettings('checkdigit-calculator', DEFAULTS)

  const fmt = FORMATS.find((f) => f.value === settings.format) ?? FORMATS[2]
  const clean = formatDigits(digits)

  const result = useMemo(() => {
    if (clean.length !== fmt.length) return null
    const check = computeCheckDigit(clean, settings.format)
    return { check, full: clean + check }
  }, [clean, fmt.length, settings.format])

  const run = useCallback(() => {
    if (clean.length !== fmt.length) {
      toast.error(`Enter ${fmt.length} digits for ${fmt.label}.`)
      return
    }
    if (result) {
      copyWithFeedback(result.full)
    }
  }, [clean, fmt.length, fmt.label, result])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All check digit math happens in this tab. Nothing is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="format">Format</Label>
        <Select value={settings.format} onValueChange={(v) => set({ format: v })}>
          <SelectTrigger id="format" className="min-h-11 w-full">
            <span>{fmt.label}</span>
          </SelectTrigger>
          <SelectContent>
            {FORMATS.map((f) => (
              <SelectItem key={f.value} value={f.value}>{f.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-2">
        <Label htmlFor="digits">First digits (no check digit)</Label>
        <Input
          id="digits"
          value={clean}
          onChange={(e) => setDigits(e.target.value)}
          placeholder={`${fmt.length} digits`}
          inputMode="numeric"
          className="min-h-11 font-mono"
        />
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={run} className="min-h-11 flex-1 sm:flex-none">
          Calculate &amp; Copy
        </Button>
        {clean.length > 0 && (
          <TwoStepClear
            question="Clear all digits?"
            onErase={() => setDigits('')}
            trigger={<Button variant="outline" size="sm" className="min-h-11">Clear</Button>}
          />
        )}
      </div>
      {result && (
        <div className="rounded-md border bg-background p-4 space-y-2">
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground">Check digit:</span>
            <code className="rounded bg-muted px-2 py-1 text-lg font-bold">{result.check}</code>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground">Full number:</span>
            <code className="flex-1 break-all font-mono text-sm">{result.full}</code>
            <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(result.full)}>
              Copy
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}