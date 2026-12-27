'use client'

// Char Code Converter — converts text to Unicode code points in any base
// and back. Runs entirely in the browser with plain JS string/number APIs.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { base: '16', mode: 'forward' }

const BASES = [
  { value: '2', label: 'Binary (2)' },
  { value: '8', label: 'Octal (8)' },
  { value: '10', label: 'Decimal (10)' },
  { value: '16', label: 'Hex (16)' },
]

function codePointToBase(cp: number, base: number): string {
  return cp.toString(base).toUpperCase()
}

function baseToCodePoint(str: string, base: number): number | null {
  const trimmed = str.trim()
  if (!trimmed) return null
  const value = parseInt(trimmed, base)
  if (Number.isNaN(value) || value < 0 || value > 0x10FFFF) return null
  return value
}

export function CharCodeConvertTool() {
  const [settings, set] = useToolSettings('char-code-convert', DEFAULTS)
  const [input, setInput] = useState('')
  const [result, setResult] = useState('')
  const [error, setError] = useState('')

  const base = Number(settings.base)

  const convert = useCallback(() => {
    setError('')
    if (!input.trim()) {
      setResult('')
      toast.error('Enter some text or code points first.')
      return
    }

    if (settings.mode === 'forward') {
      const points = Array.from(input).map((ch) => codePointToBase(ch.codePointAt(0)!, base))
      setResult(points.join(' '))
    } else {
      const parts = input.split(/[\s,;]+/).filter(Boolean)
      const chars: string[] = []
      for (const part of parts) {
        const cp = baseToCodePoint(part, base)
        if (cp === null) {
          setError(`Invalid code point: "${part}"`)
          toast.error(`Invalid code point: "${part}"`)
          setResult('')
          return
        }
        chars.push(String.fromCodePoint(cp))
      }
      setResult(chars.join(''))
    }
  }, [input, base, settings.mode])

  const autoResult = useMemo(() => {
    if (!input.trim()) return ''
    try {
      if (settings.mode === 'forward') {
        return Array.from(input).map((ch) => codePointToBase(ch.codePointAt(0)!, base)).join(' ')
      }
      const parts = input.split(/[\s,;]+/).filter(Boolean)
      const chars: string[] = []
      for (const part of parts) {
        const cp = baseToCodePoint(part, base)
        if (cp === null) return 'Invalid code point'
        chars.push(String.fromCodePoint(cp))
      }
      return chars.join('')
    } catch {
      return 'Invalid input'
    }
  }, [input, base, settings.mode])

  const displayResult = result || autoResult
  const charCount = settings.mode === 'forward' ? Array.from(input).length : input.split(/[\s,;]+/).filter(Boolean).length

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="All conversion happens in this tab using built-in browser APIs. Nothing leaves your device." />

      <Tabs defaultValue={settings.mode} onValueChange={(v) => set({ mode: v })}>
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="forward" className="min-h-11">Text → Code Points</TabsTrigger>
          <TabsTrigger value="reverse" className="min-h-11">Code Points → Text</TabsTrigger>
        </TabsList>

        <TabsContent value="forward" className="space-y-4 mt-4">
          <div className="space-y-2">
            <Label htmlFor="text-input">Text to convert</Label>
            <Textarea
              id="text-input"
              value={input}
              onChange={(e) => { setInput(e.target.value); setResult('') }}
              placeholder="Hello, world!"
              rows={4}
              className="min-h-11 resize-y"
            />
          </div>
        </TabsContent>

        <TabsContent value="reverse" className="space-y-4 mt-4">
          <div className="space-y-2">
            <Label htmlFor="code-input">Code points (space-separated)</Label>
            <Textarea
              id="code-input"
              value={input}
              onChange={(e) => { setInput(e.target.value); setResult('') }}
              placeholder="48 65 6C 6C 6F"
              rows={4}
              className="min-h-11 resize-y"
            />
          </div>
        </TabsContent>
      </Tabs>

      <div className="space-y-2">
        <Label htmlFor="base-select">Base</Label>
        <Select value={settings.base} onValueChange={(v) => set({ base: v })}>
          <SelectTrigger id="base-select" className="w-full sm:w-48 min-h-11">
            <SelectValue placeholder="Select base" />
          </SelectTrigger>
          <SelectContent>
            {BASES.map((b) => (
              <SelectItem key={b.value} value={b.value}>{b.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <Button onClick={convert} className="min-h-11 w-full sm:w-auto">
          Convert
        </Button>
        <TwoStepClear
          question="Clear the input and result?"
          onErase={() => { setInput(''); setResult(''); setError('') }}
          confirmLabel="Clear"
          keepLabel="Keep"
        />
      </div>

      {error && (
        <div className="rounded-md border border-destructive bg-destructive/10 p-3 text-sm text-destructive">
          {error}
        </div>
      )}

      {displayResult && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label>Result</Label>
            <span className="text-xs text-muted-foreground">{charCount} {settings.mode === 'forward' ? 'characters' : 'code points'}</span>
          </div>
          <div className="flex items-start gap-2">
            <code className="flex-1 break-all rounded-md border bg-background p-3 text-sm min-h-11">
              {displayResult}
            </code>
            <Button
              variant="outline"
              size="sm"
              className="min-h-11 shrink-0"
              onClick={() => copyWithFeedback(displayResult)}
            >
              Copy
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
