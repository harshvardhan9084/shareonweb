'use client'

// UPC Validator — validates UPC-A barcodes and computes check digits
// entirely in the browser. No data leaves this device.

import { useCallback, useMemo, useState } from 'react'
import { Check, Copy, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { PrivacyStrip, copyWithFeedback } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function UpcCheckTool() {
  const [value, setValue] = useState('')
  const [checked, setChecked] = useState(false)
  const [settings, setSettings] = useToolSettings('upc-check', { autoValidate: true })

  const clean = useMemo(() => value.replace(/[^0-9]/g, '').slice(0, 12), [value])

  const computeCheckDigit = useCallback((digits: string): number => {
    let sum = 0
    for (let i = 0; i < digits.length; i++) {
      const d = digits.charCodeAt(i) - 48
      sum += i % 2 === 0 ? d * 3 : d
    }
    return (10 - (sum % 10)) % 10
  }, [])

  const validate = useCallback((code: string): { valid: boolean; checkDigit: number; message: string } => {
    if (code.length === 11) {
      const cd = computeCheckDigit(code)
      return { valid: true, checkDigit: cd, message: `Check digit for ${code} is ${cd}.` }
    }
    if (code.length === 12) {
      const cd = computeCheckDigit(code.slice(0, 11))
      const actual = code.charCodeAt(11) - 48
      if (cd === actual) {
        return { valid: true, checkDigit: cd, message: 'This is a valid UPC-A code.' }
      }
      return { valid: false, checkDigit: actual, message: `Invalid UPC: check digit should be ${cd}, found ${actual}.` }
    }
    return { valid: false, checkDigit: -1, message: 'Enter 11 or 12 digits.' }
  }, [computeCheckDigit])

  const result = useMemo(() => {
    if (!checked || clean.length < 11) return null
    return validate(clean)
  }, [checked, clean, validate])

  const run = useCallback(() => {
    if (clean.length < 11) {
      toast.error('Enter at least 11 digits.')
      return
    }
    setChecked(true)
    const res = validate(clean)
    if (!res.valid) toast.error(res.message)
  }, [clean, validate])

  const handleChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setValue(e.target.value)
    setChecked(false)
  }, [])

  const clear = useCallback(() => {
    setValue('')
    setChecked(false)
  }, [])

  const fullCode = useMemo(() => {
    if (!result || !result.valid || clean.length === 12) return clean
    return clean + result.checkDigit
  }, [clean, result])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. No barcode data leaves your device." />
      <div className="space-y-2">
        <Label htmlFor="upc-input">UPC-A code</Label>
        <div className="flex gap-2">
          <Input
            id="upc-input"
            value={clean}
            onChange={handleChange}
            placeholder="e.g. 036000291452"
            inputMode="numeric"
            className="min-h-11 flex-1"
            aria-label="UPC-A code input"
          />
          <Button variant="outline" size="icon" className="min-h-11 min-w-11" onClick={clear} aria-label="Clear input">
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </div>
      <Button onClick={run} className="min-h-11 w-full sm:w-auto">Validate</Button>
      {result && (
        <div className="rounded-md border border-border bg-background p-4 space-y-3">
          <div className={`flex items-center gap-2 ${result.valid ? 'text-green-600' : 'text-red-600'}`}>
            {result.valid ? <Check className="h-5 w-5" /> : <span className="text-lg font-bold">✕</span>}
            <p className="text-sm font-medium">{result.message}</p>
          </div>
          {result.valid && clean.length === 11 && (
            <div className="flex items-center gap-2">
              <code className="flex-1 break-all rounded-md bg-muted p-3 text-sm">{fullCode}</code>
              <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(fullCode)}>
                <Copy className="mr-2 h-4 w-4" /> Copy
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
