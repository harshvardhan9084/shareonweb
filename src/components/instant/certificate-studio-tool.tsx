'use client'

// Certificate Studio — award certificates on an A4 landscape canvas at 300
// DPI (3508 × 2480 px), single or batch. ONE render function draws the whole
// document, and every surface calls it: the live preview canvas, the PNG
// exports and the print sheets are all renderCertificate output, so there is
// no second drawing path and the preview cannot drift from the file. The
// borders, the flourish and the seal are canvas paths, never images. Storage
// holds the field text and the design choices only, under one localStorage
// key; the batch roster lives in this tab's memory and never touches storage
// or a server, and no image is ever written anywhere.

import { useEffect, useMemo, useRef, useState } from 'react'
import { Award, ChevronLeft, ChevronRight, Download, ListChecks, Printer, RotateCcw } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { PrivacyStrip, downloadBlob, safeFilename } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { cn } from '@/lib/utils'

// ---------- shape ----------

type AccentKey = 'amber' | 'rose' | 'teal' | 'violet' | 'green' | 'orange'
type BorderKey = 'classic' | 'minimal' | 'ticks'
type FontKey = 'serif' | 'sans'
type ModeKey = 'single' | 'batch'

interface CertDoc {
  title: string
  recipient: string
  citation: string
  organisation: string
  dateLine: string
  sig1Name: string
  sig1Role: string
  sig2Name: string
  sig2Role: string
}

interface CertStyle {
  border: BorderKey
  accent: AccentKey
  font: FontKey
}

interface StoredCert {
  doc: CertDoc
  style: CertStyle
}

// ---------- constants ----------

const STORAGE_KEY = 'kontivo-certificate-v1'

// A4 landscape, 297 × 210 mm, at 300 DPI: 3508 × 2480 pixels. The preview
// canvas and every export canvas use exactly these dimensions, so the one
// render function never runs at two sizes.
const CANVAS_W = 3508
const CANVAS_H = 2480

const MAX_ROSTER = 100
const MAX_CITATION = 240

// Six curated accents; no blue, no indigo. Amber is the tool's default.
const ACCENTS: ReadonlyArray<{ key: AccentKey; label: string; hex: string }> = [
  { key: 'amber', label: 'Amber', hex: '#f59e0b' },
  { key: 'rose', label: 'Rose', hex: '#f43f5e' },
  { key: 'teal', label: 'Teal', hex: '#14b8a6' },
  { key: 'violet', label: 'Violet', hex: '#8b5cf6' },
  { key: 'green', label: 'Green', hex: '#22c55e' },
  { key: 'orange', label: 'Orange', hex: '#f97316' },
]

const ACCENT_HEX: Record<AccentKey, string> = {
  amber: '#f59e0b',
  rose: '#f43f5e',
  teal: '#14b8a6',
  violet: '#8b5cf6',
  green: '#22c55e',
  orange: '#f97316',
}

const BORDERS: ReadonlyArray<{ key: BorderKey; name: string }> = [
  { key: 'classic', name: 'Classic double' },
  { key: 'minimal', name: 'Minimal single' },
  { key: 'ticks', name: 'Corner ticks' },
]

const FONT_CHOICES: ReadonlyArray<{ key: FontKey; name: string }> = [
  { key: 'serif', name: 'Serif' },
  { key: 'sans', name: 'Sans' },
]

const MODES: ReadonlyArray<{ key: ModeKey; name: string }> = [
  { key: 'single', name: 'Single' },
  { key: 'batch', name: 'Batch' },
]

const INK = '#1c1917'
const MUTED = '#78716c'
const RULE = '#57534e'
const PAPER = '#ffffff'

const SERIF_STACK = 'Georgia, "Times New Roman", Times, serif'
const SANS_STACK = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'

const EMPTY_CERT: StoredCert = {
  doc: {
    title: 'Certificate of Achievement',
    recipient: '',
    citation: '',
    organisation: '',
    dateLine: '',
    sig1Name: '',
    sig1Role: '',
    sig2Name: '',
    sig2Role: '',
  },
  style: { border: 'classic', accent: 'amber', font: 'serif' },
}

function sampleCert(): StoredCert {
  return {
    doc: {
      title: 'Certificate of Achievement',
      recipient: 'Amara Okafor',
      citation:
        'For completing the community data-literacy course with distinction, and for turning her new skills straight back into her neighbourhood\u2019s projects.',
      organisation: 'Northside Learning Collective',
      dateLine: '14 March 2025',
      sig1Name: 'Dr. Helena Ruiz',
      sig1Role: 'Course Director',
      sig2Name: 'Tomas Lindqvist',
      sig2Role: 'Programme Chair',
    },
    style: { border: 'classic', accent: 'amber', font: 'serif' },
  }
}

// Print plumbing: on screen the sheet container is display:none; the print
// media rules flip it visible, hide everything else on the page, and force
// one A4 landscape sheet per certificate. The browser's own dialog makes the
// PDF; this page never builds one.
const PRINT_CSS = [
  '@page { size: A4 landscape; margin: 0; }',
  '@media print {',
  '  body * { visibility: hidden; }',
  '  .cert-print-root, .cert-print-root * { visibility: visible; }',
  '  .cert-print-root { display: block !important; position: absolute; left: 0; top: 0; width: 100%; background: #ffffff; -webkit-print-color-adjust: exact; print-color-adjust: exact; }',
  '  .cert-print-sheet { display: block; width: 100%; height: auto; page-break-after: always; break-after: page; }',
  '  .cert-print-sheet:last-child { page-break-after: auto; break-after: auto; }',
  '}',
].join('\n')

// ---------- canvas helpers ----------

/** Center one pre-measured line around cx with the current font and fill. */
function drawCentered(ctx: CanvasRenderingContext2D, text: string, cx: number, y: number): void {
  const w = ctx.measureText(text).width
  ctx.fillText(text, cx - w / 2, y)
}

/** Letter-tracked centered text, drawn character by character so the tracking
 *  behaves identically in every browser (ctx.letterSpacing is not universal). */
function drawTracked(ctx: CanvasRenderingContext2D, text: string, cx: number, y: number, tracking: number): number {
  const chars = [...text]
  const widths = chars.map((c) => ctx.measureText(c).width)
  const total = widths.reduce((a, b) => a + b, 0) + tracking * Math.max(chars.length - 1, 0)
  let x = cx - total / 2
  for (let i = 0; i < chars.length; i++) {
    ctx.fillText(chars[i], x, y)
    x += widths[i] + tracking
  }
  return total
}

/** Word-wrap into measured lines; the 240-character citation cap keeps the
 *  block inside the layout, so every wrapped line gets drawn. */
function wrapText(ctx: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const words = text.split(/\s+/).filter((w) => w.length > 0)
  const lines: string[] = []
  let cur = ''
  for (const w of words) {
    const next = cur ? `${cur} ${w}` : w
    if (ctx.measureText(next).width <= maxW || !cur) {
      cur = next
    } else {
      lines.push(cur)
      cur = w
    }
  }
  if (cur) lines.push(cur)
  return lines
}

/** Shrink the font until the line fits maxW (or the floor is hit). Leaves the
 *  winning font set on the context so the caller can measure and draw with it. */
function fitSize(
  ctx: CanvasRenderingContext2D,
  text: string,
  start: number,
  min: number,
  maxW: number,
  weight: number,
  italic: boolean,
  stack: string,
): number {
  let size = start
  for (;;) {
    ctx.font = `${italic ? 'italic ' : ''}${weight} ${size}px ${stack}`
    if (ctx.measureText(text).width <= maxW || size <= min) return size
    size = Math.max(min, size * 0.94)
  }
}

/** Five-point star path for the seal. */
function starPath(ctx: CanvasRenderingContext2D, cx: number, cy: number, outerR: number, innerR: number): void {
  ctx.beginPath()
  for (let i = 0; i < 10; i++) {
    const ang = -Math.PI / 2 + (i * Math.PI) / 5
    const rad = i % 2 === 0 ? outerR : innerR
    const x = cx + Math.cos(ang) * rad
    const y = cy + Math.sin(ang) * rad
    if (i === 0) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
  }
  ctx.closePath()
}

/** Border styles, all stroked paths. */
function drawBorder(ctx: CanvasRenderingContext2D, W: number, H: number, border: BorderKey, accent: string): void {
  const m = Math.round(W * 0.026)
  ctx.strokeStyle = accent
  if (border === 'classic') {
    const m2 = m + Math.round(W * 0.011)
    ctx.lineWidth = Math.max(10, W * 0.0042)
    ctx.strokeRect(m, m, W - 2 * m, H - 2 * m)
    ctx.lineWidth = Math.max(4, W * 0.0016)
    ctx.strokeRect(m2, m2, W - 2 * m2, H - 2 * m2)
  } else if (border === 'minimal') {
    ctx.lineWidth = Math.max(5, W * 0.002)
    ctx.strokeRect(m, m, W - 2 * m, H - 2 * m)
  } else {
    // Corner ticks: four L marks, miter-joined, one stroke.
    const arm = Math.round(W * 0.07)
    ctx.lineWidth = Math.max(12, W * 0.0048)
    ctx.lineJoin = 'miter'
    ctx.beginPath()
    ctx.moveTo(m, m + arm)
    ctx.lineTo(m, m)
    ctx.lineTo(m + arm, m)
    ctx.moveTo(W - m - arm, m)
    ctx.lineTo(W - m, m)
    ctx.lineTo(W - m, m + arm)
    ctx.moveTo(W - m, H - m - arm)
    ctx.lineTo(W - m, H - m)
    ctx.lineTo(W - m - arm, H - m)
    ctx.moveTo(m + arm, H - m)
    ctx.lineTo(m, H - m)
    ctx.lineTo(m, H - m - arm)
    ctx.stroke()
  }
}

/** The flourish under the title: one arch, two end dots, a diamond. Paths only. */
function drawOrnament(ctx: CanvasRenderingContext2D, cx: number, cy: number, halfW: number, accent: string): void {
  ctx.strokeStyle = accent
  ctx.fillStyle = accent
  ctx.lineCap = 'round'
  ctx.lineWidth = Math.max(3, halfW * 0.05)
  ctx.beginPath()
  ctx.moveTo(cx - halfW, cy)
  ctx.quadraticCurveTo(cx, cy - halfW * 0.42, cx + halfW, cy)
  ctx.stroke()
  const dot = Math.max(4, halfW * 0.07)
  for (const ex of [cx - halfW, cx + halfW]) {
    ctx.beginPath()
    ctx.arc(ex, cy, dot, 0, Math.PI * 2)
    ctx.fill()
  }
  const d = halfW * 0.14
  const peak = cy - halfW * 0.21
  ctx.beginPath()
  ctx.moveTo(cx, peak - d)
  ctx.lineTo(cx + d, peak)
  ctx.lineTo(cx, peak + d)
  ctx.lineTo(cx - d, peak)
  ctx.closePath()
  ctx.fill()
}

/** A drawn seal: scalloped ring, solid disc, white star. No images anywhere. */
function drawSeal(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, accent: string): void {
  ctx.save()
  ctx.strokeStyle = accent
  ctx.fillStyle = accent
  ctx.lineWidth = Math.max(3, r * 0.045)
  const petals = 16
  const pr = r * 0.13
  const ringR = r * 0.82
  ctx.beginPath()
  for (let i = 0; i < petals; i++) {
    const a = (i / petals) * Math.PI * 2
    const px = cx + Math.cos(a) * ringR
    const py = cy + Math.sin(a) * ringR
    ctx.moveTo(px + pr, py)
    ctx.arc(px, py, pr, 0, Math.PI * 2)
  }
  ctx.stroke()
  ctx.beginPath()
  ctx.arc(cx, cy, r * 0.56, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = PAPER
  starPath(ctx, cx, cy, r * 0.4, r * 0.165)
  ctx.fill()
  ctx.restore()
}

// ---------- THE one renderer ----------

// renderCertificate is the single drawing path in this tool. The preview
// canvas, the offscreen PNG export canvas and every print sheet call this
// same function with the same A4 landscape dimensions, so the preview, the
// file and the printout cannot disagree: what you see is the file you get,
// and there is deliberately no second code path to drift out of sync.
function renderCertificate(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  doc: CertDoc,
  style: CertStyle,
): void {
  const accent = ACCENT_HEX[style.accent]
  const stack = style.font === 'serif' ? SERIF_STACK : SANS_STACK
  const cx = W / 2

  ctx.save()
  ctx.textAlign = 'left'
  ctx.textBaseline = 'alphabetic'
  ctx.fillStyle = PAPER
  ctx.fillRect(0, 0, W, H)
  drawBorder(ctx, W, H, style.border, accent)

  // Title line: uppercase, letter-tracked, in the accent, shrink-to-fit.
  const title = doc.title.trim().toUpperCase()
  if (title) {
    const size = fitSize(ctx, title, W * 0.047, W * 0.022, W * 0.8, 600, false, stack)
    ctx.fillStyle = accent
    drawTracked(ctx, title, cx, H * 0.152, size * 0.14)
  }

  // Flourish under the title slot, drawn whether or not there is a title.
  drawOrnament(ctx, cx, H * 0.196, W * 0.105, accent)

  // Fixed furniture above the name slot.
  ctx.fillStyle = MUTED
  ctx.font = `500 ${W * 0.0132}px ${stack}`
  drawTracked(ctx, 'PRESENTED TO', cx, H * 0.256, W * 0.0048)

  // Recipient: the big line, bold, shrink-to-fit. Blank stays blank, which is
  // exactly what a blank certificate wants.
  const name = doc.recipient.trim()
  if (name) {
    // fitSize leaves the fitted font on the context for drawCentered to use.
    fitSize(ctx, name, W * 0.076, W * 0.03, W * 0.82, 700, false, stack)
    ctx.fillStyle = INK
    drawCentered(ctx, name, cx, H * 0.352)
  }

  // Citation: wrapped and centered, italic when the type is serif.
  let afterCitation = H * 0.435
  const cit = doc.citation.trim()
  if (cit) {
    const size = W * 0.0195
    ctx.font = `${style.font === 'serif' ? 'italic ' : ''}400 ${size}px ${stack}`
    ctx.fillStyle = MUTED
    const lines = wrapText(ctx, cit, W * 0.74)
    const step = size * 1.5
    lines.forEach((line, i) => drawCentered(ctx, line, cx, H * 0.435 + i * step))
    afterCitation = H * 0.435 + Math.max(lines.length - 1, 0) * step
  }

  // Organisation and date, slid down dynamically if the citation ran long.
  const org = doc.organisation.trim()
  const dateLine = doc.dateLine.trim()
  const yOrg = Math.max(H * 0.575, afterCitation + W * 0.046)
  if (org) {
    ctx.font = `600 ${W * 0.0225}px ${stack}`
    ctx.fillStyle = INK
    drawCentered(ctx, org, cx, yOrg)
  }
  if (dateLine) {
    ctx.font = `400 ${W * 0.019}px ${stack}`
    ctx.fillStyle = MUTED
    drawCentered(ctx, dateLine, cx, org ? yOrg + W * 0.036 : yOrg)
  }

  // Two signature lines: the rules always draw (a blank template is still
  // ready to sign by hand), names over roles beneath.
  const sigY = H * 0.818
  const sigs = [
    { x: cx - W * 0.26, name: doc.sig1Name, role: doc.sig1Role },
    { x: cx + W * 0.26, name: doc.sig2Name, role: doc.sig2Role },
  ]
  for (const sig of sigs) {
    ctx.strokeStyle = RULE
    ctx.lineWidth = Math.max(2.5, W * 0.0011)
    ctx.beginPath()
    ctx.moveTo(sig.x - W * 0.115, sigY)
    ctx.lineTo(sig.x + W * 0.115, sigY)
    ctx.stroke()
    const n = sig.name.trim()
    if (n) {
      ctx.fillStyle = INK
      ctx.font = `600 ${W * 0.02}px ${stack}`
      drawCentered(ctx, n, sig.x, sigY + H * 0.038)
    }
    const r = sig.role.trim()
    if (r) {
      ctx.fillStyle = MUTED
      ctx.font = `400 ${W * 0.0155}px ${stack}`
      drawCentered(ctx, r, sig.x, sigY + H * (n ? 0.07 : 0.038))
    }
  }

  // The seal sits between the two signature blocks.
  drawSeal(ctx, cx, H * 0.8, W * 0.042, accent)

  ctx.restore()
}

// ---------- storage ----------

/** Read the key back, the house way: validate every field, drop what does not
 *  validate, and fall back to defaults. A corrupt key never breaks the page. */
function loadStored(): StoredCert | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed: unknown = JSON.parse(raw)
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return null
    const e = parsed as Record<string, unknown>
    const d = (typeof e.doc === 'object' && e.doc !== null && !Array.isArray(e.doc) ? e.doc : {}) as Record<string, unknown>
    const t = (typeof e.style === 'object' && e.style !== null && !Array.isArray(e.style) ? e.style : {}) as Record<string, unknown>
    const str = (v: unknown): string => (typeof v === 'string' ? v : '')
    const isAccent = (v: unknown): v is AccentKey =>
      v === 'amber' || v === 'rose' || v === 'teal' || v === 'violet' || v === 'green' || v === 'orange'
    const isBorder = (v: unknown): v is BorderKey => v === 'classic' || v === 'minimal' || v === 'ticks'
    return {
      doc: {
        title: str(d.title),
        recipient: str(d.recipient),
        citation: str(d.citation),
        organisation: str(d.organisation),
        dateLine: str(d.dateLine),
        sig1Name: str(d.sig1Name),
        sig1Role: str(d.sig1Role),
        sig2Name: str(d.sig2Name),
        sig2Role: str(d.sig2Role),
      },
      style: {
        border: isBorder(t.border) ? t.border : EMPTY_CERT.style.border,
        accent: isAccent(t.accent) ? t.accent : EMPTY_CERT.style.accent,
        font: t.font === 'sans' ? 'sans' : 'serif',
      },
    }
  } catch {
    return null
  }
}

/** One offscreen canvas at full A4 landscape, drawn by the same
 *  renderCertificate the preview uses; this is what exports and prints. */
function renderToCanvas(doc: CertDoc, style: CertStyle): HTMLCanvasElement | null {
  const canvas = document.createElement('canvas')
  canvas.width = CANVAS_W
  canvas.height = CANVAS_H
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  renderCertificate(ctx, CANVAS_W, CANVAS_H, doc, style)
  return canvas
}

// ---------- small components ----------

/** The design's segmented choices: buttons with aria-pressed, not selects, so
 *  every state is visible at once (the house chip style). */
function StyleRow<K extends string>({ label, options, value, onChange }: {
  label: string
  options: ReadonlyArray<{ key: K; name: string }>
  value: K
  onChange: (key: K) => void
}) {
  return (
    <div>
      <p className="mb-1.5 text-xs font-medium text-muted-foreground">{label}</p>
      <div role="group" aria-label={label} className="flex flex-wrap gap-1.5">
        {options.map((o) => (
          <button
            key={o.key}
            type="button"
            onClick={() => onChange(o.key)}
            aria-pressed={value === o.key}
            className={cn(
              'rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors',
              value === o.key ? 'border-primary bg-primary/10 text-primary' : 'bg-card text-foreground/80 hover:bg-muted/60',
            )}
          >
            {o.name}
          </button>
        ))}
      </div>
    </div>
  )
}

// ---------- the tool ----------

export function CertificateStudioTool() {
  // Defaults on both server and client for the first render; the stored
  // fields arrive after mount via the house deferred probe, so SSR and
  // hydration stay identical.
  const [cert, setCert] = useState<StoredCert>(EMPTY_CERT)
  const [mode, setMode] = useState<ModeKey>('single')
  const [rosterRaw, setRosterRaw] = useState('')
  const [batch, setBatch] = useState<{ names: string[]; index: number } | null>(null)
  const [printUrls, setPrintUrls] = useState<string[]>([])
  const [loaded, setLoaded] = useState(false)
  // Set by Clear everything: the save effect skips one round so the wiped
  // key stays dead instead of being immediately rewritten.
  const skipSaveRef = useRef(false)

  // Saved on change, fields only: no image ever enters this key.
  useEffect(() => {
    if (!loaded) return
    if (skipSaveRef.current) {
      skipSaveRef.current = false
      return
    }
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(cert))
    } catch {
      /* storage full or blocked — the tab still works, it just won't persist */
    }
  }, [cert, loaded])

  // Load once after mount. First visit (no key) gets the sample, so the
  // shape is visible before a single keystroke; after Clear everything the
  // key holds the empty fields, so the sample only returns on a truly
  // fresh browser.
  useEffect(() => {
    const t = window.setTimeout(() => {
      const stored = loadStored()
      if (stored) setCert(stored)
      else setCert(sampleCert())
      setLoaded(true)
    }, 0)
    return () => window.clearTimeout(t)
  }, [])

  // The print dialog closing (done or cancelled) releases the sheets.
  useEffect(() => {
    const clear = () => setPrintUrls([])
    window.addEventListener('afterprint', clear)
    return () => window.removeEventListener('afterprint', clear)
  }, [])

  const setDoc = (patch: Partial<CertDoc>) =>
    setCert((cur) => ({ ...cur, doc: { ...cur.doc, ...patch } }))

  const setStyle = (patch: Partial<CertStyle>) =>
    setCert((cur) => ({ ...cur, style: { ...cur.style, ...patch } }))

  // In batch mode the preview shows the roster's current recipient over the
  // shared fields; in single mode it shows the fields as typed.
  const activeDoc = useMemo<CertDoc>(() => {
    if (mode === 'batch' && batch && batch.names.length > 0) {
      return { ...cert.doc, recipient: batch.names[batch.index] ?? '' }
    }
    return cert.doc
  }, [mode, batch, cert.doc])

  const previewRef = useRef<HTMLCanvasElement | null>(null)

  // The preview calls the one renderer, at the export's exact dimensions.
  useEffect(() => {
    const canvas = previewRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    renderCertificate(ctx, CANVAS_W, CANVAS_H, activeDoc, cert.style)
  }, [activeDoc, cert.style])

  const rosterCount = useMemo(
    () => rosterRaw.split(/\r?\n/).filter((s) => s.trim().length > 0).length,
    [rosterRaw],
  )

  const renderBatch = () => {
    const names = rosterRaw.split(/\r?\n/).map((s) => s.trim()).filter((s) => s.length > 0)
    if (names.length === 0) {
      toast.error('The roster is empty. Type one name per line first.')
      return
    }
    const kept = names.slice(0, MAX_ROSTER)
    const dropped = names.length - kept.length
    setBatch({ names: kept, index: 0 })
    if (dropped > 0) {
      toast.warning(`The cap is ${MAX_ROSTER} names: ${dropped} extra ${dropped === 1 ? 'line was' : 'lines were'} dropped.`)
    }
    toast.success(`${kept.length} ${kept.length === 1 ? 'certificate' : 'certificates'} rendered. Step through them below.`)
  }

  const stepBatch = (dir: -1 | 1) => {
    setBatch((b) => {
      if (!b || b.names.length === 0) return b
      const next = Math.min(Math.max(b.index + dir, 0), b.names.length - 1)
      return { ...b, index: next }
    })
  }

  const downloadPng = (doc: CertDoc, base: string) => {
    const canvas = renderToCanvas(doc, cert.style)
    if (!canvas) {
      toast.error('This browser refused to create a canvas, so the PNG cannot be built here.')
      return
    }
    canvas.toBlob((blob) => {
      if (!blob) {
        toast.error('Could not build the PNG. Try again.')
        return
      }
      downloadBlob(blob, `certificate-${safeFilename(base)}.png`)
    }, 'image/png')
  }

  const printCerts = (docs: CertDoc[]) => {
    const urls: string[] = []
    for (const d of docs) {
      const canvas = renderToCanvas(d, cert.style)
      if (!canvas) {
        toast.error('This browser refused to create a canvas, so printing cannot run here.')
        return
      }
      urls.push(canvas.toDataURL('image/png'))
    }
    setPrintUrls(urls)
    // A beat so the sheets paint before the dialog opens; the afterprint
    // listener clears them again afterwards.
    window.setTimeout(() => window.print(), 400)
  }

  const wipeAll = () => {
    skipSaveRef.current = true
    // Write the empty fields rather than deleting the key, so a cleared
    // browser does not get the first-visit sample back on the next load.
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(EMPTY_CERT))
    } catch {
      /* blocked — the state still clears */
    }
    setCert(EMPTY_CERT)
    setBatch(null)
    setPrintUrls([])
  }

  return (
    <div className="space-y-4">
      <style dangerouslySetInnerHTML={{ __html: PRINT_CSS }} />

      {/* Print-only sheets: hidden on screen, one landscape image per page
          when the browser's dialog runs. */}
      <div className="cert-print-root hidden" aria-hidden="true">
        {printUrls.map((url, i) => (
          <img key={i} src={url} alt="" className="cert-print-sheet" />
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => setCert(sampleCert())}
        >
          <Award className="size-4" aria-hidden="true" /> Load sample
        </Button>
        <TwoStepClear
          question="Clear every certificate field and the stored design in this browser?"
          confirmLabel="Clear"
          keepLabel="Keep"
          onErase={wipeAll}
          testId="certificate-clear"
          trigger={
            <>
              <RotateCcw className="size-4" aria-hidden="true" /> Clear everything
            </>
          }
        />
      </div>

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_420px]">
        <div className="space-y-4">
          <div className="rounded-xl border bg-card p-4">
            <StyleRow label="Mode" options={MODES} value={mode} onChange={(key) => setMode(key)} />
            <p className="mt-3 text-xs text-muted-foreground">
              {mode === 'single'
                ? 'Single: the fields below make one certificate. Download its PNG or print it straight from here.'
                : 'Batch: paste a roster one name per line, render it, and step through one certificate per recipient.'}
            </p>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="cert-fields-form">
            <p className="text-xs font-medium text-muted-foreground">The document</p>
            <div className="mt-3 space-y-3">
              <div>
                <Label htmlFor="cert-title">Title line</Label>
                <Input
                  id="cert-title"
                  value={cert.doc.title}
                  onChange={(e) => setDoc({ title: e.target.value })}
                  maxLength={80}
                  className="mt-1.5"
                />
              </div>
              <div>
                <Label htmlFor="cert-recipient">Recipient name</Label>
                <Input
                  id="cert-recipient"
                  value={cert.doc.recipient}
                  onChange={(e) => setDoc({ recipient: e.target.value })}
                  placeholder="Amara Okafor"
                  maxLength={60}
                  className="mt-1.5"
                />
              </div>
              <div>
                <Label htmlFor="cert-citation">Citation</Label>
                <Textarea
                  id="cert-citation"
                  value={cert.doc.citation}
                  onChange={(e) => setDoc({ citation: e.target.value })}
                  rows={2}
                  maxLength={MAX_CITATION}
                  placeholder="For completing the community data-literacy course with distinction."
                  className="mt-1.5"
                />
                <p className="mt-1 text-xs text-muted-foreground">
                  A sentence or two; the {MAX_CITATION}-character cap keeps the block inside the layout.
                </p>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <Label htmlFor="cert-org">Organisation</Label>
                  <Input
                    id="cert-org"
                    value={cert.doc.organisation}
                    onChange={(e) => setDoc({ organisation: e.target.value })}
                    placeholder="Northside Learning Collective"
                    maxLength={80}
                    className="mt-1.5"
                  />
                </div>
                <div>
                  <Label htmlFor="cert-date">Date line</Label>
                  <Input
                    id="cert-date"
                    value={cert.doc.dateLine}
                    onChange={(e) => setDoc({ dateLine: e.target.value })}
                    placeholder="14 March 2025"
                    maxLength={40}
                    className="mt-1.5"
                  />
                </div>
              </div>
            </div>
            <p className="mt-3 text-xs text-muted-foreground">
              Blank fields simply do not draw, so an all-blank document is the blank certificate: borders, furniture and two
              unsigned lines.
            </p>
          </div>

          <div className="rounded-xl border bg-card p-4">
            <p className="text-xs font-medium text-muted-foreground">The signatures</p>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="cert-sig1-name">First signer</Label>
                <Input
                  id="cert-sig1-name"
                  value={cert.doc.sig1Name}
                  onChange={(e) => setDoc({ sig1Name: e.target.value })}
                  placeholder="Dr. Helena Ruiz"
                  maxLength={60}
                />
                <Input
                  id="cert-sig1-role"
                  value={cert.doc.sig1Role}
                  onChange={(e) => setDoc({ sig1Role: e.target.value })}
                  placeholder="Course Director"
                  maxLength={60}
                  aria-label="First signer’s role"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="cert-sig2-name">Second signer</Label>
                <Input
                  id="cert-sig2-name"
                  value={cert.doc.sig2Name}
                  onChange={(e) => setDoc({ sig2Name: e.target.value })}
                  placeholder="Tomas Lindqvist"
                  maxLength={60}
                />
                <Input
                  id="cert-sig2-role"
                  value={cert.doc.sig2Role}
                  onChange={(e) => setDoc({ sig2Role: e.target.value })}
                  placeholder="Programme Chair"
                  maxLength={60}
                  aria-label="Second signer’s role"
                />
              </div>
            </div>
            <p className="mt-3 text-xs text-muted-foreground">
              Each block prints a name over a role beneath its rule. The rules draw even when blank, so the template is ready to
              sign by hand.
            </p>
          </div>

          <div className="rounded-xl border bg-card p-4">
            <p className="text-xs font-medium text-muted-foreground">The design</p>
            <div className="mt-3 space-y-4">
              <StyleRow label="Border" options={BORDERS} value={cert.style.border} onChange={(key) => setStyle({ border: key })} />
              <div>
                <p className="mb-1.5 text-xs font-medium text-muted-foreground">Accent</p>
                <div role="group" aria-label="Accent color" className="flex flex-wrap gap-2">
                  {ACCENTS.map((a) => (
                    <button
                      key={a.key}
                      type="button"
                      onClick={() => setStyle({ accent: a.key })}
                      aria-pressed={cert.style.accent === a.key}
                      aria-label={`${a.label} accent`}
                      title={`${a.label} accent`}
                      style={{ backgroundColor: a.hex }}
                      className={cn(
                        'size-7 rounded-full border border-foreground/20 transition-shadow',
                        cert.style.accent === a.key && 'ring-2 ring-foreground/70 ring-offset-2 ring-offset-card',
                      )}
                    />
                  ))}
                </div>
              </div>
              <StyleRow label="Typeface" options={FONT_CHOICES} value={cert.style.font} onChange={(key) => setStyle({ font: key })} />
            </div>
            <p className="mt-4 text-xs text-muted-foreground">
              Six accents, amber first; blue is left out on purpose. Every border, flourish and the seal are canvas paths, so no
              images ride along.
            </p>
          </div>

          {mode === 'batch' && (
            <div className="rounded-xl border bg-card p-4" data-testid="cert-batch">
              <div className="flex items-center justify-between gap-2">
                <Label htmlFor="cert-roster">The roster: names, one per line</Label>
                <p
                  className={cn(
                    'text-xs tabular-nums text-muted-foreground',
                    rosterCount > MAX_ROSTER && 'font-medium text-destructive',
                  )}
                >
                  {rosterCount} of {MAX_ROSTER}
                </p>
              </div>
              <Textarea
                id="cert-roster"
                value={rosterRaw}
                onChange={(e) => setRosterRaw(e.target.value)}
                rows={8}
                placeholder={'One name per line, for example:\nAmara Okafor\nJonas Weber\nPriya Sharma'}
                className="mt-1.5 font-mono text-sm"
              />
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <Button type="button" onClick={renderBatch} disabled={rosterCount === 0}>
                  <ListChecks className="size-4" aria-hidden="true" /> Render batch
                </Button>
              </div>
              <p className="mt-3 text-xs text-muted-foreground">
                Up to {MAX_ROSTER} names; blank lines are skipped and anything past the cap is dropped, with a note saying how
                many. The roster lives in this tab only: it is never stored, so reload clears it.
              </p>
            </div>
          )}
        </div>

        <div className="space-y-4">
          <div className="mx-auto w-full max-w-[420px]">
            <div data-testid="cert-preview" className="overflow-hidden rounded-xl border bg-muted/40 p-2">
              <canvas
                ref={previewRef}
                width={CANVAS_W}
                height={CANVAS_H}
                role="img"
                aria-label="Certificate preview, A4 landscape"
                className="block h-auto w-full rounded-lg"
              />
            </div>
            <p className="mt-2 text-center text-xs text-muted-foreground">
              Live preview at A4 landscape: the same renderCertificate call that draws the PNG export and every print sheet, so
              the three cannot disagree.
            </p>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="cert-export">
            <p className="text-xs font-medium text-muted-foreground">The export</p>
            {mode === 'batch' ? (
              batch ? (
                <div className="mt-3 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      aria-label="Previous recipient"
                      disabled={batch.index <= 0}
                      onClick={() => stepBatch(-1)}
                    >
                      <ChevronLeft className="size-4" aria-hidden="true" />
                    </Button>
                    <p className="min-w-0 flex-1 truncate text-center text-xs text-muted-foreground" aria-live="polite">
                      Recipient {batch.index + 1} of {batch.names.length}:{' '}
                      <span className="font-medium text-foreground">{batch.names[batch.index]}</span>
                    </p>
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      aria-label="Next recipient"
                      disabled={batch.index >= batch.names.length - 1}
                      onClick={() => stepBatch(1)}
                    >
                      <ChevronRight className="size-4" aria-hidden="true" />
                    </Button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      onClick={() => downloadPng(activeDoc, batch.names[batch.index] ?? 'certificate')}
                    >
                      <Download className="size-4" aria-hidden="true" /> PNG for this recipient
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => printCerts(batch.names.map((n) => ({ ...cert.doc, recipient: n })))}
                    >
                      <Printer className="size-4" aria-hidden="true" /> Print all
                    </Button>
                  </div>
                </div>
              ) : (
                <p className="mt-3 text-xs text-muted-foreground">
                  Render the roster first: the stepper, the per-name PNG and Print all appear once a batch exists.
                </p>
              )
            ) : (
              <div className="mt-3 flex flex-wrap gap-2">
                <Button type="button" onClick={() => downloadPng(cert.doc, cert.doc.recipient.trim() || 'certificate')}>
                  <Download className="size-4" aria-hidden="true" /> Download PNG
                </Button>
                <Button type="button" variant="outline" onClick={() => printCerts([cert.doc])}>
                  <Printer className="size-4" aria-hidden="true" /> Print
                </Button>
              </div>
            )}
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
              The PNG builds at 300 DPI on an offscreen canvas from the same render function as this preview. Print hands the
              browser one A4 landscape sheet per certificate; the browser’s dialog makes the PDF, not this page.
            </p>
          </div>
        </div>
      </div>

      <p className="rounded-lg border bg-muted/40 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
        The honest limits: the roster caps at {MAX_ROSTER} names, the citation field caps at {MAX_CITATION} characters so its
        block stays inside the layout, and Print all builds every sheet in this tab before the dialog opens, so a hundred-name
        roster is a hundred big images: if the print dialog chokes, print the roster in smaller passes. The preview, the PNG and
        the print sheets all come from one render function, so what you see is what prints; no PDF is built here, the browser’s
        own dialog does that.
      </p>

      <PrivacyStrip detail="Everything happens in this tab: the certificate renders on your own canvas, names never upload, and the only stored thing is the field text in this browser under one key." />
    </div>
  )
}
