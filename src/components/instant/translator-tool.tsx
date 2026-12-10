'use client'

// AI Translator — text in, translation out, on the owner's AI gateway. The
// language list is the set people actually translate into from this site's
// audience, plus a custom field for everything else. Faithful keeps the
// original structure; natural reads as if written in the target language.
// The draft — text, language, style and the last translation — autosaves to
// localStorage, so a reload never loses a translation that cost quota.

import { useCallback, useState } from 'react'
import { Copy, Check, ArrowUpDown, Eraser } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { copyWithFeedback, downloadBlob, PasteButton, PrivacyStrip, useRunShortcut } from '@/components/instant/instant-kit'
import { AiErrorLine, AiMeter, AiModelLine, AiNotice, AiRunButton, AiSetupCard } from '@/components/instant/ai-panel'
import { callAiTask, AiCallError } from '@/lib/ai-usage'
import { useDraft } from '@/hooks/use-draft'

const MAX_CHARS = 24_000

const SAMPLE_TEXT =
  'The hill station closes to visitors every winter so the forests can recover. This year the reopening was pushed from March to April because the trails were still washed out. Locals say the quieter season brought back birds nobody had seen in years.'

interface TranslatorDraft {
  text: string
  lang: string
  customLang: string
  tone: 'faithful' | 'natural'
  out: string
}

const DEFAULT_DRAFT: TranslatorDraft = {
  text: SAMPLE_TEXT,
  lang: 'Hindi',
  customLang: '',
  tone: 'natural',
  out: '',
}

const LANGUAGES = [
  'English',
  'Hindi',
  'Spanish',
  'French',
  'German',
  'Portuguese',
  'Russian',
  'Arabic',
  'Chinese (Simplified)',
  'Japanese',
  'Korean',
  'Italian',
  'Indonesian',
  'Turkish',
  'Bengali',
  'Tamil',
  'Telugu',
  'Marathi',
  'Urdu',
  'Vietnamese',
  'Thai',
  'Dutch',
  'Polish',
]

export function TranslatorTool() {
  const [draft, setDraft, { reset: resetDraft }] = useDraft<TranslatorDraft>('sow-translator-v1', DEFAULT_DRAFT)
  const { text, lang, customLang, tone, out } = draft
  const [running, setRunning] = useState(false)
  const [error, setError] = useState<AiCallError | null>(null)
  const [copied, setCopied] = useState(false)
  // Provenance of the displayed translation, from the last successful run.
  // Not persisted — after a reload the saved translation simply carries no
  // "Via" caption rather than a stale one.
  const [meta, setMeta] = useState<{ model?: string; provider?: string } | null>(null)

  const target = lang === 'custom' ? customLang.trim() : lang

  const run = useCallback(async () => {
    if (text.trim().length < 2 || target.length < 2) return
    setRunning(true)
    setError(null)
    setCopied(false)
    try {
      const result = await callAiTask('translate', { text, target, tone })
      setDraft((d) => ({ ...d, out: result.text }))
      setMeta({ model: result.model, provider: result.provider })
    } catch (err) {
      setError(err instanceof AiCallError ? err : new AiCallError('Something went wrong.', 'error'))
    } finally {
      setRunning(false)
    }
  }, [text, target, tone, setDraft])

  const swap = useCallback(() => {
    setDraft((d) => (d.out.trim() ? { ...d, text: d.out, out: '' } : d))
    // The translation leaves the output box, so its provenance goes too.
    setMeta(null)
  }, [setDraft])

  const clearAll = useCallback(() => {
    resetDraft()
    setError(null)
    setCopied(false)
    setMeta(null)
  }, [resetDraft])

  const overCap = text.length > MAX_CHARS
  const ready = text.trim().length >= 2 && target.length >= 2 && !overCap
  const labelCls = 'text-xs font-medium text-muted-foreground'

  useRunShortcut(() => {
    if (ready) void run()
  })

  return (
    <div>
      <AiSetupCard />
      <div className="flex flex-wrap items-center gap-2">
        <AiMeter />
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <div>
          <Label htmlFor="tr-lang" className={labelCls}>Translate into</Label>
          <select
            id="tr-lang"
            value={lang}
            onChange={(e) => {
              const v = e.target.value
              setDraft((d) => ({ ...d, lang: v }))
            }}
            className="mt-1.5 h-10 w-full rounded-md border bg-background px-3 text-sm"
          >
            {LANGUAGES.map((l) => (
              <option key={l} value={l}>{l}</option>
            ))}
            <option value="custom">Other…</option>
          </select>
        </div>
        {lang === 'custom' && (
          <div>
            <Label htmlFor="tr-custom" className={labelCls}>Language name</Label>
            <input
              id="tr-custom"
              value={customLang}
              onChange={(e) => {
                const v = e.target.value
                setDraft((d) => ({ ...d, customLang: v }))
              }}
              placeholder="e.g. Kannada"
              className="mt-1.5 h-10 w-full rounded-md border bg-background px-3 text-sm"
            />
          </div>
        )}
        <div>
          <Label htmlFor="tr-tone" className={labelCls}>Style</Label>
          <select
            id="tr-tone"
            value={tone}
            onChange={(e) => {
              const v = e.target.value as 'faithful' | 'natural'
              setDraft((d) => ({ ...d, tone: v }))
            }}
            className="mt-1.5 h-10 w-full rounded-md border bg-background px-3 text-sm"
          >
            <option value="natural">Natural — reads natively</option>
            <option value="faithful">Faithful — mirrors the original</option>
          </select>
        </div>
      </div>

      <div className="mt-4 grid gap-3 lg:grid-cols-2">
        <div>
          <div className="flex items-center gap-1">
            <Label htmlFor="tr-in" className={labelCls}>Your text</Label>
            <PasteButton target="your text" onPaste={(t) => setDraft((d) => ({ ...d, text: t }))} />
          </div>
          <Textarea
            id="tr-in"
            dir="auto"
            value={text}
            onChange={(e) => {
              const v = e.target.value
              setDraft((d) => ({ ...d, text: v }))
            }}
            placeholder="Paste or type anything — paragraphs, lists, a whole page"
            aria-label="Text to translate"
            className="mt-1.5 min-h-44 text-sm"
          />
          <p className={`mt-1 text-xs ${overCap ? 'text-destructive' : 'text-muted-foreground'}`}>
            {text.length.toLocaleString()} / {MAX_CHARS.toLocaleString()} characters
            {overCap ? ' — trim it down a little' : ''}
          </p>
        </div>
        <div
          role="status"
          aria-live="polite"
          aria-busy={running}
        >
          <div className="flex items-center justify-between">
            <Label htmlFor="tr-out" className={labelCls}>Translation{target ? ` · ${target}` : ''}</Label>
            {out && (
              <Button type="button" variant="ghost" size="sm" className="h-9 gap-1.5 text-xs" onClick={swap}>
                <ArrowUpDown className="size-3.5" aria-hidden="true" /> Use as source
              </Button>
            )}
          </div>
          <Textarea
            id="tr-out"
            dir="auto"
            value={out}
            readOnly
            placeholder={running ? 'Translating…' : 'The translation lands here'}
            aria-label="Translation result"
            className="mt-1.5 min-h-44 max-h-96 overflow-y-auto bg-muted/30 text-base md:text-sm"
          />
          {out && <AiModelLine model={meta?.model} provider={meta?.provider} />}
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <AiRunButton onClick={() => void run()} running={running} label="Translate" disabled={!ready} />
        <span className="text-xs text-muted-foreground">⌘/Ctrl+Enter to run</span>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={clearAll}
          aria-label="Clear all — reset the text, language choice and the saved translation"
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
            onClick={() => downloadBlob(new Blob([out], { type: 'text/plain' }), `translation-${target.toLowerCase().replace(/\s+/g, '-')}.txt`)}
          >
            Download .txt
          </Button>
        )}
      </div>
      <AiErrorLine error={error} />

      <AiNotice />
      <PrivacyStrip detail="Your input and the last result autosave to this browser's localStorage (key sow-translator-v1) so a reload does not lose them — Clear all wipes both. Only the text you paste travels to the AI provider, once per run — the answers make one stop at ShareOnWeb's server on the way, and nothing is stored there. Your browser could translate offline only by shipping a model per language, which is exactly what this tool saves you from downloading." />
    </div>
  )
}
