'use client'

// Exam Score Bands — instantly classify a score or percentage into a grade band
// based on user-defined cutoffs. Pure client-side math, zero network.

import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { mode: 'percentage' as 'percentage' | 'fixed' }

const BAND_COLORS = [
  'bg-emerald-100 text-emerald-800 border-emerald-200',
  'bg-sky-100 text-sky-800 border-sky-200',
  'bg-amber-100 text-amber-800 border-amber-200',
  'bg-orange-100 text-orange-800 border-orange-200',
  'bg-rose-100 text-rose-800 border-rose-200',
  'bg-purple-100 text-purple-800 border-purple-200',
]

export function ExamScoreBandCalculatorTool() {
  const [settings, set] = useToolSettings('exam-score-band-calculator', DEFAULTS)
  const [totalMarks, setTotalMarks] = useState('100')
  const [boundaries, setBoundaries] = useState('A:90,B:80,C:70,D:60')
  const [score, setScore] = useState('')

  const parsedBoundaries = useMemo(() => {
    const entries = boundaries.split(',').map((s) => s.trim()).filter(Boolean)
    return entries.map((entry, i) => {
      const [label, value] = entry.split(':')
      const num = parseFloat(value)
      return { id: i, label: label.trim(), value: isNaN(num) ? 0 : num }
    })
  }, [boundaries])

  const total = useMemo(() => parseFloat(totalMarks) || 0, [totalMarks])
  const rawScore = useMemo(() => parseFloat(score), [score])

  const bands = useMemo(() => {
    const sorted = [...parsedBoundaries].sort((a, b) => b.value - a.value)
    const max = settings.mode === 'percentage' ? 100 : total
    const list = sorted.map((b, i) => {
      const min = i === 0 ? 0 : sorted[i - 1].value
      const maxVal = i === 0 ? max : b.value
      return { ...b, min, max: maxVal }
    })
    return list
  }, [parsedBoundaries, settings.mode, total])

  const result = useMemo(() => {
    if (isNaN(rawScore)) return null
    const max = settings.mode === 'percentage' ? 100 : total
    if (rawScore > max) return { type: 'over' as const, message: 'Input exceeds total marks.' }
    const band = bands.find((b) => rawScore >= b.min && rawScore <= b.max)
    if (!band) return { type: 'under' as const, message: 'Below the lowest band.' }
    return { type: 'hit' as const, band }
  }, [rawScore, bands, settings.mode, total])

  const copyResult = () => {
    if (!result) return
    const text = result.type === 'hit'
      ? `${result.band.label} (${result.band.min}–${result.band.max})`
      : result.message
    copyWithFeedback(text)
  }

  const handleTotalBlur = () => {
    if (!totalMarks || total <= 0) {
      toast.error('Enter a valid total marks value.')
    }
  }

  const handleBoundaryBlur = () => {
    if (!boundaries.trim() || parsedBoundaries.length === 0) {
      toast.error('Add at least one grade boundary as Label:Value.')
    }
  }

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All score calculations happen locally on this device." />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="total-marks">Total Marks</Label>
          <Input
            id="total-marks"
            type="number"
            min="1"
            value={totalMarks}
            onChange={(e) => setTotalMarks(e.target.value)}
            onBlur={handleTotalBlur}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="mode-select">Boundary Type</Label>
          <Select value={settings.mode} onValueChange={(v) => set({ mode: v as 'percentage' | 'fixed' })}>
            <SelectTrigger id="mode-select" className="min-h-11 w-full">
              <span>{settings.mode === 'percentage' ? 'Percentage' : 'Fixed marks'}</span>
            </SelectTrigger>
          </Select>
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="boundaries">Grade Boundaries (Label:Value, comma-separated)</Label>
        <Input
          id="boundaries"
          value={boundaries}
          onChange={(e) => setBoundaries(e.target.value)}
          onBlur={handleBoundaryBlur}
          className="min-h-11 font-mono"
          placeholder="A:90,B:80,C:70"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="score">Your Score</Label>
        <Input
          id="score"
          type="number"
          min="0"
          value={score}
          onChange={(e) => setScore(e.target.value)}
          className="min-h-11"
          placeholder="e.g. 85"
        />
      </div>
      {result && (
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="flex-1 rounded-md border bg-background p-3 text-sm">
            {result.type === 'hit' ? (
              <span className="font-medium">
                Band: <Badge className={BAND_COLORS[result.band.id % BAND_COLORS.length]}>{result.band.label}</Badge>
                <span className="ml-2 text-muted-foreground">
                  {result.band.min}–{result.band.max} {settings.mode === 'percentage' ? '%' : 'marks'}
                </span>
              </span>
            ) : (
              <span className="text-muted-foreground">{result.message}</span>
            )}
          </div>
          <Button variant="outline" size="sm" className="min-h-11" onClick={copyResult}>
            Copy
          </Button>
        </div>
      )}
      <div className="overflow-x-auto rounded-md border">
        <table className="w-full text-sm">
          <thead className="bg-muted/50 text-left text-xs uppercase text-muted-foreground">
            <tr>
              <th className="px-3 py-2">Band</th>
              <th className="px-3 py-2">Min</th>
              <th className="px-3 py-2">Max</th>
            </tr>
          </thead>
          <tbody>
            {bands.map((band) => (
              <tr key={band.id} className="border-t">
                <td className="px-3 py-2 font-medium">{band.label}</td>
                <td className="px-3 py-2">{band.min}</td>
                <td className="px-3 py-2">{band.max}</td>
              </tr>
            ))}
            {bands.length === 0 && (
              <tr>
                <td colSpan={3} className="px-3 py-4 text-center text-muted-foreground">
                  No bands defined.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}