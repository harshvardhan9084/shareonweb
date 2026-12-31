'use client'

// Leave No Trace Score — a 10-question campsite ethics quiz that computes a
// 0-100 trace-minimization score, color-codes category feedback, and offers a
// downloadable summary. All logic runs in this tab; nothing is uploaded.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Label } from '@/components/ui/label'
import { downloadBlob, copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {}

const QUESTIONS = [
  { category: 'Site Selection', text: 'Did you camp on durable surfaces (rock, gravel, established sites)?' },
  { category: 'Site Selection', text: 'Did you camp at least 200 feet from lakes and streams?' },
  { category: 'Waste Disposal', text: 'Did you pack out all trash, leftover food, and litter?' },
  { category: 'Waste Disposal', text: 'Did you bury human waste in a cathole 6-8 inches deep?' },
  { category: 'Waste Disposal', text: 'Did you carry out toilet paper and hygiene products?' },
  { category: 'Fire Rings', text: 'Did you use an existing fire ring or a camp stove?' },
  { category: 'Fire Rings', text: 'Did you fully extinguish and scatter cool ashes?' },
  { category: 'Wildlife', text: 'Did you store food and scented items away from wildlife?' },
  { category: 'Wildlife', text: 'Did you observe wildlife from a safe distance without feeding?' },
  { category: 'Water Sources', text: 'Did you wash dishes and yourself 200 feet from water with minimal soap?' },
]

const CATEGORY_COLORS: Record<string, string> = {
  'Site Selection': 'bg-emerald-500',
  'Waste Disposal': 'bg-sky-500',
  'Fire Rings': 'bg-amber-500',
  'Wildlife': 'bg-violet-500',
  'Water Sources': 'bg-teal-500',
}

export function LeaveNoTraceScoreTool() {
  const [answers, setAnswers] = useState<Record<number, boolean | null>>({})
  const [, set] = useToolSettings('leave-no-trace-score', DEFAULTS)

  const answeredCount = Object.values(answers).filter((a) => a !== null).length
  const score = useMemo(() => {
    const yes = QUESTIONS.filter((_, i) => answers[i] === true).length
    return Math.round((yes / QUESTIONS.length) * 100)
  }, [answers])

  const categoryScores = useMemo(() => {
    const cats = [...new Set(QUESTIONS.map((q) => q.category))]
    return cats.map((cat) => {
      const idxs = QUESTIONS.map((q, i) => (q.category === cat ? i : -1)).filter((i) => i >= 0)
      const yes = idxs.filter((i) => answers[i] === true).length
      return { category: cat, score: Math.round((yes / idxs.length) * 100) }
    })
  }, [answers])

  const improvements = useMemo(() => {
    return QUESTIONS
      .map((q, i) => ({ q, answered: answers[i] === true }))
      .filter((x) => !x.answered)
      .map((x) => x.q.text)
  }, [answers])

  const setAnswer = useCallback((idx: number, value: boolean) => {
    setAnswers((prev) => ({ ...prev, [idx]: value }))
  }, [])

  const reset = useCallback(() => {
    setAnswers({})
    set({})
    toast.info('Quiz reset.')
  }, [set])

  const downloadText = useCallback(() => {
    const lines = [
      'Leave No Trace Score',
      `Score: ${score}/100`,
      '',
      'Category Breakdown:',
      ...categoryScores.map((c) => `  ${c.category}: ${c.score}/100`),
      '',
      'Improvement Checklist:',
      ...(improvements.length ? improvements.map((i) => `  ☐ ${i}`) : ['  Great job — nothing to improve!']),
      '',
      'Generated on this device.',
    ]
    const blob = new Blob([lines.join('\n')], { type: 'text/plain' })
    downloadBlob(blob, 'leave-no-trace-score.txt')
  }, [score, categoryScores, improvements])

  const downloadImage = useCallback(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 800
    canvas.height = 600
    const ctx = canvas.getContext('2d')
    if (!ctx) {
      toast.error('Canvas not supported.')
      return
    }
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, 800, 600)
    ctx.fillStyle = '#111827'
    ctx.font = 'bold 32px sans-serif'
    ctx.fillText('Leave No Trace Score', 40, 60)
    ctx.font = '24px sans-serif'
    ctx.fillText(`Score: ${score}/100`, 40, 110)
    ctx.font = 'bold 20px sans-serif'
    ctx.fillText('Category Breakdown', 40, 170)
    ctx.font = '18px sans-serif'
    let y = 210
    categoryScores.forEach((c) => {
      ctx.fillText(`${c.category}: ${c.score}/100`, 60, y)
      ctx.fillStyle = CATEGORY_COLORS[c.category] || '#6b7280'
      ctx.fillRect(60, y + 8, (c.score / 100) * 400, 8)
      ctx.fillStyle = '#111827'
      y += 50
    })
    ctx.font = 'bold 20px sans-serif'
    ctx.fillText('Improvement Checklist', 40, y + 10)
    ctx.font = '16px sans-serif'
    improvements.slice(0, 6).forEach((item, i) => {
      ctx.fillText(`☐ ${item}`, 60, y + 45 + i * 28)
    })
    canvas.toBlob((blob) => {
      if (blob) downloadBlob(blob, 'leave-no-trace-score.png')
    }, 'image/png')
  }, [score, categoryScores, improvements])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your answers never leave this tab." />

      <div className="rounded-lg border bg-background p-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <Label className="text-base font-semibold">Your Score</Label>
            <p className="text-sm text-muted-foreground">{answeredCount} of {QUESTIONS.length} answered</p>
          </div>
          <span className="text-3xl font-bold">{score}</span>
        </div>
        <Progress value={score} className="mt-2 h-3" />
        <p className="mt-2 text-sm text-muted-foreground">
          {score >= 80 ? 'Excellent — you are leaving a minimal trace.' :
           score >= 50 ? 'Good start — a few easy wins below.' :
           'Room to grow — check the list below.'}
        </p>
      </div>

      <div className="space-y-3">
        {QUESTIONS.map((q, i) => (
          <div key={i} className="rounded-lg border bg-background p-3">
            <div className="flex items-start justify-between gap-3">
              <div className="flex-1">
                <Badge variant="outline" className="mb-1 text-xs">{q.category}</Badge>
                <p className="text-sm">{q.text}</p>
                {answers[i] === null && (
                  <p className="mt-1 text-xs text-amber-600">Unanswered — counted as no.</p>
                )}
              </div>
              <div className="flex shrink-0 gap-2">
                <Button
                  variant={answers[i] === true ? 'default' : 'outline'}
                  size="sm"
                  className="min-h-11 min-w-14"
                  onClick={() => setAnswer(i, true)}
                >
                  Yes
                </Button>
                <Button
                  variant={answers[i] === false ? 'default' : 'outline'}
                  size="sm"
                  className="min-h-11 min-w-14"
                  onClick={() => setAnswer(i, false)}
                >
                  No
                </Button>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Card className="p-4">
          <h3 className="mb-3 text-sm font-semibold">Category Breakdown</h3>
          <div className="space-y-2">
            {categoryScores.map((c) => (
              <div key={c.category} className="flex items-center gap-2">
                <span className={`h-2.5 w-2.5 rounded-full ${CATEGORY_COLORS[c.category]}`} />
                <span className="flex-1 text-sm">{c.category}</span>
                <span className="text-sm font-medium">{c.score}</span>
              </div>
            ))}
          </div>
        </Card>
        <Card className="p-4">
          <h3 className="mb-3 text-sm font-semibold">Improvement Checklist</h3>
          {improvements.length ? (
            <ul className="list-disc space-y-1 pl-4 text-sm">
              {improvements.map((item, i) => (
                <li key={i}>{item}</li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">Great job — nothing to improve!</p>
          )}
        </Card>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button variant="outline" className="min-h-11" onClick={reset}>Reset</Button>
        <Button variant="outline" className="min-h-11" onClick={downloadText}>Download Text</Button>
        <Button variant="outline" className="min-h-11" onClick={downloadImage}>Download Image</Button>
        <Button className="min-h-11" onClick={() => copyWithFeedback(`Leave No Trace Score: ${score}/100`)}>Copy Score</Button>
      </div>
    </div>
  )
}
