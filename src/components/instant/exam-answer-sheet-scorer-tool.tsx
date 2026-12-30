'use client'

// Exam Answer Sheet Scorer — score student answers against a key string,
// with optional partial credit via 'A' wildcard and CSV batch scoring.
// All processing happens in this tab — no server involved.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { PrivacyStrip, copyWithFeedback, useFilePick } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = { mode: 'exact' }

interface ScoreRow {
  name: string
  answer: string
  score: number
  percent: number
  mismatches: number[]
}

export function ExamAnswerSheetScorerTool() {
  const [key, setKey] = useState('')
  const [answer, setAnswer] = useState('')
  const [csvText, setCsvText] = useState('')
  const [rows, setRows] = useState<ScoreRow[]>([])
  const [summary, setSummary] = useState({ total: 0, avg: 0, high: 0, low: 0 })
  const [settings, set] = useToolSettings('exam-answer-sheet-scorer', DEFAULTS)

  const validate = useCallback((s: string): string | null => {
    if (!s.trim()) return 'Input cannot be empty.'
    if (/[^A-Za-z]/.test(s)) return 'Only alphabetic characters (A-Z) are allowed.'
    return null
  }, [])

  const scoreOne = useCallback((keyStr: string, ansStr: string): ScoreRow => {
    const k = keyStr.toUpperCase().trim()
    const a = ansStr.toUpperCase().trim()
    const len = Math.min(k.length, a.length)
    let score = 0
    const mismatches: number[] = []
    for (let i = 0; i < len; i++) {
      const correct = settings.mode === 'partial' && k[i] === 'A' ? true : k[i] === a[i]
      if (correct) score++
      else mismatches.push(i)
    }
    const percent = k.length > 0 ? Math.round((score / k.length) * 100) : 0
    return { name: 'Student', answer: a, score, percent, mismatches }
  }, [settings.mode])

  const runSingle = useCallback(() => {
    const keyErr = validate(key)
    if (keyErr) {
      toast.error(keyErr)
      return
    }
    const ansErr = validate(answer)
    if (ansErr) {
      toast.error(ansErr)
      return
    }
    const k = key.trim().toUpperCase()
    const a = answer.trim().toUpperCase()
    if (k.length !== a.length) {
      toast.error('Key and answer lengths do not match.')
      const row = scoreOne(k, a)
      setRows([row])
      setSummary({ total: 1, avg: row.percent, high: row.percent, low: row.percent })
      return
    }
    const row = scoreOne(k, a)
    setRows([row])
    setSummary({ total: 1, avg: row.percent, high: row.percent, low: row.percent })
    toast.success('Scored successfully.')
  }, [key, answer, validate, scoreOne])

  const parseCsv = useCallback((text: string) => {
    const lines = text.trim().split(/\r?\n/)
    if (lines.length < 2) {
      toast.error('CSV must have a header and at least one data row.')
      return
    }
    const header = lines[0].split(',').map(s => s.trim().toLowerCase())
    const nameIdx = header.indexOf('name')
    const ansIdx = header.indexOf('answer')
    if (nameIdx === -1 || ansIdx === -1) {
      toast.error('CSV must have "name" and "answer" columns.')
      return
    }
    const keyStr = key.trim().toUpperCase()
    if (!keyStr) {
      toast.error('Set a key string first before scoring CSV.')
      return
    }
    const newRows: ScoreRow[] = []
    let invalid = 0
    for (let i = 1; i < lines.length; i++) {
      const cols = lines[i].split(',').map(s => s.trim())
      if (cols.length < 2) continue
      const name = cols[nameIdx] || `Student ${i}`
      const ans = cols[ansIdx]?.toUpperCase() || ''
      if (!ans || /[^A-Z]/.test(ans)) {
        invalid++
        continue
      }
      const row = scoreOne(keyStr, ans)
      row.name = name
      newRows.push(row)
    }
    if (invalid > 0) toast.warning(`${invalid} row(s) skipped due to invalid answers.`)
    if (newRows.length === 0) {
      toast.error('No valid rows found in CSV.')
      return
    }
    setRows(newRows)
    const percents = newRows.map(r => r.percent)
    setSummary({
      total: newRows.length,
      avg: Math.round(percents.reduce((a, b) => a + b, 0) / newRows.length),
      high: Math.max(...percents),
      low: Math.min(...percents),
    })
    toast.success(`Scored ${newRows.length} student(s).`)
  }, [key, scoreOne])

  const { pick, input } = useFilePick('.csv', false, false, (files) => {
    const file = files[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = (e) => {
      const text = String(e.target?.result || '')
      setCsvText(text)
      parseCsv(text)
    }
    reader.readAsText(file)
  })

  const downloadResults = useCallback(() => {
    if (rows.length === 0) {
      toast.error('Nothing to download yet.')
      return
    }
    const header = 'Name,Answer,Score,Percentage,Mismatches\n'
    const csv = header + rows.map(r => `${r.name},${r.answer},${r.score},${r.percent}%,${r.mismatches.join(';')}`).join('\n')
    downloadBlob(new Blob([csv], { type: 'text/csv' }), 'exam-results.csv')
  }, [rows])

  const clearAll = useCallback(() => {
    setKey('')
    setAnswer('')
    setCsvText('')
    setRows([])
    setSummary({ total: 0, avg: 0, high: 0, low: 0 })
  }, [])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="All scoring happens in this tab — nothing is sent anywhere." />
      <Card>
        <CardContent className="space-y-4 pt-6">
          <div className="space-y-2">
            <Label htmlFor="key">Answer Key (e.g., ABCAD)</Label>
            <Input id="key" value={key} onChange={(e) => setKey(e.target.value)} placeholder="ABCAD" className="min-h-11 font-mono uppercase" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="answer">Student Answer</Label>
            <Input id="answer" value={answer} onChange={(e) => setAnswer(e.target.value)} placeholder="ABCAD" className="min-h-11 font-mono uppercase" />
          </div>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="space-y-2">
              <Label htmlFor="mode">Scoring Mode</Label>
              <Select value={settings.mode} onValueChange={(v) => set({ mode: v })}>
                <SelectTrigger id="mode" className="min-h-11 w-full sm:w-44">
                  <span>{settings.mode === 'partial' ? 'Partial Credit' : 'Exact Match'}</span>
                </SelectTrigger>
              </Select>
            </div>
            <Button onClick={runSingle} className="min-h-11 w-full sm:w-auto">Score</Button>
            <TwoStepClear question="Clear all results?" onErase={clearAll} className="min-h-11" />
          </div>
          <div className="border-t pt-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-muted-foreground">Or upload a CSV with <code>name</code> and <code>answer</code> columns.</p>
              <div className="flex gap-2">
                <Button variant="outline" onClick={pick} className="min-h-11">Upload CSV</Button>
                {input}
              </div>
            </div>
            {csvText && (
              <textarea
                aria-label="CSV input"
                value={csvText}
                onChange={(e) => setCsvText(e.target.value)}
                className="mt-3 min-h-24 w-full rounded-md border bg-background p-3 font-mono text-sm"
              />
            )}
          </div>
        </CardContent>
      </Card>
      {rows.length > 0 && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">Students</p><p className="text-2xl font-bold">{summary.total}</p></CardContent></Card>
            <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">Average</p><p className="text-2xl font-bold">{summary.avg}%</p></CardContent></Card>
            <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">Highest</p><p className="text-2xl font-bold text-green-600">{summary.high}%</p></CardContent></Card>
            <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">Lowest</p><p className="text-2xl font-bold text-red-600">{summary.low}%</p></CardContent></Card>
          </div>
          <Card>
            <CardContent className="pt-6">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Answer</TableHead>
                    <TableHead>Score</TableHead>
                    <TableHead>Percentage</TableHead>
                    <TableHead>Mismatches</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((row, idx) => (
                    <TableRow key={idx}>
                      <TableCell className="font-medium">{row.name}</TableCell>
                      <TableCell className="font-mono">
                        {row.answer.split('').map((ch, i) => (
                          <span key={i} className={row.mismatches.includes(i) ? 'text-red-600 font-bold' : ''}>{ch}</span>
                        ))}
                      </TableCell>
                      <TableCell>{row.score}/{key.trim().length}</TableCell>
                      <TableCell>
                        <Badge variant={row.percent >= 70 ? 'default' : 'destructive'}>{row.percent}%</Badge>
                      </TableCell>
                      <TableCell className="font-mono text-red-600">
                        {row.mismatches.length > 0 ? row.mismatches.map(i => i + 1).join(', ') : '—'}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button variant="outline" onClick={downloadResults} className="min-h-11">Download CSV</Button>
            <Button variant="outline" onClick={() => copyWithFeedback(rows.map(r => `${r.name},${r.percent}%`).join('\n'))} className="min-h-11">Copy Summary</Button>
          </div>
        </div>
      )}
    </div>
  )
}
