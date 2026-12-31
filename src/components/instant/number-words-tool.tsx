'use client'

// Number to Words — converts a number to English words in both standard
// international format (thousands, millions) and Indian format (lakh, crore).
// All conversion logic runs in this tab; nothing is sent anywhere.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {}

const ONES = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen']
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety']

function threeDigits(n: number): string {
  const parts: string[] = []
  const h = Math.floor(n / 100)
  const rest = n % 100
  if (h) parts.push(`${ONES[h]} hundred`)
  if (rest >= 20) {
    parts.push(TENS[Math.floor(rest / 10)])
    if (rest % 10) parts.push(ONES[rest % 10])
  } else if (rest) {
    parts.push(ONES[rest])
  }
  return parts.join(' ')
}

function numberToWordsInternational(n: number): string {
  if (n === 0) return 'zero'
  const groups = [
    { value: 1e9, name: 'billion' },
    { value: 1e6, name: 'million' },
    { value: 1e3, name: 'thousand' },
    { value: 1, name: '' },
  ]
  const parts: string[] = []
  let remaining = n
  for (const g of groups) {
    const q = Math.floor(remaining / g.value)
    if (q) {
      parts.push(`${threeDigits(q)}${g.name ? ' ' + g.name : ''}`)
      remaining %= g.value
    }
  }
  return parts.join(' ')
}

function numberToWordsIndian(n: number): string {
  if (n === 0) return 'zero'
  const parts: string[] = []
  let remaining = n
  const crore = Math.floor(remaining / 1e7)
  if (crore) {
    parts.push(`${threeDigits(crore)} crore`)
    remaining %= 1e7
  }
  const lakh = Math.floor(remaining / 1e5)
  if (lakh) {
    parts.push(`${threeDigits(lakh)} lakh`)
    remaining %= 1e5
  }
  const thousand = Math.floor(remaining / 1e3)
  if (thousand) {
    parts.push(`${threeDigits(thousand)} thousand`)
    remaining %= 1e3
  }
  if (remaining) parts.push(threeDigits(remaining))
  return parts.join(' ')
}

function indianGrouping(n: number): string {
  const s = String(n)
  if (s.length <= 3) return s
  const last3 = s.slice(-3)
  const rest = s.slice(0, -3)
  let grouped = rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',')
  return `${grouped},${last3}`
}

export function NumberWordsTool() {
  const [value, setValue] = useState('')
  const [international, setInternational] = useState('')
  const [indian, setIndian] = useState('')
  const [indianGrouped, setIndianGrouped] = useState('')
  const [settings, set] = useToolSettings('number-words', DEFAULTS)

  const run = useCallback(() => {
    const trimmed = value.trim()
    if (!trimmed) {
      toast.error('Enter a number first.')
      return
    }
    if (!/^\d+$/.test(trimmed)) {
      toast.error('Please enter a whole number.')
      return
    }
    const n = parseInt(trimmed, 10)
    if (n > 9999999999) {
      toast.error('Number must be under 10 billion.')
      return
    }
    setInternational(numberToWordsInternational(n))
    setIndian(numberToWordsIndian(n))
    setIndianGrouped(indianGrouping(n))
  }, [value])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your number never leaves your device." />
      <div className="space-y-2">
        <Label htmlFor="number-input">Number</Label>
        <Input
          id="number-input"
          inputMode="numeric"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="e.g. 1234567"
          className="min-h-11"
        />
      </div>
      <Button onClick={run} className="min-h-11 w-full sm:w-auto">
        Convert
      </Button>
      {international && (
        <div className="space-y-4">
          <div className="space-y-2">
            <Label>International format</Label>
            <div className="flex items-center gap-2">
              <p className="flex-1 break-all rounded-md border bg-background p-3 text-sm">
                {international}
              </p>
              <Button variant="outline" size="sm" className="min-h-11 shrink-0" onClick={() => copyWithFeedback(international)}>
                Copy
              </Button>
            </div>
          </div>
          <div className="space-y-2">
            <Label>Indian format (lakh, crore)</Label>
            <div className="flex items-center gap-2">
              <p className="flex-1 break-all rounded-md border bg-background p-3 text-sm">
                {indian}
              </p>
              <Button variant="outline" size="sm" className="min-h-11 shrink-0" onClick={() => copyWithFeedback(indian)}>
                Copy
              </Button>
            </div>
          </div>
          <div className="space-y-2">
            <Label>Indian grouping</Label>
            <p className="rounded-md border bg-background p-3 text-sm font-mono">
              {indianGrouped}
            </p>
          </div>
        </div>
      )}
    </div>
  )
}
