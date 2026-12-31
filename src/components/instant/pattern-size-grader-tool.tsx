'use client'

// Pattern Size Grader — grade a sewing pattern between sizes by entering
// per-dimension increments. All math happens in this tab with plain browser
// APIs; nothing is sent anywhere.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const SIZES = ['XS', 'S', 'M', 'L', 'XL', '2XL', '3XL', '4XL'] as const

const DEFAULTS = {
  base: 'S',
  target: 'M',
  bust: '0.5',
  waist: '0.5',
  hip: '0.5',
  shoulder: '0.25',
  length: '0.5',
}

const DIMENSIONS = [
  { key: 'bust', label: 'Bust', desc: 'Full bust line' },
  { key: 'waist', label: 'Waist', desc: 'Natural waist' },
  { key: 'hip', label: 'Hip', desc: 'Full hip' },
  { key: 'shoulder', label: 'Shoulder', desc: 'Shoulder width' },
  { key: 'length', label: 'Length', desc: 'Center back length' },
] as const

function parseIncrement(value: string): number | null {
  const n = Number(value)
  if (!Number.isFinite(n) || n === 0) return null
  return n
}

export function PatternSizeGraderTool() {
  const [settings, set] = useToolSettings('pattern-size-grader', DEFAULTS)
  const [result, setResult] = useState('')

  const run = useCallback(() => {
    const baseIdx = SIZES.indexOf(settings.base as (typeof SIZES)[number])
    const targetIdx = SIZES.indexOf(settings.target as (typeof SIZES)[number])

    if (baseIdx === -1 || targetIdx === -1) {
      toast.error('Pick valid base and target sizes.')
      return
    }

    const entries: Array<{ key: string; label: string; desc: string; inc: number }> = []
    for (const dim of DIMENSIONS) {
      const inc = parseIncrement(settings[dim.key])
      if (inc === null) {
        toast.error(`${dim.label} increment must be a non-zero number.`)
        return
      }
      entries.push({ ...dim, inc })
    }

    const gradeCount = Math.abs(targetIdx - baseIdx)
    const direction = targetIdx > baseIdx ? 1 : -1

    if (gradeCount === 0) {
      const lines = entries.map((e) => `${e.label}: 0.00% (unchanged)`)
      setResult('Base and target are the same — coordinates stay unchanged:\n' + lines.join('\n'))
      toast.success('Same size selected — coordinates unchanged.')
      return
    }

    const lines = [`Grade ${settings.base} → ${settings.target} (${gradeCount} step${gradeCount > 1 ? 's' : ''})`]
    for (let step = 1; step <= gradeCount; step++) {
      lines.push(`\nStep ${step} (${step * direction > 0 ? '+' : ''}${step * direction} size):`)
      for (const e of entries) {
        const pct = (e.inc * step * direction) / 100
        lines.push(`  ${e.label}: ${pct.toFixed(2)}%`)
      }
    }

    setResult(lines.join('\n'))
    toast.success('Grade grid generated.')
  }, [settings])

  const handleDownload = useCallback(() => {
    if (!result) {
      toast.error('Generate a grade grid first.')
      return
    }
    const blob = new Blob([result], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, `pattern-grade-${settings.base}-${settings.target}.txt`)
  }, [result, settings])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All grading math runs in this tab — no data leaves your device." />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="base-size">Base size</Label>
          <Select value={settings.base} onValueChange={(v) => set({ base: v })}>
            <SelectTrigger id="base-size" className="min-h-11">
              <span>{settings.base}</span>
            </SelectTrigger>
            <SelectContent>
              {SIZES.map((s) => (
                <SelectItem key={s} value={s}>{s}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="target-size">Target size</Label>
          <Select value={settings.target} onValueChange={(v) => set({ target: v })}>
            <SelectTrigger id="target-size" className="min-h-11">
              <span>{settings.target}</span>
            </SelectTrigger>
            <SelectContent>
              {SIZES.map((s) => (
                <SelectItem key={s} value={s}>{s}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {DIMENSIONS.map((dim) => (
          <div key={dim.key} className="space-y-2">
            <Label htmlFor={`grad-${dim.key}`}>
              {dim.label} <span className="text-muted-foreground">({dim.desc})</span>
            </Label>
            <Input
              id={`grad-${dim.key}`}
              type="number"
              step="0.25"
              value={settings[dim.key]}
              onChange={(e) => set({ [dim.key]: e.target.value })}
              className="min-h-11"
              aria-describedby={`grad-${dim.key}-hint`}
            />
            <p id={`grad-${dim.key}-hint`} className="text-xs text-muted-foreground">
              Inches per size step
            </p>
          </div>
        ))}
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={run} className="min-h-11 w-full sm:w-auto">
          Generate grade grid
        </Button>
        <Button variant="outline" onClick={handleDownload} className="min-h-11 w-full sm:w-auto" disabled={!result}>
          Download .txt
        </Button>
        <Button variant="ghost" onClick={() => copyWithFeedback(result)} className="min-h-11 w-full sm:w-auto" disabled={!result}>
          Copy grid
        </Button>
      </div>

      {result && (
        <div className="space-y-2">
          <Label htmlFor="result-grid">Grade grid</Label>
          <pre
            id="result-grid"
            className="max-h-64 overflow-auto whitespace-pre-wrap rounded-md border border-border bg-background p-3 text-sm"
          >
            {result}
          </pre>
        </div>
      )}
    </div>
  )
}
