'use client'

// MCQ Option Analyzer — counts correct answers per option (A/B/C/D) from a
// pasted answer key, shows a bar chart and percentage table, flags options
// above 35%, and lets you download the counts as CSV. All parsing and
// rendering happens in this tab with plain browser APIs.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { downloadBlob, copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { Download, Copy, AlertTriangle } from 'lucide-react'

const DEFAULTS = { threshold: 35 }

interface OptionCount {
  letter: string
  count: number
}

function parseAnswerKey(text: string): OptionCount[] {
  const counts: Record<string, number> = { A: 0, B: 0, C: 0, D: 0 }
  const lines = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean)
  for (const line of lines) {
    const parts = line.split(',').map(p => p.trim())
    if (parts.length < 2) continue
    const option = parts[parts.length - 1].toUpperCase()
    if (option === 'A' || option === 'B' || option === 'C' || option === 'D') {
      counts[option]++
    }
  }
  return (['A', 'B', 'C', 'D'] as const).map(letter => ({ letter, count: counts[letter] }))
}

export function McqOptionDistributionTool() {
  const [text, setText] = useState('')
  const [counts, setCounts] = useState<OptionCount[]>([])
  const [total, setTotal] = useState(0)
  const [settings, set] = useToolSettings('mcq-option-distribution', DEFAULTS)

  const run = useCallback(() => {
    if (!text.trim()) {
      toast.error('Paste an answer key first.')
      return
    }
    const parsed = parseAnswerKey(text)
    const sum = parsed.reduce((acc, p) => acc + p.count, 0)
    if (sum === 0) {
      toast.error('No valid option letters found. Use lines like 1,A.')
      return
    }
    setCounts(parsed)
    setTotal(sum)
    toast.success(`Analyzed ${sum} answers.`)
  }, [text])

  const maxCount = useMemo(() => Math.max(1, ...counts.map(c => c.count)), [counts])

  const downloadCsv = useCallback(() => {
    if (total === 0) {
      toast.error('Run the analysis first.')
      return
    }
    const rows = ['Option,Count,Percentage']
    for (const c of counts) {
      const pct = ((c.count / total) * 100).toFixed(1)
      rows.push(`${c.letter},${c.count},${pct}%`)
    }
    const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8' })
    downloadBlob(blob, 'mcq-option-distribution.csv')
  }, [counts, total])

  const copySummary = useCallback(() => {
    if (total === 0) {
      toast.error('Run the analysis first.')
      return
    }
    const lines = counts.map(c => `${c.letter}: ${c.count} (${((c.count / total) * 100).toFixed(1)}%)`)
    copyWithFeedback(lines.join('\n'))
  }, [counts, total])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your answer key is parsed in this tab and never leaves your device." />
      <div className="space-y-2">
        <Label htmlFor="answer-key">Answer key</Label>
        <Textarea
          id="answer-key"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="1,A\n2,C\n3,B\n4,A\n5,D"
          className="min-h-32 font-mono text-sm"
        />
        <p className="text-sm text-muted-foreground">One line per question: QuestionNumber,CorrectOption</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={run} className="min-h-11">Analyze</Button>
        <TwoStepClear
          question="Clear all analysis results?"
          onErase={() => { setText(''); setCounts([]); setTotal(0) }}
          confirmLabel="Clear all?"
          className="min-h-11"
        />
      </div>

      {total > 0 && counts.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Option distribution</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              {counts.map(c => {
                const pct = (c.count / total) * 100
                const flagged = pct > settings.threshold
                return (
                  <div key={c.letter} className="space-y-1">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-medium">Option {c.letter}</span>
                      <span className="flex items-center gap-2">
                        {flagged && (
                          <Badge variant="destructive" className="flex items-center gap-1">
                            <AlertTriangle className="h-3 w-3" /> Above {settings.threshold}%
                          </Badge>
                        )}
                        <span className="text-muted-foreground">{c.count} · {pct.toFixed(1)}%</span>
                      </span>
                    </div>
                    <div className="h-3 w-full overflow-hidden rounded-full bg-muted">
                      <div
                        className={`h-full rounded-full ${flagged ? 'bg-destructive' : 'bg-primary'}`}
                        style={{ width: `${(c.count / maxCount) * 100}%` }}
                      />
                    </div>
                  </div>
                )
              })}
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-muted-foreground">
                    <th className="pb-2 pr-4 font-medium">Option</th>
                    <th className="pb-2 pr-4 font-medium">Count</th>
                    <th className="pb-2 font-medium">Percentage</th>
                  </tr>
                </thead>
                <tbody>
                  {counts.map(c => (
                    <tr key={c.letter} className="border-b last:border-0">
                      <td className="py-2 pr-4 font-medium">{c.letter}</td>
                      <td className="py-2 pr-4">{c.count}</td>
                      <td className="py-2">{((c.count / total) * 100).toFixed(1)}%</td>
                    </tr>
                  ))}
                  <tr>
                    <td className="py-2 pr-4 font-medium">Total</td>
                    <td className="py-2 pr-4 font-medium">{total}</td>
                    <td className="py-2 font-medium">100%</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="flex flex-wrap gap-2">
              <Button variant="outline" size="sm" className="min-h-11" onClick={downloadCsv}>
                <Download className="mr-2 h-4 w-4" /> Download CSV
              </Button>
              <Button variant="outline" size="sm" className="min-h-11" onClick={copySummary}>
                <Copy className="mr-2 h-4 w-4" /> Copy summary
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}