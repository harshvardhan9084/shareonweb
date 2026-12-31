'use client'

// Hash Identifier — Analyze a string's length, charset, and format to identify
// likely hash algorithms. Runs entirely in the browser.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { TwoStepClear } from '@/components/instant/two-step-clear'

const DEFAULTS = { showAll: false }

interface HashMatch {
  name: string
  length: number
  confidence: 'high' | 'medium' | 'low'
  note: string
}

function identifyHash(input: string): HashMatch[] {
  const s = input.trim()
  if (!s) return []

  const matches: HashMatch[] = []
  const len = s.length
  const isHex = /^[0-9a-fA-F]+$/.test(s)
  const isBase64 = /^[A-Za-z0-9+/]+={0,2}$/.test(s) && /[A-Za-z]/.test(s)
  const hasDollar = s.startsWith('$')

  if (isHex) {
    if (len === 32) matches.push({ name: 'MD5', length: len, confidence: 'high', note: '32 hex chars' })
    if (len === 40) matches.push({ name: 'SHA-1', length: len, confidence: 'high', note: '40 hex chars' })
    if (len === 56) matches.push({ name: 'SHA-224', length: len, confidence: 'medium', note: '56 hex chars' })
    if (len === 64) matches.push({ name: 'SHA-256', length: len, confidence: 'high', note: '64 hex chars' })
    if (len === 96) matches.push({ name: 'SHA-384', length: len, confidence: 'medium', note: '96 hex chars' })
    if (len === 128) matches.push({ name: 'SHA-512', length: len, confidence: 'high', note: '128 hex chars' })
    if (len === 16) matches.push({ name: 'CRC32', length: len, confidence: 'low', note: '16 hex chars (possible)' })
    if (len === 8) matches.push({ name: 'CRC16', length: len, confidence: 'low', note: '8 hex chars (possible)' })
  }

  if (isBase64) {
    if (len === 24) matches.push({ name: 'MD5 (Base64)', length: len, confidence: 'medium', note: '24 Base64 chars' })
    if (len === 28) matches.push({ name: 'SHA-1 (Base64)', length: len, confidence: 'medium', note: '28 Base64 chars' })
    if (len === 44) matches.push({ name: 'SHA-256 (Base64)', length: len, confidence: 'medium', note: '44 Base64 chars' })
    if (len === 88) matches.push({ name: 'SHA-512 (Base64)', length: len, confidence: 'medium', note: '88 Base64 chars' })
  }

  if (hasDollar) {
    if (s.startsWith('$2a$') || s.startsWith('$2b$') || s.startsWith('$2y$')) {
      matches.push({ name: 'bcrypt', length: len, confidence: 'high', note: '$2a/$2b/$2y prefix' })
    }
    if (s.startsWith('$6$')) matches.push({ name: 'SHA-512 crypt', length: len, confidence: 'high', note: '$6$ prefix' })
    if (s.startsWith('$5$')) matches.push({ name: 'SHA-256 crypt', length: len, confidence: 'high', note: '$5$ prefix' })
    if (s.startsWith('$1$')) matches.push({ name: 'MD5 crypt', length: len, confidence: 'high', note: '$1$ prefix' })
  }

  if (len === 60 && s.startsWith('$2')) {
    matches.push({ name: 'bcrypt', length: len, confidence: 'high', note: '60 chars total' })
  }

  if (matches.length === 0 && len > 0) {
    matches.push({ name: 'Unknown', length: len, confidence: 'low', note: 'No known pattern matched' })
  }

  return matches
}

export function HashIdentifierTool() {
  const [input, setInput] = useState('')
  const [settings, set] = useToolSettings('hash-identifier', DEFAULTS)

  const results = useMemo(() => identifyHash(input), [input])

  const run = useCallback(() => {
    if (!input.trim()) {
      toast.error('Paste a hash or string first.')
      return
    }
    const report = results.map(r => `${r.name} (${r.length} chars, ${r.confidence}) — ${r.note}`).join('\n')
    copyWithFeedback(report)
  }, [input, results])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Analysis happens in this tab. Nothing is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="hash-input">Hash or text</Label>
        <Input
          id="hash-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Paste a hash, e.g. 5f4dcc3b5aa765d61d8327deb882cf99"
          className="min-h-11 font-mono"
        />
      </div>
      <TwoStepClear
        question="Clear the input?"
        onErase={() => setInput('')}
        trigger={<Button variant="outline" className="min-h-11">Clear</Button>}
      />
      <div className="flex flex-wrap gap-2">
        <Button onClick={run} className="min-h-11">Copy Report</Button>
        <Button
          variant="outline"
          className="min-h-11"
          onClick={() => set({ showAll: !settings.showAll })}
        >
          {settings.showAll ? 'Hide Matches' : 'Show All Matches'}
        </Button>
      </div>
      {input.trim() && results.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium">Length:</span>
            <Badge variant="secondary">{input.trim().length} chars</Badge>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium">Charset:</span>
            <Badge variant="secondary">
              {/^[0-9a-fA-F]+$/.test(input.trim()) ? 'Hex' : /^[A-Za-z0-9+/]+={0,2}$/.test(input.trim()) ? 'Base64' : 'Mixed'}
            </Badge>
          </div>
          <div className="space-y-1">
            {results.map((r) => (
              <div key={r.name} className="flex items-center justify-between rounded-md border p-2">
                <div>
                  <span className="text-sm font-medium">{r.name}</span>
                  <span className="ml-2 text-xs text-muted-foreground">{r.note}</span>
                </div>
                <Badge className={r.confidence === 'high' ? 'bg-green-100 text-green-800' : r.confidence === 'medium' ? 'bg-yellow-100 text-yellow-800' : 'bg-gray-100 text-gray-700'}>
                  {r.confidence}
                </Badge>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}