'use client'

// Hashtag Remover — strip hashtags out of pasted text, live, three ways.
//
// What counts as a hashtag is deliberately narrow, because the tool's whole
// job is removing the RIGHT '#'-words and nothing else:
//
//   1. The '#' must sit at a word boundary: start of text, whitespace or an
//      opening bracket before it. That single rule protects URLs — in
//      "example.com/#anchor" the '#' follows a '/', and in
//      "example.com/page#section" it follows a letter, so neither is treated
//      as a hashtag and URL fragments pass untouched (until the optional
//      "also strip URLs" toggle removes whole URLs anyway).
//   2. The tag itself matches /\#[^\s#+]+/ — characters that are not
//      whitespace, not another '#' and not '+', so "#a#b" splits at the
//      second '#' and things like "C#" or "##" never match.
//   3. Trailing sentence punctuation (. , ! ? ; : quotes, closing brackets)
//      is trimmed off the matched tag and stays with the sentence —
//      "#great!" loses only "#great", not the excitement.
//
// Everything is a pure function of the textarea content. The text autosaves
// to this browser's localStorage (key sow-hashtag-remover-draft-v1) so a
// reload keeps it; the mode and the URL toggle persist separately
// (sow-hashtag-remover-settings-v1). Nothing is transmitted.

import { useMemo, useState } from 'react'
import { Check, Copy, Download, Hash } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { PasteButton, PrivacyStrip, copyWithFeedback, downloadBlob } from '@/components/instant/instant-kit'
import { useDraft } from '@/hooks/use-draft'
import { useToolSettings } from '@/hooks/use-tool-settings'

type HashtagMode = 'remove' | 'keep' | 'end'

const MODE_LABELS: Array<[HashtagMode, string]> = [
  ['remove', 'Remove entirely'],
  ['keep', 'Keep the word, drop the #'],
  ['end', 'Move hashtags to the end'],
]

// Module-scope DEFAULTS constant — useToolSettings requires the identity be
// stable (its merge memo depends on it).
const DEFAULTS = {
  mode: 'remove' as HashtagMode,
  stripUrls: false,
}

const DRAFT_KEY = 'sow-hashtag-remover-draft-v1'

// Sample proves the boundary rule in one glance: two URLs with fragments
// survive, "C#" survives, real hashtags (with trailing punctuation) do not.
const SAMPLE_TEXT =
  'Loving the new office view! #firstday #newjob\n' +
  'Full write-up: https://example.com/blog/2024#notes and the FAQ lives at www.example.com/#faq.\n' +
  'We also talked C# and #dotnet at the meetup (see #launch pics, tag #ThrowbackThursday).'

interface HashtagHit {
  /** The tag without its '#' and without trailing punctuation. */
  tag: string
}

interface StripResult {
  result: string
  /** Every removed tag occurrence, in reading order. */
  hits: HashtagHit[]
  urlCount: number
}

// A hashtag match: one boundary character (or the start of the text), then
// '#' and the tag body. The prefix is captured so it can be kept in the
// output; the tag body is group 2.
const HASHTAG_RE = /(^|[\s([{])#([^\s#+]+)/gu

// Trailing sentence punctuation that belongs to the sentence, not the tag.
const TRAILING_PUNCT = /[.,!?;:…'"”’)\]}]+$/u

// A URL: http(s):// or www. up to the next whitespace or quote/angle. Bare
// domains (example.com/page) are left alone — stated on the page.
const URL_RE = /(^|[\s([{])(?:https?:\/\/|www\.)[^\s<>"']+/giu

const URL_TRAILING_PUNCT = /[.,!?;:…)\]}]+$/u

/**
 * Rebuild `text` with the given spans removed, keeping spacing sane:
 * - if the span is sandwiched between two spaces, drop the space before it;
 * - else if a single space follows the span, eat that one instead;
 * - else if a plain space precedes it and the next thing is sentence
 *   punctuation, a newline or the end of the text, drop that space too —
 *   "I love #coffee." becomes "I love." and a line never ends in "…view! ".
 * - otherwise touch nothing.
 */
function rebuild(text: string, spans: Array<{ s: number; e: number }>): string {
  let out = ''
  let cursor = 0
  for (const { s, e } of spans) {
    let start = s
    let end = e
    const before = start > 0 ? text[start - 1] : ''
    const after = text[end] ?? ''
    const punct = after === '.' || after === ',' || after === '!' || after === '?' || after === ';' || after === ':' || after === '…'
    if (before === ' ' && after === ' ') start -= 1
    else if (after === ' ') end += 1
    else if (before === ' ' && (punct || after === '' || after === '\n')) start -= 1
    out += text.slice(cursor, start)
    cursor = end
  }
  return out + text.slice(cursor)
}

/** Remove every URL (when the toggle is on). Returns the new text and how
 *  many URLs went. Trailing sentence punctuation stays behind. */
function stripUrls(text: string): { text: string; count: number } {
  const spans: Array<{ s: number; e: number }> = []
  for (const m of text.matchAll(URL_RE)) {
    const prefixLen = m[1].length
    const start = (m.index ?? 0) + prefixLen
    const raw = m[0].slice(prefixLen)
    const core = raw.replace(URL_TRAILING_PUNCT, '')
    spans.push({ s: start, e: start + core.length })
  }
  return { text: spans.length ? rebuild(text, spans) : text, count: spans.length }
}

/** Remove hashtags according to the mode. Keep-mode keeps the word (and its
 *  boundary character) and only drops '#tag' → 'tag'; remove/end-mode drop
 *  the whole tag with the spacing rules of rebuild(). */
function stripHashtags(text: string, mode: HashtagMode): { text: string; hits: HashtagHit[] } {
  const hits: HashtagHit[] = []
  if (mode === 'keep') {
    // Keep the word: only the '#+' head disappears. The slice stops at the
    // '#', the trimmed core is written in its place, and any trailing
    // punctuation (not part of the tag) is picked up naturally as text.
    let out = ''
    let cursor = 0
    for (const m of text.matchAll(HASHTAG_RE)) {
      const prefixLen = m[1].length
      const hashPos = (m.index ?? 0) + prefixLen
      const core = m[2].replace(TRAILING_PUNCT, '')
      out += text.slice(cursor, hashPos) + core
      cursor = hashPos + 1 + core.length
      hits.push({ tag: core })
    }
    return { text: cursor > 0 ? out + text.slice(cursor) : text, hits }
  }

  // remove / end: collect spans of "#core" (punctuation excluded) and drop
  // them with the shared spacing rules.
  const spans: Array<{ s: number; e: number }> = []
  for (const m of text.matchAll(HASHTAG_RE)) {
    const prefixLen = m[1].length
    const tagStart = (m.index ?? 0) + prefixLen
    const core = m[2].replace(TRAILING_PUNCT, '')
    spans.push({ s: tagStart, e: tagStart + 1 + core.length })
    hits.push({ tag: core })
  }
  let result = spans.length ? rebuild(text, spans) : text
  if (mode === 'end' && hits.length > 0) {
    // The block joins every removed tag in reading order after one blank
    // line; the cleaned text is trimmed so the block does not ride on stray
    // trailing whitespace. Duplicates are kept — the tool moves, it does not
    // editorialize.
    const block = hits.map((h) => `#${h.tag}`).join(' ')
    result = result.trimEnd()
    result = result ? `${result}\n\n${block}` : block
  }
  return { text: result, hits }
}

export function HashtagRemoverTool() {
  const [draft, setDraft] = useDraft<{ text: string }>(DRAFT_KEY, { text: SAMPLE_TEXT })
  const text = draft.text
  const setText = (v: string) => setDraft((d) => ({ ...d, text: v.replace(/\r\n?/g, '\n') }))
  const [settings, set] = useToolSettings('hashtag-remover', DEFAULTS)
  const { mode, stripUrls: stripUrlsOn } = settings
  const [copied, setCopied] = useState(false)

  const result = useMemo(() => {
    // URLs first, hashtags second — each pass runs on the output of the one
    // before, so a hashtag that only existed inside a removed URL cannot be
    // double-counted, and boundaries re-check against the real neighbors.
    let work = text
    let urlCount = 0
    if (stripUrlsOn) {
      const u = stripUrls(work)
      work = u.text
      urlCount = u.count
    }
    const h = stripHashtags(work, mode)
    return { result: h.text, hits: h.hits, urlCount }
  }, [text, mode, stripUrlsOn])

  const uniqueTags = useMemo(() => {
    const counts = new Map<string, number>()
    for (const h of result.hits) counts.set(h.tag, (counts.get(h.tag) ?? 0) + 1)
    return [...counts.entries()]
  }, [result.hits])

  async function copyOut() {
    const ok = await copyWithFeedback(result.result)
    if (ok) {
      setCopied(true)
      setTimeout(() => setCopied(false), 1600)
    }
  }

  return (
    <div>
      <div className="mb-1.5 flex items-center gap-1">
        <Label htmlFor="hashtag-remover-input">Your text</Label>
        <PasteButton target="the hashtag remover" onPaste={setText} />
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="ml-auto min-h-[44px]"
          data-testid="hashtag-remover-sample"
          onClick={() => setText(SAMPLE_TEXT)}
          title="Loads a built-in sample with URLs, C# and real hashtags — nothing is fetched"
        >
          <Hash className="size-3.5" aria-hidden="true" /> Try a sample
        </Button>
      </div>
      <Textarea
        id="hashtag-remover-input"
        data-testid="hashtag-remover-input"
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Paste a caption, post or paragraph — hashtags are removed live as you type."
        aria-label="Text to remove hashtags from"
        className="min-h-40 text-sm"
      />

      <div className="mt-4 flex flex-wrap items-end gap-x-6 gap-y-3">
        <div className="min-w-56">
          <Label htmlFor="hashtag-remover-mode" className="text-xs text-muted-foreground">
            What happens to the hashtags
          </Label>
          <Select value={mode} onValueChange={(v) => set({ mode: v as HashtagMode })}>
            <SelectTrigger id="hashtag-remover-mode" data-testid="hashtag-remover-mode" className="mt-1.5 min-h-[44px] w-full sm:w-72">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {MODE_LABELS.map(([value, label]) => (
                <SelectItem key={value} value={value}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex items-center gap-2 pb-1.5">
          <Switch
            id="hashtag-remover-urls"
            data-testid="hashtag-remover-strip-urls"
            checked={stripUrlsOn}
            onCheckedChange={(v) => set({ stripUrls: v })}
            aria-label="Also strip URLs"
          />
          <Label htmlFor="hashtag-remover-urls" className="text-sm font-normal">
            Also strip URLs (http(s):// or www.)
          </Label>
        </div>
      </div>

      <div className="mt-4" role="status" aria-live="polite">
        <div className="mb-1.5 flex flex-wrap items-center gap-x-3 gap-y-1">
          <Label htmlFor="hashtag-remover-output" className="text-sm font-medium">
            After (live)
          </Label>
          <span className="text-xs text-muted-foreground" data-testid="hashtag-remover-count">
            {result.hits.length} hashtag{result.hits.length === 1 ? '' : 's'} removed
            {stripUrlsOn ? ` · ${result.urlCount} URL${result.urlCount === 1 ? '' : 's'} removed` : ''}
          </span>
        </div>
        <Textarea
          id="hashtag-remover-output"
          data-testid="hashtag-remover-output"
          readOnly
          value={result.result}
          aria-label="Text after removing hashtags"
          className="min-h-40 bg-muted/30 font-mono text-sm"
        />

        {uniqueTags.length > 0 && (
          <div className="mt-3">
            <p className="text-xs text-muted-foreground">
              Removed tags ({uniqueTags.length} unique of {result.hits.length} occurrences):
            </p>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {uniqueTags.slice(0, 50).map(([tag, count]) => (
                <span
                  key={tag}
                  className="rounded-full border bg-muted/50 px-2.5 py-1 text-xs font-medium"
                  data-testid="hashtag-remover-tag"
                >
                  #{tag}
                  {count > 1 && <span className="ml-1 text-muted-foreground">×{count}</span>}
                </span>
              ))}
              {uniqueTags.length > 50 && (
                <span className="text-xs text-muted-foreground">and {uniqueTags.length - 50} more unique tags…</span>
              )}
            </div>
          </div>
        )}

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <Button size="sm" className="min-h-[44px]" data-testid="hashtag-remover-copy" onClick={copyOut} disabled={!result.result}>
            {copied ? <Check className="size-3.5 text-primary" aria-hidden="true" /> : <Copy className="size-3.5" aria-hidden="true" />}
            {copied ? 'Copied' : 'Copy result'}
          </Button>
          <Button
            size="sm"
            variant="outline"
            className="min-h-[44px]"
            data-testid="hashtag-remover-download"
            onClick={() => {
              downloadBlob(new Blob([result.result], { type: 'text/plain;charset=utf-8' }), 'hashtags-removed.txt')
              toast.success('Downloaded hashtags-removed.txt')
            }}
            disabled={!result.result}
          >
            <Download className="size-3.5" aria-hidden="true" /> Download .txt
          </Button>
        </div>

        <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
          A tag counts as a hashtag only when its # sits at a word boundary — after a space, the start of the text or
          an opening bracket. That is why example.com/#anchor and example.com/page#section keep their fragments and C#
          stays whole. Trailing punctuation (. , ! ? ;) is treated as the sentence&rsquo;s, not the tag&rsquo;s, so
          &ldquo;#great!&rdquo; keeps the exclamation mark. In keep-word mode only the # goes; in end-mode the removed
          tags join after one blank line, in reading order, duplicates included.
        </p>
      </div>

      <PrivacyStrip detail="Your text autosaves on this device (a localStorage draft, key sow-hashtag-remover-draft-v1) so an accidental reload keeps it; the mode and URL toggle persist separately (sow-hashtag-remover-settings-v1). Everything runs in this tab — nothing is transmitted or logged anywhere." />
    </div>
  )
}
