'use client'

// Study Session Logger — parses study session lines, computes durations,
// aggregates per week/subject, and displays a bar chart. All client-side.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { copyWithFeedback, downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {}

type Session = {
  subject: string
  start: Date
  end: Date
  minutes: number
}

export function StudySessionTimestampLogTool() {
  const [text, setText] = useState('')
  const [sessions, setSessions] = useState<Session[]>([])
  const [settings, set] = useToolSettings('study-session-timestamp-log', DEFAULTS)

  const parse = useCallback(() => {
    const lines = text.split('\n').map(l => l.trim()).filter(Boolean)
    if (!lines.length) {
      toast.error('Enter at least one session line.')
      setSessions([])
      return
    }
    const parsed: Session[] = []
    for (const line of lines) {
      const parts = line.split(',').map(p => p.trim())
      if (parts.length !== 3) {
        toast.error(`Invalid line: ${line}`)
        return
      }
      const [subject, startStr, endStr] = parts
      const start = new Date(startStr)
      const end = new Date(endStr)
      if (isNaN(start.getTime()) || isNaN(end.getTime())) {
        toast.error(`Invalid timestamp in line: ${line}`)
        return
      }
      if (end <= start) {
        toast.error(`End must be after start in line: ${line}`)
        return
      }
      const minutes = (end.getTime() - start.getTime()) / 60000
      parsed.push({ subject, start, end, minutes })
    }
    setSessions(parsed)
    toast.success(`Parsed ${parsed.length} session(s).`)
  }, [text])

  const weekly = useMemo(() => {
    const map = new Map<string, Map<string, number>>()
    for (const s of sessions) {
      const weekStart = new Date(s.start)
      const day = (weekStart.getDay() + 6) % 7
      weekStart.setDate(weekStart.getDate() - day)
      weekStart.setHours(0, 0, 0, 0)
      const key = localYMD(weekStart)
      if (!map.has(key)) map.set(key, new Map())
      const subj = map.get(key)!
      subj.set(s.subject, (subj.get(s.subject) || 0) + s.minutes)
    }
    return [...map.entries()].sort((a, b) => a[0].localeCompare(b[0]))
  }, [sessions])

  const maxWeekly = useMemo(() => {
    let max = 0
    for (const [, subj] of weekly) {
      for (const mins of subj.values()) max = Math.max(max, mins)
    }
    return max || 1
  }, [weekly])

  const sessionsCSV = useMemo(() => {
    const header = 'Subject,Start,End,DurationMinutes\n'
    const rows = sessions.map(s => {
      const startStr = `${localYMD(s.start)} ${s.start.toTimeString().slice(0,5)}`
      const endStr = `${localYMD(s.end)} ${s.end.toTimeString().slice(0,5)}`
      const safeSubject = s.subject.includes(',') || s.subject.includes('"') ? `"${s.subject.replace(/"/g, '""')}"` : s.subject
      return `${safeSubject},${startStr},${endStr},${s.minutes}`
    }).join('\n')
    return header + rows
  }, [sessions])

  const summaryCSV = useMemo(() => {
    const header = 'Week,Subject,TotalMinutes\n'
    const rows = weekly.flatMap(([week, subj]) =>
      [...subj.entries()].map(([subject, mins]) => {
        const safeSubject = subject.includes(',') || subject.includes('"') ? `"${subject.replace(/"/g, '""')}"` : subject
        return `${week},${safeSubject},${mins}`
      })
    ).join('\n')
    return header + rows
  }, [weekly])

  const downloadSessions = useCallback(() => {
    downloadBlob(new Blob([sessionsCSV], { type: 'text/csv' }), 'study-sessions.csv')
  }, [sessionsCSV])

  const downloadSummary = useCallback(() => {
    downloadBlob(new Blob([summaryCSV], { type: 'text/csv' }), 'study-summary.csv')
  }, [summaryCSV])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="sessions">Sessions (one per line)</Label>
        <Textarea
          id="sessions"
          value={text}
          onChange={e => setText(e.target.value)}
          placeholder="Math,2025-01-06 09:00,2025-01-06 10:30"
          className="min-h-32 font-mono"
        />
        <p className="text-sm text-muted-foreground">Format: Subject,YYYY-MM-DD HH:MM,YYYY-MM-DD HH:MM</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={parse} className="min-h-11">Parse Sessions</Button>
        {sessions.length > 0 && (
          <>
            <Button variant="outline" className="min-h-11" onClick={downloadSessions}>Download Sessions CSV</Button>
            <Button variant="outline" className="min-h-11" onClick={downloadSummary}>Download Summary CSV</Button>
          </>
        )}
      </div>
      {sessions.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Weekly Study Hours by Subject</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {weekly.map(([week, subj]) => (
              <div key={week} className="space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Week of {week}</span>
                  <Badge variant="outline">{[...subj.values()].reduce((a,b) => a+b, 0)} min</Badge>
                </div>
                {[...subj.entries()].map(([subject, mins]) => (
                  <div key={subject} className="flex items-center gap-2">
                    <span className="w-24 truncate text-sm">{subject}</span>
                    <div className="h-4 flex-1 overflow-hidden rounded bg-muted">
                      <div
                        className="h-full rounded bg-primary"
                        style={{ width: `${(mins / maxWeekly) * 100}%` }}
                      />
                    </div>
                    <span className="w-14 text-right text-xs text-muted-foreground">{(mins / 60).toFixed(1)}h</span>
                  </div>
                ))}
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  )
}

function localYMD(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}
