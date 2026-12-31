'use client'

// Quick Grader — instantly convert correct answers into a percentage score,
// letter grade, and points missed. All math happens in this tab.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { scale: 'standard' }

const GRADE_SCALES: Record<string, { label: string; bands: [number, string][] }> = {
  standard: {
    label: 'Standard (A=90, B=80, C=70, D=60)',
    bands: [
      [90, 'A'],
      [80, 'B'],
      [70, 'C'],
      [60, 'D'],
      [0, 'F'],
    ],
  },
  plus: {
    label: 'With +/- (A=93, A-=90, B+=87, B=83, B-=80, C+=77, C=73, C-=70, D+=67, D=63, D-=60)',
    bands: [
      [93, 'A'],
      [90, 'A-'],
      [87, 'B+'],
      [83, 'B'],
      [80, 'B-'],
      [77, 'C+'],
      [73, 'C'],
      [70, 'C-'],
      [67, 'D+'],
      [63, 'D'],
      [60, 'D-'],
      [0, 'F'],
    ],
  },
  pass: {
    label: 'Pass/Fail (Pass=60)',
    bands: [
      [60, 'Pass'],
      [0, 'Fail'],
    ],
  },
}

export function GraderScorerTool() {
  const [total, setTotal] = useState('20')
  const [correct, setCorrect] = useState('15')
  const [settings, set] = useToolSettings('grader-scorer', DEFAULTS)

  const totalNum = useMemo(() => {
    const n = parseInt(total, 10)
    return Number.isFinite(n) && n > 0 ? n : 0
  }, [total])

  const correctNum = useMemo(() => {
    const n = parseInt(correct, 10)
    return Number.isFinite(n) && n >= 0 ? n : 0
  }, [correct])

  const clampedCorrect = totalNum > 0 ? Math.min(correctNum, totalNum) : 0
  const percentage = totalNum > 0 ? Math.round((clampedCorrect / totalNum) * 1000) / 10 : 0

  const grade = useMemo(() => {
    const bands = GRADE_SCALES[settings.scale].bands
    for (const [min, letter] of bands) {
      if (percentage >= min) return letter
    }
    return 'F'
  }, [percentage, settings.scale])

  const missed = totalNum - clampedCorrect
  const isClamped = correctNum > totalNum && totalNum > 0

  const breakdownText = useMemo(() => {
    return `Score: ${percentage}%\nGrade: ${grade}\nCorrect: ${clampedCorrect} / ${totalNum}\nPoints missed: ${missed}`
  }, [percentage, grade, clampedCorrect, totalNum, missed])

  const handleTotalChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const v = e.target.value.replace(/\D/g, '')
    setTotal(v)
  }, [])

  const handleCorrectChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const v = e.target.value.replace(/\D/g, '')
    setCorrect(v)
  }, [])

  const handleTotalBlur = useCallback(() => {
    if (!totalNum) {
      toast.error('Enter a positive number of questions.')
      setTotal('20')
    }
  }, [totalNum])

  const handleCorrectBlur = useCallback(() => {
    const n = parseInt(correct, 10)
    if (!Number.isFinite(n) || n < 0) {
      toast.error('Correct answers cannot be negative.')
      setCorrect('0')
    }
  }, [correct])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Your numbers are computed right here in this tab. Nothing is sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="total-questions">Total questions</Label>
        <Input
          id="total-questions"
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          value={total}
          onChange={handleTotalChange}
          onBlur={handleTotalBlur}
          className="min-h-11"
          aria-describedby="total-hint"
        />
        <p id="total-hint" className="text-xs text-muted-foreground">
          The number of questions on the test.
        </p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="correct-answers">Answered correctly</Label>
        <Input
          id="correct-answers"
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          value={correct}
          onChange={handleCorrectChange}
          onBlur={handleCorrectBlur}
          className="min-h-11"
          aria-describedby="correct-hint"
        />
        <p id="correct-hint" className="text-xs text-muted-foreground">
          How many were answered correctly.
        </p>
      </div>

      {totalNum > 0 && (
        <div className="space-y-2">
          <Label htmlFor="correct-slider" className="flex items-center justify-between">
            <span>Adjust correct answers</span>
            <span className="text-sm text-muted-foreground">
              {clampedCorrect} / {totalNum}
            </span>
          </Label>
          <Slider
            id="correct-slider"
            min={0}
            max={totalNum}
            step={1}
            value={[clampedCorrect]}
            onValueChange={(vals) => setCorrect(String(vals[0]))}
            className="py-2"
          />
        </div>
      )}

      <div className="space-y-2">
        <Label htmlFor="grade-scale-select">Grade scale</Label>
        <Select value={settings.scale} onValueChange={(v) => set({ scale: v })}>
          <SelectTrigger id="grade-scale-select" className="min-h-11 w-full">
            <SelectValue placeholder="Choose a scale" />
          </SelectTrigger>
          <SelectContent>
            {Object.entries(GRADE_SCALES).map(([key, scale]) => (
              <SelectItem key={key} value={key}>
                {scale.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {totalNum > 0 && (
        <div className="rounded-lg border border-border bg-background p-4 space-y-3">
          <div className="flex items-baseline justify-between">
            <span className="text-sm text-muted-foreground">Percentage</span>
            <span className="text-3xl font-bold" aria-live="polite">{percentage}%</span>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-sm text-muted-foreground">Grade</span>
            <span className="text-2xl font-semibold" aria-live="polite">{grade}</span>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-sm text-muted-foreground">Points missed</span>
            <span className="text-xl font-medium" aria-live="polite">{missed}</span>
          </div>
          {isClamped && (
            <p className="text-xs text-amber-600">
              Correct answers exceed total — clamped to {totalNum}.
            </p>
          )}
          <div className="flex flex-col sm:flex-row gap-2 pt-2">
            <Button
              variant="outline"
              className="min-h-11 flex-1"
              onClick={() => copyWithFeedback(`${percentage}%`)}
            >
              Copy score
            </Button>
            <Button
              className="min-h-11 flex-1"
              onClick={() => copyWithFeedback(breakdownText)}
            >
              Copy breakdown
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
