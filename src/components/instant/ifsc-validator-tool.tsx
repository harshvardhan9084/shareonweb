'use client'

// IFSC Validator — validates Indian IFSC codes against the official 11-character
// format and a built-in bank prefix list. Everything runs in this tab.

import { useCallback, useMemo, useState } from 'react'
import { Check, Copy, Download, X } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const BANK_PREFIXES: Record<string, string> = {
  ABNA: 'ABN AMRO Bank',
  ADCB: 'Abu Dhabi Commercial Bank',
  ALLA: 'Allahabad Bank',
  ANDB: 'Andhra Bank',
  BARB: 'Bank of Baroda',
  BARC: 'Barclays Bank',
  BDBL: 'Bandhan Bank',
  BKDN: 'Dena Bank',
  BKID: 'Bank of India',
  CBIN: 'Central Bank of India',
  CNRB: 'Canara Bank',
  CORP: 'Corporation Bank',
  CSBK: 'Catholic Syrian Bank',
  DCBL: 'DCB Bank',
  DEUT: 'Deutsche Bank',
  DLXB: 'Dhanlaxmi Bank',
  ESFB: 'Equitas Small Finance Bank',
  FDRL: 'Federal Bank',
  HDFC: 'HDFC Bank',
  HSBC: 'HSBC Bank',
  IBKL: 'IDBI Bank',
  ICIC: 'ICICI Bank',
  IDIB: 'Indian Bank',
  IDFB: 'IDFC First Bank',
  INDB: 'IndusInd Bank',
  ING: 'ING Vysya Bank',
  JAKA: 'Jammu & Kashmir Bank',
  JSFB: 'Jana Small Finance Bank',
  KARB: 'Karnataka Bank',
  KK BK: 'Kotak Mahindra Bank',
  KVBL: 'Karur Vysya Bank',
  LAVB: 'Laxmi Vilas Bank',
  MAHB: 'Bank of Maharashtra',
  NESF: 'North East Small Finance Bank',
  NUTB: 'Nutan Nagarik Sahakari Bank',
  OIBA: 'Oriental Bank of Commerce',
  ORBC: 'Oriental Bank of Commerce',
  PSIB: 'Punjab & Sind Bank',
  PUNB: 'Punjab National Bank',
  RATN: 'RBL Bank',
  SBIN: 'State Bank of India',
  SBMY: 'State Bank of Mysore',
  SBTR: 'State Bank of Travancore',
  SCBL: 'Standard Chartered Bank',
  SIB: 'South Indian Bank',
  SRCB: 'Saraswat Bank',
  SYNB: 'Syndicate Bank',
  TMBL: 'Tamilnad Mercantile Bank',
  UCBA: 'UCO Bank',
  UJVN: 'Ujjivan Small Finance Bank',
  UOVB: 'United Overseas Bank',
  UTBI: 'United Bank of India',
  UTIB: 'Axis Bank',
  VIJB: 'Vijaya Bank',
  YESB: 'YES Bank',
  ZBLA: 'Zoroastrian Cooperative Bank'
}

interface IfscValidation {
  valid: boolean
  bank: string
  parts: { label: string; value: string; ok: boolean }[]
  error: string
}

function validateIfsc(code: string): IfscValidation {
  const trimmed = code.trim().toUpperCase()
  const parts = [
    { label: 'First 4 (Bank)', value: trimmed.slice(0, 4), ok: true },
    { label: '5th (Zero)', value: trimmed.slice(4, 5), ok: true },
    { label: 'Last 6 (Branch)', value: trimmed.slice(5), ok: true }
  ]

  if (!trimmed) return { valid: false, bank: '', parts, error: 'Please enter an IFSC code.' }
  if (trimmed.length !== 11) return { valid: false, bank: '', parts, error: 'IFSC must be exactly 11 characters.' }
  if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(trimmed)) return { valid: false, bank: '', parts, error: 'Invalid format: 4 letters, 0, then 6 alphanumerics.' }

  const bankPrefix = trimmed.slice(0, 4)
  const bank = BANK_PREFIXES[bankPrefix]
  if (!bank) return { valid: false, bank: '', parts, error: 'Unknown bank prefix — check the first four letters.' }

  parts[0].ok = true
  parts[1].ok = true
  parts[2].ok = true
  return { valid: true, bank, parts, error: '' }
}

export function IfscValidatorTool() {
  const [value, setValue] = useState('')
  const [settings, setSettings] = useToolSettings('ifsc-validator', { liveCheck: true })

  const validation = useMemo(() => validateIfsc(value), [value])

  const handleChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setValue(e.target.value)
  }, [])

  const handleCopy = useCallback(() => {
    if (!validation.valid) {
      toast.error(validation.error)
      return
    }
    const report = `IFSC: ${value.trim().toUpperCase()}\nBank: ${validation.bank}\nStatus: Valid\nFormat: ${validation.parts.map(p => p.value).join(' - ')}\nGenerated locally in this tab.`
    copyWithFeedback(report)
  }, [validation, value])

  const handleDownload = useCallback(() => {
    if (!validation.valid) {
      toast.error(validation.error)
      return
    }
    const report = `IFSC Validator Report\n=====================\nIFSC Code: ${value.trim().toUpperCase()}\nBank Name: ${validation.bank}\nStatus: Valid\nFormat Breakdown:\n  Bank Prefix: ${validation.parts[0].value}\n  Zero Character: ${validation.parts[1].value}\n  Branch Code: ${validation.parts[2].value}\n\nGenerated entirely on this device.`
    const blob = new Blob([report], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, safeFilename('ifsc-validation-report.txt'))
    toast.success('Report downloaded')
  }, [validation, value])

  const showResult = settings.liveCheck ? true : !!value.trim()

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. No code is sent to any server." />
      <div className="space-y-2">
        <Label htmlFor="ifsc-input">IFSC Code</Label>
        <Input
          id="ifsc-input"
          value={value}
          onChange={handleChange}
          placeholder="e.g. HDFC0001234"
          className="min-h-11 font-mono uppercase"
          maxLength={11}
          autoComplete="off"
          spellCheck={false}
        />
      </div>

      {showResult && (
        <Card>
          <CardContent className="space-y-3 pt-4">
            {validation.valid ? (
              <>
                <div className="flex items-center gap-2">
                  <Badge variant="default" className="bg-green-600 text-white">
                    <Check className="mr-1 h-3 w-3" /> Valid
                  </Badge>
                  <span className="text-sm font-medium">{validation.bank}</span>
                </div>
                <Separator />
                <div className="space-y-1">
                  {validation.parts.map((part, i) => (
                    <div key={i} className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">{part.label}</span>
                      <code className="font-mono">{part.value || '—'}</code>
                    </div>
                  ))}
                </div>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <Button onClick={handleCopy} variant="outline" className="min-h-11 flex-1">
                    <Copy className="mr-2 h-4 w-4" /> Copy Report
                  </Button>
                  <Button onClick={handleDownload} variant="outline" className="min-h-11 flex-1">
                    <Download className="mr-2 h-4 w-4" /> Download
                  </Button>
                </div>
              </>
            ) : (
              <div className="flex items-start gap-2">
                <X className="mt-0.5 h-4 w-4 text-red-500" />
                <p className="text-sm text-red-600">{validation.error}</p>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  )
}