'use client'

// Subnet Calculator — computes CIDR ranges, masks, broadcast, and host counts
// entirely on-device using plain JavaScript bitwise operations. No data leaves
// this tab; the IP you type never touches a server.

import { useCallback, useMemo, useState } from 'react'
import { Copy, Download } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function SubnetCalculatorTool() {
  const [ip, setIp] = useState('192.168.1.0')
  const [prefix, setPrefix] = useState(24)
  const settings = useToolSettings('sow-subnet-calculator-settings-v1', {})

  const parseIP = useCallback((value: string): number[] | null => {
    const parts = value.trim().split('.')
    if (parts.length !== 4) return null
    const octets: number[] = []
    for (const part of parts) {
      if (!/^\d{1,3}$/.test(part)) return null
      const n = parseInt(part, 10)
      if (n < 0 || n > 255) return null
      octets.push(n)
    }
    return octets
  }, [])

  const ipToInt = useCallback((octets: number[]): number => {
    return ((octets[0] << 24) | (octets[1] << 16) | (octets[2] << 8) | octets[3]) >>> 0
  }, [])

  const intToIP = useCallback((value: number): string => {
    return [
      (value >>> 24) & 255,
      (value >>> 16) & 255,
      (value >>> 8) & 255,
      value & 255,
    ].join('.')
  }, [])

  const result = useMemo(() => {
    const octets = parseIP(ip)
    if (!octets) return null
    if (prefix < 0 || prefix > 32) return null

    const ipInt = ipToInt(octets)
    const mask = prefix === 0 ? 0 : (0xFFFFFFFF << (32 - prefix)) >>> 0
    const network = ipInt & mask
    const broadcast = network | (~mask >>> 0)
    const hostBits = 32 - prefix
    const totalHosts = Math.pow(2, hostBits)
    const usableHosts = prefix === 32 ? 1 : prefix === 31 ? 2 : Math.max(totalHosts - 2, 0)
    const firstUsable = prefix === 32 ? network : prefix === 31 ? network : network + 1
    const lastUsable = prefix === 32 ? broadcast : prefix === 31 ? broadcast : broadcast - 1

    const maskOctets = [
      (mask >>> 24) & 255,
      (mask >>> 16) & 255,
      (mask >>> 8) & 255,
      mask & 255,
    ]
    const wildcardOctets = maskOctets.map((o) => 255 - o)

    return {
      network: intToIP(network),
      broadcast: intToIP(broadcast),
      firstUsable: intToIP(firstUsable),
      lastUsable: intToIP(lastUsable),
      mask: maskOctets.join('.'),
      wildcard: wildcardOctets.join('.'),
      totalHosts,
      usableHosts,
      prefix,
    }
  }, [ip, prefix, parseIP, ipToInt, intToIP])

  const copyAll = useCallback(() => {
    if (!result) {
      toast.error('Enter a valid IP address first.')
      return
    }
    const text = `Subnet: ${result.network}/${result.prefix}\nNetmask: ${result.mask}\nWildcard: ${result.wildcard}\nBroadcast: ${result.broadcast}\nFirst usable: ${result.firstUsable}\nLast usable: ${result.lastUsable}\nTotal hosts: ${result.totalHosts}\nUsable hosts: ${result.usableHosts}`
    copyWithFeedback(text)
  }, [result])

  const downloadAll = useCallback(() => {
    if (!result) {
      toast.error('Enter a valid IP address first.')
      return
    }
    const text = `Subnet: ${result.network}/${result.prefix}\nNetmask: ${result.mask}\nWildcard: ${result.wildcard}\nBroadcast: ${result.broadcast}\nFirst usable: ${result.firstUsable}\nLast usable: ${result.lastUsable}\nTotal hosts: ${result.totalHosts}\nUsable hosts: ${result.usableHosts}\n`
    downloadBlob(text, safeFilename(`subnet-${result.network}-${result.prefix}.txt`), 'text/plain')
  }, [result])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Runs entirely on this device. Your IP never leaves this tab." />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="subnet-ip">IP Address</Label>
          <Input
            id="subnet-ip"
            value={ip}
            onChange={(e) => setIp(e.target.value)}
            placeholder="e.g. 192.168.1.0"
            className="min-h-11 font-mono"
            inputMode="numeric"
            autoComplete="off"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="subnet-prefix">CIDR Prefix</Label>
          <Select
            id="subnet-prefix"
            value={String(prefix)}
            onValueChange={(v) => setPrefix(parseInt(v, 10))}
            className="min-h-11"
          >
            {Array.from({ length: 33 }, (_, i) => (
              <option key={i} value={String(i)}>
                /{i} — {i === 0 ? '0.0.0.0' : `${Array.from({ length: 4 }, (_, j) => {
                  const bits = Math.max(0, Math.min(8, i - j * 8))
                  return bits === 0 ? '0' : bits === 8 ? '255' : String(256 - Math.pow(2, 8 - bits))
                }).join('.')}`}
              </option>
            ))}
          </Select>
        </div>
      </div>

      {result ? (
        <div className="rounded-lg border bg-background p-4 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
            <div className="flex justify-between gap-2">
              <span className="text-muted-foreground">Network</span>
              <code className="font-mono">{result.network}/{result.prefix}</code>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-muted-foreground">Netmask</span>
              <code className="font-mono">{result.mask}</code>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-muted-foreground">Wildcard</span>
              <code className="font-mono">{result.wildcard}</code>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-muted-foreground">Broadcast</span>
              <code className="font-mono">{result.broadcast}</code>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-muted-foreground">First usable</span>
              <code className="font-mono">{result.firstUsable}</code>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-muted-foreground">Last usable</span>
              <code className="font-mono">{result.lastUsable}</code>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-muted-foreground">Total hosts</span>
              <code className="font-mono">{result.totalHosts.toLocaleString()}</code>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-muted-foreground">Usable hosts</span>
              <code className="font-mono">{result.usableHosts.toLocaleString()}</code>
            </div>
          </div>
          <div className="flex flex-col sm:flex-row gap-2 pt-2">
            <Button variant="outline" onClick={copyAll} className="min-h-11 flex-1">
              <Copy className="mr-2 h-4 w-4" /> Copy All
            </Button>
            <Button variant="outline" onClick={downloadAll} className="min-h-11 flex-1">
              <Download className="mr-2 h-4 w-4" /> Download
            </Button>
          </div>
        </div>
      ) : (
        <div className="rounded-lg border border-dashed p-4 text-center text-sm text-muted-foreground">
          Enter a valid IPv4 address to see subnet details.
        </div>
      )}
    </div>
  )
}
