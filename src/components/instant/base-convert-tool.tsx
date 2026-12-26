'use client'

// Base Converter — converts numbers between binary, octal, decimal, hex,
// and base36. All conversion happens locally in the browser using plain
// JavaScript; nothing is ever sent to a server.

import { useCallback, useMemo, useState } from 'react'
import { Copy, Download, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const BASES = [
  { value: '2', label: 'Binary (2)' },
  { value: '8', label: 'Octal (8)' },
  { value: '10', label: 'Decimal (10)' },
  { value: '16', label: 'Hex (16)' },
  { value: '36', label: 'Base36 (36)' },
]

const BASE_PATTERNS: Record<string, RegExp> = {
  '2': /^[01]+$/,
  '8': /^[0-7]+$/,
  '10': /^\d+$/,
  '16': /^[0-9a-f]+$/i,
  '36': /^[0-9a-z]+$/i,
}

export function BaseConvertTool() {
  const [input, setInput] = useState('')
  const [fromBase, setFromBase] = useState('10')
  const [toBase, setToBase] = useState('16')
  const [settings, setSettings] = useToolSettings('base-convert', { preserveCase: true })

  const result = useMemo(() => {
    if (!input.trim()) return ''
    const from = parseInt(fromBase, 10)
    const to = parseInt(toBase, 10)
    const normalized = input.trim().toLowerCase()
    const pattern = BASE_PATTERNS[fromBase]
    if (!pattern || !pattern.test(normalized)) return ''
    const decimal = parseInt(normalized, from)
    if (Number.isNaN(decimal) || !Number.isFinite(decimal)) return ''
    let out = decimal.toString(to)
    if (settings.preserveCase && /[a-z]/.test(input)) {
      out = out.toUpperCase()
    }
    return out
  }, [input, fromBase, toBase, settings.preserveCase])

  const error = useMemo(() => {
    if (!input.trim()) return ''
    const normalized = input.trim().toLowerCase()
    const pattern = BASE_PATTERNS[fromBase]
    if (!pattern) return 'Unknown base selected.'
    if (!pattern.test(normalized)) {
      const baseNames: Record<string, string> = {
        '2': 'binary',
        '8': 'octal',
        '10': 'decimal',
        '16': 'hexadecimal',
        '36': 'base36',
      }
      return `Invalid characters for ${baseNames[fromBase] || fromBase} input.`
    }
    const decimal = parseInt(normalized, parseInt(fromBase, 10))
    if (Number.isNaN(decimal) || !Number.isFinite(decimal)) {
      return 'Number is too large to convert.'
    }
    return ''
  }, [input, fromBase])

  const handleCopy = useCallback(() => {
    if (!result) {
      toast.error('Nothing to copy yet.')
      return
    }
    copyWithFeedback(result)
  }, [result])

  const handleDownload = useCallback(() => {
    if (!result) {
      toast.error('Nothing to download yet.')
      return
    }
    const filename = safeFilename(`base-convert-${fromBase}-to-${toBase}-${Date.now()}.txt`)
    downloadBlob(new Blob([result], { type: 'text/plain' }), filename)
  }, [result, fromBase, toBase])

  const handleClear = useCallback(() => {
    setInput('')
    setFromBase('10')
    setToBase('16')
  }, [])

  const handleInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setInput(e.target.value)
  }, [])

  const handleFromBaseChange = useCallback((value: string) => {
    setFromBase(value)
  }, [])

  const handleToBaseChange = useCallback((value: string) => {
    setToBase(value)
  }, [])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="base-input">Number</Label>
        <Input
          id="base-input"
          value={input}
          onChange={handleInputChange}
          placeholder="e.g. FF or 255"
          className="min-h-11 font-mono"
          inputMode="text"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="from-base">From base</Label>
          <Select value={fromBase} onValueChange={handleFromBaseChange}>
            <SelectTrigger id="from-base" className="min-h-11 w-full">
              <SelectValue placeholder="Select base" />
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
          <Select value={toBase} onValueChange={handleToBaseChange}>
            <SelectTrigger id="to-base" className="min-h-11 w-full">
              <SelectValue placeholder="Select base" />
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

      <div className="flex flex-col gap-3 sm:flex-row">
        <Button
          variant="outline"
          className="min-h-11 flex-1"
          onClick={handleClear}
          disabled={!input && fromBase === '10' && toBase === '16'}
        >
          <Trash2 className="mr-2 h-4 w-4" />
          Clear
        </Button>
        <Button
          className="min-h-11 flex-1"
          onClick={() => {
            if (!input.trim()) {
              toast.error('Enter a number first.')
            } else if (error) {
              toast.error(error)
            } else if (result) {
              toast.success('Converted!')
            }
          }}
        >
          Convert
        </Button>
      </div>

      <div className="rounded-lg border border-border bg-background p-4">
        <div className="flex items-center justify-between gap-2">
          <Label className="text-sm font-medium text-muted-foreground">Result</Label>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              className="min-h-11"
              onClick={handleCopy}
              disabled={!result}
            >
              <Copy className="mr-2 h-4 w-4" />
              Copy
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="min-h-11"
              onClick={handleDownload}
              disabled={!result}
            >
              <Download className="mr-2 h-4 w-4" />
              Download
            </Button>
          </div>
        </div>
        <div className="mt-2 min-h-12 rounded-md border border-border bg-muted/30 p-3">
          <code className="break-all font-mono text-lg">
            {result || (error || '—')}
          </code>
        </div>
      </div>
    </div>
  )
}