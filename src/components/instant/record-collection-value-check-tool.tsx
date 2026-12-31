'use client'

// Record Collection Value Check — pastes album titles with pressing and condition,
// estimates a value range per record using rarity codes and condition multipliers.
// All heuristics run in this tab; nothing leaves the device.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  copyWithFeedback,
  PrivacyStrip,
} from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  quality: 'average' as 'average' | 'good' | 'excellent',
}

const CONDITION_MULTIPLIER: Record<string, number> = {
  poor: 0.35,
  fair: 0.55,
  good: 0.75,
  average: 1,
  vg: 1.15,
  vgplus: 1.35,
  nm: 1.6,
  mint: 1.9,
}

const PRESSING_MULTIPLIER: Record<string, number> = {
  original: 1.8,
  first: 1.6,
  reissue: 0.85,
  repress: 0.7,
  import: 1.3,
  'picture disc': 1.1,
  'colored vinyl': 1.2,
}

const RARITY_BASE: [number, number][] = [
  [2, 6],
  [5, 12],
  [8, 20],
  [12, 30],
  [18, 45],
  [25, 65],
  [35, 90],
  [50, 130],
  [70, 185],
  [100, 250],
]

function hashString(s: string): number {
  let h = 0
  for (let i = 0; i < s.length; i++) {
    h = (h * 31 + s.charCodeAt(i)) >>> 0
  }
  return h
}

function rarityIndex(key: string): number {
  return hashString(key) % RARITY_BASE.length
}

function parseLine(line: string): { title: string; pressing: string; condition: string } | null {
  const trimmed = line.trim()
  if (!trimmed) return null
  let title = trimmed
  let pressing = ''
  let condition = ''

  const conditionMatch = trimmed.match(/\b(poor|fair|good|average|vg\+|vg|nm|mint)\b/i)
  if (conditionMatch) {
    condition = conditionMatch[1].toLowerCase().replace('+', 'plus')
    title = title.replace(conditionMatch[0], '').trim()
  }

  const pressingMatch = trimmed.match(/\b(original|first|reissue|repress|import|picture disc|colored vinyl)\b/i)
  if (pressingMatch) {
    pressing = pressingMatch[1].toLowerCase()
    title = title.replace(pressingMatch[0], '').trim()
  }

  title = title.replace(/\s+/g, ' ').replace(/[|,;:]+$/g, '').trim()
  if (!title) return null
  return { title, pressing, condition }
}

function estimateRecord(line: string) {
  const parsed = parseLine(line)
  if (!parsed) return null
  const ri = rarityIndex(parsed.title.toLowerCase())
  const [baseLow, baseHigh] = RARITY_BASE[ri]
  const pressingMult = PRESSING_MULTIPLIER[parsed.pressing] ?? 1
  const conditionMult = CONDITION_MULTIPLIER[parsed.condition] ?? 1
  const low = Math.round(baseLow * pressingMult * conditionMult)
  const high = Math.round(baseHigh * pressingMult * conditionMult)
  return { title: parsed.title, low, high, pressing: parsed.pressing, condition: parsed.condition }
}

export function RecordCollectionValueCheckTool() {
  const [text, setText] = useState('')
  const [settings, set] = useToolSettings('record-collection-value-check', DEFAULTS)

  const records = useMemo(() => {
    if (!text.trim()) return []
    const lines = text.split('\n')
    const parsed = lines.map(estimateRecord).filter((r): r is NonNullable<typeof r> => r !== null)
    if (parsed.length === 0) toast.error('No recognizable record lines found. Add one album per line.')
    return parsed
  }, [text])

  const totals = useMemo(() => {
    const low = records.reduce((sum, r) => sum + r.low, 0)
    const high = records.reduce((sum, r) => sum + r.high, 0)
    return { low, high }
  }, [records])

  const exportText = useCallback(() => {
    const lines = records.map((r) => `${r.title} (${r.pressing || 'standard'} / ${r.condition || settings.quality}): $${r.low}–$${r.high}`)
    return ['Record Collection Value Estimate', '', ...lines, '', `Estimated total: $${totals.low}–$${totals.high}`].join('\n')
  }, [records, totals, settings.quality])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your record list is parsed in this tab and never sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="records-input">Album list</Label>
        <Textarea
          id="records-input"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="One record per line, e.g.:&#10;Kind of Blue (original, mint)&#10;Abbey Road (reissue, vg+)"
          className="min-h-40 min-h-11"
          aria-describedby="records-hint"
        />
        <p id="records-hint" className="text-sm text-muted-foreground">
          Optional: add pressing (original, reissue) and condition (mint, vg+, good) in parentheses.
        </p>
      </div>
      {records.length > 0 && (
        <div className="space-y-3">
          <div className="rounded-md border bg-background p-4">
            <p className="text-sm font-medium">Estimated total value</p>
            <p className="text-2xl font-bold" aria-live="polite">
              ${totals.low} – ${totals.high}
            </p>
            <p className="text-xs text-muted-foreground">{records.length} records estimated</p>
          </div>
          <div className="max-h-64 space-y-2 overflow-y-auto rounded-md border p-3">
            {records.map((r, i) => (
              <div key={i} className="flex items-center justify-between gap-2 text-sm">
                <span className="min-w-0 flex-1 truncate" title={r.title}>
                  {r.title}
                </span>
                <span className="shrink-0 text-muted-foreground">
                  {r.pressing || 'standard'} · {r.condition || settings.quality}
                </span>
                <span className="shrink-0 font-medium">${r.low}–${r.high}</span>
              </div>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              className="min-h-11"
              onClick={() => copyWithFeedback(exportText())}
            >
              Copy summary
            </Button>
            <Button
              variant="outline"
              className="min-h-11"
              onClick={() => window.print()}
            >
              Print
            </Button>
          </div>
        </div>
      )}
      {records.length === 0 && text.trim() && (
        <p className="text-sm text-muted-foreground">Add at least one recognizable album line to see estimates.</p>
      )}
    </div>
  )
}
