'use client'

// Multimeter Reading Analyzer — classifies pasted readings into component
// behavior categories (good, open/short, suspicious, expected) per mode.
// All parsing and classification happen locally in this tab.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { mode: 'voltage' }

type Mode = 'voltage' | 'resistance' | 'current' | 'continuity'
type Category = 'good' | 'open' | 'short' | 'suspicious' | 'expected'

interface Reading {
  raw: string
  value: number
  unit: string
  category: Category
  label: string
}

const MODE_OPTIONS: { value: Mode; label: string }[] = [
  { value: 'voltage', label: 'Voltage (V)' },
  { value: 'resistance', label: 'Resistance (Ω)' },
  { value: 'current', label: 'Current (A)' },
  { value: 'continuity', label: 'Continuity' },
]

const CATEGORY_STYLES: Record<Category, string> = {
  good: 'bg-green-100 text-green-800',
  open: 'bg-red-100 text-red-800',
  short: 'bg-red-100 text-red-800',
  suspicious: 'bg-amber-100 text-amber-800',
  expected: 'bg-blue-100 text-blue-800',
}

function parseReading(raw: string): { value: number; unit: string } | null {
  const trimmed = raw.trim().replace(/,/g, '')
  if (!trimmed) return null
  const match = trimmed.match(/^(-?\d+(?:\.\d+)?)\s*([kKmM]?Ω|k?ohm|V|A|mA|µA)?$/i)
  if (!match) return null
  let value = parseFloat(match[1])
  const unitRaw = (match[2] || '').toLowerCase()
  if (unitRaw.includes('k')) value *= 1000
  else if (unitRaw.includes('m') && unitRaw.includes('a')) value *= 0.001
  else if (unitRaw.includes('µ')) value *= 0.000001
  else if (unitRaw.includes('m')) value *= 0.001
  return { value, unit: match[2] || '' }
}

function classify(value: number, mode: Mode): { category: Category; label: string } {
  switch (mode) {
    case 'voltage': {
      if (value === 0) return { category: 'short', label: 'Short / zero voltage' }
      if (value > 300) return { category: 'suspicious', label: 'Above typical outlet range' }
      if (value >= 110 && value <= 130) return { category: 'expected', label: 'House outlet (US)' }
      if (value >= 220 && value <= 240) return { category: 'expected', label: 'House outlet (EU)' }
      if (value >= 3.6 && value <= 4.2) return { category: 'good', label: 'Li-ion cell' }
      if (value >= 1.4 && value <= 1.6) return { category: 'good', label: 'AA / AAA alkaline' }
      if (value >= 1.1 && value <= 1.35) return { category: 'good', label: 'NiMH / NiCd cell' }
      if (value > 0 && value < 1) return { category: 'suspicious', label: 'Very low voltage' }
      return { category: 'suspicious', label: 'Unusual voltage' }
    }
    case 'resistance': {
      if (value === 0) return { category: 'short', label: 'Short circuit' }
      if (value >= 1e9) return { category: 'open', label: 'Open circuit' }
      if (value >= 1e6) return { category: 'good', label: 'High resistance (MΩ range)' }
      if (value >= 100 && value <= 1e6) return { category: 'expected', label: 'Typical resistor range' }
      if (value > 0 && value < 100) return { category: 'suspicious', label: 'Low resistance — check for shorts' }
      return { category: 'suspicious', label: 'Unusual resistance' }
    }
    case 'current': {
      if (value === 0) return { category: 'open', label: 'No current flow' }
      if (value >= 0.001 && value <= 0.02) return { category: 'expected', label: 'Typical LED current' }
      if (value >= 0.1 && value <= 2) return { category: 'good', label: 'Typical device current' }
      if (value > 2) return { category: 'suspicious', label: 'High current draw' }
      return { category: 'suspicious', label: 'Unusual current' }
    }
    case 'continuity': {
      if (value === 0) return { category: 'short', label: 'Continuity (short)' }
      if (value > 0 && value < 50) return { category: 'good', label: 'Low resistance path' }
      if (value >= 50) return { category: 'open', label: 'No continuity / open' }
      return { category: 'suspicious', label: 'Unusual reading' }
    }
  }
}

function buildHistogram(readings: Reading[]): { label: string; count: number }[] {
  const buckets: { label: string; count: number }[] = []
  const categories: Category[] = ['good', 'expected', 'suspicious', 'open', 'short']
  for (const cat of categories) {
    const count = readings.filter((r) => r.category === cat).length
    if (count > 0) buckets.push({ label: cat, count })
  }
  return buckets
}

export function MultimeterReadingAnalyzerTool() {
  const [input, setInput] = useState('')
  const [settings, set] = useToolSettings('multimeter-reading-analyzer', DEFAULTS)
  const mode = settings.mode as Mode

  const readings = useMemo<Reading[]>(() => {
    if (!input.trim()) return []
    const parts = input.split(/[,\n;]+/)
    const result: Reading[] = []
    for (const part of parts) {
      const parsed = parseReading(part)
      if (!parsed) continue
      const { category, label } = classify(parsed.value, mode)
      result.push({ raw: part.trim(), value: parsed.value, unit: parsed.unit, category, label })
    }
    return result
  }, [input, mode])

  const histogram = useMemo(() => buildHistogram(readings), [readings])

  const handleModeChange = useCallback(
    (value: string) => {
      set({ mode: value as Mode })
    },
    [set]
  )

  const handleCopyCsv = useCallback(async () => {
    if (readings.length === 0) {
      toast.error('No valid readings to copy.')
      return
    }
    const header = 'Reading,Value,Category,Label\n'
    const rows = readings
      .map((r) => `${r.raw},${r.value},${r.category},${r.label}`)
      .join('\n')
    await copyWithFeedback(header + rows)
  }, [readings])

  const maxCount = Math.max(1, ...histogram.map((h) => h.count))

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="All readings are parsed and classified in this tab. Nothing leaves your device." />

      <div className="space-y-2">
        <Label htmlFor="mode-select">Measurement mode</Label>
        <Select value={mode} onValueChange={handleModeChange}>
          <SelectTrigger id="mode-select" className="min-h-11 w-full sm:w-64">
            <SelectValue placeholder="Select mode" />
          </SelectTrigger>
          <SelectContent>
            {MODE_OPTIONS.map((opt) => (
              <SelectItem key={opt.value} value={opt.value}>
                {opt.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="readings-input">Readings (one per line or comma-separated)</Label>
        <textarea
          id="readings-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="e.g. 0.45, 12.6, 1.2k, 3.8V, 4.1"
          className="min-h-32 w-full rounded-md border border-border bg-background p-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
        />
      </div>

      {readings.length > 0 && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-medium text-muted-foreground">
              {readings.length} reading{readings.length === 1 ? '' : 's'} parsed
            </span>
            <Button variant="outline" size="sm" className="min-h-11" onClick={handleCopyCsv}>
              Copy CSV
            </Button>
          </div>

          <div className="rounded-lg border border-border p-4">
            <h3 className="mb-3 text-sm font-semibold">Histogram</h3>
            <div className="space-y-2">
              {histogram.map((h) => (
                <div key={h.label} className="flex items-center gap-3">
                  <span className="w-24 shrink-0 text-xs capitalize text-muted-foreground">{h.label}</span>
                  <div className="h-4 flex-1 overflow-hidden rounded bg-muted">
                    <div
                      className="h-full rounded bg-primary transition-all"
                      style={{ width: `${(h.count / maxCount) * 100}%` }}
                    />
                  </div>
                  <span className="w-8 text-right text-xs text-muted-foreground">{h.count}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto rounded-lg border border-border">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/50">
                  <th className="px-3 py-2 text-left font-medium">Reading</th>
                  <th className="px-3 py-2 text-left font-medium">Value</th>
                  <th className="px-3 py-2 text-left font-medium">Category</th>
                  <th className="px-3 py-2 text-left font-medium">Label</th>
                </tr>
              </thead>
              <tbody>
                {readings.map((r, i) => (
                  <tr key={i} className="border-b border-border last:border-0">
                    <td className="px-3 py-2 font-mono">{r.raw}</td>
                    <td className="px-3 py-2 font-mono">{r.value}</td>
                    <td className="px-3 py-2">
                      <Badge className={`min-h-6 ${CATEGORY_STYLES[r.category]}`}>{r.category}</Badge>
                    </td>
                    <td className="px-3 py-2 text-muted-foreground">{r.label}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {input.trim() && readings.length === 0 && (
        <p className="text-sm text-destructive">No valid readings found. Check the format (e.g. 12.6, 1.2k, 3.8V).</p>
      )}
    </div>
  )
}
