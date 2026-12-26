'use client'

// Number to Words — converts a numeric value into English or Indian (lakh/crore)
// wording entirely on-device. No server calls, no network: the conversion uses
// plain JavaScript arithmetic and a small set of lookup tables.

import { useCallback, useState } from 'react'
import { Check, Copy, Download, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const ONES = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen']
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety']

function twoDigits(n: number): string {
  if (n < 20) return ONES[n]
  const ten = Math.floor(n / 10)
  const one = n % 10
  return TENS[ten] + (one ? '-' + ONES[one] : '')
}

function threeDigits(n: number): string {
  const hundred = Math.floor(n / 100)
  const rest = n % 100
  let out = ''
  if (hundred) out += ONES[hundred] + ' hundred'
  if (rest) out += (out ? ' ' : '') + twoDigits(rest)
  return out
}

function toEnglish(n: number): string {
  if (n === 0) return 'zero'
  const groups: [number, string][] = [
    [1e12, 'trillion'],
    [1e9, 'billion'],
    [1e6, 'million'],
    [1000, 'thousand'],
    [1, ''],
  ]
  let out = ''
  for (const [value, name] of groups) {
    if (n >= value) {
      const part = Math.floor(n / value)
      n %= value
      if (part) out += (out ? ' ' : '') + threeDigits(part) + (name ? ' ' + name : '')
    }
  }
  return out
}

function toIndian(n: number): string {
  if (n === 0) return 'zero'
  const crore = Math.floor(n / 1e7)
  n %= 1e7
  const lakh = Math.floor(n / 1e5)
  n %= 1e5
  const thousand = Math.floor(n / 1000)
  n %= 1000
  let out = ''
  if (crore) out += threeDigits(crore) + ' crore'
  if (lakh) out += (out ? ' ' : '') + threeDigits(lakh) + ' lakh'
  if (thousand) out += (out ? ' ' : '') + threeDigits(thousand) + ' thousand'
  if (n) out += (out ? ' ' : '') + threeDigits(n)
  return out
}

export function NumberWordsTool() {
  const [value, setValue] = useState('')
  const [result, setResult] = useState('')
  const [copied, setCopied] = useState(false)
  const [showClear, setShowClear] = useState(false)
  const [settings, setSettings] = useToolSettings('number-words', { indian: false })

  const convert = useCallback(() => {
    const trimmed = value.trim()
    if (!trimmed) {
      toast.error('Enter a number first.')
      setResult('')
      return
    }
    if (!/^\d+$/.test(trimmed)) {
      toast.error('Enter digits only — no spaces, commas, or symbols.')
      setResult('')
      return
    }
    const num = Number(trimmed)
    if (!Number.isSafeInteger(num)) {
      toast.error('Enter a whole number up to 999,999,999,999,999.')
      setResult('')
      return
    }
    if (num > 999999999999999) {
      toast.error('That number is too large. Try up to 999 trillion.')
      setResult('')
      return
    }
    const words = settings.indian ? toIndian(num) : toEnglish(num)
    setResult(words)
  }, [value, settings.indian])

  const handleCopy = useCallback(async () => {
    if (!result) return
    await copyWithFeedback(result)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }, [result])

  const handleDownload = useCallback(() => {
    if (!result) return
    const blob = new Blob([result], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, safeFilename(`number-words-${Date.now()}.txt`))
  }, [result])

  const handleClear = useCallback(() => {
    setValue('')
    setResult('')
    setShowClear(false)
  }, [])

  const onKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault()
      convert()
    }
  }, [convert])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="num-input">Number</Label>
        <Input
          id="num-input"
          type="text"
          inputMode="numeric"
          placeholder="e.g. 1234567"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={onKeyDown}
          className="min-h-11 font-mono"
          aria-describedby="num-hint"
        />
        <p id="num-hint" className="text-xs text-muted-foreground">
          Whole numbers only, up to 999 trillion.
        </p>
      </div>
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <Switch
            id="indian-toggle"
            checked={settings.indian}
            onCheckedChange={(v) => setSettings({ indian: v })}
          />
          <Label htmlFor="indian-toggle">Indian numbering (lakh, crore)</Label>
        </div>
        <Button onClick={convert} className="min-h-11">
          Convert
        </Button>
      </div>
      {result && (
        <div className="space-y-3">
          <div className="rounded-md border bg-background p-4">
            <Label className="text-xs text-muted-foreground">Result</Label>
            <p className="mt-1 text-lg font-medium leading-relaxed break-words">{result}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" size="sm" className="min-h-11" onClick={handleCopy}>
              {copied ? <Check className="mr-2 h-4 w-4" /> : <Copy className="mr-2 h-4 w-4" />}
              {copied ? 'Copied' : 'Copy'}
            </Button>
            <Button variant="outline" size="sm" className="min-h-11" onClick={handleDownload}>
              <Download className="mr-2 h-4 w-4" />
              Download
            </Button>
            {showClear ? (
              <Button variant="destructive" size="sm" className="min-h-11" onClick={handleClear}>
                <Trash2 className="mr-2 h-4 w-4" />
                Confirm clear
              </Button>
            ) : (
              <Button variant="ghost" size="sm" className="min-h-11" onClick={() => setShowClear(true)}>
                <Trash2 className="mr-2 h-4 w-4" />
                Clear
              </Button>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
