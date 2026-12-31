'use client'

// IBAN Validator — validates IBAN structure and MOD-97 checksum client-side.
// All logic runs in this tab; nothing is transmitted anywhere.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {}

// Country code -> [length, bank code length, account number length]
const COUNTRY_RULES: Record<string, [number, number, number]> = {
  AD: [24, 8, 12], AE: [23, 3, 16], AL: [28, 8, 16], AT: [20, 5, 11],
  AZ: [28, 8, 16], BA: [20, 5, 11], BE: [16, 3, 9], BG: [22, 8, 10],
  BH: [22, 4, 14], BR: [29, 9, 16], BY: [28, 8, 16], CH: [21, 5, 12],
  CR: [22, 4, 14], CY: [28, 8, 16], CZ: [24, 8, 12], DE: [22, 8, 10],
  DK: [18, 4, 10], DO: [28, 8, 16], EE: [20, 4, 12], ES: [24, 8, 12],
  FI: [18, 3, 11], FO: [18, 4, 10], FR: [27, 10, 13], GB: [22, 8, 10],
  GE: [22, 4, 14], GI: [23, 8, 11], GL: [18, 4, 10], GR: [27, 7, 16],
  GT: [28, 8, 16], HR: [21, 7, 10], HU: [28, 8, 16], IE: [22, 8, 10],
  IL: [23, 8, 11], IQ: [23, 4, 15], IS: [26, 6, 16], IT: [27, 10, 13],
  JO: [30, 8, 18], KW: [30, 8, 18], KZ: [20, 5, 11], LB: [28, 8, 16],
  LC: [32, 8, 20], LI: [21, 5, 12], LT: [20, 5, 11], LU: [20, 5, 11],
  LV: [21, 4, 13], MC: [27, 10, 13], MD: [24, 4, 16], ME: [22, 4, 14],
  MK: [19, 3, 12], MR: [27, 10, 13], MT: [31, 8, 19], MU: [30, 8, 18],
  NL: [18, 4, 10], NO: [15, 4, 7], PK: [24, 8, 12], PL: [28, 8, 16],
  PS: [29, 8, 17], PT: [25, 8, 13], QA: [29, 8, 17], RO: [24, 8, 12],
  RS: [22, 4, 14], SA: [24, 4, 16], SC: [31, 8, 19], SE: [24, 4, 16],
  SI: [19, 3, 12], SK: [24, 8, 12], SM: [27, 10, 13], ST: [25, 8, 13],
  SV: [28, 8, 16], TL: [23, 4, 15], TN: [24, 4, 16], TR: [26, 8, 14],
  UA: [29, 8, 17], VA: [22, 4, 14], VG: [24, 8, 12], XK: [20, 4, 12]
}

function mod97(iban: string): number {
  const rearranged = iban.slice(4) + iban.slice(0, 4)
  let remainder = 0
  for (let i = 0; i < rearranged.length; i++) {
    const char = rearranged[i]
    const digit = char >= 'A' ? char.charCodeAt(0) - 55 : Number(char)
    remainder = (remainder * 100 + digit) % 97
  }
  return remainder
}

function validateIBAN(raw: string): { valid: boolean; country: string; reason: string } {
  const iban = raw.replace(/\s/g, '').toUpperCase()
  if (!iban) return { valid: false, country: '', reason: 'Empty input.' }
  if (!/^[A-Z]{2}[0-9]{2}[A-Z0-9]{11,30}$/.test(iban)) {
    return { valid: false, country: '', reason: 'Invalid characters or length.' }
  }
  const country = iban.slice(0, 2)
  const rules = COUNTRY_RULES[country]
  if (!rules) {
    return { valid: false, country, reason: 'Unknown country code.' }
  }
  const [expectedLen] = rules
  if (iban.length !== expectedLen) {
    return { valid: false, country, reason: `Expected ${expectedLen} characters, got ${iban.length}.` }
  }
  if (mod97(iban) !== 1) {
    return { valid: false, country, reason: 'Checksum failed (MOD-97).' }
  }
  return { valid: true, country, reason: 'Valid IBAN.' }
}

export function IbanValidatorTool() {
  const [value, setValue] = useState('')
  const [settings] = useToolSettings('iban-validator', DEFAULTS)

  const result = useMemo(() => validateIBAN(value), [value])

  const handleCopy = useCallback(() => {
    if (!value.trim()) {
      toast.error('Paste an IBAN first.')
      return
    }
    copyWithFeedback(value.trim())
  }, [value])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your IBAN never leaves your device." />
      <div className="space-y-2">
        <Label htmlFor="iban-input">IBAN</Label>
        <Input
          id="iban-input"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="e.g. DE89 3704 0044 0532 0130 00"
          className="min-h-11 font-mono"
          spellCheck={false}
          autoComplete="off"
        />
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={handleCopy} variant="outline" className="min-h-11">
          Copy
        </Button>
      </div>
      {value.trim() && (
        <div className="rounded-md border bg-background p-4 space-y-2">
          <div className="flex items-center gap-2">
            <Badge variant={result.valid ? 'default' : 'destructive'}>
              {result.valid ? 'Valid' : 'Invalid'}
            </Badge>
            {result.country && <Badge variant="outline">{result.country}</Badge>}
          </div>
          <p className="text-sm text-muted-foreground">{result.reason}</p>
        </div>
      )}
    </div>
  )
}