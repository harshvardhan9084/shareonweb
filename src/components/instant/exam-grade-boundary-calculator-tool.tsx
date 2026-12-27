'use client'

// Exam Grade Boundary Calculator — converts a raw score into a letter grade using
// custom boundaries, sorted automatically, with a visual proximity bar.
// All computation happens in this tab with plain browser APIs.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Progress } from '@/components/ui/progress'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  boundaries: [
    { grade: 'A', value: '80' },
    { grade: 'B', value: '70' },
    { grade: 'C', value: '60' },
    { grade: 'D', value: '50' },
    { grade: 'E', value: '40' },
    { grade: 'F', value: '30' },
  ],
}

export function ExamGradeBoundaryCalculatorTool() {
  const [settings, set] = useToolSettings('exam-grade-boundary-calculator', DEFAULTS)
  const [score, setScore] = useState('')
  const [total, setTotal] = useState('')

  const sortedBoundaries = useMemo(() => {
    return [...settings.boundaries]
      .filter((b) => b.grade.trim() !== '')
      .sort((a, b) => Number(b.value) - Number(a.value))
  }, [settings.boundaries])

  const result = useMemo(() => {
    const s = Number(score)
    const t = Number(total)
    if (!score || !total || Number.isNaN(s) || Number.isNaN(t) || t <= 0 || s < 0 || s > t) return null
    const pct = (s / t) * 100
    let grade = 'Below F'
    let next: { grade: string; value: number } | null = null
    let prev: { grade: string; value: number } | null = null

    for (const b of sortedBoundaries) {
      const v = Number(b.value)
      if (Number.isNaN(v)) continue
      if (pct >= v) {
        grade = b.grade
        break
      }
      next = { grade: b.grade, value: v }
      prev = { grade: b.grade, value: v }
    }

    if (grade === 'Below F' && sortedBoundaries.length > 0) {
      const lowest = sortedBoundaries[sortedBoundaries.length - 1]
      next = { grade: lowest.grade, value: Number(lowest.value) }
    }

    const aboveHighest = sortedBoundaries.length > 0 && pct >= Number(sortedBoundaries[0].value)
    const label = aboveHighest ? `Above ${sortedBoundaries[0].grade}` : grade
    const nextLabel = next && !aboveHighest ? next.grade : null
    const nextValue = next && !aboveHighest ? next.value : null
    const progressVal = nextValue && prev ? Math.min(100, ((pct - prev.value) / (nextValue - prev.value)) * 100) : 100

    return { pct, label, nextLabel, nextValue, progressVal, aboveHighest }
  }, [score, total, sortedBoundaries])

  const updateBoundary = useCallback(
    (index: number, field: 'grade' | 'value', value: string) => {
      const next = settings.boundaries.map((b, i) => (i === index ? { ...b, [field]: value } : b))
      set({ boundaries: next })
    },
    [settings.boundaries, set],
  )

  const addBoundary = useCallback(() => {
    set({ boundaries: [...settings.boundaries, { grade: '', value: '' }] })
  }, [settings.boundaries, set])

  const removeBoundary = useCallback(
    (index: number) => {
      if (settings.boundaries.length <= 1) {
        toast.error('At least one boundary is required.')
        return
      }
      set({ boundaries: settings.boundaries.filter((_, i) => i !== index) })
    },
    [settings.boundaries, set],
  )

  const copyResult = useCallback(() => {
    if (!result) {
      toast.error('Enter a valid score and total first.')
      return
    }
    const text = `Score: ${score}/${total} (${result.pct.toFixed(1)}%) — Grade: ${result.label}`
    copyWithFeedback(text)
  }, [result, score, total])

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="Everything runs in this tab. Your score and boundaries never leave your device." />

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="score">Raw score</Label>
          <Input
            id="score"
            type="number"
            min="0"
            inputMode="numeric"
            placeholder="e.g. 72"
            value={score}
            onChange={(e) => setScore(e.target.value)}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="total">Total marks</Label>
          <Input
            id="total"
            type="number"
            min="1"
            inputMode="numeric"
            placeholder="e.g. 100"
            value={total}
            onChange={(e) => setTotal(e.target.value)}
            className="min-h-11"
          />
        </div>
      </div>

      <div className="space-y-3">
        <Label>Grade boundaries (percentage)</Label>
        {settings.boundaries.map((b, i) => (
          <div key={i} className="flex items-center gap-2">
            <Input
              aria-label={`Grade name ${i + 1}`}
              placeholder="Grade"
              value={b.grade}
              onChange={(e) => updateBoundary(i, 'grade', e.target.value)}
              className="w-24 min-h-11"
            />
            <Input
              aria-label={`Grade value ${i + 1}`}
              type="number"
              min="0"
              max="100"
              placeholder="%"
              value={b.value}
              onChange={(e) => updateBoundary(i, 'value', e.target.value)}
              className="min-h-11"
            />
            <Button
              variant="outline"
              size="sm"
              className="min-h-11"
              onClick={() => removeBoundary(i)}
              aria-label={`Remove ${b.grade || 'grade'} boundary`}
            >
              Remove
            </Button>
          </div>
        ))}
        <Button variant="outline" size="sm" className="min-h-11" onClick={addBoundary}>
          + Add boundary
        </Button>
      </div>

      {result && (
        <div className="space-y-3 rounded-lg border bg-background p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-sm text-muted-foreground">Achieved grade</p>
              <p className="text-2xl font-bold">{result.label}</p>
            </div>
            <div className="text-right">
              <p className="text-sm text-muted-foreground">Percentage</p>
              <p className="text-xl font-semibold">{result.pct.toFixed(1)}%</p>
            </div>
          </div>
          {result.nextLabel ? (
            <div className="space-y-1">
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>Current</span>
                <span>Next: {result.nextLabel} at {result.nextValue}%</span>
              </div>
              <Progress value={result.progressVal} className="h-2" />
              <p className="text-xs text-muted-foreground">
                {result.progressVal >= 100 ? 'You are at or above the next boundary!' : `You are ${result.progressVal.toFixed(0)}% of the way to ${result.nextLabel}.`}
              </p>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              {result.aboveHighest ? `You scored above the highest boundary (${sortedBoundaries[0].grade}).` : 'You scored below the lowest boundary.'}
            </p>
          )}
          <Button variant="outline" size="sm" className="min-h-11" onClick={copyResult}>
            Copy result
          </Button>
        </div>
      )}
    </div>
  )
}