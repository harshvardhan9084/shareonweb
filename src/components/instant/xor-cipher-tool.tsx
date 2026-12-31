'use client'

// XOR Cipher — encrypt/decrypt with a repeating key, hex in and out.
// Every byte is processed in this tab via TextEncoder/TextDecoder; nothing is sent anywhere.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { mode: 'encrypt' }

export function XorCipherTool() {
  const [text, setText] = useState('')
  const [key, setKey] = useState('')
  const [result, setResult] = useState('')
  const [settings, set] = useToolSettings('xor-cipher', DEFAULTS)

  const xorBytes = useCallback((data: Uint8Array, keyBytes: Uint8Array): Uint8Array => {
    const out = new Uint8Array(data.length)
    for (let i = 0; i < data.length; i++) {
      out[i] = data[i] ^ keyBytes[i % keyBytes.length]
    }
    return out
  }, [])

  const run = useCallback(() => {
    if (!text.trim()) {
      toast.error('Enter some text or hex first.')
      return
    }
    if (!key.trim()) {
      toast.error('Enter a key.')
      return
    }

    const keyBytes = new TextEncoder().encode(key)

    if (settings.mode === 'encrypt') {
      const data = new TextEncoder().encode(text)
      const out = xorBytes(data, keyBytes)
      const hex = Array.from(out).map(b => b.toString(16).padStart(2, '0')).join('')
      setResult(hex)
    } else {
      const clean = text.replace(/\s+/g, '').toLowerCase()
      if (!/^[0-9a-f]+$/.test(clean)) {
        toast.error('Hex input must contain only 0-9 and a-f.')
        return
      }
      if (clean.length % 2 !== 0) {
        toast.error('Hex input must have an even number of digits.')
        return
      }
      const data = new Uint8Array(clean.length / 2)
      for (let i = 0; i < data.length; i++) {
        data[i] = parseInt(clean.substr(i * 2, 2), 16)
      }
      const out = xorBytes(data, keyBytes)
      setResult(new TextDecoder().decode(out))
    }
  }, [text, key, settings.mode, xorBytes])

  const clearAll = useCallback(() => {
    setText('')
    setKey('')
    setResult('')
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="xor-input">Input (text or hex)</Label>
        <Input
          id="xor-input"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Hello, world!"
          className="min-h-11 font-mono"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="xor-key">Key</Label>
        <Input
          id="xor-key"
          value={key}
          onChange={(e) => setKey(e.target.value)}
          placeholder="secret"
          className="min-h-11 font-mono"
        />
      </div>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
        <div className="space-y-2">
          <Label htmlFor="xor-mode">Mode</Label>
          <Select
            value={settings.mode}
            onValueChange={(v) => set({ mode: v })}
          >
            <SelectTrigger id="xor-mode" className="min-h-11 w-full sm:w-44">
              <span>{settings.mode === 'encrypt' ? 'Encrypt to hex' : 'Decrypt from hex'}</span>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="encrypt">Encrypt to hex</SelectItem>
              <SelectItem value="decrypt">Decrypt from hex</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="flex gap-2">
          <Button onClick={run} className="min-h-11 flex-1 sm:flex-none">
            {settings.mode === 'encrypt' ? 'Encrypt' : 'Decrypt'}
          </Button>
          <TwoStepClear
            question="Clear all input and result?"
            onErase={clearAll}
            className="min-h-11"
          />
        </div>
      </div>
      {result && (
        <div className="space-y-2">
          <Label>Result</Label>
          <div className="flex items-start gap-2">
            <code className="flex-1 break-all rounded-md border bg-background p-3 font-mono text-sm">
              {result}
            </code>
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
