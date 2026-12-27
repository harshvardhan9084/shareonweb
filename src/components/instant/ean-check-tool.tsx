'use client'

// EAN Validator — validates EAN-8/EAN-13 barcodes by recomputing the
// checksum digit locally. All logic runs in the browser; no data leaves
// this device.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { copyWithFeedback, PrivacyStrip, PasteButton } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { autoRun: true }

function computeCheckDigit(digits: string): number | null {
  if (!/^\d+$/.test(digits)) return null
  const sum = [...digits].reduce((acc, ch, i) => {
    const d = Number(ch)
    return acc + (i % 2 === 0 ? d : d * 3)
  }, 0)
  return (10 - (sum % 10)) % 10
}

function validateEan(input: string): { valid: boolean; type: string; message: string; checkDigit: number | null } {
  const cleaned = input.replace(/\s+/g, '')
  if (cleaned.length === 0) {
    return { valid: false, type: '', message: 'Please enter a barcode.', checkDigit: null }
  }
  if (!/^\d+$/.test(cleaned)) {
    return { valid: false, type: '', message: 'Only digits are allowed (spaces are ignored).', checkDigit: null }
  }
  if (cleaned.length !== 8 && cleaned.length !== 13) {
    return { valid: false, type: '', message: 'Length must be 8 (EAN-8) or 13 (EAN-13).', checkDigit: null }
  }
  const type = cleaned.length === 8 ? 'EAN-8' : 'EAN-13'
  const body = cleaned.slice(0, -1)
  const expected = computeCheckDigit(body)
  const actual = Number(cleaned.slice(-1))
  if (expected !== actual) {
    return { valid: false, type, message: `Checksum mismatch — expected ${expected}, got ${actual}.`, checkDigit: expected }
  }
  return { valid: true, type, message: 'Checksum is valid.', checkDigit: expected }
}

export function EanCheckTool() {
  const [value, setValue] = useState('')
  const [settings, set] = useToolSettings('ean-check', DEFAULTS)

  const result = useMemo(() => (value.trim() ? validateEan(value) : null), [value])

  const handlePaste = useCallback((text: string) => {
    setValue(text.trim())
  }, [])

  const handleClear = useCallback(() => {
    setValue('')
    toast.info('Input cleared.')
  }, [])

  const handleCopy = useCallback(() => {
    if (!result) return
    const text = result.valid
      ? `${result.type}: ${value.trim()} — valid`
      : `${result.type || 'EAN'}: ${value.trim()} — invalid (${result.message})`
    copyWithFeedback(text)
  }, [result, value])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All validation math happens in this tab. Nothing is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="ean-input">EAN-8 or EAN-13 code</Label>
        <Input
          id="ean-input"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="e.g. 4006381333931"
          inputMode="numeric"
          className="min-h-11 font-mono"
        />
        <div className="flex flex-wrap gap-2">
          <PasteButton target="EAN input" onPaste={handlePaste} />
          <TwoStepClear
            question="Clear the EAN input?"
            onErase={handleClear}
            confirmLabel="Clear"
            keepLabel="Cancel"
          />
        </div>
      </div>

      <div className="flex items-center gap-2">
        <Label htmlFor="auto-run" className="text-sm">Live validation</Label>
        <input
          id="auto-run"
          type="checkbox"
          checked={settings.autoRun}
          onChange={(e) => set({ autoRun: e.target.checked })}
          className="h-5 w-5 accent-foreground"
        />
      </div>

      {result && (
        <div className={`rounded-lg border p-4 ${result.valid ? 'border-green-500/50 bg-green-500/5' : 'border-red-500/50 bg-red-500/5'}`}>
          <div className="flex items-center gap-2">
            <Badge variant={result.valid ? 'default' : 'destructive'} className="min-h-6">
              {result.valid ? 'Valid' : 'Invalid'}
            </Badge>
            <span className="text-sm font-medium">{result.type}</span>
          </div>
          <p className="mt-2 text-sm text-muted-foreground">{result.message}</p>
          {!result.valid && result.checkDigit !== null && (
            <p className="mt-1 text-sm">
              Correct check digit: <code className="font-mono font-semibold">{result.checkDigit}</code>
            </p>
          )}
          <Button variant="outline" size="sm" className="mt-3 min-h-11" onClick={handleCopy}>
            Copy result
          </Button>
        </div>
      )}

      {!result && value && (
        <p className="text-sm text-muted-foreground">Enter at least one digit to validate.</p>
      )}
    </div>
  )
}