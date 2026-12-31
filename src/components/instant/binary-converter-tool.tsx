'use client'

// Binary Converter — converts text/numbers to binary and back, fully on-device.

import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { mode: 'text-to-binary' }

function textToBinary(text: string): string {
  return Array.from(new TextEncoder().encode(text))
    .map((byte) => byte.toString(2).padStart(8, '0'))
    .join(' ')
}

function binaryToText(bin: string): string {
  const clean = bin.replace(/\s+/g, '')
  if (!clean || !/^[01]+$/.test(clean)) throw new Error('Binary must contain only 0s and 1s.')
  const bytes = clean.match(/.{1,8}/g)!
  return new TextDecoder().decode(new Uint8Array(bytes.map((b) => parseInt(b, 2))))
}

function numberToBinary(num: number): string {
  return (num >>> 0).toString(2)
}

function binaryToNumber(bin: string): number {
  const clean = bin.replace(/\s+/g, '')
  if (!clean || !/^[01]+$/.test(clean)) throw new Error('Binary must contain only 0s and 1s.')
  const num = parseInt(clean, 2)
  if (!Number.isSafeInteger(num)) throw new Error('Number is too large.')
  return num
}

export function BinaryConverterTool() {
  const [input, setInput] = useState('')
  const [settings, set] = useToolSettings('binary-converter', DEFAULTS)

  const result = useMemo(() => {
    if (!input.trim()) return ''
    try {
      switch (settings.mode) {
        case 'text-to-binary':
          return textToBinary(input)
        case 'binary-to-text':
          return binaryToText(input)
        case 'number-to-binary': {
          const num = Number(input.trim())
          if (!Number.isFinite(num) || !Number.isInteger(num) || num < 0) {
            throw new Error('Enter a non-negative integer.')
          }
          if (num > 0xFFFFFFFF) throw new Error('Number exceeds 32-bit range.')
          return numberToBinary(num)
        }
        case 'binary-to-number': {
          return binaryToNumber(input).toString()
        }
        default:
          return ''
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Invalid input.')
      return ''
    }
  }, [input, settings.mode])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="mode">Mode</Label>
        <Select value={settings.mode} onValueChange={(value) => set({ mode: value })}>
          <SelectTrigger id="mode" className="min-h-11">
            <span>{settings.mode.replace(/-/g, ' ')}</span>
          </SelectTrigger>
        </Select>
      </div>
      <div className="space-y-2">
        <Label htmlFor="input">Input</Label>
        <Input
          id="input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={settings.mode.includes('binary') ? 'e.g. 1010 1101' : settings.mode.includes('number') ? 'e.g. 42' : 'e.g. Hello'}
          className="min-h-11 font-mono"
        />
      </div>
      <div className="space-y-2">
        <Label>Result</Label>
        <div className="flex items-center gap-2">
          <code className="flex-1 break-all rounded-md border bg-background p-3 text-sm">
            {result || '—'}
          </code>
          <Button
            variant="outline"
            size="sm"
            className="min-h-11"
            onClick={() => {
              if (!result) {
                toast.error('Nothing to copy yet.')
                return
              }
              copyWithFeedback(result)
            }}
          >
            Copy
          </Button>
        </div>
      </div>
    </div>
  )
}
