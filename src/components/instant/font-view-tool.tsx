'use client'

// Font Preview — load one font file with the browser's own FontFace API and
// look at it: a size waterfall, weight/italic/color controls, and a coverage
// probe that estimates which scripts the font actually carries.
//
// How the load works, honestly: the file is wrapped in an object URL, handed
// to `new FontFace('sow-font-preview', url(...))`, loaded, and added to
// document.fonts. The object URL is revoked on file change and unmount, and
// the previous face is removed from the document font set before a new one is
// added. A load failure surfaces the real DOMException message — no polite
// invented wording. The format sniff reads magic bytes (00 01 00 00 TrueType,
// "OTTO" CFF, "wOFF", "wOF2", "ttcf" collection) and reports an
// extension/bytes mismatch honestly; woff2 decoding is the browser's job, the
// sniff only labels it.
//
// The coverage probe is measure-based: for each code point, canvas measureText
// widths are compared with and without the preview family in the font list
// (against monospace AND serif references, so a metric coincidence with one
// reference is not enough to call a glyph missing). This is an estimate —
// measure-based probing can misreport some complex scripts (Devanagari
// conjuncts, contextual Arabic forms), and the page says so next to the
// results.
//
// DELIBERATE EXCEPTION — no sample button: a font file cannot be meaningfully
// synthesized in a tab (real outlines are weeks of specialized work), so this
// tool ships with a strong empty state instead of a fake font. That decision
// is documented here and in the registry fragment's deviceNote.
//
// Nothing is fetched; nothing is uploaded. Controls persist under
// sow-font-view-settings-v1; the font file never persists.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { CircleSlash, FileSearch, Loader2, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { DropZone, PrivacyStrip, formatBytes } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

// ------------------------------------------------------------------ limits ---

const MAX_BYTES = 50 * 1024 * 1024
const FAMILY = 'sow-font-preview'

const SIZES = [12, 14, 16, 20, 24, 32, 48, 64]
const WEIGHTS = [100, 200, 300, 400, 500, 600, 700, 800, 900]

const DEFAULT_TEXT = 'The quick brown fox jumps over the lazy dog'
const DIGITS_ROW = '0123456789 — 3.14159 · ?!@#'

// ------------------------------------------------------------------- sniff ---

type FontKind = 'truetype' | 'cff' | 'woff' | 'woff2' | 'collection' | 'unknown'

interface Sniff {
  kind: FontKind
  label: string
  expectedExt: string
  note?: string
}

function sniffFont(b: Uint8Array<ArrayBuffer>): Sniff {
  const tag = (off: number, len: number): string =>
    Array.from(b.subarray(off, off + len), (v) => String.fromCharCode(v)).join('')
  if (b.length >= 4 && b[0] === 0x00 && b[1] === 0x01 && b[2] === 0x00 && b[3] === 0x00) {
    return { kind: 'truetype', label: 'TrueType outlines (glyf)', expectedExt: 'ttf' }
  }
  if (tag(0, 4) === 'OTTO') {
    return { kind: 'cff', label: 'OpenType with CFF outlines', expectedExt: 'otf' }
  }
  if (tag(0, 4) === 'wOFF') {
    return { kind: 'woff', label: 'WOFF 1 wrapper', expectedExt: 'woff' }
  }
  if (tag(0, 4) === 'wOF2') {
    return { kind: 'woff2', label: 'WOFF 2 wrapper (browser decodes it)', expectedExt: 'woff2' }
  }
  if (tag(0, 4) === 'ttcf') {
    return {
      kind: 'collection',
      label: 'TrueType collection (a font bundle)',
      expectedExt: 'ttc',
      note: 'A collection holds several fonts. Some browsers load only its first face through the FontFace API — treat any preview as the first face, not the whole bundle.',
    }
  }
  return { kind: 'unknown', label: 'No known font magic', expectedExt: '?' }
}

// ---------------------------------------------------------------- coverage ---

interface CoverageSet {
  id: string
  label: string
  chars: string[]
}

function rangeChars(from: number, to: number): string[] {
  const out: string[] = []
  for (let c = from; c <= to; c++) out.push(String.fromCodePoint(c))
  return out
}

const COVERAGE_SETS: CoverageSet[] = [
  { id: 'latin-basic', label: 'Basic Latin — letters', chars: [...rangeChars(0x41, 0x5a), ...rangeChars(0x61, 0x7a)] },
  { id: 'latin-1', label: 'Latin-1 Supplement', chars: rangeChars(0xa1, 0xff) },
  { id: 'latin-ext-a', label: 'Latin Extended-A', chars: rangeChars(0x100, 0x17f) },
  {
    id: 'greek',
    label: 'Greek and Coptic (letters)',
    chars: [...rangeChars(0x391, 0x3a1), ...rangeChars(0x3a3, 0x3a9), ...rangeChars(0x3b1, 0x3c9)],
  },
  { id: 'cyrillic', label: 'Cyrillic (core)', chars: [...rangeChars(0x410, 0x44f), '\u0451'] },
  { id: 'devanagari', label: 'Devanagari (base letters)', chars: rangeChars(0x905, 0x939) },
  {
    id: 'cjk',
    label: 'CJK sample — 20 common characters',
    chars: [...'\u65e5\u4e00\u4eba\u56fd\u4e2d\u5927\u6642\u672c\u5e02\u6771\u897f\u5e74\u6708\u706b\u6c34\u6728\u91d1\u571f\u7a7a\u767d'],
  },
  { id: 'digits', label: 'Digits', chars: [...'0123456789'] },
  { id: 'punct', label: 'Punctuation', chars: [...'!"#$%&\'()*+,-./:;<=>?@[\\]^_`{|}~\u2018\u2019\u201c\u201d\u2013\u2014\u2026'] },
]

interface SetResult {
  id: string
  label: string
  total: number
  present: number
  missingSample: Array<{ cp: number; char: string }>
}

/** Measure-based glyph presence: the code point is drawn twice — once with
 *  the preview family first in the list, once without it — against both a
 *  monospace and a serif reference. If neither reference shows a difference,
 *  the preview family almost certainly rendered nothing and the fallback
 *  supplied the glyph. */
function glyphPresent(ctx: CanvasRenderingContext2D, ch: string): boolean {
  const size = 48
  ctx.font = `${size}px "${FAMILY}", monospace`
  const wMixMono = ctx.measureText(ch).width
  ctx.font = `${size}px monospace`
  const wMono = ctx.measureText(ch).width
  ctx.font = `${size}px "${FAMILY}", serif`
  const wMixSerif = ctx.measureText(ch).width
  ctx.font = `${size}px serif`
  const wSerif = ctx.measureText(ch).width
  return Math.abs(wMixMono - wMono) > 0.5 || Math.abs(wMixSerif - wSerif) > 0.5
}

function probeCoverage(): SetResult[] {
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')
  if (!ctx) return COVERAGE_SETS.map((s) => ({ id: s.id, label: s.label, total: s.chars.length, present: 0, missingSample: [] }))
  return COVERAGE_SETS.map((set) => {
    let present = 0
    const missingSample: Array<{ cp: number; char: string }> = []
    for (const ch of set.chars) {
      if (glyphPresent(ctx, ch)) {
        present += 1
      } else if (missingSample.length < 6) {
        missingSample.push({ cp: ch.codePointAt(0) ?? 0, char: ch })
      }
    }
    return { id: set.id, label: set.label, total: set.chars.length, present, missingSample }
  })
}

// ---------------------------------------------------------------- settings --

interface FontViewSettings {
  text: string
  weight: number
  italic: boolean
  textColor: string
  stageColor: string
}

const LIGHT_TEXT = '#18181b'
const LIGHT_STAGE = '#ffffff'
const DARK_TEXT = '#fafafa'
const DARK_STAGE = '#09090b'

const DEFAULTS: FontViewSettings = {
  text: DEFAULT_TEXT,
  weight: 400,
  italic: false,
  textColor: LIGHT_TEXT,
  stageColor: LIGHT_STAGE,
}

// ------------------------------------------------------------------ the tool --

interface LoadedFont {
  face: FontFace
  url: string
  sniff: Sniff
  bytes: number
  ext: string
  mismatch: string | null
}

export function FontViewTool() {
  const [settings, setSettings] = useToolSettings<FontViewSettings>('font-view', DEFAULTS)
  const [loaded, setLoaded] = useState<LoadedFont | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [coverage, setCoverage] = useState<SetResult[] | null>(null)
  const [probing, setProbing] = useState(false)

  const faceRef = useRef<FontFace | null>(null)
  const urlRef = useRef<string | null>(null)

  const releaseFont = useCallback(() => {
    if (faceRef.current) {
      try {
        document.fonts.delete(faceRef.current)
      } catch {
        /* already gone */
      }
      faceRef.current = null
    }
    if (urlRef.current) {
      URL.revokeObjectURL(urlRef.current)
      urlRef.current = null
    }
  }, [])

  useEffect(() => releaseFont, [releaseFont])

  const handleFile = useCallback(
    (file: File) => {
      setError(null)
      setCoverage(null)
      const ext = (file.name.match(/\.([a-z0-9]+)$/i)?.[1] ?? '').toLowerCase()
      if (!/^(ttf|otf|woff|woff2|ttc)$/.test(ext) && !file.type.startsWith('font/')) {
        setError(
          `"${file.name}" does not look like a font — this page reads .ttf, .otf, .woff and .woff2 files (a .ttc collection is named honestly if its bytes say so).`,
        )
        return
      }
      if (file.size > MAX_BYTES) {
        setError(
          `"${file.name}" is ${formatBytes(file.size)} — the cap here is 50 MB, because the whole file is held in this tab\u2019s memory.`,
        )
        return
      }
      setLoading(true)
      window.setTimeout(() => {
        file
          .arrayBuffer()
          .then((buf) => {
            const bytes = new Uint8Array(buf)
            const sniff = sniffFont(bytes)
            const mismatch =
              sniff.expectedExt !== '?' && ext && sniff.expectedExt !== ext
                ? `Extension .${ext} says one thing, magic bytes say ${sniff.label} — the bytes win.`
                : null
            releaseFont()
            const url = URL.createObjectURL(file)
            urlRef.current = url
            const face = new FontFace(FAMILY, `url(${url})`)
            return face.load().then(() => {
              document.fonts.add(face)
              faceRef.current = face
              setLoaded({ face, url, sniff, bytes: bytes.length, ext, mismatch })
              setLoading(false)
              // Coverage probe: run after the face is in the document font
              // set, deferred a tick so the descriptor paints first.
              setProbing(true)
              window.setTimeout(() => {
                try {
                  setCoverage(probeCoverage())
                } finally {
                  setProbing(false)
                }
              }, 30)
            })
          })
          .catch((e: unknown) => {
            releaseFont()
            setLoading(false)
            const message = e instanceof DOMException ? e.message : e instanceof Error ? e.message : 'unknown error'
            setError(
              `The font did not load: ${message}. That message comes from the browser itself — common causes are corrupt tables, an unsupported outline flavor, or a .ttc collection this browser refuses to open this way.`,
            )
          })
      }, 0)
    },
    [releaseFont],
  )

  function clearAll() {
    releaseFont()
    setLoaded(null)
    setCoverage(null)
    setError(null)
    setLoading(false)
  }

  const stageStyle = useMemo(
    () => ({ backgroundColor: settings.stageColor, color: settings.textColor }),
    [settings.stageColor, settings.textColor],
  )

  const weightNote =
    loaded != null && settings.weight !== 400
      ? `Weight ${settings.weight} — for a static font this look is SYNTHESIZED by the browser (it fakes the axis by smearing or thinning the one outline set it has). Only a variable font applies a true weight axis.`
      : null
  const italicNote = loaded != null && settings.italic
    ? 'Italic — same honesty: unless this file carries real italic outlines, the browser slants the upright ones and calls it italic.'
    : null

  return (
    <div>
      {!loaded && !loading ? (
        <div>
          <DropZone
            onFiles={(files) => {
              const f = files[0]
              if (f) handleFile(f)
            }}
            accept=".ttf,.otf,.woff,.woff2,font/ttf,font/otf,font/woff,font/woff2"
            multiple={false}
            title="Drop a font file to preview it"
            hint="One .ttf, .otf, .woff or .woff2 up to 50 MB — rendered with the browser's own FontFace API, entirely on this device."
          />
          <div className="mt-4 rounded-xl border bg-card p-4">
            <p className="text-sm font-medium">Why there is no sample button here</p>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              Every other tool on this site builds its sample in the tab. A font cannot be meaningfully synthesized —
              real outlines are specialized work — so this page ships with a strong empty state instead of a fake font.
              Drop any font file, including one downloaded from a foundry or extracted from your own system folder.
            </p>
            <p className="mt-3 text-xs font-medium uppercase tracking-wide text-muted-foreground">
              The format sniff table — what the magic bytes will say
            </p>
            <div className="mt-2 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b">
                    <th scope="col" className="py-1.5 pr-3 font-medium">Magic bytes (offset 0)</th>
                    <th scope="col" className="py-1.5 pr-3 font-medium">What they mean</th>
                    <th scope="col" className="py-1.5 font-medium">Usual extension</th>
                  </tr>
                </thead>
                <tbody className="font-mono">
                  <tr className="border-b">
                    <td className="py-1.5 pr-3">00 01 00 00</td>
                    <td className="py-1.5 pr-3 font-sans">TrueType outlines</td>
                    <td className="py-1.5">.ttf</td>
                  </tr>
                  <tr className="border-b">
                    <td className="py-1.5 pr-3">OTTO</td>
                    <td className="py-1.5 pr-3 font-sans">OpenType with CFF outlines</td>
                    <td className="py-1.5">.otf</td>
                  </tr>
                  <tr className="border-b">
                    <td className="py-1.5 pr-3">wOFF</td>
                    <td className="py-1.5 pr-3 font-sans">WOFF 1 wrapper</td>
                    <td className="py-1.5">.woff</td>
                  </tr>
                  <tr className="border-b">
                    <td className="py-1.5 pr-3">wOF2</td>
                    <td className="py-1.5 pr-3 font-sans">WOFF 2 wrapper (the browser decodes it)</td>
                    <td className="py-1.5">.woff2</td>
                  </tr>
                  <tr>
                    <td className="py-1.5 pr-3">ttcf</td>
                    <td className="py-1.5 pr-3 font-sans">TrueType collection — named honestly, preview shows its first face only</td>
                    <td className="py-1.5">.ttc</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
          {error && (
            <p role="alert" className="mt-3 rounded-lg border border-destructive/40 bg-destructive/5 px-3 py-2 text-sm text-destructive" data-testid="font-view-error">
              {error}
            </p>
          )}
          <PrivacyStrip detail="The font is loaded into this tab with the browser's FontFace API and rendered here — there is no upload code on this page. Your preview text, weight and color choices persist (sow-font-view-settings-v1); the font file never does." />
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card p-4">
            <p className="flex min-w-0 items-center gap-2 text-sm font-medium">
              {loading ? (
                <Loader2 className="size-4 shrink-0 animate-spin text-primary" aria-hidden="true" />
              ) : (
                <FileSearch className="size-4 shrink-0 text-primary" aria-hidden="true" />
              )}
              <span className="truncate">{loaded ? loaded.face.family : 'Loading…'}</span>
            </p>
            <TwoStepClear
              question="Unload this font and clear the preview?"
              onErase={clearAll}
              testId="font-view-clear"
              trigger={
                <>
                  <Trash2 className="size-4" aria-hidden="true" /> Start over
                </>
              }
            />
          </div>

          {loaded && (
            <div className="rounded-xl border bg-card p-4 text-sm">
              <p className="text-sm font-medium">Font descriptor</p>
              <div className="mt-2 divide-y rounded-lg border">
                <div className="flex items-start justify-between gap-3 px-3 py-2">
                  <span className="shrink-0 text-muted-foreground">Format sniff (magic bytes)</span>
                  <span className="text-right text-xs">{loaded.sniff.label}</span>
                </div>
                <div className="flex items-start justify-between gap-3 px-3 py-2">
                  <span className="shrink-0 text-muted-foreground">Extension</span>
                  <span className="text-right font-mono text-xs">.{loaded.ext || '(none)'}</span>
                </div>
                <div className="flex items-start justify-between gap-3 px-3 py-2">
                  <span className="shrink-0 text-muted-foreground">Byte size</span>
                  <span className="text-right font-mono text-xs">{formatBytes(loaded.bytes)}</span>
                </div>
                <div className="flex items-start justify-between gap-3 px-3 py-2">
                  <span className="shrink-0 text-muted-foreground">Load verdict</span>
                  <span className="text-right text-xs">
                    Loaded — added to document.fonts as &quot;{FAMILY}&quot;
                  </span>
                </div>
                {loaded.mismatch && (
                  <div className="flex items-start justify-between gap-3 px-3 py-2">
                    <span className="shrink-0 text-muted-foreground">Extension / bytes mismatch</span>
                    <span className="text-right text-xs text-destructive">{loaded.mismatch}</span>
                  </div>
                )}
                {loaded.sniff.note && (
                  <div className="flex items-start justify-between gap-3 px-3 py-2">
                    <span className="shrink-0 text-muted-foreground">Honest note</span>
                    <span className="text-right text-xs">{loaded.sniff.note}</span>
                  </div>
                )}
              </div>
            </div>
          )}

          {error && (
            <p role="alert" className="rounded-lg border border-destructive/40 bg-destructive/5 px-3 py-2 text-sm text-destructive" data-testid="font-view-error">
              {error}
            </p>
          )}

          {loaded && (
            <>
              {/* controls */}
              <div className="rounded-xl border bg-card p-4">
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <div className="flex flex-col gap-1.5 sm:col-span-2">
                    <Label htmlFor="font-view-text">Preview text</Label>
                    <Input
                      id="font-view-text"
                      value={settings.text}
                      onChange={(e) => setSettings({ text: e.target.value })}
                      placeholder={DEFAULT_TEXT}
                      data-testid="font-view-text"
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="font-view-weight">Weight</Label>
                    <select
                      id="font-view-weight"
                      value={settings.weight}
                      onChange={(e) => setSettings({ weight: Number(e.target.value) })}
                      className="h-10 rounded-md border bg-transparent px-3 text-sm"
                      aria-describedby="font-view-weight-note"
                    >
                      {WEIGHTS.map((w) => (
                        <option key={w} value={w}>
                          {w}
                          {w === 400 ? ' (regular)' : w === 700 ? ' (bold)' : ''}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="font-view-italic">Slant</Label>
                    <div className="flex gap-1">
                      <Button
                        type="button"
                        size="sm"
                        variant={settings.italic ? 'default' : 'outline'}
                        aria-pressed={settings.italic}
                        onClick={() => setSettings({ italic: !settings.italic })}
                        className="min-h-10"
                      >
                        Italic {settings.italic ? 'on' : 'off'}
                      </Button>
                    </div>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="font-view-textcolor">Text color</Label>
                    <input
                      id="font-view-textcolor"
                      type="color"
                      value={settings.textColor}
                      onChange={(e) => setSettings({ textColor: e.target.value })}
                      className="h-10 w-full cursor-pointer rounded-md border bg-transparent"
                      aria-label="Preview text color"
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="font-view-stagecolor">Stage color</Label>
                    <input
                      id="font-view-stagecolor"
                      type="color"
                      value={settings.stageColor}
                      onChange={(e) => setSettings({ stageColor: e.target.value })}
                      className="h-10 w-full cursor-pointer rounded-md border bg-transparent"
                      aria-label="Stage background color"
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="font-view-theme">Stage preset</Label>
                    <div className="flex gap-1">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="min-h-10"
                        onClick={() => setSettings({ textColor: LIGHT_TEXT, stageColor: LIGHT_STAGE })}
                        aria-label="Light stage preset"
                      >
                        Light
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="min-h-10"
                        onClick={() => setSettings({ textColor: DARK_TEXT, stageColor: DARK_STAGE })}
                        aria-label="Dark stage preset"
                      >
                        Dark
                      </Button>
                    </div>
                  </div>
                </div>
                <p id="font-view-weight-note" className="mt-2 text-xs text-muted-foreground">
                  {weightNote ?? italicNote ?? 'Weight and italic honesty: a static font has one outline set — the browser synthesizes everything else and this page says so rather than pretending otherwise.'}
                </p>
                {weightNote && italicNote && <p className="mt-1 text-xs text-muted-foreground">{italicNote}</p>}
              </div>

              {/* waterfall */}
              <section className="rounded-xl border bg-card p-4" data-testid="font-view-waterfall" aria-label="Size waterfall">
                <p className="text-sm font-medium">Waterfall</p>
                <div style={stageStyle} className="mt-3 rounded-lg border p-4">
                  {SIZES.map((size) => (
                    <p
                      key={size}
                      className="break-words leading-snug"
                      style={{
                        fontSize: `${size}px`,
                        fontWeight: settings.weight,
                        fontStyle: settings.italic ? 'italic' : 'normal',
                        fontFamily: `"${FAMILY}", system-ui, sans-serif`,
                      }}
                    >
                      <span className="mr-2 font-mono text-[10px] opacity-60">{size}px</span>
                      {settings.text}
                    </p>
                  ))}
                  <p
                    className="mt-2 break-words leading-snug"
                    style={{
                      fontSize: '24px',
                      fontWeight: settings.weight,
                      fontStyle: settings.italic ? 'italic' : 'normal',
                      fontFamily: `"${FAMILY}", system-ui, sans-serif`,
                    }}
                  >
                    <span className="mr-2 font-mono text-[10px] opacity-60">digits</span>
                    {DIGITS_ROW}
                  </p>
                </div>
              </section>

              {/* coverage probe */}
              <section className="rounded-xl border bg-card p-4" data-testid="font-view-coverage" aria-label="Coverage probe">
                <p className="text-sm font-medium">Coverage probe</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Method, stated honestly: each code point is measured with canvas measureText, first with this font at
                  the front of the font list, then without it, against both monospace and serif references. A glyph
                  counts as present when either comparison shows a width difference. Measure-based probing can misreport
                  some complex scripts (Devanagari conjuncts, contextual shaping) — treat the counts as an estimate,
                  not a font table dump.
                </p>
                {probing ? (
                  <p className="mt-3 flex items-center gap-2 text-sm text-muted-foreground">
                    <Loader2 className="size-4 animate-spin" aria-hidden="true" /> Probing {COVERAGE_SETS.reduce((a, s) => a + s.chars.length, 0)} code points…
                  </p>
                ) : coverage ? (
                  <div className="mt-3 max-h-96 overflow-y-auto rounded-lg border [scrollbar-width:thin] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-border">
                    <ul className="divide-y">
                      {coverage.map((r) => {
                        const ratio = r.total > 0 ? r.present / r.total : 0
                        const verdict =
                          r.total === 0
                            ? 'empty set'
                            : r.present === r.total
                              ? 'full coverage'
                              : r.present === 0
                                ? 'no coverage detected'
                                : 'partial coverage'
                        return (
                          <li key={r.id} className="px-3 py-2.5 text-sm">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="font-medium">{r.label}</span>
                              <span className="font-mono text-xs">
                                {r.present} of {r.total} present · {r.total - r.present} missing · {verdict}
                              </span>
                            </div>
                            <div
                              className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-muted"
                              role="img"
                              aria-label={`${r.label}: ${r.present} of ${r.total} glyphs present, ${verdict}`}
                            >
                              <div
                                className="h-full rounded-full bg-primary"
                                style={{ width: `${Math.round(ratio * 100)}%` }}
                              />
                            </div>
                            {r.missingSample.length > 0 && (
                              <p className="mt-1.5 font-mono text-xs text-muted-foreground">
                                First missing:{' '}
                                {r.missingSample
                                  .map((m) => `U+${m.cp.toString(16).toUpperCase().padStart(4, '0')} "${m.char}"`)
                                  .join(', ')}
                              </p>
                            )}
                          </li>
                        )
                      })}
                    </ul>
                  </div>
                ) : null}
              </section>
            </>
          )}

          {loading && !loaded && (
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="size-4 animate-spin" aria-hidden="true" /> Loading the font with the FontFace API…
            </p>
          )}

          <PrivacyStrip detail="Your font is rendered in this tab by the browser's own font engine — no account, no upload, no network code. Preview text, weight and colors stay in this browser (sow-font-view-settings-v1); the font file never persists." />
        </div>
      )}
    </div>
  )
}
