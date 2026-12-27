'use client'

// Comic Issue Grader — assesses a comic book's condition via guided questions
// and outputs a CGC-style grade, market value estimate, and printable sheet.
// All logic runs in this tab with plain browser APIs; nothing is sent anywhere.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { copyWithFeedback, downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  spine: '2',
  pages: '2',
  cover: '2',
  staples: '2',
  series: 'amazing-spider-man',
  notes: '',
}

const SERIES = [
  { id: 'amazing-spider-man', name: 'Amazing Spider-Man', base: 45 },
  { id: 'batman', name: 'Batman', base: 38 },
  { id: 'superman', name: 'Superman', base: 32 },
  { id: 'x-men', name: 'X-Men', base: 28 },
  { id: 'fantastic-four', name: 'Fantastic Four', base: 25 },
  { id: 'other', name: 'Other / Unknown', base: 20 },
]

const SEVERITY = [
  { value: '0', label: 'None / Like new' },
  { value: '1', label: 'Minor' },
  { value: '2', label: 'Moderate' },
  { value: '3', label: 'Significant' },
  { value: '4', label: 'Severe' },
]

function gradeFromAnswers(spine: number, pages: number, cover: number, staples: number): number {
  const total = spine + pages + cover + staples
  if (total <= 1) return 10.0
  if (total <= 3) return 9.4
  if (total <= 5) return 8.5
  if (total <= 7) return 7.5
  if (total <= 9) return 6.5
  if (total <= 11) return 5.5
  if (total <= 13) return 4.5
  if (total <= 15) return 3.0
  return 0.5
}

function valueForGrade(base: number, grade: number): number {
  const multiplier = 0.25 + (grade / 10) * 1.75
  return Math.round(base * multiplier * 100) / 100
}

function letterGrade(grade: number): string {
  if (grade >= 9.8) return 'NM/M'
  if (grade >= 9.4) return 'NM'
  if (grade >= 9.0) return 'NM-'
  if (grade >= 8.5) return 'VF/NM'
  if (grade >= 8.0) return 'VF+'
  if (grade >= 7.5) return 'VF'
  if (grade >= 7.0) return 'VF-'
  if (grade >= 6.5) return 'FN+'
  if (grade >= 6.0) return 'FN'
  if (grade >= 5.5) return 'FN-'
  if (grade >= 5.0) return 'VG/FN'
  if (grade >= 4.0) return 'VG'
  if (grade >= 3.0) return 'G'
  if (grade >= 2.0) return 'FR'
  return 'PR'
}

export function ComicIssueGraderTool() {
  const [settings, set] = useToolSettings('comic-issue-grader', DEFAULTS)
  const [sheet, setSheet] = useState('')

  const spine = Number(settings.spine)
  const pages = Number(settings.pages)
  const cover = Number(settings.cover)
  const staples = Number(settings.staples)

  const grade = useMemo(() => gradeFromAnswers(spine, pages, cover, staples), [spine, pages, cover, staples])
  const series = useMemo(() => SERIES.find((s) => s.id === settings.series) ?? SERIES[5], [settings.series])
  const value = useMemo(() => valueForGrade(series.base, grade), [series, grade])
  const letter = letterGrade(grade)

  const buildSheet = useCallback(() => {
    const lines = [
      'COMIC ISSUE GRADING SHEET',
      '========================',
      `Series: ${series.name}`,
      `Grade: ${grade.toFixed(1)} (${letter})`,
      `Estimated value: $${value.toFixed(2)}`,
      '---',
      `Spine stress: ${SEVERITY[spine].label}`,
      `Page yellowing: ${SEVERITY[pages].label}`,
      `Cover wear: ${SEVERITY[cover].label}`,
      `Staple integrity: ${SEVERITY[staples].label}`,
    ]
    if (settings.notes.trim()) {
      lines.push('---', `Notes: ${settings.notes.trim()}`)
    }
    return lines.join('\n')
  }, [series, grade, letter, value, spine, pages, cover, staples, settings.notes])

  const printSheet = useCallback(() => {
    const text = buildSheet()
    setSheet(text)
    const blob = new Blob([text], { type: 'text/plain' })
    downloadBlob(blob, `comic-grade-${grade.toFixed(1)}.txt`)
    toast.success('Grading sheet downloaded.')
  }, [buildSheet, grade])

  const copySheet = useCallback(() => {
    copyWithFeedback(buildSheet())
  }, [buildSheet])

  const renderSeveritySelect = (field: 'spine' | 'pages' | 'cover' | 'staples', label: string) => (
    <div className="space-y-2">
      <Label htmlFor={`sel-${field}`}>{label}</Label>
      <Select value={settings[field]} onValueChange={(v) => set({ [field]: v })}>
        <SelectTrigger id={`sel-${field}`} className="min-h-11 w-full">
          <span>{SEVERITY.find((s) => s.value === settings[field])?.label}</span>
        </SelectTrigger>
        <SelectContent>
          {SEVERITY.map((s) => (
            <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="All grading logic runs in this tab. Nothing leaves your device." />

      <div className="grid gap-4 sm:grid-cols-2">
        {renderSeveritySelect('spine', 'Spine stress')}
        {renderSeveritySelect('pages', 'Page yellowing')}
        {renderSeveritySelect('cover', 'Cover wear')}
        {renderSeveritySelect('staples', 'Staple integrity')}
      </div>

      <div className="space-y-2">
        <Label htmlFor="series-select">Series</Label>
        <Select value={settings.series} onValueChange={(v) => set({ series: v })}>
          <SelectTrigger id="series-select" className="min-h-11 w-full">
            <span>{series.name}</span>
          </SelectTrigger>
          <SelectContent>
            {SERIES.map((s) => (
              <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="notes">Notes (optional)</Label>
        <Textarea
          id="notes"
          value={settings.notes}
          onChange={(e) => set({ notes: e.target.value })}
          placeholder="Grading notes, defects, etc."
          className="min-h-20"
        />
      </div>

      <div className="rounded-lg border bg-background p-4">
        <div className="flex flex-wrap items-center gap-3">
          <Badge variant="secondary" className="text-sm">{letter}</Badge>
          <span className="text-2xl font-bold">{grade.toFixed(1)}</span>
          <span className="text-muted-foreground">/ 10.0</span>
          <Separator orientation="vertical" className="h-6" />
          <span className="text-sm">Est. value: <span className="font-semibold">{`$${value.toFixed(2)}`}</span></span>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={printSheet} className="min-h-11">Download sheet</Button>
        <Button variant="outline" onClick={copySheet} className="min-h-11">Copy sheet</Button>
        <TwoStepClear
          question="Clear all grading inputs?"
          onErase={() => set({ spine: '2', pages: '2', cover: '2', staples: '2', series: 'amazing-spider-man', notes: '' })}
        />
      </div>

      {sheet && (
        <pre className="whitespace-pre-wrap rounded-md border bg-background p-4 text-sm">{sheet}</pre>
      )}
    </div>
  )
}