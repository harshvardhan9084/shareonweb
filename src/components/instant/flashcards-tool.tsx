'use client'

// AI Flashcard Generator — study notes in, Q/A cards out. The model returns
// strict JSON (the system prompt demands it); the client parses defensively
// and, if the parse fails, shows the raw text instead of pretending. Cards
// flip in place, shuffle for spaced-repetition order, and export as CSV that
// Anki imports directly. The draft (study material, card count and the
// generated deck) autosaves to this browser's localStorage (key
// sow-flashcards-v1) — a reload keeps everything; only the study text
// travels, once, to the AI gateway.

import { useCallback, useState } from 'react'
import { Copy, Check, Download, Eraser, Loader2, RotateCcw, Shuffle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { DropZone, downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { AiErrorLine, AiMeter, AiNotice, AiRunButton, AiSetupCard } from '@/components/instant/ai-panel'
import { callAiTask, AiCallError } from '@/lib/ai-usage'
import { fileToPdfData, getPdfjs } from '@/lib/pdf-loader'
import { useDraft } from '@/hooks/use-draft'

const MAX_CHARS = 24_000

interface Card { q: string; a: string }

/** The authored state: the study material, the chosen card count and the
 *  generated deck — one draft object, one key. */
interface FlashcardsDraft {
  text: string
  count: number
  cards: Card[]
}

const DRAFT_KEY = 'sow-flashcards-v1'

const SAMPLE_MATERIAL = `Photosynthesis — key points

Photosynthesis is the process plants use to convert light energy into chemical energy, stored as glucose. Chlorophyll in the chloroplasts absorbs mostly red and blue light and reflects green, which is why leaves look green. The light-dependent reactions split water, release oxygen, and produce ATP and NADPH. The Calvin cycle then fixes carbon dioxide into three-carbon sugars using those energy carriers. Stomata are pores that exchange gases but also lose water; plants open them mainly in daylight to balance the trade-off.`

const SAMPLE_CARDS: Card[] = [
  {
    q: 'What does photosynthesis convert light energy into, and where is it stored?',
    a: 'Into chemical energy, stored as glucose.',
  },
  {
    q: 'Why do most leaves look green?',
    a: 'Chlorophyll absorbs red and blue light and reflects green wavelengths.',
  },
  {
    q: 'What do the light-dependent reactions produce?',
    a: 'ATP and NADPH, plus oxygen released from split water molecules.',
  },
]

const DEFAULT_FLASHCARDS_DRAFT: FlashcardsDraft = {
  text: SAMPLE_MATERIAL,
  count: 12,
  cards: SAMPLE_CARDS,
}

async function notesToText(file: File): Promise<string> {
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

/** Defensive parse: strips markdown fences, finds the JSON array, keeps
 *  only pairs where both sides are non-empty strings. */
function parseCards(raw: string): Card[] | null {
  let s = raw.trim().replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '')
  const start = s.indexOf('[')
  const end = s.lastIndexOf(']')
  if (start === -1 || end === -1 || end <= start) return null
  s = s.slice(start, end + 1)
  try {
    const arr = JSON.parse(s) as unknown
    if (!Array.isArray(arr)) return null
    const cards = arr
      .map((c) => (typeof c === 'object' && c !== null ? (c as Record<string, unknown>) : null))
      .filter((c): c is Record<string, unknown> => Boolean(c))
      .map((c) => ({ q: String(c.q ?? '').trim(), a: String(c.a ?? '').trim() }))
      .filter((c) => c.q && c.a)
    return cards.length > 0 ? cards : null
  } catch {
    return null
  }
}

function shuffled(list: Card[]): Card[] {
  const out = [...list]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

function toCsv(cards: Card[]): string {
  const esc = (v: string) => `"${v.replace(/"/g, '""')}"`
  return 'Question,Answer\n' + cards.map((c) => `${esc(c.q)},${esc(c.a)}`).join('\n')
}

export function FlashcardsTool() {
  const [draft, setDraft, { reset: resetDraft }] = useDraft<FlashcardsDraft>(DRAFT_KEY, DEFAULT_FLASHCARDS_DRAFT)
  const { text, count, cards } = draft
  const [running, setRunning] = useState(false)
  const [raw, setRaw] = useState<string | null>(null)
  const [flipped, setFlipped] = useState<Set<number>>(new Set())
  const [error, setError] = useState<AiCallError | null>(null)
  const [readError, setReadError] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const [reading, setReading] = useState(false)

  const onFiles = useCallback(async (files: File[]) => {
    const file = files[0]
    if (!file) return
    setReading(true)
    setReadError(null)
    setDraft((d) => ({ ...d, cards: [] }))
    setRaw(null)
    try {
      const extracted = await notesToText(file)
      if (extracted.trim().length < 80) {
        setReadError('That file carries too little text to study from — if it is a scan, run it through OCR Studio first.')
      } else {
        setDraft((d) => ({ ...d, text: extracted.slice(0, MAX_CHARS) }))
      }
    } catch {
      setReadError('That file could not be read on this device.')
    } finally {
      setReading(false)
    }
  }, [setDraft])

  const run = useCallback(async () => {
    if (text.trim().length < 80) return
    setRunning(true)
    setError(null)
    setDraft((d) => ({ ...d, cards: [] }))
    setRaw(null)
    setFlipped(new Set())
    try {
      const result = await callAiTask('flashcards', { text, count })
      const parsed = parseCards(result.text)
      if (parsed) setDraft((d) => ({ ...d, cards: parsed }))
      else setRaw(result.text)
    } catch (err) {
      setError(err instanceof AiCallError ? err : new AiCallError('Something went wrong.', 'error'))
    } finally {
      setRunning(false)
    }
  }, [text, count, setDraft])

  /** True empty state — material and deck wiped; the empty draft is kept
   *  in storage so a reload does not resurrect the sample. */
  const clearAll = () => setDraft({ text: '', count: 12, cards: [] })

  const overCap = text.length > MAX_CHARS
  const ready = text.trim().length >= 80 && !overCap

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
          title="Drop your notes (TXT, MD, DOCX, PDF)"
          hint="or paste the study material below — the file is read on this device first"
        />
      </div>
      {reading && (
        <p className="mt-3 flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" aria-hidden="true" /> Reading the file on this device…
        </p>
      )}
      {readError && <p className="mt-3 text-sm text-destructive">{readError}</p>}

      <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
        <div>
          <Label htmlFor="fc-in" className="text-xs font-medium text-muted-foreground">Study material</Label>
          <Textarea
            id="fc-in"
            value={text}
            onChange={(e) => setDraft((d) => ({ ...d, text: e.target.value }))}
            placeholder="Paste a chapter, lecture notes, definitions, a formula sheet — anything you need to memorize"
            aria-label="Study material"
            className="mt-1.5 min-h-40 text-sm"
          />
          <p className={`mt-1 text-xs ${overCap ? 'text-destructive' : 'text-muted-foreground'}`}>
            {text.length.toLocaleString()} / {MAX_CHARS.toLocaleString()} characters
            {overCap ? ' — trim it down a little' : ''}
          </p>
        </div>
        <div>
          <Label htmlFor="fc-count" className="text-xs font-medium text-muted-foreground">Cards</Label>
          <select
            id="fc-count"
            value={count}
            onChange={(e) => setDraft((d) => ({ ...d, count: Number(e.target.value) }))}
            className="mt-1.5 h-10 w-full rounded-md border bg-background px-3 text-sm sm:w-28"
          >
            {[6, 8, 12, 16, 20, 24].map((n) => (
              <option key={n} value={n}>{n}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <AiRunButton onClick={() => void run()} running={running} label="Make flashcards" disabled={!ready} />
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={resetDraft}
          aria-label="Restore the sample study material and cards"
        >
          <RotateCcw className="size-3.5" aria-hidden="true" /> Load sample
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={clearAll}
          aria-label="Clear the study material and the generated deck"
        >
          <Eraser className="size-3.5" aria-hidden="true" /> Clear all
        </Button>
        {cards.length > 0 && (
          <>
            <Button
              variant="outline"
              className="h-11 gap-2"
              onClick={() => {
                setDraft((d) => ({ ...d, cards: shuffled(d.cards) }))
                setFlipped(new Set())
              }}
            >
              <Shuffle className="size-4" aria-hidden="true" /> Shuffle
            </Button>
            <Button
              variant="outline"
              className="h-11 gap-2"
              onClick={() => {
                void navigator.clipboard.writeText(cards.map((c, i) => `${i + 1}. ${c.q}\n   ${c.a}`).join('\n\n'))
                setCopied(true)
                window.setTimeout(() => setCopied(false), 1500)
              }}
            >
              {copied ? <Check className="size-4 text-primary" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
              {copied ? 'Copied' : 'Copy list'}
            </Button>
            <Button
              variant="ghost"
              className="h-11 gap-2"
              onClick={() => downloadBlob(new Blob([toCsv(cards)], { type: 'text/csv' }), 'flashcards.csv')}
            >
              <Download className="size-4" aria-hidden="true" /> CSV (Anki-ready)
            </Button>
          </>
        )}
      </div>
      <AiErrorLine error={error} />

      {raw && (
        <div className="mt-4 rounded-lg border border-dashed bg-card p-4">
          <p className="text-sm font-medium">The model did not return clean cards this time.</p>
          <p className="mt-1 text-xs text-muted-foreground">
            This is the raw output — press the button again for another take. Nothing was lost.
          </p>
          <pre className="mt-2 max-h-48 overflow-y-auto whitespace-pre-wrap rounded-md bg-muted/40 p-3 text-xs">
            {raw}
          </pre>
        </div>
      )}

      {cards.length > 0 && (
        <div className="mt-4">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium">{cards.length} cards · tap a card to flip</p>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-8 gap-1.5 text-xs"
              onClick={() => setFlipped(new Set())}
            >
              <RotateCcw className="size-3.5" aria-hidden="true" /> Flip all back
            </Button>
          </div>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {cards.map((c, i) => {
              const show = flipped.has(i)
              return (
                <button
                  key={`${i}-${c.q.slice(0, 12)}`}
                  type="button"
                  onClick={() =>
                    setFlipped((s) => {
                      const next = new Set(s)
                      if (next.has(i)) next.delete(i)
                      else next.add(i)
                      return next
                    })
                  }
                  aria-pressed={show}
                  aria-label={`Card ${i + 1}: ${show ? 'showing answer' : 'showing question'}`}
                  className={`min-h-32 rounded-xl border p-4 text-left text-sm leading-relaxed transition-colors ${
                    show ? 'border-primary/40 bg-accent/50' : 'bg-card hover:bg-accent/30'
                  }`}
                >
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                    {show ? `Answer · card ${i + 1}` : `Question · card ${i + 1}`}
                  </span>
                  <p className="mt-1.5 whitespace-pre-wrap">{show ? c.a : c.q}</p>
                </button>
              )
            })}
          </div>
        </div>
      )}

      <AiNotice />
      <PrivacyStrip detail="Only the study text travels, once, to the AI gateway to generate the cards — it is never stored on any server, and the file you drop is read entirely in this browser. What does persist is a draft in this browser's localStorage (key sow-flashcards-v1): the material, the card count and the generated deck survive a reload, stay on this device, and Clear all wipes them; Load sample restores the demo deck. Export the CSV to keep the deck in Anki or anywhere else." />
    </div>
  )
}
