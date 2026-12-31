'use client'

// HMAC Generator — computes HMAC signatures (SHA-256/384/512) from text and
// key using the Web Crypto API. Everything runs in this tab; no data leaves
// the device.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { algorithm: 'SHA-256' }

export function HmacGeneratorTool() {
  const [message, setMessage] = useState('')
  const [key, setKey] = useState('')
  const [result, setResult] = useState('')
  const [settings, set] = useToolSettings('hmac-generator', DEFAULTS)

  const computeHmac = useCallback(async () => {
    if (!message.trim()) {
      toast.error('Enter a message first.')
      return
    }
    if (!key.trim()) {
      toast.error('Enter a secret key first.')
      return
    }
    try {
      const enc = new TextEncoder()
      const keyData = await crypto.subtle.importKey(
        'raw',
        enc.encode(key),
        { name: 'HMAC', hash: settings.algorithm },
        false,
        ['sign']
      )
      const signature = await crypto.subtle.sign('HMAC', keyData, enc.encode(message))
      const hex = Array.from(new Uint8Array(signature))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('')
      setResult(hex)
    } catch {
      toast.error('Could not compute HMAC.')
    }
  }, [message, key, settings.algorithm])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab using the Web Crypto API. Nothing is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="hmac-message">Message</Label>
        <Input
          id="hmac-message"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Type your message..."
          className="min-h-11"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="hmac-key">Secret key</Label>
        <Input
          id="hmac-key"
          value={key}
          onChange={(e) => setKey(e.target.value)}
          placeholder="Enter your secret key..."
          className="min-h-11"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="hmac-algorithm">Algorithm</Label>
        <Select value={settings.algorithm} onValueChange={(v) => set({ algorithm: v })}>
          <SelectTrigger id="hmac-algorithm" className="min-h-11 w-full">
            <SelectValue placeholder="Select algorithm" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="SHA-256">SHA-256</SelectItem>
            <SelectItem value="SHA-384">SHA-384</SelectItem>
            <SelectItem value="SHA-512">SHA-512</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <Button onClick={computeHmac} className="min-h-11 w-full sm:w-auto">
        Generate HMAC
      </Button>
      {result && (
        <div className="space-y-2">
          <Label htmlFor="hmac-result">HMAC signature</Label>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <code
              id="hmac-result"
              className="flex-1 break-all rounded-md border bg-background p-3 text-sm"
            >
              {result}
            </code>
            <Button
              variant="outline"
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
