'use client'

// Subnet Calculator — IPv4 CIDR math with nothing hidden. The input accepts
// ip/prefix, ip + dotted mask, or a wildcard mask (the shape firewall configs
// arrive in). Every output is derived from one uint32 with >>> shifts, so
// there is no string guessing anywhere. The /31 and /32 cases follow their
// RFCs (RFC 3021 point-to-point, single host) rather than the minus-two
// formula that lies on those prefixes. Pure arithmetic in this tab: no API,
// no lookup, no storage.
//
// Hydration doctrine: all outputs derive from typed state, so SSR and the
// first client render agree byte for byte.

import { useMemo, useState } from 'react'
import { Check, Copy } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'

interface ParsedInput {
  ip: number
  prefix: number
  note: string
}

interface ParseError {
  message: string
}

/** Number of leading 1-bits in v, if the 1-bits are contiguous from the top;
 *  null when they are not (a mask like 255.0.255.0 is real-world garbage). */
function contiguousOnes(v: number): number | null {
  if (v === 0) return 0
  let n = 0
  let probe = 0x80000000 >>> 0
  while (probe & v) {
    n++
    probe >>>= 1
  }
  const expected = (0xffffffff << (32 - n)) >>> 0
  return v === expected ? n : null
}

/** Parses "192.168.1.130/26", "192.168.1.130 255.255.255.192",
 *  "192.168.1.130 0.0.0.63", or the same with a comma. */
function parseInput(raw: string): ParsedInput | ParseError {
  const text = raw.trim().replace(/\s+/g, ' ')
  if (!text) return { message: 'Type an address first.' }
  const parts = text.includes('/')
    ? text.split('/')
    : text.includes(' ')
      ? text.split(' ')
      : text.split(',')
  const ipStr = parts[0]?.trim() ?? ''
  const second = parts[1]?.trim() ?? ''

  const ipParts = ipStr.split('.')
  if (ipParts.length !== 4 || ipParts.some((p) => p === '' || !/^\d{1,3}$/.test(p))) {
    return { message: `"${ipStr}" is not four dot-separated numbers. Use 192.168.1.130.` }
  }
  const octets = ipParts.map((p) => Number(p))
  if (octets.some((o) => o > 255)) {
    return { message: `An octet in "${ipStr}" is above 255 — that is not an IPv4 address.` }
  }
  const ip = ((octets[0] << 24) | (octets[1] << 16) | (octets[2] << 8) | octets[3]) >>> 0

  if (!second) {
    return { message: 'Add the mask: either /26 or 255.255.255.192 (a wildcard 0.0.0.63 works too).' }
  }

  if (/^\/?\d{1,2}$/.test(second)) {
    const prefix = Number(second.replace('/', ''))
    if (prefix > 32) return { message: `/${prefix} is beyond 32 bits — IPv4 has no such prefix.` }
    return { ip, prefix, note: `read as a prefix length (/${prefix})` }
  }

  const maskParts = second.split('.')
  const isDotted =
    maskParts.length === 4 && maskParts.every((p) => /^\d{1,3}$/.test(p) && Number(p) <= 255)
  if (!isDotted) {
    return { message: `"${second}" is neither a prefix (/26) nor a dotted mask (255.255.255.192).` }
  }
  const m =
    ((Number(maskParts[0]) << 24) | (Number(maskParts[1]) << 16) | (Number(maskParts[2]) << 8) | Number(maskParts[3])) >>> 0

  const asMask = contiguousOnes(m)
  if (asMask !== null) {
    return { ip, prefix: asMask, note: `read as a subnet mask, i.e. /${asMask}` }
  }
  const asWildcard = contiguousOnes((~m >>> 0) >>> 0)
  if (asWildcard !== null) {
    return { ip, prefix: asWildcard, note: `read as a wildcard mask, i.e. /${asWildcard}` }
  }
  return {
    message: `"${second}" is not a contiguous mask or wildcard — real masks are 1-bits followed by 0-bits, with no mixing.`,
  }
}

function toIp(v: number): string {
  return [(v >>> 24) & 255, (v >>> 16) & 255, (v >>> 8) & 255, v & 255].join('.')
}

function toBinary(v: number): string {
  return [
    ((v >>> 24) & 255).toString(2).padStart(8, '0'),
    ((v >>> 16) & 255).toString(2).padStart(8, '0'),
    ((v >>> 8) & 255).toString(2).padStart(8, '0'),
    (v & 255).toString(2).padStart(8, '0'),
  ].join('.')
}

function ipClass(ip: number): string {
  const first = (ip >>> 24) & 255
  if (first <= 127) return 'A'
  if (first <= 191) return 'B'
  if (first <= 223) return 'C'
  if (first <= 239) return 'D (multicast)'
  return 'E (reserved)'
}

function rangeFlags(ip: number): string[] {
  const flags: string[] = []
  const first = (ip >>> 24) & 255
  const second = (ip >>> 16) & 255
  if (first === 10) flags.push('RFC 1918 private')
  if (first === 172 && second >= 16 && second <= 31) flags.push('RFC 1918 private')
  if (first === 192 && second === 168) flags.push('RFC 1918 private')
  if (first === 127) flags.push('loopback')
  if (first === 169 && second === 254) flags.push('link-local (APIPA)')
  if (first === 100 && second >= 64 && second <= 127) flags.push('CGNAT (RFC 6598)')
  if (first >= 224 && first <= 239) flags.push('multicast')
  if (flags.length === 0) flags.push('public')
  return flags
}

interface Row {
  label: string
  value: string
}

interface SplitRow {
  network: string
  first: string
  last: string
  broadcast: string
}

export function SubnetCalcTool() {
  const [raw, setRaw] = useState('192.168.1.130/26')
  const [splitPrefix, setSplitPrefix] = useState('28')
  const [copied, setCopied] = useState(false)

  const parsed = useMemo(() => parseInput(raw), [raw])
  const ok = 'ip' in parsed

  const net = useMemo(() => {
    if (!ok) return null
    const p = parsed.prefix
    const mask = p === 0 ? 0 : (0xffffffff << (32 - p)) >>> 0
    const network = (parsed.ip & mask) >>> 0
    const broadcast = (network | (~mask >>> 0)) >>> 0
    const total = p === 0 ? 4294967296 : 2 ** (32 - p)
    let usable: number
    let firstHost: number
    let lastHost: number
    if (p === 32) {
      usable = 1
      firstHost = network
      lastHost = network
    } else if (p === 31) {
      usable = 2
      firstHost = network
      lastHost = broadcast
    } else {
      usable = total - 2
      firstHost = network + 1
      lastHost = broadcast - 1
    }
    return { mask, network, broadcast, total, usable, firstHost, lastHost }
  }, [parsed, ok])

  const split = useMemo(() => {
    if (!ok || !net) return null
    const p = Number(splitPrefix)
    if (!Number.isInteger(p) || p < 0 || p > 32) {
      return { prefix: 0, childCount: 0, rows: [], capped: false, error: 'The child prefix must be a number between 0 and 32.' }
    }
    if (p <= parsed.prefix) {
      return {
        prefix: p,
        childCount: 0,
        rows: [],
        capped: false,
        error: `/${p} is not inside /${parsed.prefix}. Splitting needs a LARGER prefix (a bigger number).`,
      }
    }
    const childCount = 2 ** (p - parsed.prefix)
    const childMask = (0xffffffff << (32 - p)) >>> 0
    const step = 2 ** (32 - p)
    const cap = 256
    const rows: SplitRow[] = Array.from({ length: Math.min(childCount, cap) }, (_, i) => {
      const base = (net.network + i * step) >>> 0
      const childBroadcast = (base | (~childMask >>> 0)) >>> 0
      const first = p === 32 ? base : p === 31 ? base : base + 1
      const last = p === 32 ? base : p === 31 ? (base | 1) >>> 0 : childBroadcast - 1
      return {
        network: toIp(base),
        first: toIp(first),
        last: toIp(last),
        broadcast: toIp(childBroadcast),
      }
    })
    return { prefix: p, childCount, rows, capped: childCount > cap, error: null as string | null }
  }, [net, splitPrefix, ok, parsed])

  const rows: Row[] = useMemo(() => {
    if (!ok || !net) return []
    return [
      { label: 'Network address', value: toIp(net.network) },
      { label: 'Broadcast address', value: toIp(net.broadcast) },
      { label: 'Subnet mask', value: toIp(net.mask) },
      { label: 'Wildcard mask', value: toIp((~net.mask >>> 0) >>> 0) },
      { label: 'Prefix length', value: `/${parsed.prefix}` },
      { label: 'First usable host', value: toIp(net.firstHost) },
      { label: 'Last usable host', value: toIp(net.lastHost) },
      {
        label: 'Usable hosts',
        value:
          parsed.prefix === 32
            ? '1 (a /32 is one address by definition)'
            : parsed.prefix === 31
              ? '2 (RFC 3021 point-to-point link)'
              : net.usable.toLocaleString('en-US'),
      },
      { label: 'Total addresses', value: net.total.toLocaleString('en-US') },
      { label: 'Address class', value: ipClass(parsed.ip) },
      { label: 'Range flags', value: rangeFlags(parsed.ip).join(', ') },
    ]
  }, [net, ok, parsed])

  async function copyReport() {
    if (!ok || !net) return
    const lines: string[] = [`Subnet report for ${raw.trim()}`]
    for (const row of rows) lines.push(`  ${row.label}: ${row.value}`)
    lines.push(`  Network (binary): ${toBinary(net.network)}`)
    lines.push(`  Mask (binary):    ${toBinary(net.mask)}`)
    const okCopy = await copyWithFeedback(lines.join('\n'))
    if (okCopy) {
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1600)
    }
  }

  return (
    <div className="space-y-4">
      <div className="rounded-xl border bg-card p-4 sm:p-5">
        <h2 className="text-sm font-semibold">Paste the address in any shape it arrives in</h2>
        <p className="mt-0.5 text-xs text-muted-foreground">
          192.168.1.130/26, or 192.168.1.130 255.255.255.192, or the wildcard 0.0.0.63 your firewall config shows. The page names what it read.
        </p>
        <div className="mt-3 flex flex-wrap items-end gap-3">
          <div className="min-w-[240px] flex-1">
            <Label htmlFor="sc-raw">Address and mask</Label>
            <Input
              id="sc-raw"
              value={raw}
              onChange={(e) => setRaw(e.target.value)}
              className="h-10 font-mono"
              data-testid="subnet-input"
              placeholder="192.168.1.130/26"
            />
          </div>
          <Button
            type="button"
            variant="outline"
            className="min-h-[40px]"
            onClick={() => void copyReport()}
            disabled={!ok}
            data-testid="subnet-copy"
          >
            {copied ? <Check className="size-4 text-primary" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
            {copied ? 'Copied' : 'Copy the report'}
          </Button>
        </div>
        {ok && 'note' in parsed && parsed.note && (
          <p className="mt-2 text-xs text-muted-foreground" data-testid="subnet-note">
            Input {parsed.note}.
          </p>
        )}
        {!ok && 'message' in parsed && (
          <p role="alert" className="mt-3 rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive" data-testid="subnet-error">
            {parsed.message}
          </p>
        )}

        {ok && net && (
          <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3" data-testid="subnet-report">
            {rows.map((row) => (
              <div key={row.label} className="rounded-lg border bg-muted/30 px-3 py-2">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{row.label}</p>
                <p className="mt-0.5 break-all font-mono text-xs text-foreground/90">{row.value}</p>
              </div>
            ))}
            <div className="rounded-lg border bg-muted/30 px-3 py-2 sm:col-span-2 xl:col-span-3">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Binary</p>
              <p className="mt-1 font-mono text-[11px] leading-5 text-foreground/85">
                address&nbsp;&nbsp;{toBinary(parsed.ip)}
                <br />
                mask&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;{toBinary(net.mask)}
                <br />
                network&nbsp;&nbsp;&nbsp;{toBinary(net.network)}
                <br />
                broadcast&nbsp;{toBinary(net.broadcast)}
              </p>
            </div>
          </div>
        )}
      </div>

      <div className="rounded-xl border bg-card p-4 sm:p-5">
        <h2 className="text-sm font-semibold">Split it into smaller subnets</h2>
        <p className="mt-0.5 text-xs text-muted-foreground">
          A larger prefix divides the network. /26 into /28 gives four children; the list caps at 256 rows and says so.
        </p>
        <div className="mt-3 flex flex-wrap items-end gap-3">
          <div className="w-32">
            <Label htmlFor="sc-split">Child prefix</Label>
            <Input
              id="sc-split"
              value={splitPrefix}
              onChange={(e) => setSplitPrefix(e.target.value.replace(/^\/+/, ''))}
              inputMode="numeric"
              className="h-10 font-mono"
              data-testid="subnet-split-prefix"
            />
          </div>
        </div>
        {ok && net && split && !split.error && (
          <div className="mt-3 max-h-96 overflow-y-auto rounded-lg border" data-testid="subnet-split">
            <table className="w-full text-left text-xs">
              <thead className="sticky top-0 bg-muted">
                <tr>
                  <th className="px-3 py-2 font-semibold">#</th>
                  <th className="px-3 py-2 font-semibold">Network</th>
                  <th className="px-3 py-2 font-semibold">Usable range</th>
                  <th className="px-3 py-2 font-semibold">Broadcast</th>
                </tr>
              </thead>
              <tbody>
                {split.rows.map((r, i) => (
                  <tr key={i} className="border-b border-border/50 last:border-0 even:bg-muted/30">
                    <td className="px-3 py-1.5 tabular-nums text-muted-foreground">{i + 1}</td>
                    <td className="whitespace-nowrap px-3 py-1.5 font-mono text-[11px]">{r.network}</td>
                    <td className="whitespace-nowrap px-3 py-1.5 font-mono text-[11px]">
                      {r.first === r.last ? r.first : `${r.first} to ${r.last}`}
                    </td>
                    <td className="whitespace-nowrap px-3 py-1.5 font-mono text-[11px]">{r.broadcast}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {ok && net && split && split.error && (
          <p role="alert" className="mt-3 rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-sm text-amber-800 dark:text-amber-200">
            {split.error}
          </p>
        )}
        {ok && net && split && !split.error && split.capped && (
          <p className="mt-2 text-xs text-muted-foreground">
            The split makes {split.childCount.toLocaleString('en-US')} children; the table lists the first 256 and stops there, on purpose.
          </p>
        )}
      </div>

      <p className="text-xs leading-relaxed text-muted-foreground">
        Honest limits: this is IPv4 arithmetic, nothing more. IPv6 is deliberately not offered — honest v6 math is its own tool, and a calculator that half-supports it would be worse than none. The class field (A through E) is the historical RFC 791 reading, kept because exams and old textbooks still ask; modern routing is all CIDR. Nothing is looked up anywhere: the whole report is bit math in this tab.
      </p>

      <PrivacyStrip detail="Integer bit math on the address you typed, computed in this tab — that is all it does. No lookup, no API call, no storage, and your IP never leaves the page." />
    </div>
  )
}
