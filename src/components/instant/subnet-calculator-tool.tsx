'use client'

// Subnet Calculator — computes network, broadcast, host range and mask from
// any IP/CIDR input. All math is done in the browser with plain arithmetic.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'

const DEFAULTS = { prefix: 24 }

interface SubnetInfo {
  network: string
  broadcast: string
  firstHost: string
  lastHost: string
  mask: string
  wildcard: string
  hostCount: number
  totalIps: number
  cidr: string
}

function ipToInt(ip: string): number | null {
  const parts = ip.split('.').map(Number)
  if (parts.length !== 4 || parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) return null
  return ((parts[0] << 24) | (parts[1] << 16) | (parts[2] << 8) | parts[3]) >>> 0
}

function intToIp(val: number): string {
  return `${(val >>> 24) & 255}.${(val >>> 16) & 255}.${(val >>> 8) & 255}.${val & 255}`
}

function calculateSubnet(ip: string, prefix: number): SubnetInfo | null {
  const int = ipToInt(ip)
  if (int === null || prefix < 0 || prefix > 32) return null
  const mask = prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0
  const network = int & mask
  const broadcast = network | (~mask >>> 0)
  const hostCount = prefix >= 31 ? Math.max(0, 2 ** (32 - prefix) - 2) : 2 ** (32 - prefix) - 2
  const totalIps = 2 ** (32 - prefix)
  const firstHost = prefix >= 31 ? intToIp(network) : intToIp(network + 1)
  const lastHost = prefix >= 31 ? intToIp(broadcast) : intToIp(broadcast - 1)
  return {
    network: intToIp(network),
    broadcast: intToIp(broadcast),
    firstHost,
    lastHost,
    mask: intToIp(mask),
    wildcard: intToIp(~mask >>> 0),
    hostCount,
    totalIps,
    cidr: `${intToIp(network)}/${prefix}`
  }
}

function listSubnets(ip: string, prefix: number): string[] {
  const int = ipToInt(ip)
  if (int === null || prefix < 0 || prefix > 32) return []
  const mask = prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0
  const network = int & mask
  const step = 2 ** (32 - prefix)
  const count = Math.min(32, 2 ** prefix)
  const out: string[] = []
  for (let i = 0; i < count; i++) {
    out.push(intToIp((network + i * step) >>> 0))
  }
  return out
}

export function SubnetCalculatorTool() {
  const [ip, setIp] = useState('192.168.1.0')
  const [settings, set] = useToolSettings('subnet-calculator', DEFAULTS)
  const [result, setResult] = useState<SubnetInfo | null>(null)
  const [subnets, setSubnets] = useState<string[]>([])

  const run = useCallback(() => {
    if (!ip.trim()) {
      toast.error('Enter an IP address first.')
      setResult(null)
      setSubnets([])
      return
    }
    const info = calculateSubnet(ip.trim(), settings.prefix)
    if (!info) {
      toast.error('Invalid IP or prefix. Try like 192.168.1.0/24.')
      setResult(null)
      setSubnets([])
      return
    }
    setResult(info)
    if (settings.prefix <= 24) {
      setSubnets(listSubnets(ip.trim(), settings.prefix))
    } else {
      setSubnets([])
    }
  }, [ip, settings.prefix])

  const rows = result
    ? [
        { label: 'Network', value: result.network },
        { label: 'Broadcast', value: result.broadcast },
        { label: 'First host', value: result.firstHost },
        { label: 'Last host', value: result.lastHost },
        { label: 'Netmask', value: result.mask },
        { label: 'Wildcard', value: result.wildcard },
        { label: 'Hosts', value: String(result.hostCount) },
        { label: 'Total IPs', value: String(result.totalIps) }
      ]
    : []

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All calculations run locally in this tab. Your IP never leaves your device." />
      <div className="grid gap-4 sm:grid-cols-[1fr_auto] sm:items-end">
        <div className="space-y-2">
          <Label htmlFor="ip-input">IP address</Label>
          <Input
            id="ip-input"
            value={ip}
            onChange={(e) => setIp(e.target.value)}
            placeholder="192.168.1.0"
            className="min-h-11 font-mono"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="prefix-select">Prefix</Label>
          <Select
            value={String(settings.prefix)}
            onValueChange={(v) => set({ prefix: Number(v) })}
          >
            <SelectTrigger id="prefix-select" className="min-h-11 w-full sm:w-28">
              <SelectValue placeholder="Prefix" />
            </SelectTrigger>
            <SelectContent>
              {Array.from({ length: 33 }, (_, i) => (
                <SelectItem key={i} value={String(i)}>
                  /{i}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <Button onClick={run} className="min-h-11 w-full sm:w-auto">
          Calculate
        </Button>
      </div>

      {result && (
        <Card>
          <CardContent className="space-y-3 pt-4">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="secondary">{result.cidr}</Badge>
              <span className="text-sm text-muted-foreground">
                {result.hostCount.toLocaleString()} usable hosts
              </span>
            </div>
            <Separator />
            <div className="grid gap-2 sm:grid-cols-2">
              {rows.map((row) => (
                <div key={row.label} className="flex items-center justify-between gap-2 rounded-md border bg-background px-3 py-2">
                  <span className="text-sm text-muted-foreground">{row.label}</span>
                  <div className="flex items-center gap-2">
                    <code className="font-mono text-sm">{row.value}</code>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="min-h-11 px-2"
                      onClick={() => copyWithFeedback(row.value)}
                      aria-label={`Copy ${row.label}`}
                    >
                      Copy
                    </Button>
                  </div>
                </div>
              ))}
            </div>
            {subnets.length > 0 && (
              <>
                <Separator />
                <div>
                  <p className="mb-2 text-sm font-medium">Subnets in this range</p>
                  <div className="flex max-h-48 flex-wrap gap-1 overflow-y-auto">
                    {subnets.map((s) => (
                      <Badge key={s} variant="outline" className="font-mono">
                        {s}
                      </Badge>
                    ))}
                  </div>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  )
}
