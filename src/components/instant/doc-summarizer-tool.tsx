'use client'

// AI Document Summarizer — the owner's priority #3. PDF, DOCX, TXT/MD or
// pasted text in; a structured summary out. Extraction runs on this device
// (pdf.js / mammoth); the summary runs on ShareOnWeb's server against the
// AI provider, and the notice below says exactly that. A length choice
// (short / medium / long) is included in every summarize request body.
// The pasted text and the last summary autosave to localStorage; uploaded
// files are never kept.

import { useCallback, useState } from 'react'
import { Copy, Check, Eraser, FileText, Loader2, RotateCcw } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { DropZone, downloadBlob, formatBytes, PasteButton, PrivacyStrip, useRunShortcut } from '@/components/instant/instant-kit'
import { AiErrorLine, AiMeter, AiModelLine, AiNotice, AiRunButton, AiSetupCard } from '@/components/instant/ai-panel'
import { fileToPdfData, getPdfjs } from '@/lib/pdf-loader'
import { callAiTask, AiCallError } from '@/lib/ai-usage'
import { useDraft } from '@/hooks/use-draft'

const MAX_CHARS = 24_000

// Summary length choices — sent to the gateway as `length` in the request
// body so the summarize prompt can shape its answer around them.
type SummaryLength = 'short' | 'medium' | 'long'

const SUMMARY_LENGTHS: Array<{ id: SummaryLength; label: string; hint: string }> = [
  { id: 'short', label: 'Short', hint: 'a few sentences' },
  { id: 'medium', label: 'Medium', hint: 'TL;DR + bullets' },
  { id: 'long', label: 'Long', hint: 'detailed rundown' },
]

const SAMPLE_TEXT =
  'Quarterly revenue grew 14 percent to 42 crore rupees, led by the subscription tier, which added 9,000 paying users. Margins tightened slightly because freight costs rose through the second half. The board approved hiring for two engineering roles and deferred the warehouse expansion to the next financial year.'

// Intent-phrased example prompts (the chat-with-pdf chip pattern): one click
// fills the text box with the phrasing, and the user pastes their document
// under it. Distinct from the sample text above — these state an intent, not
// content to summarize.
const EXAMPLE_PROMPTS = [
  'Summarize this product spec in five bullets',
  'Give me the action items from these meeting notes',
  'TL;DR this article for a busy reader',
]

interface DocSummarizerDraft {
  text: string
  summary: string
  length?: SummaryLength
}

const DEFAULT_DRAFT: DocSummarizerDraft = { text: SAMPLE_TEXT, summary: '', length: 'medium' }

async function docToText(file: File): Promise<string> {
  const name = file.name.toLowerCase()
  if (name.endsWith('.pdf')) {
    const pdfjs = await getPdfjs()
    const doc = await pdfjs.getDocument({ data: await fileToPdfData(file), isEvalSupported: false }).promise
    let out = ''
    const pages = Math.min(doc.numPages, 25)
    for (let n = 1; n <= pages; n++) {
      const page = await doc.getPage(n)
      const content = await page.getTextContent()
      out += content.items
        .map((item) => ('str' in item ? item.str : ''))
        .join(' ')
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

export function DocSummarizerTool() {
  const [draft, setDraft, { reset: resetDraft }] = useDraft<DocSummarizerDraft>('sow-doc-summarizer-v1', DEFAULT_DRAFT)
  const { text, summary } = draft
  const [source, setSource] = useState<string | null>(null)
  const [reading, setReading] = useState(false)
  const [running, setRunning] = useState(false)
  const [error, setError] = useState<AiCallError | null>(null)
  const [readError, setReadError] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  // Provenance of the displayed summary, from the last successful run — set
  // on success, cleared wherever the summary itself goes away (file load,
  // Clear all, Load sample). Not persisted: after a reload the summary simply
  // carries no "Via" caption rather than a stale one.
  const [meta, setMeta] = useState<{ model?: string; provider?: string } | null>(null)

  const onFiles = useCallback(async (files: File[]) => {
    const file = files[0]
    if (!file) return
    setReading(true)
    setReadError(null)
    setDraft((d) => ({ ...d, summary: '' }))
    setMeta(null)
    setSource(`${file.name} · ${formatBytes(file.size)}`)
    try {
      const extracted = await docToText(file)
      if (extracted.trim().length < 40) {
        setReadError('That file carries no extractable text — if it is a scan, the OCR Studio tool reads it first, then paste the text here.')
        setSource(null)
      } else {
        setDraft((d) => ({ ...d, text: extracted.slice(0, MAX_CHARS) }))
      }
    } catch {
      setReadError('That file could not be read on this device.')
      setSource(null)
    } finally {
      setReading(false)
    }
  }, [setDraft])

  const summaryLength: SummaryLength = draft.length ?? 'medium'

  const run = useCallback(async () => {
    if (text.trim().length < 40) return
    setRunning(true)
    setError(null)
    setCopied(false)
    try {
      const result = await callAiTask('summarize', { text, length: summaryLength })
      setDraft((d) => ({ ...d, summary: result.text }))
      setMeta({ model: result.model, provider: result.provider })
    } catch (err) {
      setError(err instanceof AiCallError ? err : new AiCallError('Something went wrong.', 'error'))
    } finally {
      setRunning(false)
    }
  }, [text, summaryLength, setDraft])

  const clearAll = useCallback(() => {
    resetDraft()
    setSource(null)
    setReadError(null)
    setError(null)
    setCopied(false)
    setMeta(null)
  }, [resetDraft])

  const overCap = text.length > MAX_CHARS
  const ready = text.trim().length >= 40 && !overCap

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
        <DropZone
          onFiles={(f) => void onFiles(f)}
          accept=".pdf,.docx,.txt,.md"
          multiple={false}
          title="Drop a PDF, DOCX, TXT or MD file"
          hint="or paste the text below — the file is read on this device first"
        />
      </div>
      {reading && (
        <p className="mt-3 flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" aria-hidden="true" /> Reading the document on this device…
        </p>
      )}
      {readError && <p className="mt-3 text-sm text-destructive">{readError}</p>}
      {source && <p className="mt-3 text-xs text-muted-foreground">Loaded: {source}</p>}

      <div className="mt-4">
        <div className="mb-1.5 flex items-center gap-1">
          <Label htmlFor="ds-in">Text to summarize</Label>
          <PasteButton target="the text to summarize" onPaste={(t) => setDraft((d) => ({ ...d, text: t }))} />
        </div>
        <div
          data-testid="summarizer-suggest-chips"
          aria-label="Example prompts — clicking one fills the text box below, then paste your document under it"
          className="mb-2.5 flex flex-wrap items-center gap-2"
        >
          <span className="text-xs text-muted-foreground">Try:</span>
          {EXAMPLE_PROMPTS.map((s) => (
            <button
              key={s}
              type="button"
              disabled={running || reading}
              onClick={() => setDraft((d) => ({ ...d, text: s }))}
              className="rounded-full border bg-background px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-50"
            >
              {s}
            </button>
          ))}
        </div>
        <Textarea
          id="ds-in"
          value={text}
          onChange={(e) => {
            const v = e.target.value
            setDraft((d) => ({ ...d, text: v }))
          }}
          placeholder="…or paste the text to summarize"
          aria-label="Text to summarize"
          className="min-h-40 max-h-64 overflow-y-auto font-mono text-base md:text-sm"
        />
        <p className={`mt-1 text-xs ${overCap ? 'text-destructive' : 'text-muted-foreground'}`}>
          {text.length.toLocaleString()} / {MAX_CHARS.toLocaleString()} characters
          {overCap ? ' — trim it down a little' : ''}
        </p>
      </div>

      <div className="mt-4">
        <div
          role="radiogroup"
          aria-label="Summary length"
          data-testid="summary-length"
          className="flex flex-wrap items-center gap-2"
        >
          <span className="text-xs font-medium text-muted-foreground">Summary length:</span>
          {SUMMARY_LENGTHS.map((l) => (
            <button
              key={l.id}
              type="button"
              role="radio"
              aria-checked={summaryLength === l.id}
              data-testid={`summary-length-${l.id}`}
              onClick={() => setDraft((d) => ({ ...d, length: l.id }))}
              title={l.hint}
              className="inline-flex h-8 items-center rounded-full border px-3.5 text-sm font-medium transition-colors aria-checked:border-primary aria-checked:bg-primary/10 aria-checked:text-primary"
            >
              {l.label}
            </button>
          ))}
          <span className="text-xs text-muted-foreground">
            Default Medium — the choice is included in every summarize request; the AI gateway decides how strictly to follow it.
          </span>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <AiRunButton onClick={() => void run()} running={running} label="Summarize" disabled={!ready} />
        <span className="text-xs text-muted-foreground">⌘/Ctrl+Enter to run</span>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={resetDraft}
          aria-label="Restore the sample text and clear the saved summary"
        >
          <RotateCcw className="size-3.5" aria-hidden="true" /> Load sample
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={clearAll}
          aria-label="Clear all — reset the text and remove the saved summary"
        >
          <Eraser className="size-3.5" aria-hidden="true" /> Clear all
        </Button>
        {summary && (
          <Button
            variant="outline"
            className="h-11 gap-2"
            onClick={() => {
              void navigator.clipboard?.writeText(summary).then(
                () => {
                  setCopied(true)
                  window.setTimeout(() => setCopied(false), 1500)
                },
                () => toast.error('Copy failed — select and copy manually'),
              )
            }}
          >
            {copied ? <Check className="size-4 text-primary" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
            {copied ? 'Copied' : 'Copy summary'}
          </Button>
        )}
        {summary && (
          <Button
            variant="ghost"
            className="h-11 gap-2"
            onClick={() => downloadBlob(new Blob([summary], { type: 'text/plain' }), 'summary.txt')}
          >
            <FileText className="size-4" aria-hidden="true" /> Download .txt
          </Button>
        )}
      </div>
      <AiErrorLine error={error} />

      {summary && (
        <div
          className="mt-4 rounded-lg border bg-card p-4 sm:p-6"
          role="status"
          aria-live="polite"
          aria-busy={running}
        >
          <pre tabIndex={0} aria-label="Generated summary, scrollable" className="max-h-96 overflow-y-auto whitespace-pre-wrap font-sans text-sm leading-relaxed text-foreground/90">
            {summary}
          </pre>
          <AiModelLine model={meta?.model} provider={meta?.provider} />
        </div>
      )}

      <AiNotice />
      <PrivacyStrip detail="Your input and the last result autosave to this browser's localStorage (key sow-doc-summarizer-v1) so a reload does not lose them — Clear all wipes both. Reading the file happens in your browser and the uploaded file itself is never kept: only the extracted text travels to the AI provider — the answers make one stop at ShareOnWeb's server on the way, and nothing is stored there." />
    </div>
  )
}
