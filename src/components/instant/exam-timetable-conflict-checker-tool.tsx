'use client'

// Exam Timetable Checker — validates pasted exam entries, detects overlapping
// exams on the same date, sorts the timetable by date/time, and lets the user
// download both the sorted timetable and the conflict list as CSV files.
// All processing happens on-device with plain browser APIs.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { DownloadAllButton, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob, safeFilename } from '@/lib/download'

const DEFAULTS = {}

interface ExamEntry {
  subject: string
  date: string
  start: string
  end: string
  startMs: number
  endMs: number
}

interface Conflict {
  date: string
  aSubject: string
  aStart: string
  aEnd: string
  bSubject: string
  bStart: string
  bEnd: string
}

function parseLine(line: string): ExamEntry | null {
  const parts = line.split(',').map((p) => p.trim())
  if (parts.length !== 4) return null
  const [subject, date, start, end] = parts
  const dateRegex = /^\d{4}-\d{2}-\d{2}$/
  const timeRegex = /^([01]\d|2[0-3]):[0-5]\d$/
  if (!subject || !dateRegex.test(date) || !timeRegex.test(start) || !timeRegex.test(end)) {
    return null
  }
  const [h1, m1] = start.split(':').map(Number)
  const [h2, m2] = end.split(':').map(Number)
  const startMs = h1 * 60 + m1
  const endMs = h2 * 60 + m2
  if (endMs <= startMs) return null
  return { subject, date, start, end, startMs, endMs }
}

function parseTimetable(text: string): { entries: ExamEntry[]; invalidCount: number } {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean)
  let invalidCount = 0
  const entries: ExamEntry[] = []
  for (const line of lines) {
    const entry = parseLine(line)
    if (entry) entries.push(entry)
    else invalidCount++
  }
  entries.sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start))
  return { entries, invalidCount }
}

function findConflicts(entries: ExamEntry[]): Conflict[] {
  const conflicts: Conflict[] = []
  for (let i = 0; i < entries.length; i++) {
    for (let j = i + 1; j < entries.length; j++) {
      const a = entries[i]
      const b = entries[j]
      if (a.date !== b.date) continue
      if (a.startMs < b.endMs && b.startMs < a.endMs) {
        conflicts.push({ date: a.date, aSubject: a.subject, aStart: a.start, aEnd: a.end, bSubject: b.subject, bStart: b.start, bEnd: b.end })
      }
    }
  }
  return conflicts
}

function toCsv(rows: string[][]): string {
  return rows.map((row) => row.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(',')).join('\n')
}

export function ExamTimetableConflictCheckerTool() {
  const [text, setText] = useState('')
  const [entries, setEntries] = useState<ExamEntry[]>([])
  const [conflicts, setConflicts] = useState<Conflict[]>([])
  const [ran, setRan] = useState(false)
  const [settings, set] = useToolSettings('exam-timetable-conflict-checker', DEFAULTS)

  const run = useCallback(() => {
    if (!text.trim()) {
      toast.error('Paste some exam entries first.')
      return
    }
    const { entries, invalidCount } = parseTimetable(text)
    if (entries.length === 0) {
      toast.error('No valid exam entries found. Use: Subject,YYYY-MM-DD,HH:MM,HH:MM')
      return
    }
    if (invalidCount > 0) {
      toast.warning(`${invalidCount} line(s) skipped — check the format.`)
    }
    setEntries(entries)
    setConflicts(findConflicts(entries))
    setRan(true)
  }, [text])

  const downloadTimetable = useCallback(() => {
    if (entries.length === 0) return
    const rows: string[][] = [['Subject', 'Date', 'Start', 'End']]
    for (const e of entries) rows.push([e.subject, e.date, e.start, e.end])
    const blob = new Blob([toCsv(rows)], { type: 'text/csv;charset=utf-8' })
    downloadBlob(blob, safeFilename('exam-timetable.csv', 'exam-timetable.csv'))
  }, [entries])

  const downloadConflicts = useCallback(() => {
    if (conflicts.length === 0) return
    const rows: string[][] = [['Date', 'Exam A', 'Start A', 'End A', 'Exam B', 'Start B', 'End B']]
    for (const c of conflicts) rows.push([c.date, c.aSubject, c.aStart, c.aEnd, c.bSubject, c.bStart, c.bEnd])
    const blob = new Blob([toCsv(rows)], { type: 'text/csv;charset=utf-8' })
    downloadBlob(blob, safeFilename('exam-conflicts.csv', 'exam-conflicts.csv'))
  }, [conflicts])

  const downloadFiles = useCallback(() => {
    if (entries.length === 0) return []
    const timetableRows: string[][] = [['Subject', 'Date', 'Start', 'End']]
    for (const e of entries) timetableRows.push([e.subject, e.date, e.start, e.end])
    const timetableBlob = new Blob([toCsv(timetableRows)], { type: 'text/csv;charset=utf-8' })
    const files: { name: string; blob: Blob }[] = [
      { name: 'exam-timetable.csv', blob: timetableBlob },
    ]
    if (conflicts.length > 0) {
      const conflictRows: string[][] = [['Date', 'Exam A', 'Start A', 'End A', 'Exam B', 'Start B', 'End B']]
      for (const c of conflicts) conflictRows.push([c.date, c.aSubject, c.aStart, c.aEnd, c.bSubject, c.bStart, c.bEnd])
      const conflictBlob = new Blob([toCsv(conflictRows)], { type: 'text/csv;charset=utf-8' })
      files.push({ name: 'exam-conflicts.csv', blob: conflictBlob })
    }
    return files
  }, [entries, conflicts])

  const files = ran ? downloadFiles() : []

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Your exam schedule is processed entirely in this tab — nothing is uploaded." />
      <div className="space-y-2">
        <Label htmlFor="exam-input">Paste exam entries (one per line)</Label>
        <Textarea
          id="exam-input"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Calculus,2025-09-15,09:00,11:00"
          className="min-h-40 font-mono text-sm"
        />
        <p className="text-xs text-muted-foreground">Format: Subject,YYYY-MM-DD,HH:MM,HH:MM</p>
      </div>
      <Button onClick={run} className="min-h-11 w-full sm:w-auto">Check for Conflicts</Button>

      {ran && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center gap-3">
            <Badge variant={conflicts.length === 0 ? 'default' : 'destructive'}>
              {conflicts.length === 0 ? 'No conflicts found' : `${conflicts.length} conflict(s) found`}
            </Badge>
            <Button variant="outline" size="sm" className="min-h-11" onClick={downloadTimetable}>Download Timetable CSV</Button>
            {conflicts.length > 0 && (
              <Button variant="outline" size="sm" className="min-h-11" onClick={downloadConflicts}>Download Conflicts CSV</Button>
            )}
            {files.length > 0 && <DownloadAllButton files={files} archiveName="exam-checker.zip" />}
          </div>

          {conflicts.length > 0 && (
            <div className="rounded-md border border-destructive/50 p-4">
              <h3 className="mb-2 font-semibold text-destructive">Overlapping Exams</h3>
              <ul className="space-y-1 text-sm">
                {conflicts.map((c, i) => (
                  <li key={i}>
                    {c.date}: {c.aSubject} ({c.aStart}–{c.aEnd}) overlaps {c.bSubject} ({c.bStart}–{c.bEnd})
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Subject</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Start</TableHead>
                  <TableHead>End</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {entries.map((e, i) => (
                  <TableRow key={i}>
                    <TableCell className="font-medium">{e.subject}</TableCell>
                    <TableCell>{e.date}</TableCell>
                    <TableCell>{e.start}</TableCell>
                    <TableCell>{e.end}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>
      )}
    </div>
  )
}