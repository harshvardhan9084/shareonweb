'use client'

// Grades To GPA Viewer — converts letter grades with credit hours into a
// weighted GPA on the standard 4.0 scale. Everything runs on this device.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { downloadBlob, safeFilename } from '@/lib/download'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const GRADE_POINTS: Record<string, number> = {
  'A': 4.0, 'A-': 3.7, 'B+': 3.3, 'B': 3.0, 'B-': 2.7,
  'C+': 2.3, 'C': 2.0, 'C-': 1.7, 'D': 1.0, 'F': 0.0,
}

const DEFAULTS = { showPoints: true }

interface CourseRow {
  course: string
  grade: string
  credits: number
  points: number
  weightedPoints: number
}

function parseInput(text: string): CourseRow[] {
  const rows: CourseRow[] = []
  const lines = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean)
  for (const line of lines) {
    const parts = line.split(',').map(p => p.trim())
    if (parts.length < 3) continue
    const [course, grade, creditsStr] = parts
    const credits = parseFloat(creditsStr)
    const points = GRADE_POINTS[grade.toUpperCase()]
    if (points === undefined || isNaN(credits) || credits <= 0) continue
    rows.push({ course, grade: grade.toUpperCase(), credits, points, weightedPoints: points * credits })
  }
  return rows
}

function computeGpa(rows: CourseRow[]): number | null {
  if (rows.length === 0) return null
  const totalCredits = rows.reduce((sum, r) => sum + r.credits, 0)
  const totalWeighted = rows.reduce((sum, r) => sum + r.weightedPoints, 0)
  return totalWeighted / totalCredits
}

function toCsv(rows: CourseRow[], gpa: number | null): string {
  const header = 'Course,Grade,Credits,Grade Points,Weighted Points\n'
  const body = rows.map(r => `${r.course},${r.grade},${r.credits},${r.points.toFixed(1)},${r.weightedPoints.toFixed(2)}`).join('\n')
  const gpaLine = gpa !== null ? `\nFinal GPA,${gpa.toFixed(2)}` : ''
  return header + body + gpaLine
}

export function GradesToGpaViewerTool() {
  const [input, setInput] = useState('')
  const [settings, set] = useToolSettings('grades-to-gpa-viewer', DEFAULTS)

  const rows = useMemo(() => parseInput(input), [input])
  const gpa = useMemo(() => computeGpa(rows), [rows])
  const totalCredits = useMemo(() => rows.reduce((sum, r) => sum + r.credits, 0), [rows])

  const handleDownload = useCallback(() => {
    if (rows.length === 0) {
      toast.error('Add at least one valid course first.')
      return
    }
    const csv = toCsv(rows, gpa)
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
    downloadBlob(blob, safeFilename('gpa-calculation.csv', 'gpa-calculation.csv'))
  }, [rows, gpa])

  const handleCopy = useCallback(() => {
    if (rows.length === 0) {
      toast.error('Add at least one valid course first.')
      return
    }
    copyWithFeedback(toCsv(rows, gpa))
  }, [rows, gpa])

  const handleClear = useCallback(() => {
    setInput('')
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Grades are processed in this tab only. Nothing is sent anywhere." />
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <Label htmlFor="grades-input">Courses (one per line: Course,Grade,Credits)</Label>
          <TwoStepClear question="Clear all courses?" onErase={handleClear} />
        </div>
        <Textarea
          id="grades-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Math 101,A,3&#10;English 202,B+,4&#10;History 110,C-,2"
          className="min-h-40 font-mono text-sm"
        />
        <p className="text-xs text-muted-foreground">Grades: A=4.0, A-=3.7, B+=3.3, B=3.0, B-=2.7, C+=2.3, C=2.0, C-=1.7, D=1.0, F=0.0</p>
      </div>

      {rows.length > 0 && (
        <div className="space-y-3">
          <div className="rounded-md border p-4">
            <div className="text-sm font-medium text-muted-foreground">Final GPA</div>
            <div className="text-3xl font-bold">{gpa?.toFixed(2) ?? '—'}</div>
            <div className="text-xs text-muted-foreground">Total credits: {totalCredits.toFixed(1)}</div>
          </div>

          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Course</TableHead>
                  <TableHead>Grade</TableHead>
                  <TableHead>Credits</TableHead>
                  {settings.showPoints && <TableHead>Points</TableHead>}
                  <TableHead>Weighted</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((row, i) => (
                  <TableRow key={i}>
                    <TableCell className="font-medium">{row.course}</TableCell>
                    <TableCell>{row.grade}</TableCell>
                    <TableCell>{row.credits.toFixed(1)}</TableCell>
                    {settings.showPoints && <TableCell>{row.points.toFixed(1)}</TableCell>}
                    <TableCell>{row.weightedPoints.toFixed(2)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button onClick={handleDownload} className="min-h-11">Download CSV</Button>
            <Button onClick={handleCopy} variant="outline" className="min-h-11">Copy CSV</Button>
          </div>
        </div>
      )}

      {input.trim() && rows.length === 0 && (
        <p className="text-sm text-destructive">No valid courses found. Check the format: Course,Grade,Credits.</p>
      )}
    </div>
  )
}
