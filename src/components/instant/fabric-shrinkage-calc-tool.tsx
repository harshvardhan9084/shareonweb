'use client'

// Fabric Shrinkage Calc — computes shrinkage percentage between pre-wash and
// post-wash lengths, suggests a scaled pattern adjustment, and prints a chart
// of corrected lengths. All math happens in this tab with plain browser APIs.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { unit: 'cm' as 'cm' | 'in' }

function round(n: number, digits = 2): number {
  const f = 10 ** digits
  return Math.round(n * f) / f
}

export function FabricShrinkageCalcTool() {
  const [pre, setPre] = useState('')
  const [post, setPost] = useState('')
  const [settings, set] = useToolSettings('fabric-shrinkage-calc', DEFAULTS)

  const preNum = parseFloat(pre)
  const postNum = parseFloat(post)
  const valid = !isNaN(preNum) && !isNaN(postNum) && preNum > 0 && postNum > 0

  const result = useMemo(() => {
    if (!valid) return null
    const shrink = ((preNum - postNum) / preNum) * 100
    const adjustment = shrink > 0 ? shrink : 0
    return {
      percent: round(Math.abs(shrink)),
      stretch: shrink < 0,
      factor: 1 + adjustment / 100,
      adjustment: round(adjustment, 1),
    }
  }, [valid, preNum, postNum])

  const chart = useMemo(() => {
    if (!result) return []
    const rows: { original: number; corrected: number }[] = []
    for (let i = 10; i <= 100; i += 10) {
      rows.push({ original: i, corrected: round(i * result.factor, 1) })
    }
    return rows
  }, [result])

  const run = useCallback(() => {
    if (!pre.trim() || !post.trim()) {
      toast.error('Enter both pre-wash and post-wash lengths.')
      return
    }
    if (!valid) {
      toast.error('Use positive numbers for both lengths.')
      return
    }
    if (!result) return
    const label = result.stretch ? 'stretch' : 'shrinkage'
    const line = `Fabric ${label}: ${result.percent}% — cut ${result.adjustment}% larger`
    copyWithFeedback(line)
  }, [pre, post, valid, result])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your measurements are processed locally in this tab and never sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="unit">Unit</Label>
        <Select value={settings.unit} onValueChange={(v) => set({ unit: v as 'cm' | 'in' })}>
          <SelectTrigger id="unit" className="min-h-11 w-full">
            <SelectValue placeholder="Select unit" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="cm">Centimeters</SelectItem>
            <SelectItem value="in">Inches</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="pre">Pre-wash length ({settings.unit})</Label>
        <Input
          id="pre"
          type="number"
          min="0"
          step="0.1"
          placeholder="e.g. 100"
          value={pre}
          onChange={(e) => setPre(e.target.value)}
          className="min-h-11"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="post">Post-wash length ({settings.unit})</Label>
        <Input
          id="post"
          type="number"
          min="0"
          step="0.1"
          placeholder="e.g. 97"
          value={post}
          onChange={(e) => setPost(e.target.value)}
          className="min-h-11"
        />
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={run} className="min-h-11 flex-1 sm:flex-none">
          Calculate & Copy
        </Button>
        <TwoStepClear
          question="Clear both lengths?"
          onErase={() => { setPre(''); setPost('') }}
        />
      </div>

      {result && (
        <div className="space-y-4">
          <div className="rounded-lg border p-4">
            <p className="text-sm text-muted-foreground">
              {result.stretch ? 'Stretch detected' : 'Shrinkage'}
            </p>
            <p className="text-2xl font-semibold">
              {result.percent}%
            </p>
            <p className="mt-1 text-sm">
              Cut {result.adjustment}% larger to compensate.
            </p>
          </div>

          <div className="rounded-lg border p-4">
            <p className="mb-2 text-sm font-medium">Corrected lengths chart</p>
            <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="py-1 text-left font-medium">Original ({settings.unit})</th>
                  <th className="py-1 text-left font-medium">Cut ({settings.unit})</th>
                </tr>
              </thead>
              <tbody>
                {chart.map((row) => (
                  <tr key={row.original} className="border-b last:border-0">
                    <td className="py-1">{row.original}</td>
                    <td className="py-1">{row.corrected}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
