'use client'

// Funnel Converter — calculates step conversion rates and drop-off between
// funnel stages. All math happens locally in this tab; nothing is uploaded.

import { useCallback, useMemo, useState } from 'react'
import { Copy, Download, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { PrivacyStrip, copyWithFeedback, downloadBlob, safeFilename } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const MAX_STAGES = 8

export function FunnelConvTool() {
  const [settings, setSettings] = useToolSettings('funnel-conv', { stages: 3 })
  const [values, setValues] = useState<number[]>([1000, 400, 120])

  const setStage = useCallback((idx: number, raw: string) => {
    const n = Number(raw)
    setValues((prev) => {
      const next = [...prev]
      next[idx] = Number.isFinite(n) && raw.trim() !== '' ? Math.max(0, Math.floor(n)) : 0
      return next
    })
  }, [])

  const addStage = useCallback(() => {
    setValues((prev) => {
      if (prev.length >= MAX_STAGES) {
        toast.error(`Maximum ${MAX_STAGES} stages.`)
        return prev
      }
      const next = [...prev]
      next.push(next[next.length - 1] ?? 0)
      return next
    })
  }, [])

  const removeStage = useCallback((idx: number) => {
    setValues((prev) => {
      if (prev.length <= 2) {
        toast.error('Need at least 2 stages.')
        return prev
      }
      return prev.filter((_, i) => i !== idx)
    })
  }, [])

  const rows = useMemo(() => {
    if (values.length < 2) return []
    const out: { name: string; value: number; conv: string; drop: string }[] = []
    for (let i = 0; i < values.length; i++) {
      const v = values[i] ?? 0
      const prev = i > 0 ? values[i - 1] ?? 0 : 0
      const conv = i === 0 ? 100 : prev > 0 ? (v / prev) * 100 : 0
      const drop = i === 0 ? 0 : prev > 0 ? ((prev - v) / prev) * 100 : 0
      out.push({
        name: `Stage ${i + 1}`,
        value: v,
        conv: conv.toFixed(1),
        drop: drop.toFixed(1),
      })
    }
    return out
  }, [values])

  const overall = useMemo(() => {
    if (values.length < 2) return 0
    const first = values[0] ?? 0
    const last = values[values.length - 1] ?? 0
    return first > 0 ? (last / first) * 100 : 0
  }, [values])

  const downloadCsv = useCallback(() => {
    const header = 'Stage,Count,Conversion %,Drop-off %\n'
    const body = rows
      .map((r) => `${r.name},${r.value},${r.conv},${r.drop}`)
      .join('\n')
    const lines = header + body + `Overall,${values[values.length - 1] ?? 0},${overall.toFixed(1)},\n`
    const blob = new Blob([lines], { type: 'text/csv;charset=utf-8' })
    downloadBlob(blob, safeFilename('funnel-conversion.csv'))
  }, [rows, values, overall])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. No data leaves your device." />
      <div className="space-y-2">
        {rows.map((r, i) => (
          <div key={i} className="flex items-center gap-2">
            <div className="w-16 shrink-0 text-sm text-muted-foreground">
              {r.name}
            </div>
            <Input
              type="number"
              min={0}
              aria-label={`Stage ${i + 1} count`}
              value={values[i] ?? 0}
              onChange={(e) => setStage(i, e.target.value)}
              className="min-h-11 w-28"
            />
            {i > 0 && (
              <Button
                variant="outline"
                size="icon"
                aria-label={`Remove stage ${i + 1}`}
                onClick={() => removeStage(i)}
                className="min-h-11 min-w-11 shrink-0"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            )}
          </div>
        ))}
      </div>
      <Button variant="outline" onClick={addStage} className="min-h-11 w-full sm:w-auto">
        <Plus className="mr-2 h-4 w-4" /> Add stage
      </Button>

      <div className="rounded-lg border bg-card p-4">
        <div className="grid gap-2 text-sm sm:grid-cols-3">
          <div>
            <div className="text-muted-foreground">Overall conversion</div>
            <div className="text-2xl font-bold">{overall.toFixed(1)}%</div>
          </div>
          <div>
            <div className="text-muted-foreground">Stages</div>
            <div className="text-2xl font-bold">{rows.length}</div>
          </div>
          <div>
            <div className="text-muted-foreground">Last stage</div>
            <div className="text-2xl font-bold">{values[values.length - 1] ?? 0}</div>
          </div>
        </div>
      </div>

      <div className="rounded-lg border">
        <div className="grid grid-cols-4 gap-2 border-b p-3 text-xs font-medium text-muted-foreground">
          <span>Stage</span>
          <span>Count</span>
          <span>Conv %</span>
          <span>Drop-off %</span>
        </div>
        {rows.map((r, i) => (
          <div key={i} className="grid grid-cols-4 gap-2 border-b p-3 text-sm last:border-b-0">
            <span>{r.name}</span>
            <span>{r.value.toLocaleString()}</span>
            <span>{r.conv}</span>
            <span>{r.drop}</span>
          </div>
        ))}
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Button
          onClick={() =>
            copyWithFeedback(
              rows.map((r) => `${r.name}: ${r.conv}% conv, ${r.drop}% drop-off`).join('\n') +
                `\nOverall: ${overall.toFixed(1)}%`
            )
          }
          className="min-h-11 flex-1"
        >
          <Copy className="mr-2 h-4 w-4" /> Copy report
        </Button>
        <Button variant="outline" onClick={downloadCsv} className="min-h-11 flex-1">
          <Download className="mr-2 h-4 w-4" /> Download CSV
        </Button>
      </div>
    </div>
  )
}
