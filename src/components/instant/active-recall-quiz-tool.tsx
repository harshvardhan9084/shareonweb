'use client'

// Active Recall Quiz — turns pasted notes into cloze-deletion quiz questions by
// hiding the most frequent non-stop words per sentence. Runs entirely on-device.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import { DownloadAllButton, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const STOP_WORDS = new Set([
  'the', 'a', 'an', 'and', 'or', 'but', 'if', 'then', 'else', 'when',
  'at', 'by', 'for', 'from', 'in', 'of', 'on', 'to', 'with', 'as',
  'is', 'are', 'was', 'were', 'be', 'been', 'being', 'have', 'has',
  'had', 'do', 'does', 'did', 'will', 'would', 'could', 'should', 'may',
  'might', 'must', 'can', 'shall', 'it', 'its', 'this', 'that', 'these',
  'those', 'i', 'you', 'he', 'she', 'we', 'they', 'them', 'his', 'her',
  'my', 'your', 'our', 'their', 'me', 'him', 'us', 'not', 'no', 'nor',
  'so', 'than', 'too', 'very', 'just', 'only', 'also', 'but', 'about',
  'into', 'over', 'after', 'before', 'between', 'under', 'again', 'further',
  'once', 'here', 'there', 'all', 'any', 'both', 'each', 'few', 'more',
  'most', 'other', 'some', 'such', 'own', 'same', 's', 't', 'don', 'now'
])

const DEFAULTS = {
  questionCount: 5,
  revealOrder: 'random' as 'random' | 'sequential',
  selfGrade: false,
}

interface Question {
  id: number
  sentence: string
  blankIndex: number
  answer: string
  userAnswer: string
}

interface QuizResult {
  question: string
  userAnswer: string
  correctAnswer: string
}

function splitSentences(text: string): string[] {
  return text
    .replace(/\s+/g, ' ')
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0)
}

function extractKeywords(sentence: string): { word: string; index: number }[] {
  const words = sentence.split(/\s+/)
  const freq = new Map<string, number>()
  words.forEach((w) => {
    const clean = w.replace(/[^a-zA-Z']/g, '').toLowerCase()
    if (clean && !STOP_WORDS.has(clean)) {
      freq.set(clean, (freq.get(clean) ?? 0) + 1)
    }
  })
  return words
    .map((w, i) => ({ word: w, index: i }))
    .filter(({ word }) => {
      const clean = word.replace(/[^a-zA-Z']/g, '').toLowerCase()
      return clean && !STOP_WORDS.has(clean)
    })
    .sort((a, b) => {
      const aClean = a.word.replace(/[^a-zA-Z']/g, '').toLowerCase()
      const bClean = b.word.replace(/[^a-zA-Z']/g, '').toLowerCase()
      return (freq.get(bClean) ?? 0) - (freq.get(aClean) ?? 0)
    })
}

function generateQuestions(notes: string, count: number): Question[] {
  const sentences = splitSentences(notes)
  const candidates = sentences
    .map((sentence, sentenceIndex) => {
      const keywords = extractKeywords(sentence)
      if (keywords.length === 0) return null
      const chosen = keywords[0]
      return { id: sentenceIndex, sentence, blankIndex: chosen.index, answer: chosen.word }
    })
    .filter((q): q is NonNullable<typeof q> => q !== null)
  return candidates.slice(0, count).map((q) => ({ ...q, userAnswer: '' }))
}

function renderQuestion(q: Question): string {
  const words = q.sentence.split(/\s+/)
  words[q.blankIndex] = '______'
  return words.join(' ')
}

function buildCsv(results: QuizResult[]): string {
  const header = 'question,user answer,correct answer\n'
  const rows = results
    .map((r) => {
      const escape = (s: string) => `"${s.replace(/"/g, '""')}"`
      return [escape(r.question), escape(r.userAnswer), escape(r.correctAnswer)].join(',')
    })
    .join('\n')
  return header + rows
}

export function ActiveRecallQuizTool() {
  const [notes, setNotes] = useState('')
  const [questions, setQuestions] = useState<Question[]>([])
  const [started, setStarted] = useState(false)
  const [settings, set] = useToolSettings('active-recall-quiz', DEFAULTS)

  const startQuiz = useCallback(() => {
    const trimmed = notes.trim()
    if (!trimmed) {
      toast.error('Paste your notes first.')
      return
    }
    const generated = generateQuestions(trimmed, settings.questionCount)
    if (generated.length === 0) {
      toast.error('No substantial keywords found in your notes.')
      return
    }
    if (settings.revealOrder === 'random') {
      for (let i = generated.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1))
        ;[generated[i], generated[j]] = [generated[j], generated[i]]
      }
    }
    setQuestions(generated)
    setStarted(true)
  }, [notes, settings.questionCount, settings.revealOrder])

  const score = useMemo(
    () => questions.filter((q) => q.userAnswer.trim().toLowerCase() === q.answer.toLowerCase()).length,
    [questions]
  )

  const updateAnswer = useCallback((id: number, value: string) => {
    setQuestions((prev) => prev.map((q) => (q.id === id ? { ...q, userAnswer: value } : q)))
  }, [])

  const exportCsv = useCallback(() => {
    const results: QuizResult[] = questions.map((q) => ({
      question: renderQuestion(q),
      userAnswer: q.userAnswer,
      correctAnswer: q.answer,
    }))
    const csv = buildCsv(results)
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
    downloadBlob(blob, 'active-recall-quiz.csv')
  }, [questions])

  const reset = useCallback(() => {
    setQuestions([])
    setStarted(false)
    setNotes('')
  }, [])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything runs in this tab. Your notes and answers never leave your device." />

      {!started ? (
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="notes">Your notes</Label>
            <Textarea
              id="notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Paste your study notes here…"
              className="min-h-40"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="question-count">Number of questions</Label>
              <Select
                value={String(settings.questionCount)}
                onValueChange={(v) => set({ questionCount: parseInt(v, 10) })}
              >
                <SelectTrigger id="question-count" className="min-h-11">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {[3, 5, 8, 10].map((n) => (
                    <SelectItem key={n} value={String(n)}>{n}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="reveal-order">Reveal order</Label>
              <Select
                value={settings.revealOrder}
                onValueChange={(v) => set({ revealOrder: v as 'random' | 'sequential' })}
              >
                <SelectTrigger id="reveal-order" className="min-h-11">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="random">Random</SelectItem>
                  <SelectItem value="sequential">Sequential</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="flex items-center justify-between gap-4">
            <Label htmlFor="self-grade">Self-grade mode</Label>
            <Switch
              id="self-grade"
              checked={settings.selfGrade}
              onCheckedChange={(checked) => set({ selfGrade: checked })}
            />
          </div>

          <Button onClick={startQuiz} className="min-h-11 w-full sm:w-auto">
            Start quiz
          </Button>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Badge variant="secondary">Score: {score} / {questions.length}</Badge>
              {settings.selfGrade && <Badge>Self-grade on</Badge>}
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" className="min-h-11" onClick={exportCsv}>
                Export CSV
              </Button>
              <Button variant="ghost" size="sm" className="min-h-11" onClick={reset}>
                Reset
              </Button>
            </div>
          </div>

          <div className="space-y-4">
            {questions.map((q, i) => (
              <Card key={q.id}>
                <CardContent className="space-y-3 pt-4">
                  <p className="text-sm font-medium">Question {i + 1}</p>
                  <p className="text-sm">{renderQuestion(q)}</p>
                  <div className="space-y-2">
                    <Label htmlFor={`answer-${q.id}`}>Your answer</Label>
                    <div className="flex gap-2">
                      <input
                        id={`answer-${q.id}`}
                        type="text"
                        value={q.userAnswer}
                        onChange={(e) => updateAnswer(q.id, e.target.value)}
                        placeholder="Type your answer…"
                        className="min-h-11 w-full rounded-md border border-border bg-background px-3 text-sm outline-none focus:border-primary"
                      />
                      {settings.selfGrade && (
                        <Button
                          variant="outline"
                          size="sm"
                          className="min-h-11 shrink-0"
                          onClick={() => toast.info(`Answer: ${q.answer}`)}
                        >
                          Reveal
                        </Button>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          <DownloadAllButton
            files={[{ name: 'active-recall-quiz.csv', blob: new Blob([buildCsv(questions.map((q) => ({ question: renderQuestion(q), userAnswer: q.userAnswer, correctAnswer: q.answer })))], { type: 'text/csv;charset=utf-8' }) }]}
            archiveName="active-recall-quiz.zip"
          />
        </div>
      )}
    </div>
  )
}
