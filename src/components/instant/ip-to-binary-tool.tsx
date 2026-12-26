'use client'

// IP to Binary — converts an IPv4 address into binary, hex, and decimal parts.
// All conversion happens on-device with plain browser APIs; no network calls.

import { useCallback, useState } from 'react'
import { Copy, Check } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function IpToBinaryTool() {
  const [ip, setIp] = useState('')
  const [result, setResult] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const settings = useToolSettings('sow-ip-to-binary-settings-v1', { showDecimal: true, showHex: true, showBinary: true })

  const convert = useCallback(() => {
    const trimmed = ip.trim()
    if (!trimmed) {
      toast.error('Please enter an IPv4 address.')
      setResult(null)
      return
    }

    const parts = trimmed.split('.')
    if (parts.length !== 4) {
      toast.error('IPv4 addresses have exactly 4 octets.')
      setResult(null)
      return
    }

    const octets = parts.map((part) => {
      if (!/^\d+$/.test(part)) {
        return null
      }
      const num = Number(part)
      if (num > 255 || Number.isNaN(num)) {
        return null
      }
      return num
    })

    if (octets.some((o) => o === null)) {
      toast.error('Each octet must be a number from 0 to 255.')
      setResult(null)
      return
    }

    const valid = octets as number[]
    const binaryParts = valid.map((o) => o.toString(2).padStart(8, '0'))
    const hexParts = valid.map((o) => o.toString(16).padStart(2, '0').toUpperCase())
    const fullBinary = binaryParts.join('')

    const lines: string[] = []
    lines.push(`IP: ${trimmed}`)
    if (settings.showBinary) {
      lines.push(`Binary: ${binaryParts.join('.')}`)
      lines.push(`Full Binary: ${fullBinary}`)
    }
    if (settings.showHex) {
      lines.push(`Hex: ${hexParts.join('.')}`)
    }
    if (settings.showDecimal) {
      lines.push(`Decimal: ${valid.join('.')}`)
    }

    setResult(lines.join('\n'))
    setCopied(false)
  }, [ip, settings])

  const handleCopy = useCallback(async () => {
    if (!result) return
    const ok = await copyWithFeedback(result)
    if (ok) {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }, [result])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="ip-input">IPv4 Address</Label>
        <Input
          id="ip-input"
          value={ip}
          onChange={(e) => setIp(e.target.value)}
          placeholder="e.g. 192.168.1.1"
          className="min-h-11 font-mono"
          inputMode="decimal"
        />
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={convert} className="min-h-11">Convert</Button>
        {result && (
          <Button variant="outline" onClick={handleCopy} className="min-h-11">
            {copied ? <Check className="mr-2 h-4 w-4" /> : <Copy className="mr-2 h-4 w-4" />}
            {copied ? 'Copied' : 'Copy'}
          </Button>
        )}
      </div>
      {result && (
        <pre className="rounded-md border bg-background p-4 text-sm font-mono whitespace-pre-wrap break-all">
          {result}
        </pre>
      )}
    </div>
  )
}