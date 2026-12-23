'use client'

// Type Specimen Studio — study a typeface on a real specimen sheet and ship
// the sheet. The subject face comes from a curated list of system families
// or from the visitor's own font file, loaded through the browser's FontFace
// API entirely on this device: the file never uploads anywhere, and because
// font binaries do not belong in localStorage, it re-loads per session and
// the page says so. One canvas renderer draws the sheet for the preview, the
// 2x PNG export and the print path, so the sheet you look at is the sheet
// you get. The neighbors are named: Font Preview reads a font file, Font
// Changer applies fonts to text — this one studies a face and prints the
// sheet.

import { useEffect, useMemo, useRef, useState } from 'react'
import { Check, Copy, Download, Printer, RefreshCw, Type, Upload } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { PrivacyStrip, copyWithFeedback, downloadBlob, useFilePick } from '@/components/instant/instant-kit'
import { cn } from '@/lib/utils'

// ---------- shape ----------

interface LoadedFont {
  /** The CSS family name registered with document.fonts. */
  family: string
  /** The file name, shown in the picker. */
  fileName: string
}

interface Settings {
  text: string
  subjectBuiltin: string
  pairBuiltin: string
  dark: boolean
}

// ---------- constants ----------

const STORAGE_KEY = 'kontivo-specimen-v1'
const MAX_FONT_MB = 8

// The curated system families. These are the stacks a browser can actually
// produce without a download, and the honest note about platform variance
// sits on the card where they are picked.
const BUILTIN_FAMILIES: ReadonlyArray<{ label: string; stack: string }> = [
  { label: 'System sans', stack: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif' },
  { label: 'System serif', stack: 'ui-serif, Georgia, Cambria, "Times New Roman", serif' },
  { label: 'System mono', stack: 'ui-monospace, "SF Mono", Menlo, Consolas, monospace' },
  { label: 'Georgia', stack: 'Georgia, serif' },
  { label: 'Times', stack: '"Times New Roman", Times, serif' },
  { label: 'Helvetica', stack: 'Helvetica, Arial, sans-serif' },
  { label: 'Verdana', stack: 'Verdana, Geneva, sans-serif' },
  { label: 'Trebuchet', stack: '"Trebuchet MS", sans-serif' },
  { label: 'Courier', stack: '"Courier New", Courier, monospace' },
  { label: 'Impact', stack: 'Impact, Haettenschweiler, sans-serif' },
]

const WATERFALL_SIZES = [72, 48, 36, 24, 18, 14, 12, 10] as const

const GLYPHS = [
  ...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split(''),
  ...'abcdefghijklmnopqrstuvwxyz'.split(''),
  ...'0123456789'.split(''),
  ...'.,;:!?&@#()[]{}*+-=$%^~'.split(''),
]

const DEFAULT_TEXT = 'Whereas recognition of the inherent dignity'

// The sheet's two grounds, shared by the preview, the PNG export and print.
const SHEET_LIGHT = { bg: '#fbf7ee', ink: '#211a12', muted: '#6f6455', rule: 'rgba(33,26,18,0.14)' }
const SHEET_DARK = { bg: '#171310', ink: '#f6f1e7', muted: '#a39e94', rule: 'rgba(246,241,231,0.16)' }

// ---------- the canvas renderer: one renderer, every consumer ----------
// measureSheet() and paintSheet() are the single source for what the
// specimen sheet is. Canvas wants the height before painting, so the layout
// arithmetic runs first and the paint pass follows it — the preview canvas
// draws the sheet at screen size and the export draws it at 2x, so the sheet
// you look at is the sheet you get. A DOM copy would drift; canvas does not.

interface SheetSpec {
  subjectStack: string
  subjectLabel: string
  pairStack: string
  pairLabel: string
  text: string
  dark: boolean
}

function measureSheet(spec: SheetSpec, w: number): number {
  const scale = w / 720
  const px = (n: number) => Math.round(n * scale)
  let h = px(48) // top pad
  h += px(34 + 6 + 22) // identity section header
  h += px(64) // name line
  h += px(34 + 6 + 22) // waterfall header
  h += WATERFALL_SIZES.reduce((n, s) => n + px(Math.round(s * 1.24)) + px(8), 0)
  h += px(34 + 6 + 22) // paragraph header
  h += px(24 * Math.ceil(spec.text.length / 44) + px(20)) // ~44 chars a line at reading size
  h += px(34 + 6 + 22) // glyphs header
  const cols = 10
  const rows = Math.ceil(GLYPHS.length / cols)
  h += rows * px(44) + px(8)
  h += px(34 + 6 + 22) // pairing header
  h += px(46) + px(24) + px(20 * 3) // headline + rule + body lines
  h += px(48) // bottom pad
  return h
}

function paintSheet(ctx: CanvasRenderingContext2D, spec: SheetSpec, w: number, h: number): void {
  const colors = spec.dark ? SHEET_DARK : SHEET_LIGHT
  const scale = w / 720
  const px = (n: number) => Math.round(n * scale)
  const pad = px(44)
  const inner = w - pad * 2
  let y = 0

  ctx.fillStyle = colors.bg
  ctx.fillRect(0, 0, w, h)
  ctx.textAlign = 'left'
  ctx.textBaseline = 'alphabetic'

  const sectionHeader = (label: string) => {
    y += px(34)
    ctx.fillStyle = colors.muted
    ctx.font = `600 ${px(11)}px system-ui, sans-serif`
    ctx.fillText(label.toUpperCase(), pad, y)
    y += px(8)
    ctx.strokeStyle = colors.rule
    ctx.lineWidth = Math.max(1, px(1))
    ctx.beginPath()
    ctx.moveTo(pad, y)
    ctx.lineTo(pad + inner, y)
    ctx.stroke()
    y += px(22)
  }

  // Identity.
  y = px(44)
  sectionHeader('The face')
  ctx.fillStyle = colors.ink
  ctx.font = `700 ${px(56)}px ${spec.subjectStack}`
  ctx.fillText(spec.subjectLabel, pad, y + px(52))
  y += px(64)

  // Waterfall.
  sectionHeader('The waterfall')
  for (const s of WATERFALL_SIZES) {
    ctx.fillStyle = colors.ink
    ctx.font = `${px(s)}px ${spec.subjectStack}`
    const line = spec.text.slice(0, Math.max(8, Math.floor(260 / (s / 12))))
    ctx.fillText(line, pad, y + px(s * 0.9))
    ctx.fillStyle = colors.muted
    ctx.font = `400 ${px(11)}px system-ui, sans-serif`
    ctx.fillText(`${s}`, pad + inner - px(16), y + px(s * 0.9))
    y += px(Math.round(s * 1.24)) + px(8)
  }

  // Paragraph.
  sectionHeader('At reading size')
  ctx.font = `${px(16)}px ${spec.subjectStack}`
  ctx.fillStyle = colors.ink
  const words = spec.text.split(' ')
  let line = ''
  const maxW = inner - px(60)
  for (const word of words) {
    const attempt = line === '' ? word : `${line} ${word}`
    if (ctx.measureText(attempt).width > maxW && line !== '') {
      ctx.fillText(line, pad + px(30), y + px(22))
      y += px(24)
      line = word
    } else {
      line = attempt
    }
  }
  if (line !== '') {
    ctx.fillText(line, pad + px(30), y + px(22))
    y += px(24)
  }

  // Glyph grid.
  sectionHeader('The glyphs')
  const cols = 10
  const cell = px(40)
  ctx.font = `${px(24)}px ${spec.subjectStack}`
  for (let i = 0; i < GLYPHS.length; i++) {
    const gx = pad + (i % cols) * cell
    const gy = y + Math.floor(i / cols) * cell + px(30)
    ctx.fillStyle = colors.ink
    ctx.textAlign = 'center'
    ctx.fillText(GLYPHS[i], gx + cell / 2, gy)
  }
  ctx.textAlign = 'left'
  y += Math.ceil(GLYPHS.length / cols) * cell + px(8)

  // Pairing strip.
  sectionHeader('The pairing')
  ctx.fillStyle = colors.ink
  ctx.font = `700 ${px(30)}px ${spec.subjectStack}`
  ctx.fillText(spec.text.slice(0, 34), pad, y + px(28))
  y += px(46)
  ctx.strokeStyle = colors.rule
  ctx.lineWidth = Math.max(1, px(1))
  ctx.beginPath()
  ctx.moveTo(pad, y)
  ctx.lineTo(pad + inner, y)
  ctx.stroke()
  y += px(20)
  ctx.font = `${px(15)}px ${spec.pairStack}`
  ctx.fillStyle = colors.muted
  const pairWords = `${spec.text} — set here in ${spec.pairLabel}, the body face this sheet pairs with the headline above.`.split(' ')
  let pline = ''
  for (const word of pairWords) {
    const attempt = pline === '' ? word : `${pline} ${word}`
    if (ctx.measureText(attempt).width > inner && pline !== '') {
      ctx.fillText(pline, pad, y + px(16))
      y += px(20)
      pline = word
    } else {
      pline = attempt
    }
  }
  if (pline !== '') {
    ctx.fillText(pline, pad, y + px(16))
    y += px(20)
  }
}

// ---------- storage ----------

/** Read the key back, the house way: validate every field, drop what doesn't
 *  validate, and fall back to defaults — a corrupt or half-written key never
 *  becomes a broken page. */
function loadStored(): Settings | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed: unknown = JSON.parse(raw)
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return null
    const e = parsed as Record<string, unknown>
    const str = (v: unknown): string => (typeof v === 'string' ? v : '')
    const builtin = str(e.subjectBuiltin)
    const pair = str(e.pairBuiltin)
    return {
      text: str(e.text).slice(0, 300) || DEFAULT_TEXT,
      subjectBuiltin: BUILTIN_FAMILIES.some((f) => f.stack === builtin) ? builtin : BUILTIN_FAMILIES[0].stack,
      pairBuiltin: BUILTIN_FAMILIES.some((f) => f.stack === pair) ? pair : BUILTIN_FAMILIES[2].stack,
      dark: e.dark === true,
    }
  } catch {
    return null
  }
}

// ---------- the tool ----------

export function TypeSpecimenTool() {
  // Defaults on both server and client for the first render; the stored
  // settings arrive after mount. Reading storage in the state initializer
  // would render a different first paint on each side, so it doesn't happen
  // here.
  const [settings, setSettings] = useState<Settings>({
    text: DEFAULT_TEXT,
    subjectBuiltin: BUILTIN_FAMILIES[0].stack,
    pairBuiltin: BUILTIN_FAMILIES[2].stack,
    dark: false,
  })
  const [fonts, setFonts] = useState<LoadedFont[]>([])
  const [subjectFromUpload, setSubjectFromUpload] = useState<string | null>(null)
  const [pairFromUpload, setPairFromUpload] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const [loaded, setLoaded] = useState(false)
  const skipSaveRef = useRef(false)
  const previewRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    if (!loaded) return
    if (skipSaveRef.current) {
      skipSaveRef.current = false
      return
    }
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings))
    } catch {
      /* storage full or blocked — the tab still works, it just won't persist */
    }
  }, [settings, loaded])

  // Load once after mount, via the house deferred probe.
  useEffect(() => {
    const t = window.setTimeout(() => {
      const stored = loadStored()
      if (stored) setSettings(stored)
      setLoaded(true)
    }, 0)
    return () => window.clearTimeout(t)
  }, [])

  // ----- the subject and the pair, resolved to stacks -----
  const subjectStack = subjectFromUpload ?? settings.subjectBuiltin
  const subjectLabel = subjectFromUpload
    ? (fonts.find((f) => f.family === subjectFromUpload)?.fileName ?? 'Uploaded font')
    : (BUILTIN_FAMILIES.find((f) => f.stack === settings.subjectBuiltin)?.label ?? 'System sans')
  const pairStack = pairFromUpload ?? settings.pairBuiltin
  const pairLabel = pairFromUpload
    ? (fonts.find((f) => f.family === pairFromUpload)?.fileName ?? 'Uploaded font')
    : (BUILTIN_FAMILIES.find((f) => f.stack === settings.pairBuiltin)?.label ?? 'System mono')

  const spec: SheetSpec = useMemo(
    () => ({ subjectStack, subjectLabel, pairStack, pairLabel, text: settings.text.trim() || DEFAULT_TEXT, dark: settings.dark }),
    [subjectStack, subjectLabel, pairStack, pairLabel, settings.text, settings.dark],
  )

  // ----- the preview: the same renderer the export uses, at screen size -----
  useEffect(() => {
    if (!loaded) return
    const canvas = previewRef.current
    if (!canvas) return
    const w = 720
    const h = measureSheet(spec, w)
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    canvas.width = w
    canvas.height = h
    canvas.style.width = '100%'
    canvas.style.height = 'auto'
    paintSheet(ctx, spec, w, h)
  }, [spec, loaded])

  // ----- font file loading: FontFace, on this device, nothing uploads -----
  const loadFontFiles = async (files: File[]) => {
    for (const file of files) {
      if (file.size > MAX_FONT_MB * 1024 * 1024) {
        toast.error(`${file.name} is over ${MAX_FONT_MB} MB — that is beyond what a specimen needs.`)
        continue
      }
      try {
        const buffer = await file.arrayBuffer()
        const family = `specimen-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`
        const face = new FontFace(family, buffer)
        await face.load()
        document.fonts.add(face)
        setFonts((cur) => [...cur, { family, fileName: file.name }])
        toast.success(`${file.name} loaded in this tab.`)
      } catch {
        toast.error(`${file.name} could not be read as a font file.`)
      }
    }
  }
  const { pick, input } = useFilePick('.ttf,.otf,.woff,.woff2', true, false, (files) => void loadFontFiles(files))

  const clearUploads = () => {
    // Faces stay registered for this page's lifetime (document.fonts has no
    // remove in every browser), but the pickers drop them and the sheet
    // returns to the built-ins.
    setFonts([])
    setSubjectFromUpload(null)
    setPairFromUpload(null)
  }

  const update = (patch: Partial<Settings>) => setSettings((s) => ({ ...s, ...patch }))

  // ----- the export: the same renderer at 2x -----
  const exportPng = () => {
    try {
      const w = 1440
      const h = measureSheet(spec, w)
      const canvas = document.createElement('canvas')
      canvas.width = w
      canvas.height = h
      const ctx = canvas.getContext('2d')
      if (!ctx) return
      paintSheet(ctx, spec, w, h)
      canvas.toBlob((blob) => {
        if (blob) downloadBlob(blob, 'specimen.png')
        else toast.error('Could not build the PNG — try again')
      }, 'image/png')
    } catch {
      toast.error('Could not build the PNG — try again')
    }
  }

  const copyCss = async () => {
    const css = `font-family: ${subjectStack};`
    const ok = await copyWithFeedback(css)
    if (ok) {
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1600)
    }
  }

  return (
    <div className="space-y-4">
      {input}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button type="button" variant="ghost" size="sm" onClick={() => update({ text: DEFAULT_TEXT })}>
          <RefreshCw className="size-4" aria-hidden="true" /> Reset the sheet
        </Button>
        <Button type="button" variant="outline" size="sm" onClick={() => update({ dark: !settings.dark })} aria-pressed={settings.dark}>
          {settings.dark ? 'Dark sheet' : 'Light sheet'} — switch
        </Button>
      </div>

      <div className="grid items-start gap-4 lg:grid-cols-5">
        <div className="space-y-4 lg:col-span-2">
          <div className="rounded-xl border bg-card p-4" data-testid="specimen-controls">
            <p className="text-xs font-medium text-muted-foreground">The subject face</p>
            <div className="mt-3 space-y-3">
              <div>
                <Label htmlFor="specimen-f-subject">Family</Label>
                <select
                  id="specimen-f-subject"
                  value={subjectFromUpload ?? settings.subjectBuiltin}
                  onChange={(e) => {
                    const v = e.target.value
                    if (v.startsWith('specimen-')) setSubjectFromUpload(v)
                    else {
                      setSubjectFromUpload(null)
                      update({ subjectBuiltin: v })
                    }
                  }}
                  aria-label="The subject family"
                  className="mt-1.5 h-9 w-full rounded-md border bg-transparent px-2 text-sm"
                >
                  <optgroup label="System families">
                    {BUILTIN_FAMILIES.map((f) => (
                      <option key={f.stack} value={f.stack}>
                        {f.label}
                      </option>
                    ))}
                  </optgroup>
                  {fonts.length > 0 && (
                    <optgroup label="Your uploads (this tab)">
                      {fonts.map((f) => (
                        <option key={f.family} value={f.family}>
                          {f.fileName}
                        </option>
                      ))}
                    </optgroup>
                  )}
                </select>
              </div>
              <div>
                <Label htmlFor="specimen-f-pair">The body face (pairing strip)</Label>
                <select
                  id="specimen-f-pair"
                  value={pairFromUpload ?? settings.pairBuiltin}
                  onChange={(e) => {
                    const v = e.target.value
                    if (v.startsWith('specimen-')) setPairFromUpload(v)
                    else {
                      setPairFromUpload(null)
                      update({ pairBuiltin: v })
                    }
                  }}
                  aria-label="The body face"
                  className="mt-1.5 h-9 w-full rounded-md border bg-transparent px-2 text-sm"
                >
                  <optgroup label="System families">
                    {BUILTIN_FAMILIES.map((f) => (
                      <option key={f.stack} value={f.stack}>
                        {f.label}
                      </option>
                    ))}
                  </optgroup>
                  {fonts.length > 0 && (
                    <optgroup label="Your uploads (this tab)">
                      {fonts.map((f) => (
                        <option key={f.family} value={f.family}>
                          {f.fileName}
                        </option>
                      ))}
                    </optgroup>
                  )}
                </select>
              </div>
              <div>
                <Label htmlFor="specimen-f-text">Preview text</Label>
                <Input
                  id="specimen-f-text"
                  value={settings.text}
                  onChange={(e) => update({ text: e.target.value.slice(0, 300) })}
                  placeholder="Your own words"
                  maxLength={300}
                  className="mt-1.5"
                />
              </div>
              <div>
                <Button type="button" variant="outline" size="sm" className="w-full" onClick={pick}>
                  <Upload className="size-4" aria-hidden="true" /> Load a font file (.ttf, .otf, .woff, .woff2)
                </Button>
                <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                  Up to {MAX_FONT_MB} MB a file, loaded through the browser&rsquo;s FontFace API on this device — never
                  uploaded, never stored. Font files do not persist between visits on purpose; the text and choices here do.
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="specimen-export">
            <p className="text-xs font-medium text-muted-foreground">The exports</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button type="button" onClick={exportPng}>
                <Download className="size-4" aria-hidden="true" /> Download the sheet (2x PNG)
              </Button>
              <Button type="button" variant="outline" onClick={() => window.print()}>
                <Printer className="size-4" aria-hidden="true" /> Print the sheet
              </Button>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button type="button" variant="outline" size="sm" onClick={copyCss} aria-label="Copy the font-family CSS">
                {copied ? <Check className="size-4" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
                {copied ? 'Copied' : 'Copy the font-family CSS'}
              </Button>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
              One canvas renderer draws the preview, the 2x PNG and the print path, so the sheet you look at is the sheet
              you get. There is no SVG export on purpose: an SVG of text ships the letter shapes only if the reader owns the
              font, and a promise like that would be a lie.
            </p>
          </div>
        </div>

        <div className="lg:col-span-3">
          <div className="rounded-xl border bg-card p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-medium text-muted-foreground">The sheet</p>
              <p className="text-xs text-muted-foreground">
                {subjectLabel} <span aria-hidden="true">&middot;</span> paired with {pairLabel}
              </p>
            </div>
            <div className="mt-3 overflow-hidden rounded-2xl border" data-testid="specimen-sheet">
              <canvas ref={previewRef} role="img" aria-label={`Specimen sheet for ${subjectLabel}: waterfall, paragraph, glyph grid and a pairing strip`} />
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              System families are the ones this device actually has; a Georgia here is your Georgia, and the honest note
              about platform variance is this line.
            </p>
          </div>
        </div>
      </div>

      <p className="rounded-lg border bg-muted/40 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
        The honest limits: uploaded faces live for this tab only and re-load per session (font binaries do not belong in
        localStorage, and the page says so instead of pretending to remember); the waterfall, the paragraph wrap and the
        glyph grid are drawn by the same canvas code that draws the export; and the settings persist under
        kontivo-specimen-v1 in this browser. The neighbors are named: Font Preview reads a font file, Font Changer applies
        fonts to text &mdash; this one studies a face and prints the sheet. Nothing here touches the network.
      </p>

      <PrivacyStrip detail="Everything happens in this tab: font files are read and rendered locally and never uploaded, and the only thing stored is the sheet's settings in this browser under one localStorage key." />
    </div>
  )
}
