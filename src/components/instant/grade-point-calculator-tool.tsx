'use client'

// Grade Point Calculator — computes GPA from course credits and letter grades
// with editable grade-point tables per scale. All math happens in the browser.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { Plus, Trash2, Copy, Download } from 'lucide-react'
import { copyWithFeedback, PrivacyStrip, downloadBlob, safeFilename } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const GRADES = ['A+', 'A', 'A-', 'B+', 'B', 'B-', 'C+', 'C', 'C-', 'D+', 'D', 'D-', 'F']

const SCALE_PRESETS: Record<string, Record<string, number>> = {
  '4.0': { 'A+': 4.0, 'A': 4.0, 'A-': 3.7, 'B+': 3.3, 'B': 3.0, 'B-': 2.7, 'C+': 2.3, 'C': 2.0, 'C-': 1.7, 'D+': 1.3, 'D': 1.0, 'D-': 0.7, 'F': 0.0 },
  '4.3': { 'A+': 4.3, 'A': 4.0, 'A-': 3.7, 'B+': 3.3, 'B': 3.0, 'B-': 2.7, 'C+': 2.3, 'C': 2.0, 'C-': 1.7, 'D+': 1.3, 'D': 1.0, 'D-': 0.7, 'F': 0.0 },
  '5.0': { 'A+': 5.0, 'A': 5.0, 'A-': 4.5, 'B+': 4.0, 'B': 3.5, 'B-': 3.0, 'C+': 2.5, 'C': 2.0, 'C-': 1.5, 'D+': 1.0, 'D': 0.5, 'D-': 0.0, 'F': 0.0 },
}

const DEFAULTS = {
  scale: '4.0' as string,
  points: SCALE_PRESETS['4.0'],
  semesters: [
    { name: 'Semester 1', courses: [{ name: '', credits: '', grade: '' }] },
  ],
  whatIf: [{ name: '', credits: '', grade: '' }],
}

type Course = { name: string; credits: string; grade: string }
type Semester = { name: string; courses: Course[] }

function parseCredits(s: string): number | null {
  if (s.trim() === '') return null
  const n = Number(s)
  return Number.isFinite(n) && n >= 0 ? n : null
}

function computeSemester(sem: Semester, points: Record<string, number>) {
  let totalCredits = 0
  let weightedSum = 0
  let validCount = 0
  for (const c of sem.courses) {
    const credits = parseCredits(c.credits)
    if (credits === null || credits === 0) continue
    if (c.grade && points[c.grade] !== undefined) {
      totalCredits += credits
      weightedSum += credits * points[c.grade]
      validCount++
    }
  }
  const gpa = validCount > 0 && totalCredits > 0 ? weightedSum / totalCredits : null
  return { totalCredits, weightedSum, gpa }
}

function computeAll(semesters: Semester[], whatIf: Course[], points: Record<string, number>) {
  let cumCredits = 0
  let cumWeighted = 0
  const semResults = semesters.map((sem) => {
    const r = computeSemester(sem, points)
    cumCredits += r.totalCredits
    cumWeighted += r.weightedSum
    return r
  })
  const whatIfSem = { name: 'What-if', courses: whatIf }
  const whatIfResult = computeSemester(whatIfSem, points)
  const totalWithWhatIfCredits = cumCredits + whatIfResult.totalCredits
  const totalWithWhatIfWeighted = cumWeighted + whatIfResult.weightedSum
  const cumulativeGpa = cumCredits > 0 ? cumWeighted / cumCredits : null
  const whatIfGpa = totalWithWhatIfCredits > 0 ? totalWithWhatIfWeighted / totalWithWhatIfCredits : null
  return { semResults, whatIfResult, cumulativeGpa, whatIfGpa, cumCredits, totalWithWhatIfCredits }
}

export function GradePointCalculatorTool() {
  const [settings, set] = useToolSettings('grade-point-calculator', DEFAULTS)

  const setScale = useCallback((scale: string) => {
    set({ scale, points: SCALE_PRESETS[scale] })
  }, [set])

  const updatePoint = useCallback((grade: string, value: string) => {
    const n = Number(value)
    if (!Number.isFinite(n)) return
    const clamped = Math.max(0, Math.min(5, n))
    set({ points: { ...settings.points, [grade]: clamped } })
  }, [set, settings.points])

  const updateSemesterName = useCallback((idx: number, name: string) => {
    const semesters = settings.semesters.map((s, i) => i === idx ? { ...s, name } : s)
    set({ semesters })
  }, [set, settings.semesters])

  const updateCourse = useCallback((semIdx: number, courseIdx: number, field: keyof Course, value: string) => {
    const semesters = settings.semesters.map((s, i) => {
      if (i !== semIdx) return s
      const courses = s.courses.map((c, j) => j === courseIdx ? { ...c, [field]: value } : c)
      return { ...s, courses }
    })
    set({ semesters })
  }, [set, settings.semesters])

  const addCourse = useCallback((semIdx: number) => {
    const semesters = settings.semesters.map((s, i) => i === semIdx ? { ...s, courses: [...s.courses, { name: '', credits: '', grade: '' }] } : s)
    set({ semesters })
  }, [set, settings.semesters])

  const removeCourse = useCallback((semIdx: number, courseIdx: number) => {
    const semesters = settings.semesters.map((s, i) => {
      if (i !== semIdx) return s
      const courses = s.courses.filter((_, j) => j !== courseIdx)
      return { ...s, courses }
    })
    set({ semesters })
  }, [set, settings.semesters])

  const addSemester = useCallback(() => {
    set({ semesters: [...settings.semesters, { name: `Semester ${settings.semesters.length + 1}`, courses: [{ name: '', credits: '', grade: '' }] }] })
  }, [set, settings.semesters])

  const removeSemester = useCallback((semIdx: number) => {
    if (settings.semesters.length <= 1) {
      toast.error('At least one semester is required.')
      return
    }
    set({ semesters: settings.semesters.filter((_, i) => i !== semIdx) })
  }, [set, settings.semesters])

  const updateWhatIf = useCallback((idx: number, field: keyof Course, value: string) => {
    const whatIf = settings.whatIf.map((c, i) => i === idx ? { ...c, [field]: value } : c)
    set({ whatIf })
  }, [set, settings.whatIf])

  const addWhatIf = useCallback(() => {
    set({ whatIf: [...settings.whatIf, { name: '', credits: '', grade: '' }] })
  }, [set, settings.whatIf])

  const removeWhatIf = useCallback((idx: number) => {
    set({ whatIf: settings.whatIf.filter((_, i) => i !== idx) })
  }, [set, settings.whatIf])

  const results = useMemo(() => computeAll(settings.semesters, settings.whatIf, settings.points), [settings.semesters, settings.whatIf, settings.points])

  const copySummary = useCallback(async () => {
    const lines = settings.semesters.map((sem, i) => {
      const r = results.semResults[i]
      return `${sem.name}: GPA ${r.gpa?.toFixed(2) ?? '—'} (${r.totalCredits} credits)`
    })
    lines.push(`Cumulative GPA: ${results.cumulativeGpa?.toFixed(2) ?? '—'} (${results.cumCredits} credits)`)
    if (results.whatIfResult.totalCredits > 0) {
      lines.push(`What-if GPA: ${results.whatIfGpa?.toFixed(2) ?? '—'} (${results.whatIfResult.totalCredits} credits)`)
    }
    const ok = await copyWithFeedback(lines.join('\n'))
    if (!ok) toast.error('Copy failed.')
  }, [settings.semesters, results])

  const downloadSummary = useCallback(() => {
    const lines = ['Grade Point Calculator Summary', '']
    settings.semesters.forEach((sem, i) => {
      const r = results.semResults[i]
      lines.push(`${sem.name}`)
      lines.push(`  GPA: ${r.gpa?.toFixed(2) ?? '—'}`)
      lines.push(`  Credits: ${r.totalCredits}`)
      lines.push('')
    })
    lines.push(`Cumulative GPA: ${results.cumulativeGpa?.toFixed(2) ?? '—'}`)
    lines.push(`Total Credits: ${results.cumCredits}`)
    if (results.whatIfResult.totalCredits > 0) {
      lines.push('')
      lines.push('What-if')
      lines.push(`  GPA: ${results.whatIfGpa?.toFixed(2) ?? '—'}`)
      lines.push(`  Credits: ${results.whatIfResult.totalCredits}`)
    }
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, safeFilename('gpa-summary.txt', 'gpa-summary.txt'))
  }, [settings.semesters, results])

  const clearAll = useCallback(() => {
    set({
      scale: '4.0',
      points: SCALE_PRESETS['4.0'],
      semesters: [{ name: 'Semester 1', courses: [{ name: '', credits: '', grade: '' }] }],
      whatIf: [{ name: '', credits: '', grade: '' }],
    })
    toast.success('All data cleared.')
  }, [set])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="All grade calculations happen in this tab. Nothing leaves your device." />

      <div className="flex flex-wrap items-end gap-4">
        <div className="space-y-2">
          <Label htmlFor="scale-select">Grading scale</Label>
          <Select value={settings.scale} onValueChange={setScale}>
            <SelectTrigger id="scale-select" className="min-h-11 w-[140px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="4.0">4.0 scale</SelectItem>
              <SelectItem value="4.3">4.3 scale</SelectItem>
              <SelectItem value="5.0">5.0 scale</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="secondary" className="min-h-11 px-3 text-sm">
            Cumulative GPA: {results.cumulativeGpa?.toFixed(2) ?? '—'}
          </Badge>
          <Badge variant="outline" className="min-h-11 px-3 text-sm">
            Credits: {results.cumCredits}
          </Badge>
        </div>
        <div className="flex gap-2 ml-auto">
          <Button variant="outline" size="sm" className="min-h-11" onClick={copySummary}>
            <Copy className="mr-2 h-4 w-4" /> Copy
          </Button>
          <Button variant="outline" size="sm" className="min-h-11" onClick={downloadSummary}>
            <Download className="mr-2 h-4 w-4" /> Download
          </Button>
          <TwoStepClear
            question="Clear all grade data?"
            onErase={clearAll}
            confirmLabel="Clear"
            keepLabel="Keep"
          />
        </div>
      </div>

      <div className="rounded-lg border p-4">
        <Label className="mb-2 block text-sm font-medium">Grade points</Label>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-7">
          {GRADES.map((g) => (
            <div key={g} className="space-y-1">
              <Label htmlFor={`point-${g}`} className="text-xs">{g}</Label>
              <Input
                id={`point-${g}`}
                type="number"
                min="0"
                max="5"
                step="0.1"
                value={settings.points[g]}
                onChange={(e) => updatePoint(g, e.target.value)}
                className="min-h-11 h-10 text-sm"
              />
            </div>
          ))}
        </div>
      </div>

      {settings.semesters.map((sem, semIdx) => (
        <Card key={semIdx}>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between gap-2">
              <Input
                value={sem.name}
                onChange={(e) => updateSemesterName(semIdx, e.target.value)}
                aria-label={`Semester ${semIdx + 1} name`}
                className="min-h-11 max-w-[240px] font-medium"
              />
              <div className="flex items-center gap-2">
                <Badge variant="secondary">
                  GPA: {results.semResults[semIdx].gpa?.toFixed(2) ?? '—'}
                </Badge>
                <Button
                  variant="ghost"
                  size="icon"
                  className="min-h-11 min-w-11"
                  onClick={() => removeSemester(semIdx)}
                  aria-label={`Remove ${sem.name}`}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {sem.courses.map((course, courseIdx) => (
              <div key={courseIdx} className="grid grid-cols-[1fr_80px_110px_44px] gap-2 items-center">
                <Input
                  value={course.name}
                  onChange={(e) => updateCourse(semIdx, courseIdx, 'name', e.target.value)}
                  placeholder="Course name"
                  aria-label={`${sem.name} course ${courseIdx + 1} name`}
                  className="min-h-11"
                />
                <Input
                  value={course.credits}
                  onChange={(e) => updateCourse(semIdx, courseIdx, 'credits', e.target.value)}
                  placeholder="Credits"
                  type="number"
                  min="0"
                  step="0.5"
                  aria-label={`${sem.name} course ${courseIdx + 1} credits`}
                  className="min-h-11"
                />
                <Select
                  value={course.grade}
                  onValueChange={(v) => updateCourse(semIdx, courseIdx, 'grade', v)}
                >
                  <SelectTrigger aria-label={`${sem.name} course ${courseIdx + 1} grade`} className="min-h-11">
                    <SelectValue placeholder="Grade" />
                  </SelectTrigger>
                  <SelectContent>
                    {GRADES.map((g) => (
                      <SelectItem key={g} value={g}>{g}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button
                  variant="ghost"
                  size="icon"
                  className="min-h-11 min-w-11"
                  onClick={() => removeCourse(semIdx, courseIdx)}
                  aria-label={`Remove course ${courseIdx + 1}`}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
            <Button variant="outline" size="sm" className="min-h-11" onClick={() => addCourse(semIdx)}>
              <Plus className="mr-2 h-4 w-4" /> Add course
            </Button>
          </CardContent>
        </Card>
      ))}

      <Button variant="outline" className="min-h-11 w-full" onClick={addSemester}>
        <Plus className="mr-2 h-4 w-4" /> Add semester
      </Button>

      <Separator />

      <Card className="border-dashed">
        <CardHeader className="pb-3">
          <CardTitle className="text-base">What-if</CardTitle>
          <p className="text-sm text-muted-foreground">Add hypothetical grades to see how they would affect your cumulative GPA.</p>
        </CardHeader>
        <CardContent className="space-y-3">
          {settings.whatIf.map((course, idx) => (
            <div key={idx} className="grid grid-cols-[1fr_80px_110px_44px] gap-2 items-center">
              <Input
                value={course.name}
                onChange={(e) => updateWhatIf(idx, 'name', e.target.value)}
                placeholder="Hypothetical course"
                aria-label={`What-if course ${idx + 1} name`}
                className="min-h-11"
              />
              <Input
                value={course.credits}
                onChange={(e) => updateWhatIf(idx, 'credits', e.target.value)}
                placeholder="Credits"
                type="number"
                min="0"
                step="0.5"
                aria-label={`What-if course ${idx + 1} credits`}
                className="min-h-11"
              />
              <Select
                value={course.grade}
                onValueChange={(v) => updateWhatIf(idx, 'grade', v)}
              >
                <SelectTrigger aria-label={`What-if course ${idx + 1} grade`} className="min-h-11">
                  <SelectValue placeholder="Grade" />
                </SelectTrigger>
                <SelectContent>
                  {GRADES.map((g) => (
                    <SelectItem key={g} value={g}>{g}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button
                variant="ghost"
                size="icon"
                className="min-h-11 min-w-11"
                onClick={() => removeWhatIf(idx)}
                aria-label={`Remove what-if course ${idx + 1}`}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          ))}
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <Button variant="outline" size="sm" className="min-h-11" onClick={addWhatIf}>
              <Plus className="mr-2 h-4 w-4" /> Add what-if row
            </Button>
            <div className="flex gap-2">
              <Badge variant="secondary" className="min-h-11 px-3 text-sm">
                Current: {results.cumulativeGpa?.toFixed(2) ?? '—'}
              </Badge>
              <Badge variant="default" className="min-h-11 px-3 text-sm">
                With what-if: {results.whatIfGpa?.toFixed(2) ?? '—'}
              </Badge>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}