'use client'

// IFSC Validator — checks Indian IFSC code format and bank prefix structure.
// Everything runs on this device; no data leaves your browser.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { TwoStepClear } from '@/components/instant/two-step-clear'

const DEFAULTS = { showBank: true }

// Known bank prefixes (RBI list, subset of common banks)
const BANK_PREFIXES: Record<string, string> = {
  SBIN: 'State Bank of India',
  HDFC: 'HDFC Bank',
  ICIC: 'ICICI Bank',
  AXIS: 'Axis Bank',
  KKBK: 'Kotak Mahindra Bank',
  PUNB: 'Punjab National Bank',
  BARB: 'Bank of Baroda',
  BKID: 'Bank of India',
  CBIN: 'Central Bank of India',
  CNRB: 'Canara Bank',
  CORP: 'Corporation Bank',
  IDIB: 'Indian Bank',
  INDB: 'IndusInd Bank',
  MAHB: 'Bank of Maharashtra',
  ORIX: 'Oriental Bank of Commerce',
  PSIB: 'Punjab & Sind Bank',
  SYNB: 'Syndicate Bank',
  UCBA: 'UCO Bank',
  UBIN: 'Union Bank of India',
  VIJB: 'Vijaya Bank',
  YESB: 'Yes Bank',
  FDRL: 'Federal Bank',
  IOBA: 'Indian Overseas Bank',
  JAKA: 'Jammu & Kashmir Bank',
  KARB: 'Karnataka Bank',
  KVBL: 'Karur Vysya Bank',
  LAVB: 'Laxmi Vilas Bank',
  NMGB: 'North East Small Finance Bank',
  RATN: 'RBL Bank',
  SVCB: 'Saraswat Co-operative Bank',
  SRCB: 'Saurashtra Co-operative Bank',
  TMBL: 'Tamilnad Mercantile Bank',
  UTBI: 'United Bank of India',
  UJVN: 'Ujjivan Small Finance Bank',
  BDBL: 'Bandhan Bank',
  AIRP: 'Airtel Payments Bank',
  FINO: 'Fino Payments Bank',
  IPAY: 'India Post Payments Bank',
  PAYTM: 'Paytm Payments Bank',
}

function validateIfsc(code: string): { valid: boolean; message: string; bank?: string } {
  const trimmed = code.trim().toUpperCase()
  if (!trimmed) return { valid: false, message: 'Enter an IFSC code.' }
  if (trimmed.length !== 11) {
    return { valid: false, message: 'IFSC must be exactly 11 characters.' }
  }
  if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(trimmed)) {
    return { valid: false, message: 'Format must be 4 letters, then 0, then 6 alphanumeric characters.' }
  }
  const prefix = trimmed.slice(0, 4)
  const bank = BANK_PREFIXES[prefix]
  if (!bank) {
    return { valid: true, message: 'Format is valid, but bank prefix not found in registry.', bank: undefined }
  }
  return { valid: true, message: 'Valid IFSC code.', bank }
}

export function IfscValidatorTool() {
  const [value, setValue] = useState('')
  const [result, setResult] = useState<{ valid: boolean; message: string; bank?: string } | null>(null)
  const [settings, set] = useToolSettings('ifsc-validator', DEFAULTS)

  const run = useCallback(() => {
    const res = validateIfsc(value)
    setResult(res)
    if (!res.valid) {
      toast.error(res.message)
    } else if (!res.bank) {
      toast.info(res.message)
    } else {
      toast.success(res.message)
    }
  }, [value])

  const handlePaste = useCallback((text: string) => {
    setValue(text.trim())
    setResult(null)
  }, [])

  const handleClear = useCallback(() => {
    setValue('')
    setResult(null)
  }, [])

  const resultText = result
    ? result.valid
      ? result.bank && settings.showBank
        ? `${result.message} Bank: ${result.bank}`
        : result.message
      : result.message
    : ''

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your IFSC code is checked only in this tab — it never leaves your device." />
      <div className="space-y-2">
        <Label htmlFor="ifsc-input">IFSC Code</Label>
        <Input
          id="ifsc-input"
          value={value}
          onChange={(e) => {
            setValue(e.target.value.toUpperCase())
            setResult(null)
          }}
          placeholder="e.g. SBIN0001234"
          maxLength={11}
          className="min-h-11 font-mono"
          aria-describedby="ifsc-hint"
        />
        <p id="ifsc-hint" className="text-sm text-muted-foreground">
          11 characters: 4 letters, 0, then 6 alphanumeric.
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={run} className="min-h-11 flex-1 sm:flex-none">
          Validate
        </Button>
        <TwoStepClear
          question="Clear the current IFSC code?"
          onErase={handleClear}
        />
      </div>
      <div className="flex items-center gap-2">
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={settings.showBank}
            onChange={(e) => set({ showBank: e.target.checked })}
            className="h-4 w-4"
          />
          Show bank name
        </label>
      </div>
      {result && (
        <div
          className={`rounded-md border p-3 ${
            result.valid ? 'border-green-500/50 bg-green-500/5' : 'border-red-500/50 bg-red-500/5'
          }`}
          role="status"
        >
          <p className={`font-medium ${result.valid ? 'text-green-700' : 'text-red-700'}`}>
            {result.message}
          </p>
          {result.bank && settings.showBank && (
            <p className="mt-1 text-sm text-muted-foreground">Bank: {result.bank}</p>
          )}
        </div>
      )}
      {resultText && (
        <div className="flex items-center gap-2">
          <code className="flex-1 break-all rounded-md border bg-background p-3 text-sm">{resultText}</code>
          <Button
            variant="outline"
            size="sm"
            className="min-h-11"
            onClick={() => copyWithFeedback(resultText)}
          >
            Copy
          </Button>
        </div>
      )}
    </div>
  )
}
