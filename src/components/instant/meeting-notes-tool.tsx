'use client'

// AI Meeting Notes Generator — a raw transcript or rough notes in, structured
// minutes out: overview, decisions, action items with owners, open questions,
// next steps. The file (if any) is read on this device; only the text travels
// to the AI gateway, once, for that answer. The transcript and the generated
// minutes autosave to this browser's localStorage (key sow-meeting-notes-v1)
// — a reload keeps both; Clear all wipes them.

import { useCallback, useState } from 'react'
import { Copy, Check, Download, Eraser, Loader2, RotateCcw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { copyWithFeedback, DropZone, downloadBlob, formatBytes, PasteButton, PrivacyStrip, useRunShortcut } from '@/components/instant/instant-kit'
import { AiErrorLine, AiMeter, AiModelLine, AiNotice, AiRunButton, AiSetupCard } from '@/components/instant/ai-panel'
import { callAiTask, AiCallError } from '@/lib/ai-usage'
import { fileToPdfData, getPdfjs } from '@/lib/pdf-loader'
import { useDraft } from '@/hooks/use-draft'

const MAX_CHARS = 24_000

/** The authored state: the raw transcript and the generated minutes — one
 *  draft object, one key. The uploaded file's name/size label stays
 *  transient (the file itself is never persisted). */
interface MeetingNotesDraft {
  text: string
  notes: string
}

const DRAFT_KEY = 'sow-meeting-notes-v1'

const SAMPLE_TRANSCRIPT = `Transcript — sprint planning, 14 Mar
Priya: Welcome. Last sprint we shipped the CSV export, so this one is about search.
Diego: Search needs an index rebuild first; I estimate three days for the backend.
Priya: Decision — we ship fuzzy search behind a feature flag on the 28th.
Ana: I will draft the beta announcement post by Friday.
Diego: I will own the index rebuild and the API docs.
Priya: Open question — do we need moderation for shared workspaces before launch?
Priya: Next steps: kickoff Monday, flag rollout review on the 28th.`

const SAMPLE_MINUTES = `## Overview
Sprint planning for the search workstream. Last sprint's CSV export shipped; this sprint focuses on fuzzy search behind a feature flag.

## Decisions
- Ship fuzzy search behind a feature flag on the 28th.

## Action items
- Diego — index rebuild and API docs (this sprint).
- Ana — draft the beta announcement post by Friday.

## Open questions
- Is moderation for shared workspaces required before launch?

## Next steps
- Kickoff Monday; flag rollout review on the 28th.`

const DEFAULT_MEETING_NOTES_DRAFT: MeetingNotesDraft = {
  text: SAMPLE_TRANSCRIPT,
  notes: SAMPLE_MINUTES,
}

async function transcriptToText(file: File): Promise<string> {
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

export function MeetingNotesTool() {
  const [draft, setDraft, { reset: resetDraft }] = useDraft<MeetingNotesDraft>(DRAFT_KEY, DEFAULT_MEETING_NOTES_DRAFT)
  const { text, notes } = draft
  const [source, setSource] = useState<string | null>(null)
  const [reading, setReading] = useState(false)
  const [running, setRunning] = useState(false)
  const [error, setError] = useState<AiCallError | null>(null)
  const [readError, setReadError] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  // Provenance of the displayed minutes, from the last successful run.
  // Not persisted — after a reload the saved minutes simply carry no
  // "Via" caption rather than a stale one.
  const [meta, setMeta] = useState<{ model?: string; provider?: string } | null>(null)

  const onFiles = useCallback(async (files: File[]) => {
    const file = files[0]
    if (!file) return
    setReading(true)
    setReadError(null)
    setDraft((d) => ({ ...d, notes: '' }))
    setMeta(null)
    setSource(`${file.name} · ${formatBytes(file.size)}`)
    try {
      const extracted = await transcriptToText(file)
      if (extracted.trim().length < 40) {
        setReadError('That file carries no extractable text — if it is a scan, run it through OCR Studio first, then paste the text here.')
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

  const run = useCallback(async () => {
    if (text.trim().length < 40) return
    setRunning(true)
    setError(null)
    setCopied(false)
    try {
      const result = await callAiTask('meeting-notes', { text })
      setDraft((d) => ({ ...d, notes: result.text }))
      setMeta({ model: result.model, provider: result.provider })
    } catch (err) {
      setError(err instanceof AiCallError ? err : new AiCallError('Something went wrong.', 'error'))
    } finally {
      setRunning(false)
    }
  }, [text, setDraft])

  /** True empty state — transcript and minutes wiped; the empty draft is
   *  kept in storage so a reload does not resurrect the sample. */
  const clearAll = () => {
    setDraft({ text: '', notes: '' })
    setMeta(null)
  }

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
          accept=".txt,.md,.docx,.pdf"
          multiple={false}
          title="Drop a transcript (TXT, MD, DOCX, PDF)"
          hint="or paste the raw notes below — the file is read on this device first"
        />
      </div>
      {reading && (
        <p className="mt-3 flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" aria-hidden="true" /> Reading the file on this device…
        </p>
      )}
      {readError && <p className="mt-3 text-sm text-destructive">{readError}</p>}
      {source && <p className="mt-3 text-xs text-muted-foreground">Loaded: {source}</p>}

      <div className="mt-4">
        <div className="mb-1.5 flex items-center gap-1">
          <Label htmlFor="mn-transcript">Transcript / notes</Label>
          <PasteButton target="the transcript" onPaste={(t) => setDraft((d) => ({ ...d, text: t }))} />
        </div>
        <Textarea
          id="mn-transcript"
          value={text}
          onChange={(e) => setDraft((d) => ({ ...d, text: e.target.value }))}
          placeholder={'…or paste the raw transcript / rough notes here.\nAnything works: a Zoom export, voice-recorder text, your own shorthand.'}
          aria-label="Raw meeting transcript or notes"
          className="min-h-44 max-h-64 overflow-y-auto font-mono text-sm"
        />
        <p className={`mt-1 text-xs ${overCap ? 'text-destructive' : 'text-muted-foreground'}`}>
          {text.length.toLocaleString()} / {MAX_CHARS.toLocaleString()} characters
          {overCap ? ' — trim it down a little' : ''}
        </p>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <AiRunButton onClick={() => void run()} running={running} label="Write the minutes" disabled={!ready} />
        <span className="text-xs text-muted-foreground">⌘/Ctrl+Enter to run</span>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={resetDraft}
          aria-label="Restore the sample transcript and minutes"
        >
          <RotateCcw className="size-3.5" aria-hidden="true" /> Load sample
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={clearAll}
          aria-label="Clear the transcript and the generated minutes"
        >
          <Eraser className="size-3.5" aria-hidden="true" /> Clear all
        </Button>
        {notes && (
          <Button
            variant="outline"
            className="h-11 gap-2"
            onClick={async () => {
              if (await copyWithFeedback(notes)) {
                setCopied(true)
                window.setTimeout(() => setCopied(false), 1500)
              }
            }}
          >
            {copied ? <Check className="size-4 text-primary" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
            {copied ? 'Copied' : 'Copy'}
          </Button>
        )}
        {notes && (
          <Button
            variant="ghost"
            className="h-11 gap-2"
            onClick={() => downloadBlob(new Blob([notes], { type: 'text/markdown' }), 'meeting-notes.md')}
          >
            <Download className="size-4" aria-hidden="true" /> Download .md
          </Button>
        )}
      </div>
      <AiErrorLine error={error} />

      {notes && (
        <div
          className="mt-4 rounded-lg border bg-card p-4 sm:p-6"
          role="status"
          aria-live="polite"
          aria-busy={running}
        >
          <pre tabIndex={0} aria-label="Generated meeting minutes, scrollable" className="max-h-96 overflow-y-auto whitespace-pre-wrap font-sans text-sm leading-relaxed text-foreground/90">
            {notes}
          </pre>
          <AiModelLine model={meta?.model} provider={meta?.provider} />
        </div>
      )}

      <AiNotice />
      <PrivacyStrip detail="Reading the file happens in your browser, and only the pasted or extracted text travels to the AI gateway, once, to build the minutes — nothing is stored on any server. What does persist is a draft in this browser's localStorage (key sow-meeting-notes-v1): the transcript and the minutes survive a reload, stay on this device, and Clear all wipes them; Load sample restores the demo." />
    </div>
  )
}
