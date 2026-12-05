'use client'

// AI Email Assistant — write, improve, or reply. Three modes, six tones,
// one honest notice: the text goes to the AI provider, nothing is stored.

import { useCallback, useState } from 'react'
import { Check, Copy, RefreshCcw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { AiErrorLine, AiMeter, AiNotice, AiRunButton, AiSetupCard } from '@/components/instant/ai-panel'
import { callAiTask, AiCallError } from '@/lib/ai-usage'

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

export function EmailAssistantTool() {
  const [mode, setMode] = useState<Mode>('write')
  const [tone, setTone] = useState<string>('Professional')
  const [brief, setBrief] = useState('')
  const [incoming, setIncoming] = useState('')
  const [notes, setNotes] = useState('')
  const [draft, setDraft] = useState('')
  const [running, setRunning] = useState(false)
  const [error, setError] = useState<AiCallError | null>(null)
  const [copied, setCopied] = useState(false)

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
      setDraft(result.text)
    } catch (err) {
      setError(err instanceof AiCallError ? err : new AiCallError('Something went wrong.', 'error'))
    } finally {
      setRunning(false)
    }
  }, [mode, tone, brief, incoming, notes])

  const ready =
    mode === 'reply' ? incoming.trim().length >= 20 : brief.trim().length >= 10
  const overCap = (mode === 'reply' ? incoming : brief).length > MAX_CHARS

  return (
    <div>
      <AiSetupCard />
      <div className="flex flex-wrap items-center gap-2">
        <AiMeter />
      </div>

      <div className="mt-4">
        <Tabs value={mode} onValueChange={(v) => setMode(v as Mode)}>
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
            <label htmlFor="email-brief" className="text-sm font-medium">
              What should the email say and achieve?
            </label>
            <Textarea
              id="email-brief"
              value={brief}
              onChange={(e) => setBrief(e.target.value)}
              placeholder="e.g. Follow up with a client who went quiet two weeks ago after receiving our quotation; remind gently, ask if anything is blocking the decision, offer a quick call."
              className="mt-1.5 min-h-32"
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
              onChange={(e) => setBrief(e.target.value)}
              placeholder="Your draft as-is. Facts and intent are kept; grammar, clarity and flow get fixed."
              className="mt-1.5 min-h-32"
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
                onChange={(e) => setIncoming(e.target.value)}
                placeholder="Paste the sender's email here."
                className="mt-1.5 min-h-32"
              />
            </div>
            <div>
              <label htmlFor="email-notes" className="text-sm font-medium">
                Points your reply should cover <span className="font-normal text-muted-foreground">(optional)</span>
              </label>
              <Textarea
                id="email-notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g. agree to the timeline, ask for the missing invoice number, offer a Tuesday call."
                className="mt-1.5 min-h-24"
              />
            </div>
          </>
        )}

        <div className="flex flex-wrap items-end gap-4">
          <div className="w-44">
            <label className="text-sm font-medium" htmlFor="email-tone">Tone</label>
            <Select value={tone} onValueChange={setTone}>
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
          {draft && (
            <Button
              variant="outline"
              className="h-11 gap-2"
              onClick={() => void run()}
              disabled={running}
            >
              <RefreshCcw className="size-4" aria-hidden="true" /> Regenerate
            </Button>
          )}
        </div>
        {overCap && <p className="text-xs text-destructive">Over the {MAX_CHARS.toLocaleString()}-character cap — trim it down a little.</p>}
        <AiErrorLine error={error} />
      </div>

      {draft && (
        <div className="mt-4 rounded-lg border bg-card p-4 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm font-semibold">Your draft</p>
            <Button
              variant="outline"
              size="sm"
              className="gap-1.5"
              onClick={() => {
                void navigator.clipboard.writeText(draft)
                setCopied(true)
                window.setTimeout(() => setCopied(false), 1500)
              }}
            >
              {copied ? <Check className="size-4 text-primary" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
              {copied ? 'Copied' : 'Copy'}
            </Button>
          </div>
          <pre className="mt-3 max-h-96 overflow-y-auto whitespace-pre-wrap font-sans text-sm leading-relaxed text-foreground/90">
            {draft}
          </pre>
        </div>
      )}

      <AiNotice />
      <PrivacyStrip detail="Drafts live in this tab only; the text you provide goes to the AI provider for each run and is never stored." />
    </div>
  )
}
