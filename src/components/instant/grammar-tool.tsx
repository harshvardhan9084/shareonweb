'use client'

// Grammar & Paraphrasing Studio — fix grammar only, or paraphrase in four
// registers. The tool is honest about what AI editing means: the text goes
// to the gateway once per run and is never stored. A live before/after pair
// with per-mode word deltas keeps the result readable.

import { useCallback, useState } from 'react'
import { Copy, Check, Download } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { AiErrorLine, AiMeter, AiNotice, AiRunButton, AiSetupCard } from '@/components/instant/ai-panel'
import { callAiTask, AiCallError } from '@/lib/ai-usage'

const MAX_CHARS = 24_000

type Mode = 'fix' | 'standard' | 'formal' | 'simple' | 'concise'

const MODES: Array<{ id: Mode; label: string; blurb: string }> = [
  { id: 'fix', label: 'Fix grammar', blurb: 'Corrects grammar, spelling and punctuation — nothing else moves.' },
  { id: 'standard', label: 'Standard', blurb: 'Clearer sentences, same register and length.' },
  { id: 'formal', label: 'Formal', blurb: 'Professional register — emails, applications, reports.' },
  { id: 'simple', label: 'Simple', blurb: 'Plain words a non-expert understands.' },
  { id: 'concise', label: 'Concise', blurb: 'Cuts filler and redundancy — roughly half the length.' },
]

function countWords(s: string): number {
  return s.trim() ? s.trim().split(/\s+/).length : 0
}

export function GrammarTool() {
  const [text, setText] = useState('')
  const [mode, setMode] = useState<Mode>('fix')
  const [running, setRunning] = useState(false)
  const [out, setOut] = useState('')
  const [ranMode, setRanMode] = useState<Mode | null>(null)
  const [error, setError] = useState<AiCallError | null>(null)
  const [copied, setCopied] = useState(false)

  const run = useCallback(async () => {
    if (text.trim().length < 8) return
    setRunning(true)
    setError(null)
    setCopied(false)
    try {
      const result = await callAiTask('grammar', { text, mode })
      setOut(result.text)
      setRanMode(mode)
    } catch (err) {
      setError(err instanceof AiCallError ? err : new AiCallError('Something went wrong.', 'error'))
    } finally {
      setRunning(false)
    }
  }, [text, mode])

  const overCap = text.length > MAX_CHARS
  const ready = text.trim().length >= 8 && !overCap
  const active = MODES.find((m) => m.id === (ranMode ?? mode))!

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
              onClick={() => setMode(m.id)}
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
          <Label htmlFor="gr-in" className="text-xs font-medium text-muted-foreground">Your text</Label>
          <Textarea
            id="gr-in"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Paste the draft — an email, an application, a paragraph of a report"
            aria-label="Text to edit"
            className="mt-1.5 min-h-44 text-sm"
          />
          <p className={`mt-1 text-xs ${overCap ? 'text-destructive' : 'text-muted-foreground'}`}>
            {text.length.toLocaleString()} / {MAX_CHARS.toLocaleString()} characters · {countWords(text)} words
            {overCap ? ' — trim it down a little' : ''}
          </p>
        </div>
        <div>
          <Label htmlFor="gr-out" className="text-xs font-medium text-muted-foreground">
            Result{ranMode ? ` · ${active.label.toLowerCase()}` : ''}
          </Label>
          <Textarea
            id="gr-out"
            value={out}
            readOnly
            placeholder={running ? 'Editing…' : 'The edited text lands here'}
            aria-label="Edited result"
            className="mt-1.5 min-h-44 bg-muted/30 text-sm"
          />
          {out && (
            <p className="mt-1 text-xs text-muted-foreground">
              {countWords(out)} words
              {ranMode === 'concise' && countWords(text) > 0
                ? ` · ${Math.max(0, 100 - Math.round((countWords(out) / countWords(text)) * 100))}% shorter`
                : ''}
            </p>
          )}
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <AiRunButton onClick={() => void run()} running={running} label={mode === 'fix' ? 'Fix the text' : 'Paraphrase'} disabled={!ready} />
        {out && (
          <Button
            variant="outline"
            className="h-11 gap-2"
            onClick={() => {
              void navigator.clipboard.writeText(out)
              setCopied(true)
              window.setTimeout(() => setCopied(false), 1500)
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
      <PrivacyStrip detail="Your text travels to the AI provider once per run to be edited, and is never stored. Fix-mode edits are deliberately conservative: meaning, voice and formatting stay yours." />
    </div>
  )
}
