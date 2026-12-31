'use client'

// OTP URL Builder — composes otpauth:// URIs for 2FA enrollment QR codes.
// Everything happens in this tab: parsing, validation, and output generation.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { copyWithFeedback, downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  algorithm: 'SHA1',
  digits: '6',
  period: '30',
}

function randomBase32(length = 32) {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'
  const bytes = new Uint8Array(length)
  crypto.getRandomValues(bytes)
  let out = ''
  for (let i = 0; i < length; i++) out += chars[bytes[i] % 32]
  return out
}

function isValidBase32(s: string) {
  return /^[A-Z2-7]+$/.test(s.replace(/\s/g, '').toUpperCase())
}

export function OtpUrlBuilderTool() {
  const [label, setLabel] = useState('')
  const [issuer, setIssuer] = useState('')
  const [secret, setSecret] = useState('')
  const [settings, set] = useToolSettings('otp-url-builder', DEFAULTS)

  const buildUri = useCallback(() => {
    const cleanLabel = label.trim()
    const cleanIssuer = issuer.trim()
    const cleanSecret = secret.replace(/\s/g, '').toUpperCase()

    if (!cleanLabel) {
      toast.error('Enter an account label.')
      return ''
    }
    if (!cleanSecret) {
      toast.error('Enter a secret key or generate one.')
      return ''
    }
    if (!isValidBase32(cleanSecret)) {
      toast.error('Secret must be valid base32 (A-Z, 2-7).')
      return ''
    }

    const params = new URLSearchParams({
      secret: cleanSecret,
      issuer: cleanIssuer || cleanLabel,
      algorithm: settings.algorithm,
      digits: settings.digits,
      period: settings.period,
    })

    const labelPart = cleanIssuer ? `${cleanIssuer}:${cleanLabel}` : cleanLabel
    return `otpauth://totp/${encodeURIComponent(labelPart)}?${params.toString()}`
  }, [label, issuer, secret, settings])

  const [result, setResult] = useState('')

  const run = useCallback(() => {
    const uri = buildUri()
    if (uri) setResult(uri)
  }, [buildUri])

  const handleGenerate = useCallback(() => {
    setSecret(randomBase32())
    toast.success('Random secret generated.')
  }, [])

  const handleDownload = useCallback(() => {
    if (!result) return
    downloadBlob(new Blob([result], { type: 'text/plain' }), 'otpauth-uri.txt')
  }, [result])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your secret key is composed into a URI entirely in this tab — nothing is sent anywhere." />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="otp-label">Account label</Label>
          <Input id="otp-label" placeholder="user@example.com" value={label} onChange={(e) => setLabel(e.target.value)} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="otp-issuer">Issuer</Label>
          <Input id="otp-issuer" placeholder="Example Corp" value={issuer} onChange={(e) => setIssuer(e.target.value)} className="min-h-11" />
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="otp-secret">Secret key (base32)</Label>
        <div className="flex gap-2">
          <Input id="otp-secret" placeholder="JBSWY3DPEHPK3PXP" value={secret} onChange={(e) => setSecret(e.target.value)} className="min-h-11 flex-1" />
          <Button variant="outline" onClick={handleGenerate} className="min-h-11">Generate</Button>
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="otp-algorithm">Algorithm</Label>
          <Select value={settings.algorithm} onValueChange={(v) => set({ algorithm: v })}>
            <SelectTrigger id="otp-algorithm" className="min-h-11"><span>SHA1</span></SelectTrigger>
            <SelectContent>
              <SelectItem value="SHA1">SHA1</SelectItem>
              <SelectItem value="SHA256">SHA256</SelectItem>
              <SelectItem value="SHA512">SHA512</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="otp-digits">Digits</Label>
          <Select value={settings.digits} onValueChange={(v) => set({ digits: v })}>
            <SelectTrigger id="otp-digits" className="min-h-11"><span>{settings.digits}</span></SelectTrigger>
            <SelectContent>
              <SelectItem value="6">6</SelectItem>
              <SelectItem value="7">7</SelectItem>
              <SelectItem value="8">8</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="otp-period">Period (s)</Label>
          <Select value={settings.period} onValueChange={(v) => set({ period: v })}>
            <SelectTrigger id="otp-period" className="min-h-11"><span>{settings.period}</span></SelectTrigger>
            <SelectContent>
              <SelectItem value="30">30</SelectItem>
              <SelectItem value="60">60</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
      <Button onClick={run} className="min-h-11 w-full sm:w-auto">Build URI</Button>
      {result && (
        <div className="space-y-2">
          <Label>Result</Label>
          <code className="block break-all rounded-md border bg-background p-3 text-sm">{result}</code>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => copyWithFeedback(result)} className="min-h-11 flex-1">Copy</Button>
            <Button variant="outline" onClick={handleDownload} className="min-h-11 flex-1">Download</Button>
          </div>
        </div>
      )}
    </div>
  )
}
