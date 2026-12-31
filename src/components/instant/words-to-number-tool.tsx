'use client'

// Words to Number — parses English number words into digits entirely in the
// browser. No network calls, no server, no data leaves this device.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {}

const SMALL = new Map<string, number>([
  ['zero', 0], ['one', 1], ['two', 2], ['three', 3], ['four', 4],
  ['five', 5], ['six', 6], ['seven', 7], ['eight', 8], ['nine', 9],
  ['ten', 10], ['eleven', 11], ['twelve', 12], ['thirteen', 13],
  ['fourteen', 14], ['fifteen', 15], ['sixteen', 16], ['seventeen', 17],
  ['eighteen', 18], ['nineteen', 19], ['twenty', 20], ['thirty', 30],
  ['forty', 40], ['fifty', 50], ['sixty', 60], ['seventy', 70],
  ['eighty', 80], ['ninety', 90]
])

const SCALES = new Map<string, number>([
  ['thousand', 1000],
  ['million', 1000000],
  ['billion', 1000000000]
])

function wordsToNumber(input: string): number | null {
  const cleaned = input.toLowerCase().replace(/[^a-z\s-]/g, ' ').replace(/[\s-]+/g, ' ').trim()
  if (!cleaned) return null

  const words = cleaned.split(' ')
  let total = 0
  let current = 0

  for (const w of words) {
    if (SCALES.has(w)) {
      const scale = SCALES.get(w)!
      if (current === 0) current = 1
      total += current * scale
      current = 0
    } else if (SMALL.has(w)) {
      current += SMALL.get(w)!
      if (current > 999) return null
    } else {
      return null
    }
  }

  if (current === 0 && total === 0) return null
  const result = total + current
  if (result > Number.MAX_SAFE_INTEGER) return null
  return result
}

export function WordsToNumberTool() {
  const [value, setValue] = useState('')
  const [result, setResult] = useState<string | null>(null)
  const [settings] = useToolSettings('words-to-number', DEFAULTS)

  const run = useCallback(() => {
    const n = wordsToNumber(value)
    if (n === null) {
      setResult(null)
      toast.error('Could not parse that. Try something like "two thousand four hundred".')
      return
    }
    setResult(n.toLocaleString('en-US'))
  }, [value])

  const handleChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setValue(e.target.value)
    const n = wordsToNumber(e.target.value)
    setResult(n === null ? null : n.toLocaleString('en-US'))
  }, [])

  const handleClear = useCallback(() => {
    setValue('')
    setResult(null)
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="words-input">Number in words</Label>
        <Input
          id="words-input"
          value={value}
          onChange={handleChange}
          placeholder="e.g. two thousand four hundred"
          className="min-h-11"
        />
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={run} className="min-h-11 w-full sm:w-auto">
          Convert
        </Button>
        <TwoStepClear question="Clear the input?" onErase={handleClear} />
      </div>
      {result !== null && (
        <div className="flex items-center gap-2">
          <code className="flex-1 break-all rounded-md border bg-background p-3 text-sm">{result}</code>
          <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(result)}>
            Copy
          </Button>
        </div>
      )}
      {result === null && value && (
        <p className="text-sm text-muted-foreground">Waiting for a valid number in words...</p>
      )}
    </div>
  )
}