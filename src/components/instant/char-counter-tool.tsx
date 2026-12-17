'use client'

// Char Counter — one textarea, ten platform limit rows, live as you type. The
// SMS row is the honest one: real GSM 03.38 detection (basic charset at one
// unit, extension table at two), falling back to UCS-2 segmentation (70/67)
// the moment any character falls outside GSM-7. Platform limits are stated as
// publicly documented and change often — the footnote under the table says
// exactly that.

import { useMemo, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { PasteButton, PrivacyStrip } from '@/components/instant/instant-kit'
import { useDraft } from '@/hooks/use-draft'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { cn } from '@/lib/utils'

const DRAFT_KEY = 'sow-char-counter-draft-v1'

// ---------------------------------------------------------------------------
// GSM 03.38 — the real segmentation rules.
//
// GSM-7 basic charset: one unit per character. The extension table (ESC-
// prefixed: ^ { } [ ] ~ | \ and €, plus form feed) costs TWO units per
// character. Any character outside both tables — an emoji, a curly quote, an
// em dash — switches the whole message to UCS-2: 70 units per single segment,
// 67 once concatenated. GSM-7 packs 160 per single segment, 153 concatenated.
// ---------------------------------------------------------------------------
const GSM_BASIC = new Set<string>([
  '@', '£', '$', '¥', 'è', 'é', 'ù', 'ì', 'ò', 'Ç', '\n', 'Ø', 'ø', '\r', 'Å', 'å',
  'Δ', '_', 'Φ', 'Γ', 'Λ', 'Ω', 'Π', 'Ψ', 'Σ', 'Θ', 'Ξ', 'Æ', 'æ', 'ß', 'É',
  ' ', '!', '"', '#', '¤', '%', '&', "'", '(', ')', '*', '+', ',', '-', '.', '/',
  '0', '1', '2', '3', '4', '5', '6', '7', '8', '9',
  ':', ';', '<', '=', '>', '?', '¡',
  'A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M', 'N', 'O', 'P',
  'Q', 'R', 'S', 'T', 'U', 'V', 'W', 'X', 'Y', 'Z',
  'Ä', 'Ö', 'Ñ', 'Ü', '§', '¿',
  'a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j', 'k', 'l', 'm', 'n', 'o', 'p',
  'q', 'r', 's', 't', 'u', 'v', 'w', 'x', 'y', 'z',
  'ä', 'ö', 'ñ', 'ü', 'à',
])

const GSM_EXTENDED = new Set<string>(['\u000C', '^', '{', '}', '\\', '[', ']', '~', '|', '€'])

const GSM_SINGLE = 160
const GSM_MULTI = 153
const UCS2_SINGLE = 70
const UCS2_MULTI = 67

interface SmsStats {
  encoding: 'GSM-7' | 'UCS-2'
  units: number
  segments: number
  segSize: number
  extended: number
}

function smsStats(text: string): SmsStats {
  let units = 0
  let extended = 0
  for (const ch of text) {
    const cp = ch.codePointAt(0) ?? 0
    if (cp > 0xffff) {
      // Anything outside the BMP cannot be GSM-7 → UCS-2 for the whole message.
      const u16 = text.length // UTF-16 code units — what UCS-2 segmentation counts
      const segSize = u16 <= UCS2_SINGLE ? UCS2_SINGLE : UCS2_MULTI
      return { encoding: 'UCS-2', units: u16, segments: u16 === 0 ? 0 : Math.ceil(u16 / segSize), segSize, extended: 0 }
    }
    if (GSM_BASIC.has(ch)) units += 1
    else if (GSM_EXTENDED.has(ch)) {
      units += 2
      extended += 1
    } else {
      const u16 = text.length
      const segSize = u16 <= UCS2_SINGLE ? UCS2_SINGLE : UCS2_MULTI
      return { encoding: 'UCS-2', units: u16, segments: u16 === 0 ? 0 : Math.ceil(u16 / segSize), segSize, extended: 0 }
    }
  }
  const segSize = units <= GSM_SINGLE ? GSM_SINGLE : GSM_MULTI
  return { encoding: 'GSM-7', units, segments: units === 0 ? 0 : Math.ceil(units / segSize), segSize, extended }
}

function smsPreview(s: SmsStats): string {
  const parts: string[] = []
  if (s.units === 0) return `${s.encoding} · 0 of ${s.encoding === 'GSM-7' ? GSM_SINGLE : UCS2_SINGLE} units`
  parts.push(s.encoding)
  parts.push(`${s.units} unit${s.units === 1 ? '' : 's'}`)
  parts.push(s.segments > 1 ? `${s.segments} segments × ${s.segSize}` : '1 segment')
  parts.push(`${s.segments * s.segSize - s.units} left in segment ${Math.max(1, s.segments)}`)
  if (s.extended > 0) {
    parts.push(`includes ${s.extended} extended-table character${s.extended === 1 ? '' : 's'} (each counts as two)`)
  }
  return parts.join(', ')
}

// ---------------------------------------------------------------------------
// Platform rows. Limits are as publicly documented; the footnote repeats it.
// ---------------------------------------------------------------------------
type RowKey =
  | 'x'
  | 'sms'
  | 'metaTitle'
  | 'metaDescription'
  | 'instagram'
  | 'linkedin'
  | 'youtubeTitle'
  | 'youtubeDescription'
  | 'pinterest'
  | 'reddit'

interface RowDef {
  key: RowKey
  name: string
  limit: number
}

const ROWS: RowDef[] = [
  { key: 'x', name: 'X / Twitter post', limit: 280 },
  { key: 'sms', name: 'SMS (per segment)', limit: GSM_SINGLE },
  { key: 'metaTitle', name: 'Meta title', limit: 60 },
  { key: 'metaDescription', name: 'Meta description', limit: 155 },
  { key: 'instagram', name: 'Instagram caption', limit: 2200 },
  { key: 'linkedin', name: 'LinkedIn post', limit: 3000 },
  { key: 'youtubeTitle', name: 'YouTube title', limit: 100 },
  { key: 'youtubeDescription', name: 'YouTube description', limit: 5000 },
  { key: 'pinterest', name: 'Pinterest description', limit: 500 },
  { key: 'reddit', name: 'Reddit title', limit: 300 },
]

// Control settings (sow-char-counter-settings-v1): which rows are shown. All
// on by default; toggling writes the complete rows object, so partial restore
// from the settings hook always lands a valid shape.
interface CharCounterSettings {
  rows: Record<RowKey, boolean>
}

const DEFAULTS: CharCounterSettings = {
  rows: {
    x: true,
    sms: true,
    metaTitle: true,
    metaDescription: true,
    instagram: true,
    linkedin: true,
    youtubeTitle: true,
    youtubeDescription: true,
    pinterest: true,
    reddit: true,
  },
}

// Sample — a release announcement sized so some rows sit under their limits
// and others run over, with an em dash and a curly apostrophe that push the
// SMS row to UCS-2 where the segmentation is visible immediately.
const SAMPLE =
  'Notes export, take two: everything you keep now leaves the app the way it arrived, comments, timestamps and all. Search is faster because the index rebuilds while you type, and the reading view finally respects your margins. If a file fails to export, the panel retries once, then tells you exactly which request failed. That’s the whole release. Small, honest, done. Go update.'

interface CharCounterDraft {
  text: string
}

interface LimitRowProps {
  idKey: RowKey
  name: string
  used: number
  limit: number
  /** SMS-style row: going over the single-segment limit splits and bills per
   *  segment instead of failing — shown as splits, never as an error. */
  splits?: boolean
}

function LimitRow({ idKey, name, used, limit, splits = false }: LimitRowProps) {
  const over = used > limit
  const remaining = limit - used
  const width = Math.min(100, limit > 0 ? (used / limit) * 100 : 0)
  return (
    <div className="rounded-lg border bg-background px-3 py-2.5" data-testid={`char-counter-row-${idKey}`}>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <p className="text-sm font-medium">{name}</p>
        <p className="ml-auto text-xs tabular-nums text-muted-foreground">
          {used.toLocaleString('en-US')}/{limit.toLocaleString('en-US')} ·{' '}
          {splits && over ? (
            <span>
              splits into {Math.ceil(used / limit)} segments
            </span>
          ) : over ? (
            <span className="font-medium text-destructive">over by {(used - limit).toLocaleString('en-US')}</span>
          ) : (
            <span>{remaining.toLocaleString('en-US')} left</span>
          )}
        </p>
      </div>
      <div className="mt-2 h-1.5 rounded-full bg-muted" aria-hidden="true">
        <div
          className={cn('h-full w-full origin-left rounded-full transition-transform motion-reduce:transition-none', over && !splits ? 'bg-destructive' : 'bg-primary')}
          style={{ transform: `scaleX(${Math.min(Math.max(width, 0), 100) / 100})` }}
        />
      </div>
      {over && !splits && (
        <p className="mt-1.5 text-xs font-medium text-destructive">
          over; trim {(used - limit).toLocaleString('en-US')} character{used - limit === 1 ? '' : 's'} to fit
        </p>
      )}
    </div>
  )
}

export function CharCounterTool() {
  // The text autosaves as a draft; the row visibility persists as settings —
  // both keys are named in the PrivacyStrip below.
  const [draft, setDraft] = useDraft<CharCounterDraft>(DRAFT_KEY, { text: '' })
  const [settings, set] = useToolSettings<CharCounterSettings>('char-counter', DEFAULTS)
  const text = draft.text
  // Single ingestion point: every writer folds CRLF to LF exactly once, the
  // same doctrine as text-tool.
  const setText = (v: string) => setDraft((d) => ({ ...d, text: v.replace(/\r\n?/g, '\n') }))

  // Plain code-point count — the same number every row consumes.
  const chars = useMemo(() => [...text].length, [text])
  const sms = useMemo(() => smsStats(text), [text])

  const visibleRows = ROWS.filter((r) => settings.rows[r.key])

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-1">
          <Label htmlFor="char-counter-input">Your text</Label>
          <PasteButton target="the char counter" onPaste={setText} />
        </div>
        <div className="ml-auto flex items-center gap-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="min-h-[44px]"
            data-testid="char-counter-sample"
            onClick={() => setText(SAMPLE)}
          >
            Try a sample
          </Button>
          {text && (
            <Button type="button" variant="ghost" size="sm" className="min-h-[44px]" onClick={() => setText('')}>
              Clear
            </Button>
          )}
        </div>
      </div>
      <Textarea
        id="char-counter-input"
        data-testid="char-counter-input"
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Paste or type the post, title or message; every row below updates live as you type."
        aria-label="Text to count"
        className="min-h-36 text-sm"
      />
      <p className="text-xs tabular-nums text-muted-foreground" role="status" aria-live="polite">
        {chars.toLocaleString('en-US')} characters (code points)
      </p>

      <div role="status" aria-live="polite" data-testid="char-counter-rows" className="space-y-2.5">
        {visibleRows.length === 0 ? (
          <p className="rounded-lg border bg-card px-4 py-3 text-sm text-muted-foreground">
            All rows are hidden; tick at least one platform under &ldquo;Rows shown&rdquo; below.
          </p>
        ) : (
          visibleRows.map((r) =>
            r.key === 'sms' ? (
              <div key="sms" className="space-y-1">
                <LimitRow idKey="sms" name={r.name} used={sms.units} limit={sms.encoding === 'GSM-7' ? GSM_SINGLE : UCS2_SINGLE} splits />
                <p className="px-3 text-xs leading-relaxed text-muted-foreground" data-testid="char-counter-sms-preview">
                  {smsPreview(sms)}
                </p>
              </div>
            ) : (
              <LimitRow key={r.key} idKey={r.key} name={r.name} used={chars} limit={r.limit} />
            ),
          )
        )}
      </div>

      <p className="text-xs leading-relaxed text-muted-foreground" data-testid="char-counter-footnote">
        {FOOTNOTE}
      </p>

      <div className="rounded-xl border bg-card p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold">Rows shown</h2>
          <span className="text-xs text-muted-foreground">remembered in this browser</span>
        </div>
        <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1" role="group" aria-label="Which platform rows to show">
          {ROWS.map((r) => (
            <label
              key={r.key}
              htmlFor={`char-counter-show-${r.key}`}
              className="flex min-h-[44px] items-center gap-2 text-sm"
            >
              <Checkbox
                id={`char-counter-show-${r.key}`}
                data-testid={`char-counter-show-${r.key}`}
                checked={settings.rows[r.key]}
                onCheckedChange={(v) => {
                  // Index a typed copy (not a computed-key literal) so the
                  // patch stays a strict Record<RowKey, boolean>.
                  const rows = { ...settings.rows }
                  rows[r.key] = v === true
                  set({ rows })
                }}
                aria-label={`Show the ${r.name} row`}
              />
              {r.name}
            </label>
          ))}
        </div>
      </div>

      <PrivacyStrip detail="Every count runs in this tab as you type; the text never leaves this page. Your text autosaves to this browser only (a localStorage draft, sow-char-counter-draft-v1) and your row choices in sow-char-counter-settings-v1; Clear wipes the draft." />
    </div>
  )
}

// Kept as a string constant: it contains braces that must not meet the JSX
// text parser, and the honesty belongs verbatim on the page.
const FOOTNOTE =
  'Limits are as publicly documented: platforms change them, and these are plain character counts (code points), not the weighted schemes some composers apply to links, mentions or non-Latin scripts; the composer has the final word. SMS follows GSM 03.38: GSM-7 packs 160 characters into a single segment (153 once concatenated); one character outside GSM-7 (an emoji, a curly quote, an em dash) switches the message to UCS-2 at 70 per segment (67 concatenated); extended-table characters (^ { } [ ] ~ | \\ and €) each cost two units.'
