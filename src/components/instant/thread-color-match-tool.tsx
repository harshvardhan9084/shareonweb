'use client'

// Thread Color Match — match hex colors to DMC, Gütermann, or Coats thread numbers.
// All color math and thread databases live in this tab; nothing is sent anywhere.

import { useCallback, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { brand: 'dmc' }

const THREADS = {
  dmc: [
    { num: '310', hex: '#1a1a1a' },
    { num: '666', hex: '#c72a2a' },
    { num: '699', hex: '#1e7a3c' },
    { num: '798', hex: '#2b5fa8' },
    { num: '890', hex: '#0d4f2b' },
    { num: '947', hex: '#e56a3a' },
    { num: '977', hex: '#d9a441' },
    { num: '3841', hex: '#b7d3e8' },
    { num: '3865', hex: '#e8d9c9' },
    { num: 'blanc', hex: '#f5f5f5' }
  ],
  gutermann: [
    { num: '1000', hex: '#111111' },
    { num: '1001', hex: '#d32f2f' },
    { num: '1002', hex: '#1b5e20' },
    { num: '1003', hex: '#1565c0' },
    { num: '1004', hex: '#f57c00' },
    { num: '1005', hex: '#fbc02d' },
    { num: '1006', hex: '#8e24aa' },
    { num: '1007', hex: '#e0e0e0' },
    { num: '1008', hex: '#bcaaa4' },
    { num: '1009', hex: '#ffffff' }
  ],
  coats: [
    { num: 'A1', hex: '#1c1c1c' },
    { num: 'B2', hex: '#c62828' },
    { num: 'C3', hex: '#2e7d32' },
    { num: 'D4', hex: '#283593' },
    { num: 'E5', hex: '#e65100' },
    { num: 'F6', hex: '#f9a825' },
    { num: 'G7', hex: '#6a1b9a' },
    { num: 'H8', hex: '#eeeeee' },
    { num: 'I9', hex: '#8d6e63' },
    { num: 'J10', hex: '#fafafa' }
  ]
}

function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const clean = hex.replace('#', '').trim()
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return null
  const num = parseInt(clean, 16)
  return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 }
}

function distance(a: { r: number; g: number; b: number }, b: { r: number; g: number; b: number }) {
  return Math.sqrt((a.r - b.r) ** 2 + (a.g - b.g) ** 2 + (a.b - b.b) ** 2)
}

export function ThreadColorMatchTool() {
  const [settings, set] = useToolSettings('thread-color-match', DEFAULTS)
  const [hex, setHex] = useState('')
  const [results, setResults] = useState<{ num: string; hex: string; score: number }[]>([])
  const [reverseNum, setReverseNum] = useState('')
  const [reverseHex, setReverseHex] = useState('')
  const [error, setError] = useState('')

  const match = useCallback(() => {
    if (!hex.trim()) {
      setError('Enter a hex code like #FF5733.')
      setResults([])
      return
    }
    const rgb = hexToRgb(hex)
    if (!rgb) {
      setError('Enter a valid 6-digit hex code like #FF5733.')
      setResults([])
      return
    }
    setError('')
    const brandThreads = THREADS[settings.brand as keyof typeof THREADS]
    const scored = brandThreads
      .map((t) => ({ ...t, score: Math.round(distance(rgb, hexToRgb(t.hex)!)) }))
      .sort((a, b) => a.score - b.score)
      .slice(0, 5)
    setResults(scored)
  }, [hex, settings.brand])

  const reverseSearch = useCallback(() => {
    if (!reverseNum.trim()) {
      setError('Enter a thread number to look up.')
      setReverseHex('')
      return
    }
    const brandThreads = THREADS[settings.brand as keyof typeof THREADS]
    const found = brandThreads.find((t) => t.num.toLowerCase() === reverseNum.trim().toLowerCase())
    if (found) {
      setReverseHex(found.hex)
      setError('')
    } else {
      setReverseHex('')
      setError(`No thread number "${reverseNum.trim()}" found in ${settings.brand} database.`)
    }
  }, [reverseNum, settings.brand])

  const copyResult = useCallback((text: string) => {
    copyWithFeedback(text)
  }, [])

  const brandLabel = useCallback(() => {
    const labels: Record<string, string> = { dmc: 'DMC', gutermann: 'Gütermann', coats: 'Coats' }
    return labels[settings.brand] || settings.brand
  }, [settings.brand])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Your colors and thread lookups never leave this tab." />

      <div className="space-y-2">
        <Label htmlFor="brand-select">Thread brand</Label>
        <Select value={settings.brand} onValueChange={(v) => set({ brand: v })}>
          <SelectTrigger id="brand-select" className="min-h-11 w-full sm:w-64">
            <SelectValue placeholder="Select brand" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="dmc">DMC</SelectItem>
            <SelectItem value="gutermann">Gütermann</SelectItem>
            <SelectItem value="coats">Coats</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="hex-input">Color hex code</Label>
        <div className="flex gap-2">
          <Input
            id="hex-input"
            value={hex}
            onChange={(e) => setHex(e.target.value)}
            placeholder="#FF5733"
            className="min-h-11 flex-1 font-mono"
          />
          <input
            type="color"
            value={hexToRgb(hex) ? hex : '#000000'}
            onChange={(e) => setHex(e.target.value)}
            className="min-h-11 w-14 shrink-0 cursor-pointer rounded-md border"
            aria-label="Pick color"
          />
        </div>
        {error && <p className="text-sm text-destructive">{error}</p>}
      </div>

      <Button onClick={match} className="min-h-11 w-full sm:w-auto">
        Find nearest threads
      </Button>

      {results.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-sm font-medium">Closest {brandLabel()} threads</h3>
          {results.map((r) => (
            <div
              key={r.num}
              className="flex items-center gap-3 rounded-md border bg-background p-3"
            >
              <div
                className="h-10 w-10 shrink-0 rounded-md border"
                style={{ backgroundColor: r.hex }}
                aria-hidden="true"
              />
              <div className="flex-1">
                <p className="text-sm font-medium">{r.num}</p>
                <p className="text-xs text-muted-foreground">{r.hex}</p>
              </div>
              <Badge variant="secondary" className="shrink-0">Δ {r.score}</Badge>
              <Button
                variant="outline"
                size="sm"
                className="min-h-11"
                onClick={() => copyResult(`Thread ${brandLabel()} ${r.num} — ${r.hex}`)}
              >
                Copy
              </Button>
            </div>
          ))}
        </div>
      )}

      <div className="border-t pt-6">
        <h3 className="text-sm font-medium">Reverse search thread number</h3>
        <div className="mt-2 flex flex-col gap-2 sm:flex-row">
          <Input
            value={reverseNum}
            onChange={(e) => setReverseNum(e.target.value)}
            placeholder="e.g. 310"
            aria-label="Thread number"
            className="min-h-11 flex-1 font-mono"
          />
          <Button onClick={reverseSearch} variant="secondary" className="min-h-11 sm:w-auto">
            Look up
          </Button>
        </div>
        {reverseHex && (
          <div className="mt-3 flex items-center gap-3 rounded-md border bg-background p-3">
            <div
              className="h-10 w-10 shrink-0 rounded-md border"
              style={{ backgroundColor: reverseHex }}
              aria-hidden="true"
            />
            <div className="flex-1">
              <p className="text-sm font-medium">{reverseNum}</p>
              <p className="text-xs text-muted-foreground">{reverseHex}</p>
            </div>
            <Button
              variant="outline"
              size="sm"
              className="min-h-11"
              onClick={() => copyResult(`Thread ${brandLabel()} ${reverseNum} — ${reverseHex}`)}
            >
              Copy
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}
