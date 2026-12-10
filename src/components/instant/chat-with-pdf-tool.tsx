'use client'

// Chat with PDF — the owner's priority #2. The document is read on this
// device (pdf.js), the text rides along with each question to the AI
// gateway, and the answer comes back — nothing stored, questions and all.

import { useCallback, useRef, useState } from 'react'
import { Check, Copy, Loader2, Send, X } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { DropZone, formatBytes, PrivacyStrip } from '@/components/instant/instant-kit'
import { AiErrorLine, AiMeter, AiModelLine, AiNotice, AiSetupCard } from '@/components/instant/ai-panel'
import { fileToPdfData, getPdfjs } from '@/lib/pdf-loader'
import { callAiTask, AiCallError } from '@/lib/ai-usage'

const DOC_CAP = 30_000

const SUGGESTIONS = [
  'Summarize this document',
  'What are the key points?',
  'List all important dates and numbers',
  'Explain the main sections in simple words',
]

interface Turn {
  /** Stable identity for React keys — assigned once at creation from a
   *  module counter (turns carry no timestamp, and array index keys make the
   *  whole transcript re-render on every append). */
  id: number
  role: 'user' | 'assistant'
  content: string
  /** Provenance of an assistant turn, straight from the gateway result —
   *  rendered as a "Via …" caption under the answer. Session-only state;
   *  the transcript is never persisted. */
  model?: string
  provider?: string
}

let turnSeq = 0
function nextTurnId(): number {
  return ++turnSeq
}

export function ChatWithPdfTool() {
  const [doc, setDoc] = useState<{ name: string; size: string; chars: number } | null>(null)
  const [docText, setDocText] = useState('')
  const [reading, setReading] = useState(false)
  const [turns, setTurns] = useState<Turn[]>([])
  const [question, setQuestion] = useState('')
  const [running, setRunning] = useState(false)
  const [error, setError] = useState<AiCallError | null>(null)
  const [readError, setReadError] = useState<string | null>(null)
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null)
  const seqRef = useRef(0)

  const loadDoc = useCallback(async (files: File[]) => {
    const file = files[0]
    if (!file) return
    const seq = ++seqRef.current
    setReading(true)
    setReadError(null)
    setTurns([])
    try {
      const pdfjs = await getPdfjs()
      const pdf = await pdfjs.getDocument({ data: await fileToPdfData(file), isEvalSupported: false }).promise
      let out = ''
      const pages = Math.min(pdf.numPages, 30)
      for (let n = 1; n <= pages; n++) {
        const page = await pdf.getPage(n)
        const content = await page.getTextContent()
        out += content.items.map((item) => ('str' in item ? item.str : '')).join(' ') + '\n\n'
        page.cleanup()
        if (out.length > DOC_CAP) break
      }
      void pdf.destroy()
      if (seq !== seqRef.current) return
      const clipped = out.trim().slice(0, DOC_CAP)
      if (clipped.length < 20) {
        setReadError('This PDF carries no extractable text — it is likely a scan. Run it through OCR Studio first, then paste that text below.')
        setDoc(null)
        return
      }
      setDocText(clipped)
      setDoc({ name: file.name, size: formatBytes(file.size), chars: clipped.length })
    } catch {
      if (seq !== seqRef.current) return
      setReadError('That PDF could not be read on this device.')
      setDoc(null)
    } finally {
      if (seq === seqRef.current) setReading(false)
    }
  }, [])

  const ask = useCallback(async (override?: string) => {
    const q = (override ?? question).trim()
    if (!q || !docText || running) return
    // The full transcript stays on screen for context, but the API payload
    // must not grow forever: docText already rides along (up to 30k chars),
    // and re-sending the entire history too makes requests fail after long
    // sessions. Recent turns carry the conversational context that matters.
    const history = turns.slice(-12)
    const userTurn: Turn = { id: nextTurnId(), role: 'user', content: q }
    setTurns((prev) => [...prev, userTurn])
    setQuestion('')
    setRunning(true)
    setError(null)
    try {
      const result = await callAiTask('chat-doc', { docText, question: q, messages: history })
      const answerTurn: Turn = { id: nextTurnId(), role: 'assistant', content: result.text, model: result.model, provider: result.provider }
      setTurns((prev) => [...prev, answerTurn])
    } catch (err) {
      setTurns((prev) => prev.slice(0, -1)) // put the question back
      setQuestion(q)
      setError(err instanceof AiCallError ? err : new AiCallError('Something went wrong.', 'error'))
    } finally {
      setRunning(false)
    }
  }, [question, docText, turns, running])

  const reset = () => {
    setDoc(null)
    setDocText('')
    setTurns([])
    setError(null)
    setReadError(null)
  }

  return (
    <div>
      <AiSetupCard />
      <div className="flex flex-wrap items-center gap-2">
        <AiMeter />
      </div>

      {!doc && !reading && (
        <div className="mt-4">
          <DropZone
            onFiles={(f) => void loadDoc(f)}
            accept=".pdf"
            multiple={false}
            title="Drop a PDF to talk to"
            hint="text is extracted on this device — up to 30,000 characters of it travel with each question"
          />
          {readError && <p className="mt-3 text-sm text-destructive">{readError}</p>}
        </div>
      )}

      {reading && (
        <p className="mt-4 flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" aria-hidden="true" /> Reading the PDF on this device…
        </p>
      )}

      {doc && (
        <div className="mt-4 rounded-lg border bg-card p-4">
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm font-medium">
              {doc.name} <span className="font-normal text-muted-foreground">· {doc.size} · {doc.chars.toLocaleString()} characters in context</span>
            </p>
            <Button variant="ghost" size="sm" className="gap-1.5" onClick={reset}>
              <X className="size-4" aria-hidden="true" /> Close
            </Button>
          </div>
        </div>
      )}

      {doc && (
        <>
          <div className="mt-4 rounded-lg border bg-card p-4 sm:p-6">
            {turns.length === 0 && (
              <p className="text-sm text-muted-foreground">
                Ask anything about the document — summaries, specific facts,
                &ldquo;what does section 3 mean&rdquo;. Answers come strictly
                from the text above; if it is not in the document, the answer
                says so.
              </p>
            )}
            <div
              className="max-h-96 space-y-4 overflow-y-auto"
              role="status"
              aria-live="polite"
              aria-busy={running}
            >
              {turns.map((t) => (
                <div key={t.id} className={t.role === 'user' ? 'text-right' : ''}>
                  <div
                    className={`inline-block max-w-[92%] rounded-xl px-4 py-3 text-left text-sm leading-relaxed ${
                      t.role === 'user' ? 'bg-primary/10 text-foreground' : 'border bg-background text-foreground/90'
                    }`}
                  >
                    <span
                      className={
                        t.role === 'user'
                          ? 'sr-only'
                          : 'sr-only'
                      }
                    >
                      {t.role === 'user' ? 'You asked: ' : 'Answer: '}
                    </span>
                    <span className={t.role === 'user' ? 'whitespace-pre-wrap' : 'whitespace-pre-wrap font-sans'}>
                      {t.content}
                    </span>
                    {t.role === 'assistant' && (
                      <button
                        className="mt-2 flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
                        onClick={() => {
                          void navigator.clipboard?.writeText(t.content).then(
                            () => {
                              setCopiedIdx(t.id)
                              window.setTimeout(() => setCopiedIdx(null), 1500)
                            },
                            () => toast.error('Copy failed — select and copy manually'),
                          )
                        }}
                      >
                        {copiedIdx === t.id ? (
                          <Check className="size-3 text-primary" aria-hidden="true" />
                        ) : (
                          <Copy className="size-3" aria-hidden="true" />
                        )}
                        {copiedIdx === t.id ? 'Copied' : 'Copy'}
                      </button>
                    )}
                    {t.role === 'assistant' && <AiModelLine model={t.model} provider={t.provider} />}
                  </div>
                </div>
              ))}
              {running && (
                <p className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" /> Thinking about the document…
                </p>
              )}
            </div>
          </div>

          <div className="mt-4">
            {turns.length === 0 && (
              <div data-testid="pdf-suggest-chips" aria-label="Suggested questions" className="mb-2.5 flex flex-wrap gap-2">
                {SUGGESTIONS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    disabled={running}
                    onClick={() => void ask(s)}
                    className="rounded-full border bg-background px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-50"
                  >
                    {s}
                  </button>
                ))}
              </div>
            )}
            <Textarea
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault()
                  void ask()
                }
              }}
              placeholder="Ask about this document…"
              aria-label="Your question about the document"
              className="min-h-20"
            />
            <div className="mt-2 flex items-center gap-3">
              <Button onClick={() => void ask()} disabled={running || !question.trim()} className="h-11 gap-2">
                {running ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <Send className="size-4" aria-hidden="true" />}
                Ask
              </Button>
              <p className="text-xs text-muted-foreground">Enter to ask · Shift+Enter for a new line</p>
            </div>
            <AiErrorLine error={error} />
          </div>
        </>
      )}

      <AiNotice />
      <PrivacyStrip detail="The PDF is read in your browser; the extracted text and your questions travel to the AI provider for each answer and are never stored." />
    </div>
  )
}
