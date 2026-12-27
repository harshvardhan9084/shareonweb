'use client'

// Labs Results Formatter — parses pasted lab values, flags out-of-range results,
// groups them by category, and exports a plain-text summary. All client-side.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { copyWithFeedback, PrivacyStrip, DownloadAllButton, formatBytes } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { TwoStepClear } from '@/components/instant/two-step-clear'

const DEFAULTS = { sortMode: 'category' }

const CATEGORIES: Record<string, string[]> = {
  Electrolytes: ['na', 'k', 'cl', 'ca', 'mg', 'phos', 'bicarb', 'co2'],
  CBC: ['wbc', 'rbc', 'hgb', 'hct', 'plt', 'mcv', 'mch', 'mchc', 'rdw', 'neut', 'lymph', 'mono', 'eo', 'baso'],
  Coagulation: ['pt', 'inr', 'aptt', 'fibrinogen', 'd-dimer', 'ddimer']
}

const CATEGORY_LABELS: Record<string, string> = {
  Electrolytes: 'Electrolytes',
  CBC: 'CBC',
  Coagulation: 'Coagulation',
  Other: 'Other'
}

interface LabResult {
  name: string
  value: string
  unit: string
  ref: string
  flag: 'high' | 'low' | 'normal' | 'none'
  category: string
  duplicate: boolean
}

function parseRefRange(ref: string): { low: number; high: number } | null {
  const match = ref.match(/([\d.]+)\s*-\s*([\d.]+)/)
  if (!match) return null
  const low = parseFloat(match[1])
  const high = parseFloat(match[2])
  if (isNaN(low) || isNaN(high)) return null
  return { low, high }
}

function parseLine(line: string): Omit<LabResult, 'flag' | 'category' | 'duplicate'> | null {
  const parts = line.split(/[\t,]+/).map((s) => s.trim()).filter(Boolean)
  if (parts.length < 1) return null
  const name = parts[0].toLowerCase()
  const value = parts[1] || ''
  const unit = parts[2] || ''
  const ref = parts[3] || ''
  return { name, value, unit, ref }
}

function categorize(name: string): string {
  for (const [cat, keywords] of Object.entries(CATEGORIES)) {
    if (keywords.some((k) => name.includes(k))) return cat
  }
  return 'Other'
}

function getFlag(parsed: { value: string; ref: string }): 'high' | 'low' | 'normal' | 'none' {
  if (!parsed.ref) return 'none'
  const range = parseRefRange(parsed.ref)
  if (!range) return 'none'
  const val = parseFloat(parsed.value)
  if (isNaN(val)) return 'none'
  if (val > range.high) return 'high'
  if (val < range.low) return 'low'
  return 'normal'
}

export function NurseLabsResultsNormalizerTool() {
  const [input, setInput] = useState('')
  const [results, setResults] = useState<LabResult[]>([])
  const [hasRun, setHasRun] = useState(false)
  const [settings, set] = useToolSettings('nurse-labs-results-normalizer', DEFAULTS)

  const run = useCallback(() => {
    const lines = input.split(/\n+/).map((l) => l.trim()).filter(Boolean)
    if (lines.length === 0) {
      toast.error('Paste some lab results first.')
      return
    }

    const seen = new Map<string, number>()
    const parsed: LabResult[] = []

    for (const line of lines) {
      const item = parseLine(line)
      if (!item || !item.name) continue
      const category = categorize(item.name)
      const flag = getFlag(item)
      const dupIndex = seen.get(item.name)
      if (dupIndex !== undefined) {
        parsed[dupIndex].duplicate = true
        parsed[dupIndex].value = item.value
        parsed[dupIndex].unit = item.unit
        parsed[dupIndex].ref = item.ref
        parsed[dupIndex].flag = flag
        continue
      }
      seen.set(item.name, parsed.length)
      parsed.push({ ...item, flag, category, duplicate: false })
    }

    if (parsed.length === 0) {
      toast.error('Could not recognize any lab results.')
      return
    }

    setResults(parsed)
    setHasRun(true)
  }, [input])

  const grouped = useMemo(() => {
    const map: Record<string, LabResult[]> = {}
    for (const r of results) {
      if (!map[r.category]) map[r.category] = []
      map[r.category].push(r)
    }
    return map
  }, [results])

  const summaryText = useMemo(() => {
    if (!hasRun) return ''
    const lines: string[] = []
    for (const cat of Object.keys(grouped).sort()) {
      lines.push(`${CATEGORY_LABELS[cat] || cat}:`)
      for (const r of grouped[cat]) {
        const flagText = r.flag === 'high' ? ' [HIGH]' : r.flag === 'low' ? ' [LOW]' : ''
        const dupText = r.duplicate ? ' [duplicate]' : ''
        lines.push(`  ${r.name} ${r.value} ${r.unit} (ref ${r.ref || 'n/a'})${flagText}${dupText}`)
      }
    }
    return lines.join('\n')
  }, [grouped, hasRun])

  const exportBlob = useMemo(() => {
    if (!summaryText) return null
    return new Blob([summaryText], { type: 'text/plain;charset=utf-8' })
  }, [summaryText])

  const flagColor = (flag: string) => {
    if (flag === 'high') return 'text-red-600 font-semibold'
    if (flag === 'low') return 'text-blue-600 font-semibold'
    return 'text-foreground'
  }

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your lab data is parsed in this tab and never sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="lab-input">Paste lab results (one per line)</Label>
        <Textarea
          id="lab-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Na 138 mmol/L 135-145&#10;K 4.2 mmol/L 3.5-5.0&#10;Hgb 12.5 g/dL 13-17"
          className="min-h-32 font-mono text-sm"
        />
        <p className="text-xs text-muted-foreground">Format: name value unit reference (tabs or commas OK)</p>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={run} className="min-h-11">Format Labs</Button>
        <TwoStepClear
          question="Clear all lab results?"
          onErase={() => { setInput(''); setResults([]); setHasRun(false) }}
        />
      </div>

      {hasRun && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <Label htmlFor="sort-select" className="text-sm">Sort by</Label>
            <Select value={settings.sortMode} onValueChange={(v) => set({ sortMode: v })}>
              <SelectTrigger id="sort-select" className="w-44 min-h-11">
                <SelectValue placeholder="Sort mode" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="category">Category</SelectItem>
                <SelectItem value="name">Name</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {Object.keys(grouped).sort().map((cat) => (
            <Card key={cat}>
              <CardContent className="p-4">
                <h3 className="font-semibold text-sm mb-2">{CATEGORY_LABELS[cat] || cat}</h3>
                <ul className="space-y-1">
                  {(settings.sortMode === 'name' ? [...grouped[cat]].sort((a, b) => a.name.localeCompare(b.name)) : grouped[cat]).map((r, i) => (
                    <li key={i} className="flex flex-wrap items-center gap-2 text-sm">
                      <span className="font-medium capitalize">{r.name}</span>
                      <span className={flagColor(r.flag)}>{r.value}</span>
                      <span className="text-muted-foreground">{r.unit}</span>
                      <span className="text-muted-foreground">(ref {r.ref || 'n/a'})</span>
                      {r.flag === 'high' && <Badge variant="destructive" className="min-h-6">HIGH</Badge>}
                      {r.flag === 'low' && <Badge variant="secondary" className="min-h-6 text-blue-600">LOW</Badge>}
                      {r.duplicate && <Badge variant="outline" className="min-h-6">duplicate</Badge>}
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          ))}

          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" className="min-h-11" onClick={() => copyWithFeedback(summaryText)}>Copy Summary</Button>
            {exportBlob && (
              <DownloadAllButton
                files={[{ name: 'labs-summary.txt', blob: exportBlob }]}
                archiveName="labs-summary.zip"
              />
            )}
            <span className="text-xs text-muted-foreground">{exportBlob ? formatBytes(exportBlob.size) : ''}</span>
          </div>
        </div>
      )}
    </div>
  )
}