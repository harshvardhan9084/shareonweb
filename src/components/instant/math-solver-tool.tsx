'use client'

// AI Math Solver — paste a problem, get the working shown. Two modes: Steps
// (full working, each step with a short reason) and Quick (the answer, at most
// two lines of working). The text travels to the AI gateway once and nothing
// is stored; the honest chain for photographed homework is OCR Studio first.

import { useState } from 'react'
import { Copy, Check } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { AiErrorLine, AiMeter, AiNotice, AiRunButton, AiSetupCard } from '@/components/instant/ai-panel'
import { callAiTask, AiCallError } from '@/lib/ai-usage'

const MAX_CHARS = 6_000

const SAMPLE_PROBLEM =
  'A shopkeeper buys 45 pens at ₹12 each and sells 30 of them at ₹18 each. The rest are damaged and unsellable. What is the profit or loss?'

export function MathSolverTool() {
  const [problem, setProblem] = useState('')
  const [level, setLevel] = useState('')
  const [mode, setMode] = useState<'steps' | 'quick'>('steps')
  const [running, setRunning] = useState(false)
  const [answer, setAnswer] = useState<string | null>(null)
  const [error, setError] = useState<AiCallError | null>(null)
  const [copied, setCopied] = useState(false)

  const run = async () => {
    if (problem.trim().length < 5) return
    setRunning(true)
    setError(null)
    setAnswer(null)
    try {
      const result = await callAiTask('math', { text: problem, mode, level })
      setAnswer(result.text)
    } catch (err) {
      setError(err instanceof AiCallError ? err : new AiCallError('Something went wrong.', 'error'))
    } finally {
      setRunning(false)
    }
  }

  const overCap = problem.length > MAX_CHARS
  const ready = problem.trim().length >= 5 && !overCap

  const copy = async () => {
    if (!answer) return
    await navigator.clipboard.writeText(answer)
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1500)
  }

  return (
    <div>
      <AiSetupCard />
      <div className="flex flex-wrap items-center gap-2">
        <AiMeter />
      </div>

      <div className="mt-4">
        <Label htmlFor="ms-in" className="text-xs font-medium text-muted-foreground">
          The problem — symbols or plain words both work
        </Label>
        <Textarea
          id="ms-in"
          value={problem}
          onChange={(e) => setProblem(e.target.value)}
          placeholder={'e.g. Solve for x: 3x + 7 = 22\ne.g. If a shirt costs ₹800 after a 20% discount, what was the original price?'}
          aria-label="Math problem"
          className="mt-1.5 min-h-32 text-sm"
        />
        <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            className="text-xs text-muted-foreground underline underline-offset-2 hover:text-foreground"
            onClick={() => setProblem(SAMPLE_PROBLEM)}
          >
            Try a sample word problem
          </button>
          <p className={`text-xs ${overCap ? 'text-destructive' : 'text-muted-foreground'}`}>
            {problem.length.toLocaleString()} / {MAX_CHARS.toLocaleString()} characters
            {overCap ? ' — trim it down a little' : ''}
          </p>
        </div>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-[auto_1fr] sm:items-end">
        <div>
          <Label htmlFor="ms-mode" className="text-xs font-medium text-muted-foreground">Answer style</Label>
          <select
            id="ms-mode"
            value={mode}
            onChange={(e) => setMode(e.target.value as 'steps' | 'quick')}
            className="mt-1.5 h-10 rounded-md border bg-background px-3 text-sm sm:w-36"
          >
            <option value="steps">Steps — full working</option>
            <option value="quick">Quick — just the answer</option>
          </select>
        </div>
        <div>
          <Label htmlFor="ms-level" className="text-xs font-medium text-muted-foreground">
            Level (optional — helps the wording)
          </Label>
          <Input
            id="ms-level"
            value={level}
            onChange={(e) => setLevel(e.target.value)}
            placeholder="e.g. class 8, high school, first-year engineering"
            className="mt-1.5"
            maxLength={120}
            aria-label="Student level (optional)"
          />
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <AiRunButton onClick={() => void run()} running={running} label="Solve" disabled={!ready} />
        {answer && (
          <Button variant="outline" className="h-11 gap-2" onClick={() => void copy()}>
            {copied ? <Check className="size-4 text-primary" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
            {copied ? 'Copied' : 'Copy solution'}
          </Button>
        )}
      </div>
      <AiErrorLine error={error} />

      {answer && (
        <div className="mt-4 rounded-xl border bg-card p-4">
          <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed">{answer}</pre>
        </div>
      )}

      <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
        Photographed or scanned homework? Run it through{' '}
        <a href="/ocr-studio" className="underline underline-offset-2">OCR Studio</a> first — it turns the image
        into text right here in the browser, then paste that text above.
      </p>

      <AiNotice />
      <PrivacyStrip detail="Only the problem text travels to the AI provider once, and nothing is stored. The solution lives in this tab — copy it out to keep it." />
    </div>
  )
}
