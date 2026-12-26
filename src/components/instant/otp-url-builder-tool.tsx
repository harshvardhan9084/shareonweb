'use client'

// OTP URL Builder — composes otpauth:// URIs for 2FA enrollment QR codes.
// All computation happens locally in this tab; no secret leaves the device.

import { useCallback, useMemo, useState } from 'react'
import { Check, Copy, Download } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function OtpUrlBuilderTool() {
  const [settings, setSettings] = useToolSettings('otp-url-builder', {
    issuer: 'Example Corp',
    account: 'user@example.com',
    secret: 'JBSWY3DPEHPK3PXP',
    algorithm: 'SHA1',
    digits: '6',
    period: '30',
  })

  const [issuer, setIssuer] = useState(settings.issuer)
  const [account, setAccount] = useState(settings.account)
  const [secret, setSecret] = useState(settings.secret)
  const [algorithm, setAlgorithm] = useState(settings.algorithm)
  const [digits, setDigits] = useState(settings.digits)
  const [period, setPeriod] = useState(settings.period)
  const [copied, setCopied] = useState(false)

  const uri = useMemo(() => {
    const cleanIssuer = issuer.trim().replace(/:/g, '')
    const cleanAccount = account.trim().replace(/:/g, '')
    const cleanSecret = secret.trim().replace(/\s+/g, '').toUpperCase()
    if (!cleanIssuer || !cleanAccount || !cleanSecret) return ''
    const label = `${encodeURIComponent(cleanIssuer)}:${encodeURIComponent(cleanAccount)}`
    const params = new URLSearchParams({
      secret: cleanSecret,
      issuer: cleanIssuer,
      algorithm,
      digits,
      period,
    })
    return `otpauth://totp/${label}?${params.toString()}`
  }, [issuer, account, secret, algorithm, digits, period])

  const persist = useCallback(() => {
    setSettings({ issuer, account, secret, algorithm, digits, period })
  }, [settings, issuer, account, secret, algorithm, digits, period])

  const handleCopy = useCallback(() => {
    if (!uri) {
      toast.error('Fill in issuer, account, and secret first.')
      return
    }
    copyWithFeedback(uri)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }, [uri])

  const handleDownload = useCallback(() => {
    if (!uri) {
      toast.error('Fill in issuer, account, and secret first.')
      return
    }
    const filename = safeFilename(`${issuer || 'otp'}-otpauth.txt`)
    downloadBlob(new Blob([uri], { type: 'text/plain' }), filename)
  }, [uri, issuer])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything runs in this tab. Your secret never leaves this device." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="issuer">Issuer</Label>
          <Input
            id="issuer"
            value={issuer}
            onChange={(e) => setIssuer(e.target.value)}
            placeholder="Example Corp"
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="account">Account</Label>
          <Input
            id="account"
            value={account}
            onChange={(e) => setAccount(e.target.value)}
            placeholder="user@example.com"
            className="min-h-11"
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="secret">Secret (Base32)</Label>
        <Input
          id="secret"
          value={secret}
          onChange={(e) => setSecret(e.target.value)}
          placeholder="JBSWY3DPEHPK3PXP"
          className="min-h-11 font-mono"
          spellCheck={false}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="algorithm">Algorithm</Label>
          <Select id="algorithm" value={algorithm} onValueChange={setAlgorithm} className="min-h-11">
            <option value="SHA1">SHA1</option>
            <option value="SHA256">SHA256</option>
            <option value="SHA512">SHA512</option>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="digits">Digits</Label>
          <Select id="digits" value={digits} onValueChange={setDigits} className="min-h-11">
            <option value="6">6</option>
            <option value="8">8</option>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="period">Period (s)</Label>
          <Select id="period" value={period} onValueChange={setPeriod} className="min-h-11">
            <option value="30">30</option>
            <option value="60">60</option>
          </Select>
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        <Button onClick={persist} className="min-h-11">Save Settings</Button>
      </div>

      {uri ? (
        <div className="space-y-3">
          <Label>Generated URI</Label>
          <div className="rounded-md border bg-background p-3">
            <code className="block break-all text-sm">{uri}</code>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={handleCopy} className="min-h-11">
              {copied ? <Check className="mr-2 h-4 w-4" /> : <Copy className="mr-2 h-4 w-4" />}
              {copied ? 'Copied' : 'Copy'}
            </Button>
            <Button variant="outline" onClick={handleDownload} className="min-h-11">
              <Download className="mr-2 h-4 w-4" />
              Download
            </Button>
          </div>
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">
          Fill in issuer, account, and secret to see the generated URI.
        </p>
      )}
    </div>
  )
}
