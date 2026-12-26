'use client'

// Binary Converter — converts text or numbers to binary and back using
// plain browser APIs (TextEncoder) and bitwise math. All work happens
// in this tab; nothing is sent to a server.

import { useCallback, useMemo, useState } from 'react'
import { Binary, Copy, Download, RefreshCw } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function BinaryConverterTool() {
  const [input, setInput] = useState('')
  const [mode, setMode] = useState<'text' | 'number'>('text')
  const [direction, setDirection] = useState<'encode' | 'decode'>('encode')
  const [settings, setSettings] = useToolSettings('binary-converter', {})

  const encodeText = useCallback((text: string) => {
    const bytes = new TextEncoder().encode(text)
    return Array.from(bytes)
      .map((b) => b.toString(2).padStart(8, '0'))
      .join(' ')
  }, [])

  const decodeText = useCallback((binary: string) => {
    const clean = binary.replace(/[^01]/g, '')
    if (!clean) return ''
    if (clean.length % 8 !== 0) {
      throw new Error('Binary must contain complete 8-bit bytes.')
    }
    const bytes = new Uint8Array(clean.length / 8)
    for (let i = 0; i < bytes.length; i++) {
      bytes[i] = parseInt(clean.slice(i * 8, (i + 1) * 8), 2)
    }
    return new TextDecoder().decode(bytes)
  }, [])

  const encodeNumber = useCallback((num: number) => {
    if (!Number.isInteger(num) || num < 0) {
      throw new Error('Enter a positive whole number.')
    }
    if (num > 0xffffffff) {
      throw new Error('Number is too large (max 4294967295).')
    }
    return (num >>> 0).toString(2)
  }, [])

  const decodeNumber = useCallback((binary: string) => {
    const clean = binary.replace(/[^01]/g, '')
    if (!clean) throw new Error('Enter some binary digits.')
    if (clean.length > 31) {
      throw new Error('Binary number is too long (max 31 bits).')
    }
    const num = parseInt(clean, 2)
    if (Number.isNaN(num)) throw new Error('Invalid binary number.')
    return String(num)
  }, [])

  const result = useMemo(() => {
    if (!input.trim()) return ''
    try {
      if (mode === 'text') {
        return direction === 'encode' ? encodeText(input) : decodeText(input)
      } else {
        if (direction === 'encode') {
          const num = Number(input.trim())
          if (Number.isNaN(num)) throw new Error('Enter a valid number.')
          return encodeNumber(num)
        } else {
          return decodeNumber(input)
        }
      }
    } catch {
      return ''
    }
  }, [input, mode, direction, encodeText, decodeText, encodeNumber, decodeNumber])

  const run = useCallback(() => {
    if (!input.trim()) {
      toast.error('Type something first.')
      return
    }
    try {
      if (mode === 'text') {
        const out = direction === 'encode' ? encodeText(input) : decodeText(input)
        if (!out) {
          toast.error('No valid binary found.')
          return
        }
        setResult(out)
        toast.success(direction === 'encode' ? 'Text encoded.' : 'Binary decoded.')
      } else {
        const out = direction === 'encode' ? encodeNumber(Number(input.trim())) : decodeNumber(input)
        setResult(out)
        toast.success(direction === 'encode' ? 'Number encoded.' : 'Binary decoded.')
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Conversion failed.')
    }
  }, [input, mode, direction, encodeText, decodeText, encodeNumber, decodeNumber])

  const [result, setResult] = useState('')

  const handleDownload = useCallback(() => {
    if (!result) return
    const ext = direction === 'encode' ? 'bin.txt' : 'txt'
    downloadBlob(
      new Blob([result], { type: 'text/plain;charset=utf-8' }),
      safeFilename(`binary-${direction}-${Date.now()}.${ext}`)
    )
  }, [result, direction])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
        <div className="space-y-2">
          <Label htmlFor="mode">Mode</Label>
          <Select value={mode} onValueChange={(v) => setMode(v as 'text' | 'number')}>
            <SelectTrigger id="mode" className="min-h-11 w-full sm:w-40">
              <SelectValue placeholder="Mode" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="text">Text</SelectItem>
              <SelectItem value="number">Number</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="direction">Direction</Label>
          <Select value={direction} onValueChange={(v) => setDirection(v as 'encode' | 'decode')}>
            <SelectTrigger id="direction" className="min-h-11 w-full sm:w-40">
              <SelectValue placeholder="Direction" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="encode">→ Binary</SelectItem>
              <SelectItem value="decode">Binary →</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <Button
          variant="outline"
          className="min-h-11"
          onClick={() => setDirection((d) => (d === 'encode' ? 'decode' : 'encode'))}
          aria-label="Swap direction"
        >
          <RefreshCw className="h-4 w-4" />
        </Button>
      </div>
      <div className="space-y-2">
        <Label htmlFor="src">{mode === 'text' ? 'Text' : 'Number'} input</Label>
        <Input
          id="src"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={mode === 'text' ? 'Type or paste text…' : direction === 'encode' ? 'e.g. 42' : 'e.g. 101010'}
          className="min-h-11 font-mono"
        />
      </div>
      <Button onClick={run} className="min-h-11 w-full sm:w-auto">
        <Binary className="mr-2 h-4 w-4" />
        Convert
      </Button>
      {result && (
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <code className="flex-1 break-all rounded-md border bg-background p-3 text-sm font-mono">
            {result}
          </code>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              className="min-h-11"
              onClick={() => copyWithFeedback(result)}
            >
              <Copy className="mr-1 h-4 w-4" />
              Copy
            </Button>
            <Button variant="outline" size="sm" className="min-h-11" onClick={handleDownload}>
              <Download className="mr-1 h-4 w-4" />
              Download
            </Button>
          </div>
        </div>
      )}
      {input && (
        <TwoStepClear
          onConfirm={() => {
            setInput('')
            setResult('')
          }}
          className="w-full sm:w-auto"
        />
      )}
    </div>
  )
}
