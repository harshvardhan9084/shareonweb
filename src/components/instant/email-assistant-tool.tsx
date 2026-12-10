'use client'

// AI Email Assistant — write, improve, or reply. Three modes, six tones,
// one honest notice: the text goes to the AI provider, nothing is stored.
// The fields and the last generated draft autosave to localStorage, so a
// reload hands the draft back instead of losing it.

import { useCallback, useState } from 'react'
import { Check, Copy, Eraser, RefreshCcw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import { copyWithFeedback, PasteButton, PrivacyStrip, useRunShortcut } from '@/components/instant/instant-kit'
import { AiErrorLine, AiMeter, AiModelLine, AiNotice, AiRunButton, AiSetupCard } from '@/components/instant/ai-panel'
import { callAiTask, AiCallError } from '@/lib/ai-usage'
import { useDraft } from '@/hooks/use-draft'

const MAX_CHARS = 24_000

const TONES = [
  'Professional',
  'Friendly',
  'Direct',
  'Apologetic',
  'Persuasive',
  'Casual',
] as const

type Mode = 'write' | 'improve' | 'reply'

const SAMPLE_BRIEF =
  'Write to our landlord about the bedroom heater that has failed twice since November and was reported three weeks ago. Ask for a repair visit before the cold spell forecast for next weekend, keep the tone polite, and mention that a space heater is not a long-term answer.'

interface EmailDraft {
  mode: Mode
  tone: string
  brief: string
  incoming: string
  notes: string
  generated: string
}

const DEFAULT_DRAFT: EmailDraft = {
  mode: 'write',
  tone: 'Professional',
  brief: SAMPLE_BRIEF,
  incoming: '',
  notes: '',
  generated: '',
}

export function EmailAssistantTool() {
  const [draft, setDraft, { reset: resetDraft }] = useDraft<EmailDraft>('sow-email-assistant-v1', DEFAULT_DRAFT)
  const { mode, tone, brief, incoming, notes, generated } = draft
  const [running, setRunning] = useState(false)
  const [error, setError] = useState<AiCallError | null>(null)
  const [copied, setCopied] = useState(false)
  // Provenance of the displayed draft, from the last successful run.
  // Not persisted — after a reload the saved draft simply carries no
  // "Via" caption rather than a stale one.
  const [meta, setMeta] = useState<{ model?: string; provider?: string } | null>(null)

  const run = useCallback(async () => {
    setRunning(true)
    setError(null)
    setCopied(false)
    try {
      const payload =
        mode === 'reply'
          ? { mode, tone, incoming, notes }
          : { mode, tone, brief }
      const result = await callAiTask('email', payload)
      setDraft((d) => ({ ...d, generated: result.text }))
      setMeta({ model: result.model, provider: result.provider })
    } catch (err) {
      setError(err instanceof AiCallError ? err : new AiCallError('Something went wrong.', 'error'))
    } finally {
      setRunning(false)
    }
  }, [mode, tone, brief, incoming, notes, setDraft])

  const clearAll = useCallback(() => {
    resetDraft()
    setError(null)
    setCopied(false)
    setMeta(null)
  }, [resetDraft])

  const ready =
    mode === 'reply' ? incoming.trim().length >= 20 : brief.trim().length >= 10
  const overCap = (mode === 'reply' ? incoming : brief).length > MAX_CHARS

  useRunShortcut(() => {
    if (ready && !overCap) void run()
  })

  return (
    <div>
      <AiSetupCard />
      <div className="flex flex-wrap items-center gap-2">
        <AiMeter />
      </div>

      <div className="mt-4">
        <Tabs value={mode} onValueChange={(v) => setDraft((d) => ({ ...d, mode: v as Mode }))}>
          <TabsList className="w-full sm:w-auto">
            <TabsTrigger value="write" className="flex-1 sm:flex-none">Write</TabsTrigger>
            <TabsTrigger value="improve" className="flex-1 sm:flex-none">Improve a draft</TabsTrigger>
            <TabsTrigger value="reply" className="flex-1 sm:flex-none">Reply</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      <div className="mt-4 space-y-4">
        {mode === 'write' && (
          <div>
            <div className="flex items-center gap-1">
              <label htmlFor="email-brief" className="text-sm font-medium">
                What should the email say and achieve?
              </label>
              <PasteButton target="the email brief" onPaste={(t) => setDraft((d) => ({ ...d, brief: t }))} />
            </div>
            <Textarea
              id="email-brief"
              value={brief}
              onChange={(e) => {
                const v = e.target.value
                setDraft((d) => ({ ...d, brief: v }))
              }}
              placeholder="e.g. Follow up with a client who went quiet two weeks ago after receiving our quotation; remind gently, ask if anything is blocking the decision, offer a quick call."
              className="mt-1.5 min-h-32 max-h-64 overflow-y-auto"
            />
          </div>
        )}
        {mode === 'improve' && (
          <div>
            <label htmlFor="email-draft" className="text-sm font-medium">
              Paste your draft — it will be cleaned up, not rewritten into something else
            </label>
            <Textarea
              id="email-draft"
              value={brief}
              onChange={(e) => {
                const v = e.target.value
                setDraft((d) => ({ ...d, brief: v }))
              }}
              placeholder="Your draft as-is. Facts and intent are kept; grammar, clarity and flow get fixed."
              className="mt-1.5 min-h-32 max-h-64 overflow-y-auto"
            />
          </div>
        )}
        {mode === 'reply' && (
          <>
            <div>
              <label htmlFor="email-incoming" className="text-sm font-medium">
                The email you are replying to
              </label>
              <Textarea
                id="email-incoming"
                value={incoming}
                onChange={(e) => {
                  const v = e.target.value
                  setDraft((d) => ({ ...d, incoming: v }))
                }}
                placeholder="Paste the sender's email here."
                className="mt-1.5 min-h-32 max-h-64 overflow-y-auto"
              />
            </div>
            <div>
              <label htmlFor="email-notes" className="text-sm font-medium">
                Points your reply should cover <span className="font-normal text-muted-foreground">(optional)</span>
              </label>
              <Textarea
                id="email-notes"
                value={notes}
                onChange={(e) => {
                  const v = e.target.value
                  setDraft((d) => ({ ...d, notes: v }))
                }}
                placeholder="e.g. agree to the timeline, ask for the missing invoice number, offer a Tuesday call."
                className="mt-1.5 min-h-24 max-h-48 overflow-y-auto"
              />
            </div>
          </>
        )}

        <div className="flex flex-wrap items-end gap-4">
          <div className="w-44">
            <label className="text-sm font-medium" htmlFor="email-tone">Tone</label>
            <Select value={tone} onValueChange={(v) => setDraft((d) => ({ ...d, tone: v }))}>
              <SelectTrigger id="email-tone" className="mt-1.5 h-11">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {TONES.map((t) => (
                  <SelectItem key={t} value={t}>{t}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <AiRunButton
            onClick={() => void run()}
            running={running}
            label={mode === 'improve' ? 'Improve' : mode === 'reply' ? 'Draft reply' : 'Write'}
            disabled={!ready || overCap}
          />
          <span className="pb-2 text-xs text-muted-foreground">⌘/Ctrl+Enter to run</span>
          {generated && (
            <Button
              variant="outline"
              className="h-11 gap-2"
              onClick={() => void run()}
              disabled={running}
            >
              <RefreshCcw className="size-4" aria-hidden="true" /> Regenerate
            </Button>
          )}
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={clearAll}
            aria-label="Clear all — reset the mode, fields and the saved draft"
          >
            <Eraser className="size-3.5" aria-hidden="true" /> Clear all
          </Button>
        </div>
        {overCap && <p className="text-xs text-destructive">Over the {MAX_CHARS.toLocaleString()}-character cap — trim it down a little.</p>}
        <AiErrorLine error={error} />
      </div>

      {generated && (
        <div
          className="mt-4 rounded-lg border bg-card p-4 sm:p-6"
          role="status"
          aria-live="polite"
          aria-busy={running}
        >
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm font-semibold">Your draft</p>
            <Button
              variant="outline"
              size="sm"
              className="gap-1.5"
              onClick={async () => {
                if (await copyWithFeedback(generated)) {
                  setCopied(true)
                  window.setTimeout(() => setCopied(false), 1500)
                }
              }}
            >
              {copied ? <Check className="size-4 text-primary" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
              {copied ? 'Copied' : 'Copy'}
            </Button>
          </div>
          <pre tabIndex={0} aria-label="Generated email draft, scrollable" className="mt-3 max-h-96 overflow-y-auto whitespace-pre-wrap font-sans text-sm leading-relaxed text-foreground/90">
            {generated}
          </pre>
          <AiModelLine model={meta?.model} provider={meta?.provider} />
        </div>
      )}

      <AiNotice />
      <PrivacyStrip detail="Your input and the last result autosave to this browser's localStorage (key sow-email-assistant-v1) so a reload does not lose them — Clear all wipes both. The text you provide travels to the AI provider for each run — the answers make one stop at ShareOnWeb's server on the way, and nothing is stored there." />
    </div>
  )
}
