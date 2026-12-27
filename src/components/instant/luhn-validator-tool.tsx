'use client'

// Luhn Validator — validates credit cards, IMEI numbers, and ID numbers
// using the Luhn checksum algorithm. Everything runs in this tab.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {}

function luhnCheck(num: string): boolean {
  const digits = num.replace(/\s/g, '')
  if (!/^\d+$/.test(digits)) return false
  let sum = 0
  let double = false
  for (let i = digits.length - 1; i >= 0; i--) {
    let d = parseInt(digits[i], 10)
    if (double) {
      d *= 2
      if (d > 9) d -= 9
    }
    sum += d
    double = !double
  }
  return sum % 10 === 0
}

export function LuhnValidatorTool() {
  const [value, setValue] = useState('')
  const [result, setResult] = useState<boolean | null>(null)
  const [settings, set] = useToolSettings('luhn-validator', DEFAULTS)

  const run = useCallback(() => {
    const clean = value.replace(/\s/g, '')
    if (!clean) {
      toast.error('Enter a number to validate.')
      setResult(null)
      return
    }
    if (!/^\d+$/.test(clean)) {
      toast.error('Only digits and spaces are allowed.')
      setResult(null)
      return
    }
    setResult(luhnCheck(clean))
  }, [value])

  const checkDigit = value.replace(/\s/g, '').slice(-1)

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your numbers never leave your device." />
      <div className="space-y-2">
        <Label htmlFor="luhn-input">Number to validate</Label>
        <Input
          id="luhn-input"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="e.g. 4532 0112 3456 7890"
          className="min-h-11 font-mono"
          inputMode="numeric"
        />
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={run} className="min-h-11">Validate</Button>
        <TwoStepClear
          onErase={() => { setValue(''); setResult(null) }}
          question="Clear the input?"
        />
      </div>
      {result !== null && (
        <div className="space-y-3 rounded-md border p-4">
          <div className="flex items-center gap-2">
            <Badge variant={result ? 'default' : 'destructive'}>
              {result ? 'Valid' : 'Invalid'}
            </Badge>
            <span className="text-sm text-muted-foreground">
              {result ? 'This number passes the Luhn checksum.' : 'This number fails the Luhn checksum.'}
            </span>
          </div>
          {checkDigit && (
            <div className="text-sm text-muted-foreground">
              Check digit: <span className="font-mono text-foreground">{checkDigit}</span>
            </div>
          )}
          <Button
            variant="outline"
            size="sm"
            className="min-h-11"
            onClick={() => copyWithFeedback(result ? 'Valid' : 'Invalid')}
          >
            Copy result
          </Button>
        </div>
      )}
      <div className="text-sm text-muted-foreground">
        Tip: Luhn is used by most credit cards, IMEI numbers, and many national ID numbers.
        It catches typos, not fraud.
      </div>
    </div>
  )
}
