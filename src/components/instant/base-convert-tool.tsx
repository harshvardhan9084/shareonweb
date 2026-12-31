'use client'

// Base Converter — convert numbers between binary, octal, decimal, hex, and
// base36, entirely on-device with plain browser APIs.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { fromBase: '10', toBase: '2' }

const BASES = [
  { value: '2', label: 'Binary (2)' },
  { value: '8', label: 'Octal (8)' },
  { value: '10', label: 'Decimal (10)' },
  { value: '16', label: 'Hexadecimal (16)' },
  { value: '36', label: 'Base36 (36)' },
]

function isValidForBase(input: string, base: number): boolean {
  const clean = input.trim().replace(/^-/, '')
  if (!clean) return false
  const digits = '0123456789abcdefghijklmnopqrstuvwxyz'.slice(0, base)
  return [...clean].every((c) => digits.includes(c.toLowerCase()))
}

export function BaseConvertTool() {
  const [value, setValue] = useState('')
  const [result, setResult] = useState('')
  const [settings, set] = useToolSettings('base-convert', DEFAULTS)

  const fromBase = parseInt(settings.fromBase, 10)
  const toBase = parseInt(settings.toBase, 10)

  const convert = useCallback(() => {
    const trimmed = value.trim()
    if (!trimmed) {
      toast.error('Enter a number first.')
      setResult('')
      return
    }
    if (!isValidForBase(trimmed, fromBase)) {
      toast.error(`Invalid digits for base ${fromBase}.`)
      setResult('')
      return
    }
    try {
      const decimal = parseInt(trimmed, fromBase)
      if (Number.isNaN(decimal)) {
        toast.error('Could not parse that number.')
        setResult('')
        return
      }
      setResult(decimal.toString(toBase))
    } catch {
      toast.error('Something went wrong converting that number.')
      setResult('')
    }
  }, [value, fromBase, toBase])

  const liveResult = useMemo(() => {
    const trimmed = value.trim()
    if (!trimmed) return ''
    if (!isValidForBase(trimmed, fromBase)) return ''
    try {
      const decimal = parseInt(trimmed, fromBase)
      if (Number.isNaN(decimal)) return ''
      return decimal.toString(toBase)
    } catch {
      return ''
    }
  }, [value, fromBase, toBase])

  const handleClear = useCallback(() => {
    setValue('')
    setResult('')
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="base-value">Number</Label>
        <Input
          id="base-value"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="e.g. 1010"
          className="min-h-11 font-mono"
          inputMode="text"
          autoComplete="off"
        />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <Label htmlFor="from-base">From base</Label>
          <Select value={settings.fromBase} onValueChange={(v) => set({ fromBase: v })}>
            <SelectTrigger id="from-base" className="min-h-11 w-full">
              <span>{BASES.find((b) => b.value === settings.fromBase)?.label}</span>
            </SelectTrigger>
            <SelectContent>
              {BASES.map((b) => (
                <SelectItem key={b.value} value={b.value}>
                  {b.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="to-base">To base</Label>
          <Select value={settings.toBase} onValueChange={(v) => set({ toBase: v })}>
            <SelectTrigger id="to-base" className="min-h-11 w-full">
              <span>{BASES.find((b) => b.value === settings.toBase)?.label}</span>
            </SelectTrigger>
            <SelectContent>
              {BASES.map((b) => (
                <SelectItem key={b.value} value={b.value}>
                  {b.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={convert} className="min-h-11 flex-1">
          Convert
        </Button>
        <TwoStepClear question="Clear the current values?" onErase={handleClear} className="min-h-11" />
      </div>
      {(result || liveResult) && (
        <div className="space-y-2">
          <Label>Result</Label>
          <div className="flex items-center gap-2">
            <code className="flex-1 break-all rounded-md border bg-background p-3 font-mono text-sm">
              {result || liveResult}
            </code>
            <Button
              variant="outline"
              size="sm"
              className="min-h-11"
              onClick={() => copyWithFeedback(result || liveResult)}
            >
              Copy
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
