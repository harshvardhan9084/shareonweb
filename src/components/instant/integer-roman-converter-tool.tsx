'use client'

// Integer Roman Converter — converts integers (1–3999) to Roman numerals and
// Roman numerals back to integers with subtractive-notation validation.
// Everything runs on this device; no data leaves the browser.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { mode: 'toRoman' as 'toRoman' | 'toInteger' }

const ROMAN_MAP: [number, string][] = [
  [1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'],
  [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'],
  [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I'],
]

const ROMAN_VALUE: Record<string, number> = {
  I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000,
}

function toRoman(n: number): string {
  let num = n
  let out = ''
  for (const [value, symbol] of ROMAN_MAP) {
    while (num >= value) {
      out += symbol
      num -= value
    }
  }
  return out
}

function fromRoman(input: string): number | null {
  const s = input.trim().toUpperCase()
  if (!s) return null
  if (!/^[IVXLCDM]+$/.test(s)) return null
  let total = 0
  for (let i = 0; i < s.length; i++) {
    const cur = ROMAN_VALUE[s[i]]
    const next = i + 1 < s.length ? ROMAN_VALUE[s[i + 1]] : 0
    if (cur < next) total -= cur
    else total += cur
  }
  if (total < 1 || total > 3999) return null
  if (toRoman(total) !== s) return null
  return total
}

export function IntegerRomanConverterTool() {
  const [input, setInput] = useState('')
  const [result, setResult] = useState('')
  const [history, setHistory] = useState<{ from: string; to: string }[]>([])
  const [settings, set] = useToolSettings('integer-roman-converter', DEFAULTS)

  const convert = useCallback(() => {
    const raw = input.trim()
    if (!raw) {
      toast.error('Enter a value first.')
      return
    }
    if (settings.mode === 'toRoman') {
      const n = Number(raw)
      if (!Number.isInteger(n) || n < 1 || n > 3999) {
        toast.error('Enter an integer between 1 and 3999.')
        return
      }
      const out = toRoman(n)
      setResult(out)
      setHistory((prev) => [{ from: String(n), to: out }, ...prev].slice(0, 10))
    } else {
      const n = fromRoman(raw)
      if (n === null) {
        toast.error('Invalid Roman numeral — check subtractive notation.')
        return
      }
      const out = String(n)
      setResult(out)
      setHistory((prev) => [{ from: raw.toUpperCase(), to: out }, ...prev].slice(0, 10))
    }
  }, [input, settings.mode])

  const clear = useCallback(() => {
    setInput('')
    setResult('')
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="This runs entirely in your tab — nothing is sent to any server." />
      <div className="space-y-2">
        <Label htmlFor="mode-select">Conversion mode</Label>
        <Select
          value={settings.mode}
          onValueChange={(v: 'toRoman' | 'toInteger') => set({ mode: v })}
        >
          <SelectTrigger id="mode-select" className="min-h-11 w-full sm:w-64">
            <SelectValue placeholder="Choose mode" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="toRoman">Integer → Roman</SelectItem>
            <SelectItem value="toInteger">Roman → Integer</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-2">
        <Label htmlFor="value-input">
          {settings.mode === 'toRoman' ? 'Integer (1–3999)' : 'Roman numeral'}
        </Label>
        <Input
          id="value-input"
          value={input}
          onChange={(e) => {
            setInput(e.target.value)
            setResult('')
          }}
          placeholder={settings.mode === 'toRoman' ? 'e.g. 2024' : 'e.g. MMXXIV'}
          className="min-h-11 font-mono"
        />
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={convert} className="min-h-11 flex-1 sm:flex-none">
          Convert
        </Button>
        <TwoStepClear
          question="Clear input and result?"
          onErase={clear}
        />
      </div>
      {result && (
        <div className="flex items-center gap-2 rounded-md border bg-background p-3">
          <code className="flex-1 break-all text-sm">{result}</code>
          <Button
            variant="outline"
            size="sm"
            className="min-h-11"
            onClick={() => copyWithFeedback(result)}
          >
            Copy
          </Button>
        </div>
      )}
      {history.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-sm font-medium">History (last 10)</h3>
          <ul className="space-y-1">
            {history.map((item, idx) => (
              <li key={idx}>
                <button
                  type="button"
                  className="flex w-full items-center justify-between gap-2 rounded-md border px-3 py-2 text-left text-sm hover:bg-muted min-h-11"
                  onClick={() => {
                    setInput(item.from)
                    setResult(item.to)
                  }}
                >
                  <span className="font-mono">{item.from}</span>
                  <span className="text-muted-foreground">→</span>
                  <span className="font-mono">{item.to}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}