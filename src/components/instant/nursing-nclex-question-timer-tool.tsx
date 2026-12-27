'use client'

// Nursing NCLEX Question Timer — timed practice modes with live score,
// auto-advance on timeout, and a downloadable session report. All on-device.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { downloadBlob, copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { Timer, Check, X, RotateCcw, Download, Copy } from 'lucide-react'

const DEFAULTS = { mode: '15', seconds: '90' }

const MODES = {
  '15': { label: '15-question warm-up', count: 15 },
  '75': { label: '75-question half exam', count: 75 },
  '145': { label: '145-question full exam', count: 145 },
} as const

export function NursingNclexQuestionTimerTool() {
  const [settings, set] = useToolSettings('nursing-nclex-question-timer', DEFAULTS)
  const [phase, setPhase] = useState<'idle' | 'running' | 'done'>('idle')
  const [current, setCurrent] = useState(0)
  const [remaining, setRemaining] = useState(0)
  const [correct, setCorrect] = useState(0)
  const [incorrect, setIncorrect] = useState(0)
  const [timedOut, setTimedOut] = useState(0)
  const [report, setReport] = useState('')

  const modeKey = settings.mode in MODES ? (settings.mode as keyof typeof MODES) : '15'
  const count = MODES[modeKey].count
  const parsedSeconds = parseInt(settings.seconds, 10)
  const limit = Number.isFinite(parsedSeconds) ? Math.max(1, Math.min(600, parsedSeconds)) : 90
  const totalAnswered = correct + incorrect

  const start = useCallback(() => {
    setCurrent(0)
    setCorrect(0)
    setIncorrect(0)
    setTimedOut(0)
    setRemaining(limit)
    setReport('')
    setPhase('running')
  }, [limit])

  const finish = useCallback((c: number, inc: number, t: number) => {
    const answered = c + inc
    const pct = answered > 0 ? Math.round((c / answered) * 100) : 0
    const avg = answered > 0 ? ((c * limit + t * limit) / answered).toFixed(1) : '0.0'
    const lines = [
      'NCLEX Practice Session Report',
      '============================',
      `Mode: ${MODES[modeKey].label}`,
      `Per-question limit: ${limit}s`,
      `Questions answered: ${answered}/${count}`,
      `Correct: ${c}`,
      `Incorrect: ${inc}`,
      `Timed out: ${t}`,
      `Percent correct: ${pct}%`,
      `Avg time per question: ${avg}s`,
    ]
    setReport(lines.join('\n'))
    setPhase('done')
  }, [count, limit, modeKey])

  const advance = useCallback((c: number, inc: number, t: number) => {
    const next = current + 1
    if (next >= count) {
      finish(c, inc, t)
    } else {
      setCurrent(next)
      setRemaining(limit)
    }
  }, [current, count, finish, limit])

  const tick = useCallback(() => {
    setRemaining((prev) => {
      if (prev <= 1) {
        const nt = timedOut + 1
        const nc = correct
        const ni = incorrect
        setTimedOut(nt)
        advance(nc, ni, nt)
        return 0
      }
      return prev - 1
    })
  }, [timedOut, correct, incorrect, advance])

  const answer = useCallback((isCorrect: boolean) => {
    const nc = correct + (isCorrect ? 1 : 0)
    const ni = incorrect + (isCorrect ? 0 : 1)
    setCorrect(nc)
    setIncorrect(ni)
    advance(nc, ni, timedOut)
  }, [correct, incorrect, timedOut, advance])

  const downloadReport = useCallback(() => {
    if (!report) return
    const blob = new Blob([report], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, 'nclex-session-report.txt')
  }, [report])

  const progress = useMemo(() => {
    if (phase === 'idle') return 0
    return Math.round(((phase === 'done' ? count : totalAnswered) / count) * 100)
  }, [phase, count, totalAnswered])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. No data leaves your device." />

      {phase === 'idle' && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Timer className="h-5 w-5" /> Practice Mode
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="mode-select">Mode</Label>
              <Select value={settings.mode} onValueChange={(v) => set({ mode: v })}>
                <option value="15">15-question warm-up</option>
                <option value="75">75-question half exam</option>
                <option value="145">145-question full exam</option>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="seconds-input">Seconds per question</Label>
              <input
                id="seconds-input"
                type="number"
                min={1}
                max={600}
                value={settings.seconds}
                onChange={(e) => set({ seconds: e.target.value })}
                className="min-h-11 w-full rounded-md border border-border bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
            <Button onClick={start} className="min-h-11 w-full sm:w-auto">
              Start Practice
            </Button>
          </CardContent>
        </Card>
      )}

      {phase === 'running' && (
        <Card>
          <CardContent className="space-y-4 pt-6">
            <div className="flex items-center justify-between gap-4">
              <Badge variant="secondary" className="text-sm">
                Question {current + 1} / {count}
              </Badge>
              <Badge variant={remaining <= 10 ? 'destructive' : 'default'} className="text-sm">
                {remaining}s left
              </Badge>
            </div>
            <Progress value={progress} className="h-2" />
            <div className="flex items-center justify-between text-sm text-muted-foreground">
              <span>Correct: {correct}</span>
              <span>Incorrect: {incorrect}</span>
              <span>Timed out: {timedOut}</span>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button onClick={() => answer(true)} className="min-h-11 flex-1">
                <Check className="mr-2 h-4 w-4" /> Correct
              </Button>
              <Button onClick={() => answer(false)} variant="outline" className="min-h-11 flex-1">
                <X className="mr-2 h-4 w-4" /> Incorrect
              </Button>
            </div>
            <Button onClick={start} variant="ghost" className="min-h-11 w-full">
              <RotateCcw className="mr-2 h-4 w-4" /> Restart
            </Button>
          </CardContent>
        </Card>
      )}

      {phase === 'done' && report && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Session Report</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <pre className="whitespace-pre-wrap rounded-md border border-border bg-background p-4 text-sm">
              {report}
            </pre>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button onClick={() => copyWithFeedback(report)} className="min-h-11 flex-1">
                <Copy className="mr-2 h-4 w-4" /> Copy
              </Button>
              <Button onClick={downloadReport} variant="outline" className="min-h-11 flex-1">
                <Download className="mr-2 h-4 w-4" /> Download
              </Button>
            </div>
            <Button onClick={start} variant="ghost" className="min-h-11 w-full">
              <RotateCcw className="mr-2 h-4 w-4" /> New Session
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
