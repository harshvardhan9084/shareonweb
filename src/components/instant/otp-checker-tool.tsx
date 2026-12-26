'use client'

// TOTP Code Generator — generates time-based one-time passwords (RFC 6238)
// from a base32 secret key. Everything runs locally in this tab; the secret
// is never sent to any server.

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Copy, RefreshCw } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip, useRunShortcut } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const B32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'

function base32Decode(input: string): Uint8Array {
  const clean = input.replace(/\s+/g, '').toUpperCase().replace(/=+$/, '')
  if (!clean) throw new Error('Empty secret')
  let bits = 0
  let value = 0
  const bytes: number[] = []
  for (const char of clean) {
    const idx = B32_ALPHABET.indexOf(char)
    if (idx === -1) throw new Error('Invalid base32 character')
    value = (value << 5) | idx
    bits += 5
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 0xff)
      bits -= 8
    }
  }
  return new Uint8Array(bytes)
}

async function hmacSha1(key: Uint8Array, message: Uint8Array): Promise<Uint8Array> {
  const cryptoKey = await crypto.subtle.importKey(
    'raw', key, { name: 'HMAC', hash: 'SHA-1' }, false, ['sign']
  )
  const sig = await crypto.subtle.sign('HMAC', cryptoKey, message)
  return new Uint8Array(sig)
}

function hotp(secret: Uint8Array, counter: number): Promise<number> {
  const buf = new ArrayBuffer(8)
  const view = new DataView(buf)
  view.setUint32(4, counter, false)
  return hmacSha1(secret, new Uint8Array(buf)).then((hmac) => {
    const offset = hmac[hmac.length - 1] & 0x0f
    const binCode =
      ((hmac[offset] & 0x7f) << 24) |
      ((hmac[offset + 1] & 0xff) << 16) |
      ((hmac[offset + 2] & 0xff) << 8) |
      (hmac[offset + 3] & 0xff)
    return binCode % 1000000
  })
}

export function OtpCheckerTool() {
  const [secret, setSecret] = useState('')
  const [code, setCode] = useState('')
  const [timeLeft, setTimeLeft] = useState(30)
  const [step, setStep] = useState(30)
  const [settings, setSettings] = useToolSettings('otp-checker', { step: 30 })

  const updateCode = useCallback(async () => {
    if (!secret.trim()) {
      setCode('')
      return
    }
    try {
      const key = base32Decode(secret)
      const counter = Math.floor(Date.now() / 1000 / step)
      const value = await hotp(key, counter)
      setCode(String(value).padStart(6, '0'))
      setTimeLeft(step - (Math.floor(Date.now() / 1000) % step))
    } catch {
      setCode('')
      toast.error('Invalid secret — check for typos.')
    }
  }, [secret, step])

  useEffect(() => {
    updateCode()
    const interval = setInterval(updateCode, 1000)
    return () => clearInterval(interval)
  }, [updateCode])

  useEffect(() => {
    setStep(settings.step)
  }, [settings.step])

  useRunShortcut(updateCode)

  const progress = useMemo(() => (timeLeft / step) * 100, [timeLeft, step])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your secret is processed entirely in this tab. Nothing is ever sent over the network." />
      <div className="space-y-2">
        <Label htmlFor="otp-secret">Base32 Secret Key</Label>
        <Input
          id="otp-secret"
          value={secret}
          onChange={(e) => setSecret(e.target.value)}
          placeholder="JBSWY3DPEHPK3PXP"
          className="min-h-11 font-mono"
          autoComplete="off"
          spellCheck={false}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="otp-step">Code Interval</Label>
        <Select
          id="otp-step"
          value={String(step)}
          onValueChange={(v) => {
            setStep(Number(v))
            settings.step = Number(v)
          }}
        >
          <option value="30">30 seconds</option>
          <option value="60">60 seconds</option>
        </Select>
      </div>
      <div className="rounded-lg border border-border bg-card p-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-sm text-muted-foreground">Current code</p>
            <p className="mt-1 font-mono text-3xl font-bold tracking-widest">
              {code || '······'}
            </p>
          </div>
          <Button
            variant="outline"
            size="icon"
            className="min-h-11 min-w-11"
            onClick={() => code && copyWithFeedback(code)}
            disabled={!code}
            aria-label="Copy code"
          >
            <Copy className="h-4 w-4" />
          </Button>
        </div>
        <div className="mt-4">
          <div className="mb-1 flex items-center justify-between text-xs text-muted-foreground">
            <span>Refreshes in</span>
            <span>{timeLeft}s</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-primary transition-all duration-1000"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      </div>
      <div className="flex gap-2">
        <Button onClick={updateCode} className="min-h-11 flex-1">
          <RefreshCw className="mr-2 h-4 w-4" />
          Refresh
        </Button>
      </div>
    </div>
  )
}
