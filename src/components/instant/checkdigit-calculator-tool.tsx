'use client'

// Check Digit Calculator — computes check digits for GS1, GTIN, and national ID
// systems (modulus 10/11) entirely on-device. No data leaves the tab.

import { useCallback, useMemo, useState } from 'react'
import { Copy, Download } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

type Scheme = 'gtin8' | 'gtin12' | 'gtin13' | 'gtin14' | 'sscc' | 'gln' | 'upca' | 'ean13' | 'cnid' | 'cpf'

interface SchemeInfo {
  label: string
  baseLength: number
  fullLength: number
  mod: number
  weights: number[]
}

const MOD10_WEIGHTS_3 = [3, 1, 3, 1, 3, 1, 3, 1, 3, 1, 3, 1, 3, 1, 3, 1, 3]
const MOD10_WEIGHTS_2 = [2, 1, 2, 1, 2, 1, 2, 1, 2, 1, 2, 1, 2, 1, 2, 1, 2]

const SCHEMES: Record<Scheme, SchemeInfo> = {
  gtin8: { label: 'GTIN-8 (EAN-8)', baseLength: 7, fullLength: 8, mod: 10, weights: MOD10_WEIGHTS_3 },
  gtin12: { label: 'GTIN-12 (UPC-A)', baseLength: 11, fullLength: 12, mod: 10, weights: MOD10_WEIGHTS_3 },
  gtin13: { label: 'GTIN-13 (EAN-13)', baseLength: 12, fullLength: 13, mod: 10, weights: MOD10_WEIGHTS_3 },
  gtin14: { label: 'GTIN-14', baseLength: 13, fullLength: 14, mod: 10, weights: MOD10_WEIGHTS_3 },
  sscc: { label: 'SSCC', baseLength: 17, fullLength: 18, mod: 10, weights: MOD10_WEIGHTS_3 },
  gln: { label: 'GLN', baseLength: 12, fullLength: 13, mod: 10, weights: MOD10_WEIGHTS_3 },
  upca: { label: 'UPC-A (legacy)', baseLength: 11, fullLength: 12, mod: 10, weights: MOD10_WEIGHTS_3 },
  ean13: { label: 'EAN-13 (legacy)', baseLength: 12, fullLength: 13, mod: 10, weights: MOD10_WEIGHTS_3 },
  cnid: { label: 'Chinese Resident ID (18-digit)', baseLength: 17, fullLength: 18, mod: 11, weights: [7, 9, 10, 5, 8, 4, 2, 1, 6, 3, 7, 9, 10, 5, 8, 4, 2] },
  cpf: { label: 'Brazilian CPF', baseLength: 9, fullLength: 11, mod: 11, weights: [10, 9, 8, 7, 6, 5, 4, 3, 2] },
}

const CNID_CHECK = ['1', '0', 'X', '9', '8', '7', '6', '5', '4', '3', '2']

function computeCheckDigit(input: string, scheme: SchemeInfo): string | null {
  if (input.length !== scheme.baseLength) return null
  if (!/^\d+$/.test(input)) return null

  if (scheme.mod === 11) {
    let sum = 0
    for (let i = 0; i < scheme.baseLength; i++) {
      sum += parseInt(input[i], 10) * scheme.weights[i]
    }
    const remainder = sum % 11
    if (scheme.fullLength === 18) {
      return CNID_CHECK[remainder]
    }
    const digit = 11 - remainder
    return digit === 11 ? '0' : digit === 10 ? '0' : String(digit)
  }

  let sum = 0
  for (let i = 0; i < scheme.baseLength; i++) {
    const digit = parseInt(input[i], 10)
    const weight = scheme.weights[scheme.baseLength - 1 - i]
    sum += digit * weight
  }
  const remainder = sum % 10
  const check = (10 - remainder) % 10
  return String(check)
}

export function CheckdigitCalculatorTool() {
  const [settings, setSettings] = useToolSettings('checkdigit-calculator', { scheme: 'gtin13' as Scheme })
  const [scheme, setScheme] = useState<Scheme>(settings.scheme)
  const [input, setInput] = useState('')

  const info = SCHEMES[scheme]

  const result = useMemo(() => {
    if (!input) return null
    const check = computeCheckDigit(input, info)
    if (check === null) return null
    return input + check
  }, [input, info])

  const handleSchemeChange = useCallback((value: string) => {
    const s = value as Scheme
    setScheme(s)
    settings.setScheme(s)
  }, [settings])

  const handleInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const v = e.target.value.replace(/\D/g, '')
    if (v.length > info.baseLength) {
      toast.error(`Enter up to ${info.baseLength} digits (without check digit).`)
      return
    }
    setInput(v)
  }, [info.baseLength])

  const handleCopy = useCallback(() => {
    if (!result) {
      toast.error(`Enter exactly ${info.baseLength} digits first.`)
      return
    }
    copyWithFeedback(result)
  }, [result, info.baseLength])

  const handleDownload = useCallback(() => {
    if (!result) {
      toast.error(`Enter exactly ${info.baseLength} digits first.`)
      return
    }
    const content = `Scheme: ${info.label}\nInput: ${input}\nCheck digit: ${result.slice(-1)}\nFull code: ${result}\n`
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, safeFilename(`check-digit-${scheme}.txt`))
  }, [result, input, info.label, scheme])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="scheme-select">Code system</Label>
        <Select value={scheme} onValueChange={handleSchemeChange}>
          <SelectTrigger id="scheme-select" className="min-h-11 w-full">
            <SelectValue placeholder="Select a code system" />
          </SelectTrigger>
          <SelectContent>
            {Object.entries(SCHEMES).map(([key, s]) => (
              <SelectItem key={key} value={key}>{s.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-2">
        <Label htmlFor="code-input">Code without check digit ({info.baseLength} digits)</Label>
        <Input
          id="code-input"
          value={input}
          onChange={handleInputChange}
          placeholder={`e.g. ${'1'.repeat(info.baseLength)}`}
          inputMode="numeric"
          className="min-h-11 font-mono"
          aria-describedby="input-hint"
        />
        <p id="input-hint" className="text-xs text-muted-foreground">
          Only digits accepted. {info.baseLength} digits required.
        </p>
      </div>
      <div className="rounded-md border border-border p-4">
        <p className="text-sm font-medium">Check digit</p>
        <p className="mt-1 text-3xl font-bold font-mono" aria-live="polite">
          {result ? result.slice(-1) : '—'}
        </p>
        {result && (
          <p className="mt-2 text-sm text-muted-foreground">
            Full code: <span className="font-mono font-semibold text-foreground">{result}</span>
          </p>
        )}
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={handleCopy} className="min-h-11 flex-1">
          <Copy className="mr-2 h-4 w-4" /> Copy full code
        </Button>
        <Button onClick={handleDownload} variant="outline" className="min-h-11 flex-1">
          <Download className="mr-2 h-4 w-4" /> Download result
        </Button>
      </div>
    </div>
  )
}
