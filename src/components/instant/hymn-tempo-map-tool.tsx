'use client'

// Hymn Tempo Map — builds a printable service order with tempo markings and
// time estimates per hymn. All computation happens in this tab; nothing is
// sent to a server.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { copyWithFeedback, downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  lines: 'Amazing Grace @ 72\nHow Great Thou Art @ 66\nIt Is Well @ 76',
}

const STANZAS: Record<string, number> = {
  'amazing grace': 6,
  'how great thou art': 5,
  'it is well': 5,
  'great is thy faithfulness': 4,
  'holy holy holy': 4,
  'be thou my vision': 4,
  'come thou fount': 5,
  'all creatures of our god': 5,
  'crown him with many crowns': 5,
  'when i survey': 5,
}

function estimateStanzas(title: string): number {
  const t = title.toLowerCase().trim()
  if (STANZAS[t]) return STANZAS[t]
  return 4
}

function estimateSeconds(stanzas: number, bpm: number): number {
  const beats = stanzas * 4 * 4
  return Math.round((beats / bpm) * 60)
}

function formatTime(sec: number): string {
  const m = Math.floor(sec / 60)
  const s = sec % 60
  return `${m}:${s.toString().padStart(2, '0')}`
}

function parseHymns(text: string): { title: string; bpm: number }[] {
  return text
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .map((line) => {
      const m = line.match(/^(.*?)\s*@\s*(\d{2,3})\s*bpm?$/i)
      if (!m) return null
      const bpm = parseInt(m[2], 10)
      if (bpm < 40 || bpm > 200) return null
      return { title: m[1].trim(), bpm }
    })
    .filter((x): x is { title: string; bpm: number } => x !== null)
}

function buildTable(rows: { title: string; bpm: number }[]): string {
  const header = ['#', 'Hymn', 'BPM', 'Stanzas', 'Time']
  const data = rows.map((r, i) => {
    const st = estimateStanzas(r.title)
    return [String(i + 1), r.title, String(r.bpm), String(st), formatTime(estimateSeconds(st, r.bpm))]
  })
  const widths = header.map((h, i) => Math.max(h.length, ...data.map((r) => r[i].length)))
  const row = (cells: string[]) => cells.map((c, i) => c.padEnd(widths[i])).join('  ')
  const lines = [row(header), widths.map((w) => '-'.repeat(w)).join('  '), ...data.map(row)]
  return lines.join('\n')
}

export function HymnTempoMapTool() {
  const [settings, set] = useToolSettings('hymn-tempo-map', DEFAULTS)
  const [result, setResult] = useState('')

  const run = useCallback(() => {
    const rows = parseHymns(settings.lines)
    if (rows.length === 0) {
      toast.error('No valid lines found. Use: Hymn Title @ BPM')
      setResult('')
      return
    }
    const totalSec = rows.reduce((sum, r) => sum + estimateSeconds(estimateStanzas(r.title), r.bpm), 0)
    const table = buildTable(rows) + `\n\nTotal estimated time: ${formatTime(totalSec)}`
    setResult(table)
  }, [settings.lines])

  const download = useCallback(() => {
    if (!result) return
    const blob = new Blob([result], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, 'hymn-tempo-map.txt')
  }, [result])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything stays on this device — no hymns are sent anywhere." />
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label htmlFor="hymn-lines">Hymns (title @ BPM per line)</Label>
          <TwoStepClear
            question="Clear all hymn lines?"
            onErase={() => set({ lines: '' })}
          />
        </div>
        <Textarea
          id="hymn-lines"
          value={settings.lines}
          onChange={(e) => set({ lines: e.target.value })}
          rows={6}
          placeholder="Amazing Grace @ 72\nHow Great Thou Art @ 66"
          className="min-h-32 font-mono text-sm"
        />
      </div>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <Button onClick={run} className="min-h-11 flex-1 sm:flex-none">
          Generate Map
        </Button>
        {result && (
          <>
            <Button variant="outline" onClick={() => copyWithFeedback(result)} className="min-h-11">
              Copy
            </Button>
            <Button variant="outline" onClick={download} className="min-h-11">
              Download .txt
            </Button>
          </>
        )}
      </div>
      {result && (
        <div className="space-y-2">
          <Label>Service Order Preview</Label>
          <pre className="overflow-x-auto rounded-md border bg-background p-4 font-mono text-sm">{result}</pre>
        </div>
      )}
    </div>
  )
}
