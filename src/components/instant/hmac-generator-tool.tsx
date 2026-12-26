'use client'

// HMAC Generator — computes HMAC signatures using SHA-256/384/512 via the
// Web Crypto API. Everything stays in this tab; no data ever leaves the device.

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Check, Copy, Download } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

type Algorithm = 'SHA-256' | 'SHA-384' | 'SHA-512'
type OutputFormat = 'hex' | 'base64'

export function HmacGeneratorTool() {
  const settings = useToolSettings('sow-hmac-generator-settings-v1', {
    algorithm: 'SHA-256' as Algorithm,
    format: 'hex' as OutputFormat,
  })

  const [message, setMessage] = useState('')
  const [key, setKey] = useState('')
  const [result, setResult] = useState('')
  const [copied, setCopied] = useState(false)

  const computeHmac = useCallback(async () => {
    if (!message.trim()) {
      toast.error('Enter a message to sign.')
      setResult('')
      return
    }
    if (!key.trim()) {
      toast.error('Enter a secret key.')
      setResult('')
      return
    }

    try {
      const enc = new TextEncoder()
      const cryptoKey = await crypto.subtle.importKey(
        'raw',
        enc.encode(key),
        { name: 'HMAC', hash: settings.algorithm },
        false,
        ['sign']
      )
      const signature = await crypto.subtle.sign('HMAC', cryptoKey, enc.encode(message))
      const bytes = new Uint8Array(signature)
      const hex = Array.from(bytes).map((b) => b.toString(16).padStart(2, '0')).join('')
      setResult(settings.format === 'hex' ? hex : btoa(String.fromCharCode(...bytes)))
    } catch {
      toast.error('Could not compute HMAC. Check your inputs.')
      setResult('')
    }
  }, [message, key, settings.algorithm, settings.format])

  useEffect(() => {
    if (message.trim() && key.trim()) {
      void computeHmac()
    } else {
      setResult('')
    }
  }, [message, key, settings.algorithm, settings.format, computeHmac])

  const handleCopy = useCallback(() => {
    if (!result) return
    copyWithFeedback(result)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }, [result])

  const handleDownload = useCallback(() => {
    if (!result) return
    const ext = settings.format === 'hex' ? 'txt' : 'txt'
    downloadBlob(result, safeFilename(`hmac-${settings.algorithm.replace('SHA-', 'sha')}-${settings.format}.${ext}`), 'text/plain')
  }, [result, settings.algorithm, settings.format])

  const outputLabel = useMemo(() => {
    if (!message.trim() && !key.trim()) return 'Result appears here when you type a message and key.'
    if (!result) return 'Waiting for valid message and key…'
    return 'HMAC signature'
  }, [message, key, result])

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="Everything runs in this tab with the Web Crypto API. Nothing is sent anywhere." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="hmac-message">Message</Label>
          <Input
            id="hmac-message"
            placeholder="Type the text to sign…"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="hmac-key">Secret key</Label>
          <Input
            id="hmac-key"
            type="password"
            placeholder="Your secret key…"
            value={key}
            onChange={(e) => setKey(e.target.value)}
            className="min-h-11"
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="hmac-algorithm">Algorithm</Label>
          <Select
            id="hmac-algorithm"
            value={settings.algorithm}
            onValueChange={(v) => settings.set('algorithm', v as Algorithm)}
          >
            <option value="SHA-256">SHA-256</option>
            <option value="SHA-384">SHA-384</option>
            <option value="SHA-512">SHA-512</option>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="hmac-format">Output format</Label>
          <Select
            id="hmac-format"
            value={settings.format}
            onValueChange={(v) => settings.set('format', v as OutputFormat)}
          >
            <option value="hex">Hex</option>
            <option value="base64">Base64</option>
          </Select>
        </div>
      </div>

      <div className="rounded-lg border border-border bg-background p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-muted-foreground">{outputLabel}</p>
            {result && (
              <code className="mt-2 block break-all rounded-md bg-muted p-2 text-sm">{result}</code>
            )}
          </div>
          {result && (
            <div className="flex shrink-0 gap-2">
              <Button variant="outline" size="sm" className="min-h-11" onClick={handleCopy}>
                {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
                {copied ? 'Copied' : 'Copy'}
              </Button>
              <Button variant="outline" size="sm" className="min-h-11" onClick={handleDownload}>
                <Download className="size-4" />
                Download
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
