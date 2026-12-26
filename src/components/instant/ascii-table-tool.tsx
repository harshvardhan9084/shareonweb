'use client'

// ASCII Table — Instant character-to-code lookup and a full, searchable ASCII reference.
// All decoding happens locally with the browser's charCodeAt and toString(), so nothing leaves this device.

import { useMemo, useState } from 'react'
import { Copy, Check, Search } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

type AsciiEntry = {
  dec: number
  hex: string
  oct: string
  bin: string
  char: string
  name: string
}

const ASCII_NAMES: Record<number, string> = {
  0: 'NUL (null)', 1: 'SOH (start of heading)', 2: 'STX (start of text)',
  3: 'ETX (end of text)', 4: 'EOT (end of transmission)', 5: 'ENQ (enquiry)',
  6: 'ACK (acknowledge)', 7: 'BEL (bell)', 8: 'BS (backspace)',
  9: 'TAB (horizontal tab)', 10: 'LF (line feed)', 11: 'VT (vertical tab)',
  12: 'FF (form feed)', 13: 'CR (carriage return)', 14: 'SO (shift out)',
  15: 'SI (shift in)', 16: 'DLE (data link escape)', 17: 'DC1 (device control 1)',
  18: 'DC2 (device control 2)', 19: 'DC3 (device control 3)', 20: 'DC4 (device control 4)',
  21: 'NAK (negative acknowledge)', 22: 'SYN (synchronous idle)', 23: 'ETB (end of transmission block)',
  24: 'CAN (cancel)', 25: 'EM (end of medium)', 26: 'SUB (substitute)',
  27: 'ESC (escape)', 28: 'FS (file separator)', 29: 'GS (group separator)',
  30: 'RS (record separator)', 31: 'US (unit separator)', 32: 'SPACE',
  127: 'DEL (delete)'
}

const asciiEntries: AsciiEntry[] = Array.from({ length: 128 }, (_, i) => ({
  dec: i,
  hex: i.toString(16).toUpperCase().padStart(2, '0'),
  oct: i.toString(8).padStart(3, '0'),
  bin: i.toString(2).padStart(8, '0'),
  char: i >= 32 && i <= 126 ? String.fromCharCode(i) : '·',
  name: ASCII_NAMES[i] ?? `char ${i}`
}))

export function AsciiTableTool() {
  const [lookup, setLookup] = useState('')
  const [search, setSearch] = useState('')
  const [copied, setCopied] = useState<string | null>(null)
  const settings = useToolSettings('sow-ascii-table-settings-v1', { liveUpdate: true })

  const liveCodes = useMemo(() => {
    if (!lookup) return null
    const code = lookup.charCodeAt(0)
    if (code > 127) {
      toast.error('Only ASCII characters (0–127) are supported.')
      return null
    }
    return {
      dec: code,
      hex: code.toString(16).toUpperCase().padStart(2, '0'),
      oct: code.toString(8).padStart(3, '0'),
      bin: code.toString(2).padStart(8, '0'),
      char: lookup[0]
    }
  }, [lookup])

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim()
    if (!q) return asciiEntries
    return asciiEntries.filter(e =>
      e.char.toLowerCase().includes(q) ||
      e.name.toLowerCase().includes(q) ||
      e.dec.toString().includes(q) ||
      e.hex.toLowerCase().includes(q) ||
      e.oct.includes(q) ||
      e.bin.includes(q)
    )
  }, [search])

  const copyCode = async (label: string, value: string) => {
    await copyWithFeedback(value)
    setCopied(label)
    setTimeout(() => setCopied(null), 1500)
  }

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="ascii-lookup">Character lookup</Label>
        <div className="flex gap-2">
          <Input
            id="ascii-lookup"
            value={lookup}
            onChange={(e) => setLookup(e.target.value.slice(0, 1))}
            placeholder="Type a character…"
            className="min-h-11 flex-1"
            maxLength={1}
          />
        </div>
        {liveCodes && (
          <div className="grid grid-cols-2 gap-2 pt-2 sm:grid-cols-4">
            {[
              { label: 'Decimal', value: liveCodes.dec.toString() },
              { label: 'Hex', value: liveCodes.hex },
              { label: 'Octal', value: liveCodes.oct },
              { label: 'Binary', value: liveCodes.bin }
            ].map(({ label, value }) => (
              <div key={label} className="rounded-md border bg-background p-3">
                <div className="text-xs text-muted-foreground">{label}</div>
                <div className="flex items-center justify-between gap-2">
                  <code className="text-sm font-medium">{value}</code>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-9 w-9 p-0"
                    onClick={() => copyCode(label, value)}
                    aria-label={`Copy ${label} code`}
                  >
                    {copied === label ? <Check className="h-4 w-4 text-green-600" /> : <Copy className="h-4 w-4" />}
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="ascii-search">Search full table</Label>
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            id="ascii-search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by code, hex, name…"
            className="min-h-11 pl-10"
          />
        </div>
      </div>

      <div className="overflow-hidden rounded-md border">
        <div className="max-h-96 overflow-auto">
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-background">
              <tr className="border-b text-left text-xs text-muted-foreground">
                <th className="px-3 py-2 font-medium">Char</th>
                <th className="px-3 py-2 font-medium">Dec</th>
                <th className="px-3 py-2 font-medium">Hex</th>
                <th className="px-3 py-2 font-medium">Oct</th>
                <th className="px-3 py-2 font-medium">Bin</th>
                <th className="px-3 py-2 font-medium">Name</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((entry) => (
                <tr key={entry.dec} className="border-b last:border-0 hover:bg-muted/50">
                  <td className="px-3 py-2">
                    <Badge variant="outline" className="font-mono text-sm">{entry.char}</Badge>
                  </td>
                  <td className="px-3 py-2 font-mono">{entry.dec}</td>
                  <td className="px-3 py-2 font-mono">{entry.hex}</td>
                  <td className="px-3 py-2 font-mono">{entry.oct}</td>
                  <td className="px-3 py-2 font-mono">{entry.bin}</td>
                  <td className="px-3 py-2 text-muted-foreground">{entry.name}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
