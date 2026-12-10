'use client'

// AI Quiz Generator — notes in, a multiple-choice quiz out. The model returns
// strict JSON (the system prompt demands it); the client parses defensively
// and, if the parse fails, shows the raw text instead of pretending. The quiz
// is taken right here: pick options, submit, see the score with explanations.
// CSV export carries the quiz into any LMS or quiz app. The material, the
// options and the whole quiz state — picks and score included — autosave to
// localStorage, so a reload hands the quiz back instead of losing it.

import { useCallback, useState } from 'react'
import { Download, Eraser, Loader2, Printer } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { DropZone, downloadBlob, PasteButton, PrivacyStrip } from '@/components/instant/instant-kit'
import { AiErrorLine, AiMeter, AiModelLine, AiNotice, AiRunButton, AiSetupCard } from '@/components/instant/ai-panel'
import { callAiTask, AiCallError } from '@/lib/ai-usage'
import { fileToPdfData, getPdfjs } from '@/lib/pdf-loader'
import { useDraft } from '@/hooks/use-draft'
import { cn } from '@/lib/utils'

const MAX_CHARS = 24_000

interface Question {
  q: string
  options: string[]
  answer: number // 0-based index into options
  explain: string
}

const SAMPLE_MATERIAL =
  'Photosynthesis is the process plants use to make their own food. Chlorophyll inside the leaf captures sunlight, and the plant uses that energy to turn water from the roots and carbon dioxide from the air into glucose, releasing oxygen as a by-product. It happens mostly in the mesophyll cells, inside organelles called chloroplasts. Because light drives the reaction, photosynthesis slows at night, while cellular respiration continues around the clock.'

interface QuizDraft {
  text: string
  count: number
  level: 'easy' | 'medium' | 'hard'
  questions: Question[]
  raw: string | null
  picks: Array<number | null>
  submitted: boolean
}

const DEFAULT_DRAFT: QuizDraft = {
  text: SAMPLE_MATERIAL,
  count: 10,
  level: 'medium',
  questions: [],
  raw: null,
  picks: [],
  submitted: false,
}

async function notesToText(file: File): Promise<string> {
  const name = file.name.toLowerCase()
  if (name.endsWith('.pdf')) {
    const pdfjs = await getPdfjs()
    const doc = await pdfjs.getDocument({ data: await fileToPdfData(file), isEvalSupported: false }).promise
    let out = ''
    const pages = Math.min(doc.numPages, 25)
    for (let n = 1; n <= pages; n++) {
      const page = await doc.getPage(n)
      const content = await page.getTextContent()
      out += content.items.map((item) => ('str' in item ? item.str : '')).join(' ')
      out += '\n\n'
      page.cleanup()
    }
    void doc.destroy()
    return out
  }
  if (name.endsWith('.docx')) {
    const mammoth = (await import('mammoth/mammoth.browser.min.js')).default
    const result = await mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() })
    return result.value
  }
  return file.text()
}

/** Defensive parse: strips markdown fences, finds the JSON array, keeps only
 *  questions with a stem, exactly 4 options and a valid answer index. */
function parseQuiz(raw: string): Question[] | null {
  let s = raw.trim().replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '')
  const start = s.indexOf('[')
  const end = s.lastIndexOf(']')
  if (start === -1 || end === -1 || end <= start) return null
  s = s.slice(start, end + 1)
  try {
    const arr = JSON.parse(s) as unknown
    if (!Array.isArray(arr)) return null
    const questions = arr
      .map((c) => (typeof c === 'object' && c !== null ? (c as Record<string, unknown>) : null))
      .filter((c): c is Record<string, unknown> => Boolean(c))
      .map((c) => ({
        q: String(c.q ?? '').trim(),
        options: Array.isArray(c.options) ? (c.options as unknown[]).map((o) => String(o ?? '').trim()) : [],
        answer: Number(c.answer),
        explain: String(c.explain ?? '').trim(),
      }))
      .filter((c) => c.q && c.options.length === 4 && c.options.every((o) => o) && Number.isInteger(c.answer) && c.answer >= 0 && c.answer < 4)
      .map((c) => ({ ...c, explain: c.explain || 'The correct option is highlighted.' }))
    return questions.length > 0 ? questions : null
  } catch {
    return null
  }
}

function toCsv(qs: Question[]): string {
  const esc = (v: string) => `"${v.replace(/"/g, '""')}"`
  const head = 'Question,Option A,Option B,Option C,Option D,Correct,Explanation'
  return (
    head +
    '\n' +
    qs
      .map((q) => [q.q, ...q.options, q.options[q.answer] ?? '', q.explain].map(esc).join(','))
      .join('\n')
  )
}

const LETTERS = ['A', 'B', 'C', 'D'] as const

export function QuizGeneratorTool() {
  const [draft, setDraft, { reset: resetDraft }] = useDraft<QuizDraft>('sow-quiz-generator-v1', DEFAULT_DRAFT)
  const { text, count, level, questions, raw, picks, submitted } = draft
  const [running, setRunning] = useState(false)
  const [error, setError] = useState<AiCallError | null>(null)
  const [readError, setReadError] = useState<string | null>(null)
  const [reading, setReading] = useState(false)
  // Provenance of the displayed quiz (or raw fallback), from the last
  // successful run. Not persisted — after a reload the quiz simply carries
  // no "Via" caption rather than a stale one.
  const [meta, setMeta] = useState<{ model?: string; provider?: string } | null>(null)

  const onFiles = useCallback(async (files: File[]) => {
    const file = files[0]
    if (!file) return
    setReading(true)
    setReadError(null)
    setDraft((d) => ({ ...d, questions: [], raw: null, picks: [], submitted: false }))
    setMeta(null)
    try {
      const extracted = await notesToText(file)
      if (extracted.trim().length < 80) {
        setReadError('That file carries too little text to quiz from — if it is a scan, run it through OCR Studio first.')
      } else {
        setDraft((d) => ({ ...d, text: extracted.slice(0, MAX_CHARS) }))
      }
    } catch {
      setReadError('That file could not be read on this device.')
    } finally {
      setReading(false)
    }
  }, [setDraft])

  const run = useCallback(async () => {
    if (text.trim().length < 80) return
    setRunning(true)
    setError(null)
    setDraft((d) => ({ ...d, questions: [], raw: null, picks: [], submitted: false }))
    try {
      const result = await callAiTask('quiz', { text, count, level })
      setMeta({ model: result.model, provider: result.provider })
      const parsed = parseQuiz(result.text)
      if (parsed) {
        setDraft((d) => ({ ...d, questions: parsed, picks: parsed.map(() => null), raw: null, submitted: false }))
      } else {
        setDraft((d) => ({ ...d, raw: result.text, questions: [], picks: [], submitted: false }))
      }
    } catch (err) {
      setError(err instanceof AiCallError ? err : new AiCallError('Something went wrong.', 'error'))
    } finally {
      setRunning(false)
    }
  }, [text, count, level, setDraft])

  const submit = useCallback(() => setDraft((d) => ({ ...d, submitted: true })), [setDraft])

  const clearAll = useCallback(() => {
    resetDraft()
    setError(null)
    setReadError(null)
    setMeta(null)
  }, [resetDraft])

  const overCap = text.length > MAX_CHARS
  const ready = text.trim().length >= 80 && !overCap
  const answered = picks.filter((p) => p !== null).length
  const score = submitted ? picks.filter((p, i) => p !== null && questions[i] && p === questions[i].answer).length : 0

  return (
    <div>
      {/* Print plumbing — the same house loop the invoice and P&L use: one
          sheet visible in print, everything else hidden. Rendered only while
          a quiz exists, so a stray Ctrl+P without a quiz still prints the
          page normally. */}
      {questions.length > 0 && (
        <style
          dangerouslySetInnerHTML={{
            __html: `
@media screen { #quiz-key-sheet { display: none !important; } }
@media print {
  body * { visibility: hidden !important; }
  #quiz-key-sheet, #quiz-key-sheet * { visibility: visible !important; }
  #quiz-key-sheet { display: block !important; position: absolute !important; left: 0 !important; top: 0 !important; width: 100% !important; max-width: none !important; border: none !important; box-shadow: none !important; }
  @page { margin: 14mm; }
}
`,
          }}
        />
      )}

      {/* print-only answer key — question number, question, the correct
          option marked, one-line explanation */}
      {questions.length > 0 && (
        <div id="quiz-key-sheet" className="bg-white p-6 text-[#111827]" style={{ colorScheme: 'light' }}>
          <p className="text-[11px] font-semibold uppercase tracking-wide text-[#6b7280]">Quiz answer key</p>
          <p className="mt-0.5 text-lg font-bold">{questions.length} questions · correct options marked</p>
          <p className="mt-1 text-xs text-[#6b7280]">
            Generated in ShareOnWeb from your own notes — this key is for the person marking the quiz, not the one
            taking it. Saving as PDF is handled by your browser's print dialog.
          </p>
          <ol className="mt-4 space-y-3 text-[13px] leading-relaxed">
            {questions.map((q, qi) => (
              <li key={qi} className="break-inside-avoid border-b border-[#e5e7eb] pb-3 last:border-0">
                <p className="font-semibold">
                  {qi + 1}. {q.q}
                </p>
                <p className="mt-0.5">
                  Correct: <span className="font-bold">{LETTERS[q.answer]}) {q.options[q.answer]}</span>
                </p>
                {q.explain && <p className="mt-0.5 text-[#374151]">Why: {q.explain}</p>}
              </li>
            ))}
          </ol>
        </div>
      )}

      <AiSetupCard />
      <div className="flex flex-wrap items-center gap-2">
        <AiMeter />
      </div>
      <div className="mt-4">
        <DropZone
          onFiles={(f) => void onFiles(f)}
          accept=".txt,.md,.docx,.pdf"
          multiple={false}
          title="Drop your notes (TXT, MD, DOCX, PDF)"
          hint="or paste the study material below — the file is read on this device first"
        />
      </div>
      {reading && (
        <p className="mt-3 flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" aria-hidden="true" /> Reading the file on this device…
        </p>
      )}
      {readError && <p className="mt-3 text-sm text-destructive">{readError}</p>}

      <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_auto_auto] sm:items-end">
        <div>
          <div className="flex items-center gap-1">
            <Label htmlFor="qz-in" className="text-xs font-medium text-muted-foreground">Study material</Label>
            <PasteButton target="the study material" onPaste={(t) => setDraft((d) => ({ ...d, text: t }))} />
          </div>
          <Textarea
            id="qz-in"
            value={text}
            onChange={(e) => {
              const v = e.target.value
              setDraft((d) => ({ ...d, text: v }))
            }}
            placeholder="Paste a chapter, lecture notes, definitions — the material the quiz should come from"
            aria-label="Study material"
            className="mt-1.5 min-h-40 max-h-64 overflow-y-auto text-sm"
          />
          <p className={`mt-1 text-xs ${overCap ? 'text-destructive' : 'text-muted-foreground'}`}>
            {text.length.toLocaleString()} / {MAX_CHARS.toLocaleString()} characters
            {overCap ? ' — trim it down a little' : ''}
          </p>
        </div>
        <div>
          <Label htmlFor="qz-count" className="text-xs font-medium text-muted-foreground">Questions</Label>
          <select
            id="qz-count"
            value={count}
            onChange={(e) => {
              const v = Number(e.target.value)
              setDraft((d) => ({ ...d, count: v }))
            }}
            className="mt-1.5 h-10 w-full rounded-md border bg-background px-3 text-sm sm:w-24"
          >
            {[5, 8, 10, 15, 20].map((n) => (
              <option key={n} value={n}>{n}</option>
            ))}
          </select>
        </div>
        <div>
          <Label htmlFor="qz-level" className="text-xs font-medium text-muted-foreground">Difficulty</Label>
          <select
            id="qz-level"
            value={level}
            onChange={(e) => {
              const v = e.target.value as 'easy' | 'medium' | 'hard'
              setDraft((d) => ({ ...d, level: v }))
            }}
            className="mt-1.5 h-10 w-full rounded-md border bg-background px-3 text-sm sm:w-28"
          >
            <option value="easy">Easy</option>
            <option value="medium">Medium</option>
            <option value="hard">Hard</option>
          </select>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <AiRunButton onClick={() => void run()} running={running} label="Generate quiz" disabled={!ready} />
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={clearAll}
          aria-label="Clear all — reset the material and remove the saved quiz, picks and score"
        >
          <Eraser className="size-3.5" aria-hidden="true" /> Clear all
        </Button>
        {questions.length > 0 && !submitted && (
          <Button className="h-11" onClick={submit} disabled={answered === 0}>
            Submit answers {answered > 0 && `(${answered}/${questions.length})`}
          </Button>
        )}
        {submitted && (
          <Button
            variant="outline"
            className="h-11 gap-2"
            onClick={() => downloadBlob(new Blob(['\uFEFF' + toCsv(questions)], { type: 'text/csv' }), 'quiz.csv')}
          >
            <Download className="size-4" aria-hidden="true" /> CSV (for any quiz app)
          </Button>
        )}
        {questions.length > 0 && (
          <Button
            variant="outline"
            className="h-11 gap-2"
            onClick={() => window.print()}
            data-testid="quiz-print-key"
            aria-label="Open the browser print dialog with a clean answer key — saving as PDF is handled there"
          >
            <Printer className="size-4" aria-hidden="true" /> Print answer key
          </Button>
        )}
      </div>
      <AiErrorLine error={error} />

      {raw && (
        <div className="mt-4 rounded-lg border border-dashed bg-card p-4">
          <p className="text-sm font-medium">The model did not return a clean quiz this time.</p>
          <p className="mt-1 text-xs text-muted-foreground">
            This is the raw output — press the button again for another take. Nothing was lost.
          </p>
          <pre tabIndex={0} aria-label="Raw model output, scrollable" className="mt-2 max-h-48 overflow-y-auto whitespace-pre-wrap rounded-md bg-muted/40 p-3 text-xs">
            {raw}
          </pre>
          <AiModelLine model={meta?.model} provider={meta?.provider} />
        </div>
      )}

      {submitted && (
        <div
          className={cn(
            'mt-4 rounded-xl border p-4 text-sm font-medium',
            score / Math.max(questions.length, 1) >= 0.6
              ? 'border-primary/40 bg-accent/50'
              : 'border-amber-500/40 bg-amber-500/10',
          )}
          role="status"
        >
          Score: {score} / {questions.length}
          {score === questions.length
            ? ' — clean sweep.'
            : score / Math.max(questions.length, 1) >= 0.6
              ? ' — solid. Read the explanations for the misses.'
              : ' — read the explanations below, then re-study the weak parts.'}
        </div>
      )}

      {questions.length > 0 && (
        <ol className="mt-4 space-y-4">
          {questions.map((q, qi) => {
            const pick = picks[qi]
            return (
              <li key={`${qi}-${q.q.slice(0, 12)}`} className="rounded-xl border bg-card p-4">
                <p className="text-sm font-medium">
                  {qi + 1}. {q.q}
                </p>
                <div className="mt-2 grid gap-2">
                  {q.options.map((opt, oi) => {
                    const isPick = pick === oi
                    const isRight = submitted && oi === q.answer
                    const isWrongPick = submitted && isPick && oi !== q.answer
                    return (
                      <button
                        key={oi}
                        type="button"
                        disabled={submitted}
                        onClick={() =>
                          setDraft((d) => {
                            const next = [...d.picks]
                            next[qi] = oi
                            return { ...d, picks: next }
                          })
                        }
                        aria-pressed={isPick}
                        className={cn(
                          'flex items-start gap-2 rounded-lg border p-2.5 text-left text-sm transition-colors',
                          isRight && 'border-primary/50 bg-accent/60',
                          isWrongPick && 'border-destructive/50 bg-destructive/10',
                          !submitted && isPick && 'border-primary/50 bg-accent/40',
                          !submitted && !isPick && 'hover:bg-accent/30',
                          submitted && !isRight && !isWrongPick && 'opacity-70',
                        )}
                      >
                        <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border text-[11px] font-semibold">
                          {LETTERS[oi]}
                        </span>
                        <span>{opt}</span>
                      </button>
                    )
                  })}
                </div>
                {submitted && (
                  <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                    {pick === null && 'Not answered — ' }
                    {q.explain}
                  </p>
                )}
              </li>
            )
          })}
        </ol>
      )}
      {questions.length > 0 && <AiModelLine model={meta?.model} provider={meta?.provider} />}

      <AiNotice />
      <PrivacyStrip detail="Your input and the last result autosave to this browser's localStorage (key sow-quiz-generator-v1) so a reload does not lose them — Clear all wipes both, quiz picks and score included. Your notes travel to the AI provider once to become questions — the answers make one stop at ShareOnWeb's server on the way, and nothing is stored there. Export the CSV to carry the quiz into any quiz app." />
    </div>
  )
}
