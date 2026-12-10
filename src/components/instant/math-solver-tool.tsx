'use client'

// AI Math Solver — paste a problem, get the working shown. Two modes: Steps
// (full working, each step with a short reason) and Quick (the answer, at most
// two lines of working). The text travels to the AI gateway once and nothing
// is stored; the honest chain for photographed homework is OCR Studio first.
// The problem, the level/mode choice and the last solution autosave to
// localStorage, so the working survives a reload.

import { useCallback, useState } from 'react'
import { Copy, Check, Eraser } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import { PrivacyStrip, PasteButton, useRunShortcut } from '@/components/instant/instant-kit'
import { AiErrorLine, AiMeter, AiModelLine, AiNotice, AiRunButton, AiSetupCard } from '@/components/instant/ai-panel'
import { callAiTask, AiCallError } from '@/lib/ai-usage'
import { useDraft } from '@/hooks/use-draft'

const MAX_CHARS = 6_000

const SAMPLE_PROBLEM =
  'A shopkeeper buys 45 pens at ₹12 each and sells 30 of them at ₹18 each. The rest are damaged and unsellable. What is the profit or loss?'

interface MathDraft {
  problem: string
  level: string
  mode: 'steps' | 'quick'
  answer: string | null
}

const DEFAULT_DRAFT: MathDraft = { problem: SAMPLE_PROBLEM, level: '', mode: 'steps', answer: null }

export function MathSolverTool() {
  const [draft, setDraft, { reset: resetDraft }] = useDraft<MathDraft>('sow-math-solver-v1', DEFAULT_DRAFT)
  const { problem, level, mode, answer } = draft
  const [running, setRunning] = useState(false)
  const [error, setError] = useState<AiCallError | null>(null)
  const [copied, setCopied] = useState(false)
  // Provenance of the displayed solution, from the last successful run.
  // Not persisted — after a reload the saved answer simply carries no
  // "Via" caption rather than a stale one.
  const [meta, setMeta] = useState<{ model?: string; provider?: string } | null>(null)

  const run = useCallback(async () => {
    if (problem.trim().length < 5) return
    setRunning(true)
    setError(null)
    setDraft((d) => ({ ...d, answer: null }))
    try {
      const result = await callAiTask('math', { text: problem, mode, level })
      setDraft((d) => ({ ...d, answer: result.text }))
      setMeta({ model: result.model, provider: result.provider })
    } catch (err) {
      setError(err instanceof AiCallError ? err : new AiCallError('Something went wrong.', 'error'))
    } finally {
      setRunning(false)
    }
  }, [problem, mode, level, setDraft])

  const clearAll = useCallback(() => {
    resetDraft()
    setError(null)
    setCopied(false)
    setMeta(null)
  }, [resetDraft])

  const overCap = problem.length > MAX_CHARS
  const ready = problem.trim().length >= 5 && !overCap

  useRunShortcut(() => {
    if (ready) void run()
  })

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
        <div className="flex items-center gap-1">
          <Label htmlFor="ms-in" className="text-xs font-medium text-muted-foreground">
            The problem — symbols or plain words both work
          </Label>
          <PasteButton target="the math problem" onPaste={(t) => setDraft((d) => ({ ...d, problem: t }))} />
        </div>
        <Textarea
          id="ms-in"
          value={problem}
          onChange={(e) => {
            const v = e.target.value
            setDraft((d) => ({ ...d, problem: v }))
          }}
          placeholder={'e.g. Solve for x: 3x + 7 = 22\ne.g. If a shirt costs ₹800 after a 20% discount, what was the original price?'}
          aria-label="Math problem"
          className="mt-1.5 min-h-32 max-h-64 overflow-y-auto text-sm"
        />
        <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            className="text-xs text-muted-foreground underline underline-offset-2 hover:text-foreground"
            onClick={() => setDraft((d) => ({ ...d, problem: SAMPLE_PROBLEM }))}
            aria-label="Load the sample word problem"
          >
            Load sample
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
            onChange={(e) => {
              const v = e.target.value as 'steps' | 'quick'
              setDraft((d) => ({ ...d, mode: v }))
            }}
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
            onChange={(e) => {
              const v = e.target.value
              setDraft((d) => ({ ...d, level: v }))
            }}
            placeholder="e.g. class 8, high school, first-year engineering"
            className="mt-1.5"
            maxLength={120}
            aria-label="Student level (optional)"
          />
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <AiRunButton onClick={() => void run()} running={running} label="Solve" disabled={!ready} />
        <span className="text-xs text-muted-foreground">⌘/Ctrl+Enter to run</span>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={clearAll}
          aria-label="Clear all — reset the problem, level and the saved solution"
        >
          <Eraser className="size-3.5" aria-hidden="true" /> Clear all
        </Button>
        {answer && (
          <Button variant="outline" className="h-11 gap-2" onClick={() => void copy()}>
            {copied ? <Check className="size-4 text-primary" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
            {copied ? 'Copied' : 'Copy solution'}
          </Button>
        )}
      </div>
      <AiErrorLine error={error} />

      {answer && (
        <div
          className="mt-4 rounded-xl border bg-card p-4"
          role="status"
          aria-live="polite"
          aria-busy={running}
        >
          <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed">{answer}</pre>
          <AiModelLine model={meta?.model} provider={meta?.provider} />
        </div>
      )}

      <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
        Photographed or scanned homework? Run it through{' '}
        <a href="/ocr-studio" className="underline underline-offset-2">OCR Studio</a> first — it turns the image
        into text right here in the browser, then paste that text above.
      </p>

      <AiNotice />
      <PrivacyStrip detail="Your input and the last result autosave to this browser's localStorage (key sow-math-solver-v1) so a reload does not lose them — Clear all wipes both. Only the problem text travels to the AI provider, once per run — the answers make one stop at ShareOnWeb's server on the way, and nothing is stored there." />
    </div>
  )
}
