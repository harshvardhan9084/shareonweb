'use client'

// Luhn Validator — validates card, IMEI, and ID numbers using the Luhn
// checksum algorithm. Everything is computed on-device with plain JS.

import { useCallback, useState } from 'react'
import { Check, Copy, X, Eraser } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function LuhnValidatorTool() {
  const [value, setValue] = useState('')
  const settings = useToolSettings('sow-luhn-validator-settings-v1', { live: true })

  const luhnCheck = useCallback((raw: string): { valid: boolean; sum: number; checkDigit: number } => {
    const digits = raw.replace(/[\s-]/g, '')
    if (!/^\d{2,}$/.test(digits)) return { valid: false, sum: 0, checkDigit: 0 }
    const nums = digits.split('').map(Number)
    const checkDigit = nums[nums.length - 1]
    let sum = 0
    for (let i = nums.length - 2; i >= 0; i--) {
      let d = nums[i]
      if ((nums.length - 1 - i) % 2 === 1) {
        d *= 2
        if (d > 9) d -= 9
      }
      sum += d
    }
    const valid = (sum + checkDigit) % 10 === 0
    return { valid, sum: sum + checkDigit, checkDigit }
  }, [])

  const result = settings.live && value ? luhnCheck(value) : null

  const handleClear = useCallback(() => {
    setValue('')
    toast.info('Input cleared.')
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="luhn-input">Number to validate</Label>
        <Input
          id="luhn-input"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="e.g. 4532 0112 3456 7890"
          className="min-h-11 font-mono"
          inputMode="numeric"
          autoComplete="off"
        />
        <p className="text-xs text-muted-foreground">Spaces and dashes are ignored.</p>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={handleClear} variant="outline" className="min-h-11 flex-1">
          <Eraser className="mr-2 h-4 w-4" /> Clear
        </Button>
      </div>

      {result && (
        <div className="space-y-3 rounded-md border bg-background p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-medium">Result</span>
            {result.valid ? (
              <Badge className="bg-emerald-600 text-white">
                <Check className="mr-1 h-3 w-3" /> Valid
              </Badge>
            ) : (
              <Badge variant="destructive">
                <X className="mr-1 h-3 w-3" /> Invalid
              </Badge>
            )}
          </div>
          <dl className="grid grid-cols-2 gap-2 text-sm">
            <div>
              <dt className="text-muted-foreground">Luhn sum</dt>
              <dd className="font-mono">{result.sum}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Check digit</dt>
              <dd className="font-mono">{result.checkDigit}</dd>
            </div>
          </dl>
          <Button
            variant="outline"
            size="sm"
            className="min-h-11 w-full"
            onClick={() => copyWithFeedback(result.valid ? 'Valid Luhn checksum' : 'Invalid Luhn checksum')}
          >
            <Copy className="mr-2 h-4 w-4" /> Copy result
          </Button>
        </div>
      )}

      {!result && value && (
        <p className="text-sm text-muted-foreground">
          Enter a number with at least 2 digits to validate.
        </p>
      )}
    </div>
  )
}