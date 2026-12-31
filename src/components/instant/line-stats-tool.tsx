'use client'

// Line Stats — analyze text line by line: count, lengths, longest, shortest.
// All computation happens on-device using plain browser text APIs.

import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { Copy } from 'lucide-react'

const DEFAULTS = { showEmpty: false }

export function LineStatsTool() {
  const [text, setText] = useState('')
  const [settings, set] = useToolSettings('line-stats', DEFAULTS)

  const lines = useMemo(() => {
    if (!text) return []
    const raw = text.split('\n')
    return settings.showEmpty ? raw : raw.filter((l) => l.trim().length > 0)
  }, [text, settings.showEmpty])

  const stats = useMemo(() => {
    if (lines.length === 0) return null
    const lengths = lines.map((l) => l.length)
    const total = lengths.reduce((a, b) => a + b, 0)
    const max = Math.max(...lengths)
    const min = Math.min(...lengths)
    const avg = total / lines.length
    const maxLen = Math.max(...lengths, 1)
    const buckets = Array.from({ length: 10 }, (_, i) => {
      const lo = Math.floor((i / 10) * maxLen)
      const hi = Math.floor(((i + 1) / 10) * maxLen)
      return lengths.filter((n) => n >= lo && n < hi).length
    })
    return { total, avg, max, min, maxLen, buckets, lengths }
  }, [lines])

  const handleClear = () => {
    setText('')
    toast.info('Cleared')
  }

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All text analysis happens in this tab. Nothing leaves your device." />
      <div className="space-y-2">
        <Label htmlFor="line-stats-input">Your text</Label>
        <Textarea
          id="line-stats-input"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Paste or type multi-line text here…"
          className="min-h-40 font-mono text-sm"
        />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          className="min-h-11"
          onClick={() => set({ showEmpty: !settings.showEmpty })}
        >
          {settings.showEmpty ? 'Including' : 'Skipping'} empty lines
        </Button>
        <TwoStepClear
          question="Clear all text?"
          onErase={handleClear}
        />
      </div>
      {stats ? (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-lg border bg-background p-3">
              <p className="text-xs text-muted-foreground">Lines</p>
              <p className="text-2xl font-bold">{stats.total}</p>
            </div>
            <div className="rounded-lg border bg-background p-3">
              <p className="text-xs text-muted-foreground">Average length</p>
              <p className="text-2xl font-bold">{stats.avg.toFixed(1)}</p>
            </div>
            <div className="rounded-lg border bg-background p-3">
              <p className="text-xs text-muted-foreground">Longest</p>
              <p className="text-2xl font-bold">{stats.max}</p>
            </div>
            <div className="rounded-lg border bg-background p-3">
              <p className="text-xs text-muted-foreground">Shortest</p>
              <p className="text-2xl font-bold">{stats.min}</p>
            </div>
          </div>
          <div className="rounded-lg border bg-background p-4">
            <h3 className="mb-3 text-sm font-semibold">Length distribution</h3>
            <div className="space-y-2">
              {stats.buckets.map((count, i) => (
                <div key={i} className="flex items-center gap-2">
                  <span className="w-16 shrink-0 text-xs text-muted-foreground">
                    {Math.floor((i / 10) * stats.maxLen)}–{Math.floor(((i + 1) / 10) * stats.maxLen)}
                  </span>
                  <Progress
                    value={(count / Math.max(...stats.buckets)) * 100}
                    className="h-2 flex-1"
                  />
                  <span className="w-6 text-right text-xs tabular-nums">{count}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="rounded-lg border bg-background">
            <div className="border-b px-4 py-2 text-xs font-medium text-muted-foreground">
              Longest / shortest lines
            </div>
            <ul className="max-h-48 divide-y overflow-y-auto">
              {lines.map((line, i) => {
                const isLongest = line.length === stats.max
                const isShortest = line.length === stats.min
                return (
                  <li key={i} className="flex items-start gap-2 px-4 py-2">
                    <span className="mt-0.5 shrink-0 font-mono text-xs text-muted-foreground">{i + 1}</span>
                    <span className="min-w-0 flex-1 break-all font-mono text-sm">{line}</span>
                    {isLongest && <Badge variant="outline" className="shrink-0">Longest</Badge>}
                    {isShortest && <Badge variant="outline" className="shrink-0">Shortest</Badge>}
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-8 w-8 shrink-0 p-0"
                      onClick={() => copyWithFeedback(line)}
                      aria-label={`Copy line ${i + 1}`}
                    >
                      <Copy className="h-4 w-4" />
                    </Button>
                  </li>
                )
              })}
            </ul>
          </div>
        </div>
      ) : (
        <div className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
          Paste some text above to see line statistics.
        </div>
      )}
    </div>
  )
}
