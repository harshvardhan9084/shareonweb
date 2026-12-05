'use client'

// AI Meeting Notes Generator — a raw transcript or rough notes in, structured
// minutes out: overview, decisions, action items with owners, open questions,
// next steps. The file (if any) is read on this device; only the text travels
// to the AI gateway, once, for that answer.

import { useCallback, useState } from 'react'
import { Copy, Check, Download, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { DropZone, downloadBlob, formatBytes, PrivacyStrip } from '@/components/instant/instant-kit'
import { AiErrorLine, AiMeter, AiNotice, AiRunButton, AiSetupCard } from '@/components/instant/ai-panel'
import { callAiTask, AiCallError } from '@/lib/ai-usage'
import { fileToPdfData, getPdfjs } from '@/lib/pdf-loader'

const MAX_CHARS = 24_000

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
  const [text, setText] = useState('')
  const [source, setSource] = useState<string | null>(null)
  const [reading, setReading] = useState(false)
  const [running, setRunning] = useState(false)
  const [notes, setNotes] = useState('')
  const [error, setError] = useState<AiCallError | null>(null)
  const [readError, setReadError] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)

  const onFiles = useCallback(async (files: File[]) => {
    const file = files[0]
    if (!file) return
    setReading(true)
    setReadError(null)
    setNotes('')
    setSource(`${file.name} · ${formatBytes(file.size)}`)
    try {
      const extracted = await transcriptToText(file)
      if (extracted.trim().length < 40) {
        setReadError('That file carries no extractable text — if it is a scan, run it through OCR Studio first, then paste the text here.')
        setSource(null)
      } else {
        setText(extracted.slice(0, MAX_CHARS))
      }
    } catch {
      setReadError('That file could not be read on this device.')
      setSource(null)
    } finally {
      setReading(false)
    }
  }, [])

  const run = useCallback(async () => {
    if (text.trim().length < 40) return
    setRunning(true)
    setError(null)
    setCopied(false)
    try {
      const result = await callAiTask('meeting-notes', { text })
      setNotes(result.text)
    } catch (err) {
      setError(err instanceof AiCallError ? err : new AiCallError('Something went wrong.', 'error'))
    } finally {
      setRunning(false)
    }
  }, [text])

  const overCap = text.length > MAX_CHARS
  const ready = text.trim().length >= 40 && !overCap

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
        <Textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={'…or paste the raw transcript / rough notes here.\nAnything works: a Zoom export, voice-recorder text, your own shorthand.'}
          aria-label="Raw meeting transcript or notes"
          className="min-h-44 font-mono text-sm"
        />
        <p className={`mt-1 text-xs ${overCap ? 'text-destructive' : 'text-muted-foreground'}`}>
          {text.length.toLocaleString()} / {MAX_CHARS.toLocaleString()} characters
          {overCap ? ' — trim it down a little' : ''}
        </p>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <AiRunButton onClick={() => void run()} running={running} label="Write the minutes" disabled={!ready} />
        {notes && (
          <Button
            variant="outline"
            className="h-11 gap-2"
            onClick={() => {
              void navigator.clipboard.writeText(notes)
              setCopied(true)
              window.setTimeout(() => setCopied(false), 1500)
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
        <div className="mt-4 rounded-lg border bg-card p-4 sm:p-6">
          <pre className="max-h-96 overflow-y-auto whitespace-pre-wrap font-sans text-sm leading-relaxed text-foreground/90">
            {notes}
          </pre>
        </div>
      )}

      <AiNotice />
      <PrivacyStrip detail="Reading the file happens in your browser; only the pasted or extracted text travels to the AI provider to build the minutes, and nothing — transcript or notes — is stored anywhere." />
    </div>
  )
}
