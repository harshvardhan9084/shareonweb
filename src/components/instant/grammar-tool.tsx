'use client'

// Grammar & Paraphrasing Studio — fix grammar only, or paraphrase in four
// registers. The tool is honest about what AI editing means: the text goes
// to the gateway once per run and is never stored. A live before/after pair
// with per-mode word deltas keeps the result readable. The text, the chosen
// mode and the edited result autosave to localStorage across reloads.

import { useCallback, useState } from 'react'
import { Copy, Check, Download, Eraser } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { copyWithFeedback, downloadBlob, PasteButton, PrivacyStrip, useRunShortcut } from '@/components/instant/instant-kit'
import { AiErrorLine, AiMeter, AiModelLine, AiNotice, AiRunButton, AiSetupCard } from '@/components/instant/ai-panel'
import { callAiTask, AiCallError } from '@/lib/ai-usage'
import { useDraft } from '@/hooks/use-draft'

const MAX_CHARS = 24_000

type Mode = 'fix' | 'standard' | 'formal' | 'simple' | 'concise'

const MODES: Array<{ id: Mode; label: string; blurb: string }> = [
  { id: 'fix', label: 'Fix grammar', blurb: 'Corrects grammar, spelling and punctuation — nothing else moves.' },
  { id: 'standard', label: 'Standard', blurb: 'Clearer sentences, same register and length.' },
  { id: 'formal', label: 'Formal', blurb: 'Professional register — emails, applications, reports.' },
  { id: 'simple', label: 'Simple', blurb: 'Plain words a non-expert understands.' },
  { id: 'concise', label: 'Concise', blurb: 'Cuts filler and redundancy — roughly half the length.' },
]

const SAMPLE_TEXT =
  'The report were finished yesterday, but their is still three figures missing from the third section. Me and Priya will review it tomorrow, and we have discussed about adding the summary chart also.'

interface GrammarDraft {
  text: string
  mode: Mode
  out: string
  ranMode: Mode | null
}

const DEFAULT_DRAFT: GrammarDraft = { text: SAMPLE_TEXT, mode: 'fix', out: '', ranMode: null }

function countWords(s: string): number {
  return s.trim() ? s.trim().split(/\s+/).length : 0
}

export function GrammarTool() {
  const [draft, setDraft, { reset: resetDraft }] = useDraft<GrammarDraft>('sow-grammar-v1', DEFAULT_DRAFT)
  const { text, mode, out, ranMode } = draft
  const [running, setRunning] = useState(false)
  const [error, setError] = useState<AiCallError | null>(null)
  const [copied, setCopied] = useState(false)
  // Provenance of the displayed result, from the last successful run.
  // Not persisted — after a reload the saved result simply carries no
  // "Via" caption rather than a stale one.
  const [meta, setMeta] = useState<{ model?: string; provider?: string } | null>(null)

  const run = useCallback(async () => {
    if (text.trim().length < 8) return
    setRunning(true)
    setError(null)
    setCopied(false)
    try {
      const result = await callAiTask('grammar', { text, mode })
      setDraft((d) => ({ ...d, out: result.text, ranMode: mode }))
      setMeta({ model: result.model, provider: result.provider })
    } catch (err) {
      setError(err instanceof AiCallError ? err : new AiCallError('Something went wrong.', 'error'))
    } finally {
      setRunning(false)
    }
  }, [text, mode, setDraft])

  const clearAll = useCallback(() => {
    resetDraft()
    setError(null)
    setCopied(false)
    setMeta(null)
  }, [resetDraft])

  const overCap = text.length > MAX_CHARS
  const ready = text.trim().length >= 8 && !overCap
  const active = MODES.find((m) => m.id === (ranMode ?? mode))!

  useRunShortcut(() => {
    if (ready) void run()
  })

  return (
    <div>
      <AiSetupCard />
      <div className="flex flex-wrap items-center gap-2">
        <AiMeter />
      </div>

      <div className="mt-4">
        <Label htmlFor="gr-mode" className="text-xs font-medium text-muted-foreground">Mode</Label>
        <div id="gr-mode" role="radiogroup" aria-label="Editing mode" className="mt-1.5 flex flex-wrap gap-1.5">
          {MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              role="radio"
              aria-checked={mode === m.id}
              onClick={() => setDraft((d) => ({ ...d, mode: m.id }))}
              className={`rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors ${
                mode === m.id
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'bg-background text-foreground/80 hover:bg-accent'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
        <p className="mt-2 text-xs text-muted-foreground">{MODES.find((m) => m.id === mode)!.blurb}</p>
      </div>

      <div className="mt-4 grid gap-3 lg:grid-cols-2">
        <div>
          <div className="flex items-center gap-1">
            <Label htmlFor="gr-in" className="text-xs font-medium text-muted-foreground">Your text</Label>
            <PasteButton target="your text" onPaste={(t) => setDraft((d) => ({ ...d, text: t }))} />
          </div>
          <Textarea
            id="gr-in"
            value={text}
            onChange={(e) => {
              const v = e.target.value
              setDraft((d) => ({ ...d, text: v }))
            }}
            placeholder="Paste the draft — an email, an application, a paragraph of a report"
            aria-label="Text to edit"
            className="mt-1.5 min-h-44 text-sm"
          />
          <p className={`mt-1 text-xs ${overCap ? 'text-destructive' : 'text-muted-foreground'}`}>
            {text.length.toLocaleString()} / {MAX_CHARS.toLocaleString()} characters · {countWords(text)} words
            {overCap ? ' — trim it down a little' : ''}
          </p>
        </div>
        <div
          role="status"
          aria-live="polite"
          aria-busy={running}
        >
          <Label htmlFor="gr-out" className="text-xs font-medium text-muted-foreground">
            Result{ranMode ? ` · ${active.label.toLowerCase()}` : ''}
          </Label>
          <Textarea
            id="gr-out"
            value={out}
            readOnly
            placeholder={running ? 'Editing…' : 'The edited text lands here'}
            aria-label="Edited result"
            className="mt-1.5 min-h-44 max-h-96 overflow-y-auto bg-muted/30 text-base md:text-sm"
          />
          {out && (
            <p className="mt-1 text-xs text-muted-foreground">
              {countWords(out)} words
              {ranMode === 'concise' && countWords(text) > 0
                ? ` · ${Math.max(0, 100 - Math.round((countWords(out) / countWords(text)) * 100))}% shorter`
                : ''}
            </p>
          )}
          {out && <AiModelLine model={meta?.model} provider={meta?.provider} />}
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <AiRunButton onClick={() => void run()} running={running} label={mode === 'fix' ? 'Fix the text' : 'Paraphrase'} disabled={!ready} />
        <span className="text-xs text-muted-foreground">⌘/Ctrl+Enter to run</span>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={clearAll}
          aria-label="Clear all — reset the text, mode and the saved result"
        >
          <Eraser className="size-3.5" aria-hidden="true" /> Clear all
        </Button>
        {out && (
          <Button
            variant="outline"
            className="h-11 gap-2"
            onClick={async () => {
              if (await copyWithFeedback(out)) {
                setCopied(true)
                window.setTimeout(() => setCopied(false), 1500)
              }
            }}
          >
            {copied ? <Check className="size-4 text-primary" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
            {copied ? 'Copied' : 'Copy'}
          </Button>
        )}
        {out && (
          <Button
            variant="ghost"
            className="h-11 gap-2"
            onClick={() => downloadBlob(new Blob([out], { type: 'text/plain' }), 'edited-text.txt')}
          >
            <Download className="size-4" aria-hidden="true" /> Download .txt
          </Button>
        )}
      </div>
      <AiErrorLine error={error} />

      <AiNotice />
      <PrivacyStrip detail="Your input and the last result autosave to this browser's localStorage (key sow-grammar-v1) so a reload does not lose them — Clear all wipes both. Your text travels to the AI provider once per run to be edited — the answers make one stop at ShareOnWeb's server on the way, and nothing is stored there. Fix-mode edits are deliberately conservative: meaning, voice and formatting stay yours." />
    </div>
  )
}
