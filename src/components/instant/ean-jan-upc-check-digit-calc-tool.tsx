'use client'

// EAN Check Digit — computes and validates check digits for EAN-8, EAN-13,
// ISBN-13, and UPC-A codes using the standard modulo-10 algorithm. All math
// happens in the browser; no input leaves this device.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { format: 'EAN-13' }

const FORMATS = {
  'EAN-8': { length: 7, label: 'EAN-8 (7 digits)' },
  'EAN-13': { length: 12, label: 'EAN-13 (12 digits)' },
  'ISBN-13': { length: 12, label: 'ISBN-13 (12 digits)' },
  'UPC-A': { length: 11, label: 'UPC-A (11 digits)' },
}

function computeCheckDigit(digits: string): number {
  let sum = 0
  for (let i = 0; i < digits.length; i++) {
    const d = digits.charCodeAt(i) - 48
    sum += i % 2 === 0 ? d : d * 3
  }
  return (10 - (sum % 10)) % 10
}

export function EanJanUpcCheckDigitCalcTool() {
  const [settings, set] = useToolSettings('ean-jan-upc-check-digit-calc', DEFAULTS)
  const [input, setInput] = useState('')
  const [result, setResult] = useState('')
  const [history, setHistory] = useState<string[]>([])

  const fmt = FORMATS[settings.format as keyof typeof FORMATS]

  const validateInput = useCallback((text: string): string | null => {
    if (!text) return 'Enter some digits to start.'
    if (!/^\d+$/.test(text)) return 'Only digits 0–9 are allowed.'
    if (text.length !== fmt.length && text.length !== fmt.length + 1) {
      return `This format needs ${fmt.length} or ${fmt.length + 1} digits.`
    }
    return null
  }, [fmt])

  const run = useCallback(() => {
    const err = validateInput(input)
    if (err) {
      setResult('')
      toast.error(err)
      return
    }
    const full = input.length === fmt.length + 1 ? input : input + computeCheckDigit(input)
    setResult(full)
    setHistory((prev) => [full, ...prev].slice(0, 5))
    toast.success('Check digit computed.')
  }, [input, fmt, validateInput])

  const handleCopy = useCallback(() => {
    if (!result) return
    copyWithFeedback(result)
  }, [result])

  const handleClear = useCallback(() => {
    setInput('')
    setResult('')
    setHistory([])
  }, [])

  const isValidLive = useMemo(() => {
    if (!input) return true
    return validateInput(input) === null
  }, [input, validateInput])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. No digits leave your device." />
      <div className="space-y-2">
        <Label htmlFor="format-select">Barcode format</Label>
        <Select value={settings.format} onValueChange={(v) => set({ format: v })}>
          <SelectTrigger id="format-select" className="min-h-11 w-full">
            <SelectValue placeholder="Select format" />
          </SelectTrigger>
          <SelectContent>
            {Object.entries(FORMATS).map(([key, val]) => (
              <SelectItem key={key} value={key}>{val.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-2">
        <Label htmlFor="code-input">Digits (without or with check digit)</Label>
        <Input
          id="code-input"
          value={input}
          onChange={(e) => setInput(e.target.value.replace(/\D/g, '').slice(0, 14))}
          placeholder={`Enter ${fmt.length} or ${fmt.length + 1} digits`}
          className={`min-h-11 ${isValidLive ? '' : 'border-destructive'}`}
          inputMode="numeric"
          autoComplete="off"
        />
        {!isValidLive && input && (
          <p className="text-sm text-destructive">{validateInput(input)}</p>
        )}
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={run} className="min-h-11 flex-1">
          Calculate / Validate
        </Button>
        <TwoStepClear
          question="Clear input and history?"
          onErase={handleClear}
        />
      </div>
      {result && (
        <div className="space-y-2">
          <Label>Full code</Label>
          <div className="flex items-center gap-2">
            <code className="flex-1 break-all rounded-md border bg-background p-3 text-sm">{result}</code>
            <Button variant="outline" size="sm" className="min-h-11" onClick={handleCopy}>
              Copy
            </Button>
          </div>
        </div>
      )}
      {history.length > 0 && (
        <div className="space-y-2">
          <Label>Recent</Label>
          <div className="flex flex-wrap gap-2">
            {history.map((h, i) => (
              <Button
                key={i}
                variant="outline"
                size="sm"
                className="min-h-11 font-mono"
                onClick={() => {
                  setInput(h)
                  setResult(h)
                }}
              >
                {h}
              </Button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}