'use client'

// IBAN Validator — validates IBAN structure and mod-97 checksum locally.
// Country rules are embedded; no network requests are made.

import { useCallback, useMemo, useState } from 'react'
import { Check, Copy, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const COUNTRY_LENGTHS: Record<string, number> = {
  AD: 24, AE: 23, AL: 28, AT: 20, AZ: 28, BA: 20, BE: 16, BG: 22,
  BH: 22, BR: 29, BY: 28, CH: 21, CR: 22, CY: 28, CZ: 24, DE: 22,
  DK: 18, DO: 28, EE: 20, EG: 29, ES: 24, FI: 18, FO: 18, FR: 27,
  GB: 22, GE: 22, GI: 23, GL: 18, GR: 27, GT: 28, HR: 21, HU: 28,
  IE: 22, IL: 23, IQ: 23, IS: 26, IT: 27, JO: 30, KW: 30, KZ: 20,
  LB: 28, LC: 32, LI: 21, LT: 20, LU: 20, LV: 21, MC: 27, MD: 24,
  ME: 22, MK: 19, MR: 27, MT: 31, MU: 30, NL: 18, NO: 15, PK: 24,
  PL: 28, PS: 29, PT: 25, QA: 29, RO: 24, RS: 22, SA: 24, SC: 31,
  SE: 24, SI: 19, SK: 24, SM: 27, ST: 25, SV: 28, TL: 23, TN: 24,
  TR: 26, UA: 29, VA: 22, VG: 24, XK: 20
}

function mod97(iban: string): number {
  const rearranged = iban.slice(4) + iban.slice(0, 4)
  let remainder = 0
  for (let i = 0; i < rearranged.length; i++) {
    const char = rearranged[i]
    const code = /[A-Z]/.test(char) ? char.charCodeAt(0) - 55 : parseInt(char, 10)
    remainder = (remainder * 100 + code) % 97
  }
  return remainder
}

function formatIban(iban: string): string {
  return iban.replace(/(.{4})/g, '$1 ').trim()
}

export function IbanValidatorTool() {
  const [value, setValue] = useState('')
  const settings = useToolSettings('sow-iban-validator-settings-v1', { liveCheck: true })

  const cleanValue = useMemo(() => value.replace(/\s+/g, '').toUpperCase(), [value])

  const result = useMemo(() => {
    if (!cleanValue || !settings.liveCheck) return null
    if (!/^[A-Z]{2}[0-9]{2}[A-Z0-9]{10,30}$/.test(cleanValue)) {
      return { valid: false, message: 'Invalid format: must start with 2 letters and 2 digits.' }
    }
    const country = cleanValue.slice(0, 2)
    const expectedLen = COUNTRY_LENGTHS[country]
    if (!expectedLen) {
      return { valid: false, message: 'Unknown country code: ' + country + '.' }
    }
    if (cleanValue.length !== expectedLen) {
      return { valid: false, message: country + ' IBANs must be ' + expectedLen + ' characters, got ' + cleanValue.length + '.' }
    }
    if (mod97(cleanValue) !== 1) {
      return { valid: false, message: 'Checksum failed (mod-97 is not 1).' }
    }
    return { valid: true, message: 'Valid ' + country + ' IBAN.' }
  }, [cleanValue, settings.liveCheck])

  const run = useCallback(() => {
    if (!cleanValue) {
      toast.error('Enter an IBAN first.')
      return
    }
    if (!/^[A-Z]{2}[0-9]{2}[A-Z0-9]{10,30}$/.test(cleanValue)) {
      toast.error('Invalid format: must start with 2 letters and 2 digits.')
      return
    }
    const country = cleanValue.slice(0, 2)
    const expectedLen = COUNTRY_LENGTHS[country]
    if (!expectedLen) {
      toast.error('Unknown country code: ' + country + '.')
      return
    }
    if (cleanValue.length !== expectedLen) {
      toast.error(country + ' IBANs must be ' + expectedLen + ' characters, got ' + cleanValue.length + '.')
      return
    }
    if (mod97(cleanValue) !== 1) {
      toast.error('Checksum failed (mod-97 is not 1).')
      return
    }
    toast.success('Valid ' + country + ' IBAN!')
  }, [cleanValue])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. No IBAN is ever sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="iban-input">IBAN</Label>
        <Input
          id="iban-input"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="e.g. DE89 3704 0044 0532 0130 00"
          className="min-h-11 font-mono"
          autoComplete="off"
          spellCheck={false}
        />
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={run} className="min-h-11 w-full sm:w-auto">
          Validate
        </Button>
        <Button
          variant="outline"
          className="min-h-11 w-full sm:w-auto"
          onClick={() => {
            setValue('')
            toast('Cleared')
          }}
        >
          <Trash2 className="mr-2 h-4 w-4" />
          Clear
        </Button>
      </div>
      {result && (
        <div className="space-y-3 rounded-md border bg-background p-4">
          <div className="flex items-center gap-2">
            <Badge variant={result.valid ? 'default' : 'destructive'}>
              {result.valid ? <Check className="mr-1 h-3 w-3" /> : null}
              {result.valid ? 'Valid' : 'Invalid'}
            </Badge>
            <span className="text-sm text-muted-foreground">{result.message}</span>
          </div>
          {result.valid && (
            <div className="flex items-center gap-2">
              <code className="flex-1 break-all rounded-md border bg-muted p-3 text-sm font-mono">
                {formatIban(cleanValue)}
              </code>
              <Button
                variant="outline"
                size="sm"
                className="min-h-11"
                onClick={() => copyWithFeedback(formatIban(cleanValue))}
              >
                <Copy className="mr-2 h-4 w-4" />
                Copy
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
