'use client'

// Hash Identifier — identifies likely hash algorithms by length, charset, and format.
// All logic runs in the browser; no data is sent anywhere.

import { useCallback, useMemo, useState } from 'react'
import { Copy } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

interface HashCandidate {
  name: string
  length: number
  charset: 'hex' | 'base64' | 'mixed' | 'unknown'
  format?: string
  note?: string
}

const HASHES: HashCandidate[] = [
  { name: 'MD5', length: 32, charset: 'hex' },
  { name: 'SHA-1', length: 40, charset: 'hex' },
  { name: 'SHA-256', length: 64, charset: 'hex' },
  { name: 'SHA-384', length: 96, charset: 'hex' },
  { name: 'SHA-512', length: 128, charset: 'hex' },
  { name: 'SHA-224', length: 56, charset: 'hex' },
  { name: 'SHA3-256', length: 64, charset: 'hex' },
  { name: 'SHA3-512', length: 128, charset: 'hex' },
  { name: 'BLAKE2b', length: 128, charset: 'hex' },
  { name: 'BLAKE2s', length: 64, charset: 'hex' },
  { name: 'bcrypt', length: 60, charset: 'mixed', format: '$2a$/$2b$/$2y$' },
  { name: 'crypt', length: 13, charset: 'mixed', format: 'traditional DES' },
  { name: 'MD5-crypt', length: 34, charset: 'mixed', format: '$1$' },
  { name: 'SHA-256-crypt', length: 63, charset: 'mixed', format: '$5$' },
  { name: 'SHA-512-crypt', length: 106, charset: 'mixed', format: '$6$' },
  { name: 'NTLM', length: 32, charset: 'hex' },
  { name: 'MySQL', length: 16, charset: 'hex' },
  { name: 'MySQL5', length: 40, charset: 'hex' },
  { name: 'CRC32', length: 8, charset: 'hex' },
  { name: 'Adler32', length: 8, charset: 'hex' },
  { name: 'FNV-1a', length: 8, charset: 'hex' },
  { name: 'MurmurHash3', length: 8, charset: 'hex' },
  { name: 'RIPEMD-160', length: 40, charset: 'hex' },
  { name: 'Whirlpool', length: 128, charset: 'hex' },
  { name: 'GOST', length: 64, charset: 'hex' },
  { name: 'LM Hash', length: 32, charset: 'hex' },
  { name: 'MD4', length: 32, charset: 'hex' },
  { name: 'MD2', length: 32, charset: 'hex' },
  { name: 'Tiger', length: 48, charset: 'hex' },
  { name: 'Haval', length: 32, charset: 'hex' },
]

function detectCharset(s: string): 'hex' | 'base64' | 'mixed' | 'unknown' {
  if (/^[0-9a-fA-F]+$/.test(s)) return 'hex'
  if (/^[A-Za-z0-9+/=]+$/.test(s) && s.length % 4 === 0 && /[+/=]/.test(s)) return 'base64'
  if (/^[A-Za-z0-9+/=._$-]+$/.test(s)) return 'mixed'
  return 'unknown'
}

export function HashIdentifierTool() {
  const [value, setValue] = useState('')
  const [settings, setSettings] = useToolSettings('hash-identifier', { live: true })

  const results = useMemo(() => {
    const input = value.trim()
    if (!input) return []
    const charset = detectCharset(input)
    const len = input.length
    const matches = HASHES.filter((h) => h.length === len && (h.charset === charset || h.charset === 'mixed'))
    if (matches.length === 0) {
      return [{ name: 'Unknown', length: len, charset, note: 'No common hash matches this length and charset.' }]
    }
    return matches
  }, [value])

  const run = useCallback(() => {
    const input = value.trim()
    if (!input) {
      toast.error('Paste a hash first.')
      return
    }
    if (results.length === 1 && results[0].name === 'Unknown') {
      toast.error('No known hash pattern matches this input.')
    }
  }, [value, results])

  const clear = useCallback(() => {
    setValue('')
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="hash-input">Paste your hash</Label>
        <Input
          id="hash-input"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="e.g. 5f4dcc3b5aa765d61d8327deb882cf99"
          className="min-h-11 font-mono"
        />
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={run} className="min-h-11">Identify</Button>
        <TwoStepClear onClear={clear} />
      </div>
      {results.length > 0 && (
        <Card>
          <CardContent className="space-y-3 pt-4">
            <div className="text-sm font-medium">Likely algorithms</div>
            {results.map((r, i) => (
              <div key={i} className="flex items-center justify-between gap-2 rounded-md border p-3">
                <div>
                  <div className="font-mono text-sm font-semibold">{r.name}</div>
                  <div className="text-xs text-muted-foreground">
                    {r.length} chars · {r.charset}
                    {r.format ? ` · ${r.format}` : ''}
                  </div>
                  {r.note && <div className="text-xs text-muted-foreground">{r.note}</div>}
                </div>
                <Badge variant="secondary">{r.charset}</Badge>
              </div>
            ))}
            <Button
              variant="outline"
              size="sm"
              className="min-h-11 w-full sm:w-auto"
              onClick={() => copyWithFeedback(results.map((r) => r.name).join('\n'))}
            >
              <Copy className="mr-2 h-4 w-4" /> Copy names
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
