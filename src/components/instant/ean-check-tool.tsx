'use client'

// EAN Validator — validates EAN-8 and EAN-13 barcodes by computing their
// checksum digit with standard EAN math. Everything runs in this tab using
// plain browser logic; no data is ever transmitted anywhere.

import { useCallback, useState } from 'react'
import { Check, Copy, X } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function EanCheckTool() {
  const [value, setValue] = useState('')
  const settings = useToolSettings('sow-ean-check-settings-v1', { autoCheck: true })

  const computeChecksum = useCallback((digits: string): number | null => {
    if (!/^\d+$/.test(digits)) return null
    let sum = 0
    for (let i = 0; i < digits.length; i++) {
      const d = parseInt(digits[i], 10)
      const pos = digits.length - i
      sum += pos % 2 === 0 ? d * 3 : d
    }
    return (10 - (sum % 10)) % 10
  }, [])

  const validate = useCallback((code: string) => {
    const trimmed = code.trim()
    if (!trimmed) {
      toast.error('Enter an EAN code first.')
      return { valid: false, expected: null, message: '' }
    }
    if (!/^\d+$/.test(trimmed)) {
      toast.error('EAN codes contain digits only.')
      return { valid: false, expected: null, message: '' }
    }
    if (trimmed.length !== 8 && trimmed.length !== 13) {
      toast.error('EAN codes are 8 or 13 digits long.')
      return { valid: false, expected: null, message: '' }
    }
    const payload = trimmed.slice(0, -1)
    const given = parseInt(trimmed.slice(-1), 10)
    const expected = computeChecksum(payload)
    if (expected === null) return { valid: false, expected: null, message: '' }
    const valid = expected === given
    return {
      valid,
      expected,
      message: valid
        ? `Valid ${trimmed.length === 8 ? 'EAN-8' : 'EAN-13'} — checksum ${expected} matches.`
        : `Invalid — expected checksum ${expected}, got ${given}.`,
    }
  }, [computeChecksum])

  const [result, setResult] = useState<{ valid: boolean; expected: number | null; message: string } | null>(null)

  const run = useCallback(() => {
    const res = validate(value)
    setResult(res)
  }, [value, validate])

  const handleChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const next = e.target.value.replace(/\D/g, '').slice(0, 13)
    setValue(next)
    if (settings.autoCheck && next.length >= 8) {
      const res = validate(next)
      setResult(res)
    } else if (settings.autoCheck && next.length === 0) {
      setResult(null)
    }
  }, [settings.autoCheck, validate])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. No barcode is ever sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="ean-input">EAN code</Label>
        <Input
          id="ean-input"
          inputMode="numeric"
          placeholder="e.g. 4006381333931"
          value={value}
          onChange={handleChange}
          className="min-h-11 font-mono"
        />
      </div>
      <Button onClick={run} className="min-h-11 w-full sm:w-auto">
        Validate
      </Button>
      {result && (
        <div
          className={`flex items-center gap-2 rounded-md border p-3 ${
            result.valid ? 'border-green-600 bg-green-50' : 'border-red-600 bg-red-50'
          }`}
        >
          {result.valid ? (
            <Check className="h-4 w-4 shrink-0 text-green-700" />
          ) : (
            <X className="h-4 w-4 shrink-0 text-red-700" />
          )}
          <div className="flex-1">
            <p className={`text-sm font-medium ${result.valid ? 'text-green-800' : 'text-red-800'}`}>
              {result.message}
            </p>
            {result.expected !== null && (
              <p className={`text-xs ${result.valid ? 'text-green-700' : 'text-red-700'}`}>
                Expected checksum digit: {result.expected}
              </p>
            )}
          </div>
          <Button
            variant="outline"
            size="sm"
            className="min-h-11"
            onClick={() => copyWithFeedback(result.message)}
          >
            <Copy className="mr-1 h-3 w-3" />
            Copy
          </Button>
        </div>
      )}
    </div>
  )
}
