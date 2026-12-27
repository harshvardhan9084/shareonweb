'use client'

// UPC Validator — validates UPC-A barcodes and computes check digits.
// Everything runs in the browser: the check digit algorithm is pure arithmetic.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { copyWithFeedback, PrivacyStrip, DownloadAllButton } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {}

function cleanCode(raw: string): string {
  return raw.replace(/[\s-]/g, '')
}

function isValidUpc(code: string): boolean {
  return /^\d{12}$/.test(code)
}

function computeCheckDigit(first11: string): string {
  let odd = 0
  let even = 0
  for (let i = 0; i < 11; i++) {
    const d = parseInt(first11[i], 10)
    if (i % 2 === 0) odd += d
    else even += d
  }
  const total = odd * 3 + even
  return String((10 - (total % 10)) % 10)
}

export function UpcCheckTool() {
  const [input, setInput] = useState('')
  const [result, setResult] = useState<{ valid: boolean; code: string; checkDigit: string; breakdown: string[] } | null>(null)
  const [settings] = useToolSettings('upc-check', DEFAULTS)

  const run = useCallback(() => {
    const cleaned = cleanCode(input)
    if (!cleaned) {
      toast.error('Enter a UPC code first.')
      return
    }
    if (!/^\d+$/.test(cleaned)) {
      toast.error('UPC codes contain digits only.')
      return
    }
    if (cleaned.length !== 12 && cleaned.length !== 11) {
      toast.error('UPC-A must have 11 or 12 digits.')
      return
    }
    if (cleaned.length === 12) {
      if (!isValidUpc(cleaned)) {
        toast.error('Invalid UPC-A code.')
        return
      }
      const checkDigit = cleaned[11]
      const expected = computeCheckDigit(cleaned.slice(0, 11))
      const valid = checkDigit === expected
      setResult({ valid, code: cleaned, checkDigit, breakdown: [
        `Number system: ${cleaned[0]}`,
        `Manufacturer: ${cleaned.slice(1, 6)}`,
        `Product: ${cleaned.slice(6, 11)}`,
        `Check digit: ${checkDigit} (expected ${expected})`,
      ] })
    } else {
      const checkDigit = computeCheckDigit(cleaned)
      const full = cleaned + checkDigit
      setResult({ valid: true, code: full, checkDigit, breakdown: [
        `Number system: ${cleaned[0]}`,
        `Manufacturer: ${cleaned.slice(1, 6)}`,
        `Product: ${cleaned.slice(6, 11)}`,
        `Computed check digit: ${checkDigit}`,
      ] })
      toast.success('Check digit computed.')
    }
  }, [input])

  const downloadFile = useCallback(() => {
    if (!result) return []
    const text = `UPC-A: ${result.code}\nValid: ${result.valid ? 'yes' : 'no'}\nCheck digit: ${result.checkDigit}\n${result.breakdown.join('\n')}\n`
    const blob = new Blob([text], { type: 'text/plain' })
    return [{ name: 'upc-result.txt', blob }]
  }, [result])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="upc-input">UPC-A code</Label>
        <Input
          id="upc-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="e.g. 036000291452 or 03600029145"
          className="min-h-11"
          inputMode="numeric"
        />
      </div>
      <Button onClick={run} className="min-h-11 w-full sm:w-auto">Validate</Button>
      {result && (
        <div className="space-y-3">
          <div className={`rounded-md border p-3 ${result.valid ? 'border-green-500' : 'border-red-500'}`}>
            <p className="font-medium">
              {result.valid ? '✓ Valid UPC-A' : '✗ Invalid UPC-A'}
            </p>
            <p className="mt-1 font-mono text-sm">{result.code}</p>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
              {result.breakdown.map((line) => <li key={line}>{line}</li>)}
            </ul>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(result.code)}>
              Copy code
            </Button>
            <DownloadAllButton files={downloadFile()} archiveName="upc-result.zip" />
          </div>
        </div>
      )}
    </div>
  )
}
