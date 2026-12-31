'use client'

// Text to Binary — encode text into binary bytes or decode binary back to text.
// Everything runs on-device: the TextEncoder/TextDecoder APIs handle UTF-8.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { mode: 'encode' }

function encodeText(text: string): string {
  const bytes = new TextEncoder().encode(text)
  return Array.from(bytes, (b) => b.toString(2).padStart(8, '0')).join(' ')
}

function decodeBinary(binary: string): string {
  const cleaned = binary.replace(/[^01]/g, '')
  if (cleaned.length === 0) return ''
  if (cleaned.length % 8 !== 0) {
    throw new Error('Binary length must be a multiple of 8 bits.')
  }
  const bytes = new Uint8Array(cleaned.length / 8)
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = parseInt(cleaned.slice(i * 8, i * 8 + 8), 2)
  }
  return new TextDecoder().decode(bytes)
}

export function TextToBinaryTool() {
  const [input, setInput] = useState('')
  const [result, setResult] = useState('')
  const [settings, set] = useToolSettings('text-to-binary', DEFAULTS)

  const run = useCallback(() => {
    if (!input) {
      toast.error(`${settings.mode === 'encode' ? 'Text' : 'Binary'} input is empty.`)
      return
    }
    try {
      const out = settings.mode === 'encode' ? encodeText(input) : decodeBinary(input)
      setResult(out)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Invalid input.')
      setResult('')
    }
  }, [input, settings.mode])

  const handleInputChange = useCallback((value: string) => {
    setInput(value)
    if (!value) {
      setResult('')
      return
    }
    try {
      const out = settings.mode === 'encode' ? encodeText(value) : decodeBinary(value)
      setResult(out)
    } catch {
      setResult('')
    }
  }, [settings.mode])

  const handleModeChange = useCallback((mode: string) => {
    set({ mode: mode as 'encode' | 'decode' })
    setInput('')
    setResult('')
  }, [set])

  const handleClear = useCallback(() => {
    setInput('')
    setResult('')
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your text never leaves your device." />
      <div className="space-y-2">
        <Label htmlFor="mode-select">Direction</Label>
        <Select value={settings.mode} onValueChange={handleModeChange}>
          <SelectTrigger id="mode-select" className="min-h-11 w-full sm:w-48">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="encode">Text → Binary</SelectItem>
            <SelectItem value="decode">Binary → Text</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-2">
        <Label htmlFor="binary-input">{settings.mode === 'encode' ? 'Text input' : 'Binary input'}</Label>
        <Textarea
          id="binary-input"
          value={input}
          onChange={(e) => handleInputChange(e.target.value)}
          placeholder={settings.mode === 'encode' ? 'Type or paste text here…' : 'Paste binary digits (e.g. 01001000 01101001)…'}
          className="min-h-32 font-mono text-sm"
        />
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={run} className="min-h-11">Convert</Button>
        <TwoStepClear
          question="Clear input and result?"
          onErase={handleClear}
        />
      </div>
      {result && (
        <div className="space-y-2">
          <Label htmlFor="binary-output">Result</Label>
          <div className="flex items-start gap-2">
            <code className="flex-1 break-all rounded-md border bg-background p-3 text-sm font-mono">{result}</code>
            <Button
              variant="outline"
              size="sm"
              className="min-h-11"
              onClick={() => copyWithFeedback(result)}
            >
              Copy
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}