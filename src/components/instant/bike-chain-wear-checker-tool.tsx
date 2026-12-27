'use client'

// Chain Wear Checker — measures chain stretch by 20-link length or ruler drop
// and compares it to the standard 12.7mm pitch. All math happens in this tab.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { method: 'length' as 'length' | 'drop', unit: 'mm' as 'mm' | 'in' }

const STANDARD_PITCH = 12.7 // mm per link

function round2(n: number) { return Math.round(n * 100) / 100 }

export function BikeChainWearCheckerTool() {
  const [settings, set] = useToolSettings('bike-chain-wear-checker', DEFAULTS)
  const [lengthInput, setLengthInput] = useState('')
  const [dropInput, setDropInput] = useState('')
  const [result, setResult] = useState<{ pct: number; verdict: string; summary: string } | null>(null)

  const run = useCallback(() => {
    const validate = (v: string) => {
      const n = Number(v)
      if (v.trim() === '' || !Number.isFinite(n) || n <= 0) return null
      return n
    }

    let elongation = 0
    let summary = ''

    if (settings.method === 'length') {
      const len = validate(lengthInput)
      if (!len) { toast.error('Enter a positive chain length.'); return }
      const mmPer20 = settings.unit === 'in' ? len * 25.4 : len
      const pitch = mmPer20 / 20
      elongation = ((pitch - STANDARD_PITCH) / STANDARD_PITCH) * 100
      summary = `Chain length: ${round2(len)} ${settings.unit} per 20 links → elongation ${round2(elongation)}%`
    } else {
      const drop = validate(dropInput)
      if (!drop) { toast.error('Enter a positive drop distance.'); return }
      const dropMm = settings.unit === 'in' ? drop * 25.4 : drop
      // 0.75% wear corresponds to ~1mm drop over 12 links
      elongation = (dropMm / 1) * 0.75
      summary = `Ruler drop: ${round2(drop)} ${settings.unit} → elongation ${round2(elongation)}%`
    }

    const verdict = elongation < 0.5 ? 'OK' : elongation <= 0.75 ? 'worn' : 'replace'
    const verdictLong = verdict === 'OK' ? 'Chain is in good shape — no need to replace yet.' : verdict === 'worn' ? 'Chain is worn — plan a replacement soon.' : 'Chain is past the limit — replace it now.'
    setResult({ pct: round2(elongation), verdict, summary: `${summary}. ${verdictLong}` })
  }, [settings.method, settings.unit, lengthInput, dropInput])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All calculations run in this tab. Your numbers never leave your device." />

      <div className="space-y-2">
        <Label htmlFor="method-select">Measurement method</Label>
        <Select value={settings.method} onValueChange={(v) => set({ method: v as 'length' | 'drop' })}>
          <SelectTrigger id="method-select" className="min-h-11 w-full">
            <SelectValue placeholder="Choose method" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="length">20-link length</SelectItem>
            <SelectItem value="drop">Ruler drop</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="unit-select">Unit</Label>
        <Select value={settings.unit} onValueChange={(v) => set({ unit: v as 'mm' | 'in' })}>
          <SelectTrigger id="unit-select" className="min-h-11 w-full">
            <SelectValue placeholder="Choose unit" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="mm">Millimeters (mm)</SelectItem>
            <SelectItem value="in">Inches (in)</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {settings.method === 'length' ? (
        <div className="space-y-2">
          <Label htmlFor="length-input">Length of 20 links ({settings.unit})</Label>
          <Input id="length-input" type="number" inputMode="decimal" placeholder="e.g. 255.5" value={lengthInput} onChange={(e) => setLengthInput(e.target.value)} className="min-h-11" />
        </div>
      ) : (
        <div className="space-y-2">
          <Label htmlFor="drop-input">Drop distance over 12 links ({settings.unit})</Label>
          <Input id="drop-input" type="number" inputMode="decimal" placeholder="e.g. 1.0" value={dropInput} onChange={(e) => setDropInput(e.target.value)} className="min-h-11" />
          <p className="text-sm text-muted-foreground">Measure from a taut chain: push down at the midpoint and read the gap.</p>
        </div>
      )}

      <Button onClick={run} className="min-h-11 w-full sm:w-auto">Check wear</Button>

      {result && (
        <div className="space-y-3 rounded-md border border-border bg-background p-4">
          <div className="flex items-center gap-2">
            <span className={`text-sm font-medium ${result.verdict === 'OK' ? 'text-green-600' : result.verdict === 'worn' ? 'text-yellow-600' : 'text-red-600'}`}>
              {result.verdict === 'OK' ? 'OK' : result.verdict === 'worn' ? 'Worn' : 'Replace'}
            </span>
            <span className="text-sm text-muted-foreground">elongation {result.pct}%</span>
          </div>
          <p className="text-sm">{result.summary}</p>
          <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(result.summary)}>
            Copy summary
          </Button>
        </div>
      )}
    </div>
  )
}
