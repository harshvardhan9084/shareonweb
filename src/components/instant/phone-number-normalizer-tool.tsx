'use client'

// Phone Number Normalizer — normalizes a list of phone numbers into E.164 format
// when possible, using a default country code as fallback. All processing happens
// locally in the browser; no data leaves the device.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { countryCode: 'US' }

const COUNTRY_CODES: Record<string, { code: string; name: string }> = {
  US: { code: '1', name: 'United States (+1)' },
  GB: { code: '44', name: 'United Kingdom (+44)' },
  DE: { code: '49', name: 'Germany (+49)' },
  FR: { code: '33', name: 'France (+33)' },
  IN: { code: '91', name: 'India (+91)' },
  JP: { code: '81', name: 'Japan (+81)' },
  AU: { code: '61', name: 'Australia (+61)' },
  CA: { code: '1', name: 'Canada (+1)' },
  BR: { code: '55', name: 'Brazil (+55)' },
  MX: { code: '52', name: 'Mexico (+52)' },
}

type NormalizedEntry = {
  original: string
  normalized: string | null
  valid: boolean
  ambiguous: boolean
  reason: string
}

function normalizePhone(raw: string, countryCode: string): NormalizedEntry {
  const original = raw.trim()
  if (!original) return { original, normalized: null, valid: false, ambiguous: false, reason: 'Empty' }

  const hasPlus = original.startsWith('+')
  const digits = original.replace(/\D/g, '')

  if (!digits) {
    return { original, normalized: null, valid: false, ambiguous: false, reason: 'No digits found' }
  }

  const cc = COUNTRY_CODES[countryCode]?.code
  if (!cc) {
    return { original, normalized: null, valid: false, ambiguous: false, reason: 'Unknown country code' }
  }

  let nationalNumber = digits
  let countryPrefix = cc

  if (hasPlus) {
    const knownCodes = Object.values(COUNTRY_CODES).map((c) => c.code)
    const matchedCode = knownCodes.find((code) => digits.startsWith(code))
    if (matchedCode) {
      countryPrefix = matchedCode
      nationalNumber = digits.slice(matchedCode.length)
    }
  } else if (digits.length > 10 && digits.startsWith(cc)) {
    nationalNumber = digits.slice(cc.length)
  } else if (digits.length > 10 && !digits.startsWith(cc)) {
    return {
      original,
      normalized: null,
      valid: false,
      ambiguous: true,
      reason: 'Ambiguous — starts with unknown country code',
    }
  }

  const totalDigits = countryPrefix.length + nationalNumber.length
  if (totalDigits < 8 || totalDigits > 15) {
    return {
      original,
      normalized: null,
      valid: false,
      ambiguous: false,
      reason: 'Invalid length (' + totalDigits + ' digits)',
    }
  }

  if (countryPrefix === '1' && nationalNumber.length !== 10) {
    return {
      original,
      normalized: null,
      valid: false,
      ambiguous: false,
      reason: 'US/CA numbers need 10 digits',
    }
  }

  const normalized = '+' + countryPrefix + nationalNumber
  return { original, normalized, valid: true, ambiguous: false, reason: 'OK' }
}

export function PhoneNumberNormalizerTool() {
  const [value, setValue] = useState('')
  const [settings, set] = useToolSettings('phone-number-normalizer', DEFAULTS)

  const entries = useMemo(() => {
    if (!value.trim()) return []
    return value
      .split(/\n/)
      .map((line) => normalizePhone(line, settings.countryCode))
      .filter((e) => e.original)
  }, [value, settings.countryCode])

  const validCount = entries.filter((e) => e.valid).length
  const ambiguousCount = entries.filter((e) => e.ambiguous).length

  const copyAll = useCallback(async () => {
    const text = entries
      .filter((e) => e.valid && e.normalized)
      .map((e) => e.normalized)
      .join('\n')
    if (!text) {
      toast.error('No valid numbers to copy.')
      return
    }
    const ok = await copyWithFeedback(text)
    if (ok) toast.success('Copied ' + validCount + ' normalized numbers.')
  }, [entries, validCount])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your phone numbers never leave your device." />

      <div className="space-y-2">
        <Label htmlFor="country-select">Default Country Code</Label>
        <Select
          value={settings.countryCode}
          onValueChange={(v) => set({ countryCode: v })}
        >
          <SelectTrigger id="country-select" className="min-h-11 w-full sm:w-64">
            {COUNTRY_CODES[settings.countryCode]?.name ?? 'Select country'}
          </SelectTrigger>
          <SelectContent>
            {Object.entries(COUNTRY_CODES).map(([key, val]) => (
              <SelectItem key={key} value={key}>
                {val.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="phone-input">Phone Numbers (one per line)</Label>
        <textarea
          id="phone-input"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="+1 (555) 123-4567\n5551234567\n+44 20 7946 0958"
          className="min-h-40 w-full rounded-md border border-border bg-background p-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
          rows={6}
        />
      </div>

      {entries.length > 0 && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="secondary">{entries.length} total</Badge>
            <Badge variant="default" className="bg-green-600">{validCount} valid</Badge>
            {ambiguousCount > 0 && (
              <Badge variant="destructive">{ambiguousCount} ambiguous</Badge>
            )}
            <Button
              variant="outline"
              size="sm"
              className="min-h-11 ml-auto"
              onClick={copyAll}
            >
              Copy All Normalized
            </Button>
          </div>

          <div className="overflow-hidden rounded-md border border-border">
            <div className="max-h-80 overflow-auto">
              <table className="w-full text-sm">
                <thead className="bg-muted text-muted-foreground">
                  <tr>
                    <th className="px-3 py-2 text-left font-medium">Original</th>
                    <th className="px-3 py-2 text-left font-medium">Normalized</th>
                    <th className="px-3 py-2 text-left font-medium">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {entries.map((entry, i) => (
                    <tr key={i} className="border-t border-border">
                      <td className="px-3 py-2 font-mono text-xs">{entry.original}</td>
                      <td className="px-3 py-2 font-mono text-xs">
                        {entry.normalized ?? <span className="text-muted-foreground">—</span>}
                      </td>
                      <td className="px-3 py-2">
                        {entry.valid ? (
                          <Badge className="bg-green-600">Valid</Badge>
                        ) : entry.ambiguous ? (
                          <Badge variant="destructive">Ambiguous</Badge>
                        ) : (
                          <Badge variant="outline">{entry.reason}</Badge>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {!value.trim() && (
        <p className="text-sm text-muted-foreground">
          Paste phone numbers above to see normalized results.
        </p>
      )}
    </div>
  )
}
