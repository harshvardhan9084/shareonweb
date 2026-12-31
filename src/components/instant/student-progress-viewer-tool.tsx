'use client'

// Student Progress Viewer — parses a pasted CSV/tab-separated score table,
// renders per-student grouped bar charts on Canvas, and shows a summary table
// of min/max/average per assignment. Downward-trending students are marked red.
// All processing happens locally in this tab via the Canvas API.

import { useCallback, useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Download, FileText } from 'lucide-react'
import { downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { maxStudents: 100, maxAssessments: 20 }

interface StudentRow {
  name: string
  scores: number[]
}

function parseTable(text: string): { students: StudentRow[]; assessments: string[] } | null {
  const lines = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean)
  if (lines.length < 2) return null
  const header = lines[0].split(/\t|,/).map(c => c.trim()).filter(Boolean)
  if (header.length < 2) return null
  const assessments = header.slice(1)
  const students: StudentRow[] = []
  for (let i = 1; i < lines.length; i++) {
    const cells = lines[i].split(/\t|,/).map(c => c.trim())
    if (cells.length < 2) continue
    const name = cells[0]
    const scores = cells.slice(1).map(Number)
    if (scores.some(isNaN)) continue
    students.push({ name, scores })
  }
  if (!students.length) return null
  return { students, assessments }
}

function isTrendingDown(scores: number[]): boolean {
  if (scores.length < 3) return false
  const half = Math.floor(scores.length / 2)
  const firstAvg = scores.slice(0, half).reduce((a, b) => a + b, 0) / half
  const lastAvg = scores.slice(half).reduce((a, b) => a + b, 0) / (scores.length - half)
  return lastAvg < firstAvg - 0.5
}

function drawChart(canvas: HTMLCanvasElement, student: StudentRow, assessments: string[], maxScore: number) {
  const dpr = window.devicePixelRatio || 1
  const width = 640
  const height = 320
  canvas.width = width * dpr
  canvas.height = height * dpr
  canvas.style.width = `${width}px`
  canvas.style.height = `${height}px`
  const ctx = canvas.getContext('2d')!
  ctx.scale(dpr, dpr)
  ctx.clearRect(0, 0, width, height)
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, width, height)

  const pad = { left: 50, right: 20, top: 30, bottom: 40 }
  const chartW = width - pad.left - pad.right
  const chartH = height - pad.top - pad.bottom
  const n = assessments.length
  const barW = Math.min(36, (chartW / n) * 0.6)
  const groupGap = 8
  const totalGroupW = barW + groupGap
  const startX = pad.left + (chartW - (n * totalGroupW - groupGap)) / 2

  ctx.fillStyle = '#333'
  ctx.font = '12px sans-serif'
  ctx.textAlign = 'right'
  for (let v = 0; v <= 4; v++) {
    const y = pad.top + chartH - (chartH * v) / 4
    ctx.strokeStyle = '#e5e7eb'
    ctx.beginPath()
    ctx.moveTo(pad.left, y)
    ctx.lineTo(width - pad.right, y)
    ctx.stroke()
    ctx.fillText(String(Math.round((maxScore * v) / 4)), pad.left - 8, y + 4)
  }

  const red = '#ef4444'
  const blue = '#3b82f6'
  const color = isTrendingDown(student.scores) ? red : blue

  student.scores.forEach((score, i) => {
    const x = startX + i * totalGroupW
    const h = (score / maxScore) * chartH
    const y = pad.top + chartH - h
    ctx.fillStyle = color
    ctx.fillRect(x, y, barW, h)
    ctx.fillStyle = '#333'
    ctx.textAlign = 'center'
    ctx.fillText(String(score), x + barW / 2, y - 5)
    ctx.save()
    ctx.translate(x + barW / 2, height - 8)
    ctx.rotate(-Math.PI / 4)
    ctx.textAlign = 'right'
    ctx.fillText(assessments[i], 0, 0)
    ctx.restore()
  })

  ctx.fillStyle = '#333'
  ctx.font = 'bold 14px sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText(student.name, width / 2, 18)
}

export function StudentProgressViewerTool() {
  const [input, setInput] = useState('')
  const [parsed, setParsed] = useState<{ students: StudentRow[]; assessments: string[] } | null>(null)
  const canvasRefs = useRef<Record<string, HTMLCanvasElement | null>>({})
  const [settings, set] = useToolSettings('student-progress-viewer', DEFAULTS)

  const maxScore = useMemo(() => {
    if (!parsed) return 100
    return Math.max(100, ...parsed.students.flatMap(s => s.scores))
  }, [parsed])

  const run = useCallback(() => {
    const trimmed = input.trim()
    if (!trimmed) {
      toast.error('Paste a score table first.')
      setParsed(null)
      return
    }
    const result = parseTable(trimmed)
    if (!result) {
      toast.error('Could not parse the table. Use CSV or tab-separated values with a header row.')
      setParsed(null)
      return
    }
    if (result.students.length > settings.maxStudents) {
      toast.error(`Too many students. Please limit to ${settings.maxStudents}.`)
      return
    }
    if (result.assessments.length > settings.maxAssessments) {
      toast.error(`Too many assessments. Please limit to ${settings.maxAssessments}.`)
      return
    }
    setParsed(result)
    toast.success(`Parsed ${result.students.length} students across ${result.assessments.length} assessments.`)
  }, [input, settings])

  const setCanvasRef = useCallback((name: string) => (el: HTMLCanvasElement | null) => {
    canvasRefs.current[name] = el
  }, [])

  const exportPng = useCallback((name: string) => {
    const canvas = canvasRefs.current[name]
    if (!canvas) return
    canvas.toBlob(blob => {
      if (!blob) {
        toast.error('Could not export the chart.')
        return
      }
      downloadBlob(blob, `${name.replace(/\s+/g, '-').toLowerCase()}-progress.png`)
    }, 'image/png')
  }, [])

  const summary = useMemo(() => {
    if (!parsed) return []
    return parsed.assessments.map((assess, i) => {
      const scores = parsed.students.map(s => s.scores[i]).filter(v => !isNaN(v))
      const min = Math.min(...scores)
      const max = Math.max(...scores)
      const avg = scores.reduce((a, b) => a + b, 0) / scores.length
      return { assessment: assess, min, max, avg: Math.round(avg * 10) / 10 }
    })
  }, [parsed])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your student data never leaves your device." />
      <div className="space-y-2">
        <Label htmlFor="scores-input">Paste score table (CSV or tab-separated)</Label>
        <Textarea
          id="scores-input"
          value={input}
          onChange={e => setInput(e.target.value)}
          placeholder={'Student Name\tQuiz 1\tQuiz 2\tMidterm\nAlice\t85\t90\t88\nBob\t92\t80\t75'}
          className="min-h-32 font-mono text-sm"
        />
      </div>
      <Button onClick={run} className="min-h-11 w-full sm:w-auto">
        <FileText className="mr-2 h-4 w-4" />
        Generate Charts
      </Button>
      {parsed && (
        <>
          <Separator />
          <div className="space-y-2">
            <h2 className="text-lg font-semibold">Student Charts</h2>
            <p className="text-sm text-muted-foreground">Red bars indicate a downward trend across assessments.</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {parsed.students.map(student => (
              <div key={student.name} className="space-y-2 rounded-lg border p-3">
                <div className="flex items-center justify-between">
                  <span className="font-medium">{student.name}</span>
                  {isTrendingDown(student.scores) && (
                    <Badge variant="destructive">Trending down</Badge>
                  )}
                </div>
                <canvas
                  ref={setCanvasRef(student.name)}
                  className="w-full rounded-md border"
                  aria-label={`Progress chart for ${student.name}`}
                />
                <Button
                  variant="outline"
                  size="sm"
                  className="min-h-11 w-full"
                  onClick={() => {
                    const canvas = canvasRefs.current[student.name]
                    if (canvas) drawChart(canvas, student, parsed.assessments, maxScore)
                    exportPng(student.name)
                  }}
                >
                  <Download className="mr-2 h-4 w-4" />
                  Export PNG
                </Button>
              </div>
            ))}
          </div>
          <Separator />
          <div className="space-y-2">
            <h2 className="text-lg font-semibold">Assignment Summary</h2>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Assessment</TableHead>
                  <TableHead>Min</TableHead>
                  <TableHead>Max</TableHead>
                  <TableHead>Average</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {summary.map(row => (
                  <TableRow key={row.assessment}>
                    <TableCell>{row.assessment}</TableCell>
                    <TableCell>{row.min}</TableCell>
                    <TableCell>{row.max}</TableCell>
                    <TableCell>{row.avg}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </>
      )}
    </div>
  )
}
