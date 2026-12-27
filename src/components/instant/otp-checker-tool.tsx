'use client'

// TOTP Code Generator — generates time-based one-time passwords from a base32
// secret using the Web Crypto API. All computation happens on this device.

import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger, SelectContent, SelectItem } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  interval: '30',
  hash: 'SHA-1',
  digits: '6'
}

const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'

function base32Decode(input: string): Uint8Array {
  const clean = input.toUpperCase().replace(/[^A-Z2-7]/g, '')
  let bits = 0
  let value = 0
  const output: number[] = []
  for (const char of clean) {
    const idx = BASE32_ALPHABET.indexOf(char)
    if (idx === -1) continue
    value = (value << 5) | idx
    bits += 5
    if (bits >= 8) {
      output.push((value >>> (bits - 8)) & 0xff)
      bits -= 8
    }
  }
  return new Uint8Array(output)
}

async function hmacSha(key: Uint8Array, message: Uint8Array, hash: string): Promise<Uint8Array> {
  const cryptoKey = await crypto.subtle.importKey(
    'raw',
    key.buffer as ArrayBuffer,
    { name: 'HMAC', hash: { name: hash } },
    false,
    ['sign']
  )
  const sig = await crypto.subtle.sign('HMAC', cryptoKey, message.buffer as ArrayBuffer)
  return new Uint8Array(sig)
}

async function generateTotp(secret: string, interval: number, hash: string, digits: number): Promise<string> {
  const key = base32Decode(secret)
  if (key.length === 0) throw new Error('Invalid secret')
  const counter = Math.floor(Date.now() / 1000 / interval)
  const counterBytes = new Uint8Array(8)
  let c = counter
  for (let i = 7; i >= 0; i--) {
    counterBytes[i] = c & 0xff
    c = Math.floor(c / 256)
  }
  const hmac = await hmacSha(key, counterBytes, hash)
  const offset = hmac[hmac.length - 1] & 0xf
  const binCode =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff)
  const code = binCode % 10 ** digits
  return code.toString().padStart(digits, '0')
}

export function OtpCheckerTool() {
  const [secret, setSecret] = useState('')
  const [code, setCode] = useState('')
  const [secondsLeft, setSecondsLeft] = useState(0)
  const [settings, set] = useToolSettings('otp-checker', DEFAULTS)

  const interval = parseInt(settings.interval, 10)
  const digits = parseInt(settings.digits, 10)

  const run = useCallback(async () => {
    if (!secret.trim()) {
      toast.error('Enter a secret first.')
      return
    }
    try {
      const generated = await generateTotp(secret.trim(), interval, settings.hash, digits)
      setCode(generated)
      setSecondsLeft(interval - (Math.floor(Date.now() / 1000) % interval))
    } catch {
      toast.error('Invalid base32 secret.')
    }
  }, [secret, interval, settings.hash, digits])

  useEffect(() => {
    if (!code) return
    const id = setInterval(() => {
      const left = interval - (Math.floor(Date.now() / 1000) % interval)
      setSecondsLeft(left)
      if (left === interval) {
        run()
      }
    }, 250)
    return () => clearInterval(id)
  }, [code, interval, run])

  const progress = code ? Math.round(((interval - secondsLeft) / interval) * 100) : 0

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab using the Web Crypto API. Your secret never leaves your device." />
      <div className="space-y-2">
        <Label htmlFor="otp-secret">Base32 Secret</Label>
        <Input
          id="otp-secret"
          value={secret}
          onChange={(e) => setSecret(e.target.value)}
          placeholder="JBSWY3DPEHPK3PXP"
          className="min-h-11 font-mono"
        />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="otp-interval">Interval</Label>
          <Select value={settings.interval} onValueChange={(v) => set({ interval: v })}>
            <SelectTrigger id="otp-interval" className="min-h-11">
              <span>{settings.interval}s</span>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="30">30s</SelectItem>
              <SelectItem value="60">60s</SelectItem>
              <SelectItem value="90">90s</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="otp-hash">Hash</Label>
          <Select value={settings.hash} onValueChange={(v) => set({ hash: v })}>
            <SelectTrigger id="otp-hash" className="min-h-11">
              <span>{settings.hash}</span>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="SHA-1">SHA-1</SelectItem>
              <SelectItem value="SHA-256">SHA-256</SelectItem>
              <SelectItem value="SHA-512">SHA-512</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="otp-digits">Digits</Label>
          <Select value={settings.digits} onValueChange={(v) => set({ digits: v })}>
            <SelectTrigger id="otp-digits" className="min-h-11">
              <span>{settings.digits}</span>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="6">6</SelectItem>
              <SelectItem value="8">8</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
      <Button onClick={run} className="min-h-11 w-full sm:w-auto">
        Generate Code
      </Button>
      {code && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <code className="flex-1 break-all rounded-md border bg-background p-3 text-2xl font-mono tracking-widest">
              {code}
            </code>
            <Button
              variant="outline"
              size="sm"
              className="min-h-11"
              onClick={() => copyWithFeedback(code)}
            >
              Copy
            </Button>
          </div>
          <div className="space-y-1">
            <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
              <div
                className="h-full bg-primary transition-all duration-200"
                style={{ width: `${progress}%` }}
              />
            </div>
            <p className="text-xs text-muted-foreground">
              Next code in {secondsLeft}s
            </p>
          </div>
        </div>
      )}
    </div>
  )
}
