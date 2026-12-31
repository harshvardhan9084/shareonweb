'use client'

// IP to Binary — converts IPv4 addresses into binary, hex, and decimal
// representations entirely in the browser. No data leaves this device.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { copyWithFeedback, PrivacyStrip, DownloadAllButton } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'

function isValidIPv4(s: string): boolean {
  const parts = s.trim().split('.')
  if (parts.length !== 4) return false
  return parts.every((p) => {
    if (!/^\d{1,3}$/.test(p)) return false
    const n = Number(p)
    return n >= 0 && n <= 255
  })
}

function toBinary(n: number): string {
  return n.toString(2).padStart(8, '0')
}

function toHex(n: number): string {
  return n.toString(16).toUpperCase().padStart(2, '0')
}

export function IpToBinaryTool() {
  const [value, setValue] = useState('')

  const result = useMemo(() => {
    if (!isValidIPv4(value)) return null
    const parts = value.trim().split('.').map(Number)
    const binaryParts = parts.map(toBinary)
    const hexParts = parts.map(toHex)
    return {
      binaryParts,
      hexParts,
      decimalParts: parts,
      binary: binaryParts.join('.'),
      hex: hexParts.join('.'),
      decimal: parts.join('.'),
      fullBinary: binaryParts.join(''),
    }
  }, [value])

  const run = useCallback(() => {
    if (!value.trim()) {
      toast.error('Please enter an IPv4 address first.')
      return
    }
    if (!isValidIPv4(value)) {
      toast.error('Invalid IPv4 address. Use four octets between 0 and 255.')
    }
  }, [value])

  const downloadText = useMemo(() => {
    if (!result) return ''
    return [
      `IP Address: ${value.trim()}`,
      `Binary: ${result.binary}`,
      `Hex: ${result.hex}`,
      `Decimal: ${result.decimal}`,
      `Full 32-bit Binary: ${result.fullBinary}`,
      '',
      'Octet breakdown:',
      ...result.binaryParts.map((b, i) => (
        `  Octet ${i + 1}: ${b} (hex ${result.hexParts[i]}, decimal ${result.decimalParts[i]})`
      )),
    ].join('\n')
  }, [result, value])

  const downloadBlob = useMemo(() => {
    if (!downloadText) return null
    return new Blob([downloadText], { type: 'text/plain;charset=utf-8' })
  }, [downloadText])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your IP address never leaves your device." />
      <div className="space-y-2">
        <Label htmlFor="ip-input">IPv4 Address</Label>
        <Input
          id="ip-input"
          placeholder="e.g. 192.168.1.1"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          className="min-h-11 font-mono"
          onKeyDown={(e) => e.key === 'Enter' && run()}
        />
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={run} className="min-h-11">Convert</Button>
        <TwoStepClear
          question="Clear the IP address?"
          onErase={() => setValue('')}
        />
      </div>
      {result && (
        <div className="space-y-4">
          <div className="rounded-lg border bg-background p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-medium">Binary (dotted)</span>
              <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(result.binary)}>Copy</Button>
            </div>
            <code className="block break-all font-mono text-sm">{result.binary}</code>
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-medium">Hex (dotted)</span>
              <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(result.hex)}>Copy</Button>
            </div>
            <code className="block break-all font-mono text-sm">{result.hex}</code>
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-medium">Decimal (dotted)</span>
              <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(result.decimal)}>Copy</Button>
            </div>
            <code className="block break-all font-mono text-sm">{result.decimal}</code>
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-medium">Full 32-bit Binary</span>
              <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(result.fullBinary)}>Copy</Button>
            </div>
            <code className="block break-all font-mono text-sm">{result.fullBinary}</code>
          </div>
          <div className="rounded-lg border bg-background p-4">
            <h3 className="mb-3 text-sm font-medium">Octet Breakdown</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {result.binaryParts.map((b, i) => (
                <div key={i} className="rounded-md border p-3 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Octet {i + 1}</span>
                    <span className="font-mono">{result.decimalParts[i]}</span>
                  </div>
                  <div className="mt-1 flex justify-between font-mono">
                    <span>{b}</span>
                    <span className="text-muted-foreground">0x{result.hexParts[i]}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
          {downloadBlob && (
            <DownloadAllButton
              files={[{ name: 'ip-to-binary.txt', blob: downloadBlob }]}
              archiveName="ip-to-binary.txt"
            />
          )}
        </div>
      )}
    </div>
  )
}
