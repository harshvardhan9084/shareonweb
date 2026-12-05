'use client'

// AI Translator — text in, translation out, on the owner's AI gateway. The
// language list is the set people actually translate into from this site's
// audience, plus a custom field for everything else. Faithful keeps the
// original structure; natural reads as if written in the target language.

import { useCallback, useState } from 'react'
import { Copy, Check, ArrowUpDown } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { AiErrorLine, AiMeter, AiNotice, AiRunButton, AiSetupCard } from '@/components/instant/ai-panel'
import { callAiTask, AiCallError } from '@/lib/ai-usage'

const MAX_CHARS = 24_000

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
  const [text, setText] = useState('')
  const [lang, setLang] = useState('Hindi')
  const [customLang, setCustomLang] = useState('')
  const [tone, setTone] = useState<'faithful' | 'natural'>('natural')
  const [running, setRunning] = useState(false)
  const [out, setOut] = useState('')
  const [error, setError] = useState<AiCallError | null>(null)
  const [copied, setCopied] = useState(false)

  const target = lang === 'custom' ? customLang.trim() : lang

  const run = useCallback(async () => {
    if (text.trim().length < 2 || target.length < 2) return
    setRunning(true)
    setError(null)
    setCopied(false)
    try {
      const result = await callAiTask('translate', { text, target, tone })
      setOut(result.text)
    } catch (err) {
      setError(err instanceof AiCallError ? err : new AiCallError('Something went wrong.', 'error'))
    } finally {
      setRunning(false)
    }
  }, [text, target, tone])

  const swap = useCallback(() => {
    if (!out.trim()) return
    setText(out)
    setOut('')
  }, [out])

  const overCap = text.length > MAX_CHARS
  const ready = text.trim().length >= 2 && target.length >= 2 && !overCap
  const labelCls = 'text-xs font-medium text-muted-foreground'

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
            onChange={(e) => setLang(e.target.value)}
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
              onChange={(e) => setCustomLang(e.target.value)}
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
            onChange={(e) => setTone(e.target.value as 'faithful' | 'natural')}
            className="mt-1.5 h-10 w-full rounded-md border bg-background px-3 text-sm"
          >
            <option value="natural">Natural — reads natively</option>
            <option value="faithful">Faithful — mirrors the original</option>
          </select>
        </div>
      </div>

      <div className="mt-4 grid gap-3 lg:grid-cols-2">
        <div>
          <Label htmlFor="tr-in" className={labelCls}>Your text</Label>
          <Textarea
            id="tr-in"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Paste or type anything — paragraphs, lists, a whole page"
            aria-label="Text to translate"
            className="mt-1.5 min-h-44 text-sm"
          />
          <p className={`mt-1 text-xs ${overCap ? 'text-destructive' : 'text-muted-foreground'}`}>
            {text.length.toLocaleString()} / {MAX_CHARS.toLocaleString()} characters
            {overCap ? ' — trim it down a little' : ''}
          </p>
        </div>
        <div>
          <div className="flex items-center justify-between">
            <Label htmlFor="tr-out" className={labelCls}>Translation{target ? ` · ${target}` : ''}</Label>
            {out && (
              <Button type="button" variant="ghost" size="sm" className="h-7 gap-1.5 text-xs" onClick={swap}>
                <ArrowUpDown className="size-3.5" aria-hidden="true" /> Use as source
              </Button>
            )}
          </div>
          <Textarea
            id="tr-out"
            value={out}
            readOnly
            placeholder={running ? 'Translating…' : 'The translation lands here'}
            aria-label="Translation result"
            className="mt-1.5 min-h-44 bg-muted/30 text-sm"
          />
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <AiRunButton onClick={() => void run()} running={running} label="Translate" disabled={!ready} />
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
            onClick={() => downloadBlob(new Blob([out], { type: 'text/plain' }), `translation-${target.toLowerCase().replace(/\s+/g, '-')}.txt`)}
          >
            Download .txt
          </Button>
        )}
      </div>
      <AiErrorLine error={error} />

      <AiNotice />
      <PrivacyStrip detail="Only the text you paste travels to the AI provider for the translation — once per run, never stored. Your browser could translate offline only by shipping a model per language, which is exactly what this tool saves you from downloading." />
    </div>
  )
}
