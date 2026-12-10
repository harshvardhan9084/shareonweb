'use client'

// SVG Viewer — preview an SVG safely, read its structure, and export a PNG
// proof, entirely in this tab.
//
// SECURITY MODEL, stated once and honestly: the markup renders inside an
// <img> element, where scripts never run and external references do not
// execute — that is the browser's sandbox, and this page relies on it rather
// than reimplementing it. The DOMParser pass below builds a detached document
// ('image/svg+xml') for the info panel only; it is never injected into the
// live DOM, so nothing in the parsed tree can execute either.
//
// The info panel is a real walk of that parsed tree: width/height/viewBox
// attributes (with the missing-viewBox honesty note), an element census, any
// embedded <image> hrefs (external refs named as such — they will not load
// inside the <img> sandbox), a has-script flag, and the fill/stroke color
// census. The canvas color check exists only to normalize named/rgb() colors
// into hex text; it draws nothing user-visible.
//
// The export draws the loaded <img> onto a canvas at 1x/2x/4x with a
// transparent or white background. An SVG image is same-origin and runs in
// secure static mode, so the canvas stays clean and the PNG can be produced.
// A raster proof pair (live render vs exported PNG at 1x) lets the export be
// checked before it is trusted.
//
// Sample: a hand-written badge SVG (rounded rect, path, circle, text) is
// loaded into the paste panel and rendered through the same path as a drop.
// Nothing is fetched; nothing is uploaded. The pasted markup persists under
// sow-svg-view-markup-v1; a dropped file's text stays in memory only.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Download, FileSearch, Loader2, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { DropZone, PrivacyStrip, downloadBlob, formatBytes } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { ProofPair } from '@/components/instant/proof-pair'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { useDraft } from '@/hooks/use-draft'

// ------------------------------------------------------------------ limits ---

const MAX_BYTES = 5 * 1024 * 1024
const LADDER = [0.25, 0.5, 1, 2, 4, 8]

const SAMPLE_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="280" height="120" viewBox="0 0 280 120" role="img" aria-label="Sample badge built in this tab">
  <rect x="8" y="8" width="264" height="104" rx="18" fill="#0f766e"/>
  <rect x="8" y="8" width="264" height="104" rx="18" fill="none" stroke="#134e4a" stroke-width="3"/>
  <circle cx="64" cy="60" r="26" fill="#fbbf24"/>
  <path d="M40 78 Q64 40 88 78" fill="none" stroke="#7c2d12" stroke-width="5" stroke-linecap="round"/>
  <text x="112" y="52" font-family="Arial, sans-serif" font-size="22" font-weight="bold" fill="#ffffff">ShareOnWeb</text>
  <text x="112" y="80" font-family="Arial, sans-serif" font-size="13" fill="#ccfbf1">Sample SVG built in this tab</text>
</svg>`

const DRAFT_KEY = 'sow-svg-view-markup-v1'

// ------------------------------------------------------------------- types ---

interface SvgInfo {
  ok: boolean
  parseError: string | null
  rootTag: string | null
  width: string | null
  height: string | null
  viewBox: string | null
  rootChildren: number
  totalElements: number
  counts: Array<{ tag: string; count: number }>
  images: Array<{ kind: string; href: string }>
  hasScript: boolean
  handlerAttrs: number
  colors: Array<{ color: string; count: number }>
}

interface ExportProof {
  beforeUrl: string
  afterUrl: string
  scaleLabel: string
  bgLabel: string
}

// ------------------------------------------------------------------ helpers --

function isSvgName(name: string, type: string): boolean {
  return /\.svg$/i.test(name) || type === 'image/svg+xml'
}

/** Normalize any paint value the canvas understands into text — '#rrggbb',
 *  'rgba(...)', or the raw value when the canvas refuses it. This canvas is
 *  1x1 and never rendered; it exists so 'RebeccaPurple' and '#663399' count
 *  as the same color. */
function normalizeColor(value: string): string | null {
  const v = value.trim().toLowerCase()
  if (!v || v === 'none' || v === 'inherit' || v === 'currentcolor' || v === 'transparent') return null
  if (v.startsWith('url(')) return null // gradient/pattern references — not a flat color
  try {
    const canvas = document.createElement('canvas')
    canvas.width = 1
    canvas.height = 1
    const ctx = canvas.getContext('2d')
    if (!ctx) return v
    ctx.fillStyle = '#010203'
    ctx.fillStyle = v
    const set = ctx.fillStyle
    return typeof set === 'string' ? set : v
  } catch {
    return v
  }
}

function parseSvgInfo(text: string): SvgInfo {
  const empty: SvgInfo = {
    ok: false, parseError: null, rootTag: null, width: null, height: null, viewBox: null,
    rootChildren: 0, totalElements: 0, counts: [], images: [], hasScript: false, handlerAttrs: 0, colors: [],
  }
  if (!text.trim()) return { ...empty, parseError: 'No markup to parse yet.' }
  let doc: Document
  try {
    doc = new DOMParser().parseFromString(text, 'image/svg+xml')
  } catch {
    return { ...empty, parseError: 'The parser refused this markup outright.' }
  }
  const err = doc.querySelector('parsererror')
  if (err) {
    return { ...empty, parseError: 'XML parse error — the markup is not well-formed XML (SVG must be). Check for unclosed tags or stray ampersands.' }
  }
  const root = doc.documentElement
  const isSvgRoot = root.tagName.toLowerCase() === 'svg'
  const counts = new Map<string, number>()
  const all = root.getElementsByTagName('*')
  let totalElements = 1
  for (let i = 0; i < all.length; i++) {
    const tag = all[i].tagName.toLowerCase()
    counts.set(tag, (counts.get(tag) ?? 0) + 1)
    totalElements += 1
  }
  if (isSvgRoot) {
    counts.set('svg', (counts.get('svg') ?? 0) + 1)
  }
  const images: Array<{ kind: string; href: string }> = []
  const imageEls = root.getElementsByTagName('image')
  for (let i = 0; i < imageEls.length; i++) {
    const el = imageEls[i]
    const href = el.getAttribute('href') ?? el.getAttributeNS('http://www.w3.org/1999/xlink', 'href') ?? '(no href)'
    let kind: string
    if (href.startsWith('data:')) kind = 'embedded data URI'
    else if (/^https?:\/\//i.test(href)) kind = 'external http(s) — will NOT load inside the img sandbox'
    else kind = 'relative/other reference — will NOT load inside the img sandbox'
    images.push({ kind, href: href.length > 120 ? `${href.slice(0, 120)}…` : href })
  }
  let handlerAttrs = 0
  for (let i = 0; i < all.length; i++) {
    const attrs = all[i].attributes
    for (let a = 0; a < attrs.length; a++) {
      if (/^on/i.test(attrs[a].name)) handlerAttrs += 1
    }
  }
  const colorCounts = new Map<string, number>()
  for (let i = 0; i < all.length; i++) {
    const el = all[i]
    for (const attrName of ['fill', 'stroke', 'stop-color', 'flood-color', 'lighting-color']) {
      const v = el.getAttribute(attrName)
      if (!v) continue
      const norm = normalizeColor(v)
      if (norm) colorCounts.set(norm, (colorCounts.get(norm) ?? 0) + 1)
    }
  }
  const colors = [...colorCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([color, count]) => ({ color, count }))
  return {
    ok: true,
    parseError: isSvgRoot ? null : 'The root element is not <svg> — rendering may still work if the browser accepts it, but the census below walks whatever root is there.',
    rootTag: root.tagName,
    width: root.getAttribute('width'),
    height: root.getAttribute('height'),
    viewBox: root.getAttribute('viewBox'),
    rootChildren: root.children.length,
    totalElements,
    counts: [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([tag, count]) => ({ tag, count })),
    images,
    hasScript: root.getElementsByTagName('script').length > 0,
    handlerAttrs,
    colors,
  }
}

// ------------------------------------------------------------------ the tool --

export function SvgViewTool() {
  const [settings, setSettings] = useToolSettings<{ checker: boolean }>('svg-view', { checker: true })
  const [draft, setDraft] = useDraft<string>(DRAFT_KEY, '')
  const [fileText, setFileText] = useState<string | null>(null)
  const [fileName, setFileName] = useState<string | null>(null)
  const [fileBytes, setFileBytes] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const [renderError, setRenderError] = useState<string | null>(null)
  const [natural, setNatural] = useState<{ w: number; h: number } | null>(null)
  const [zoomIdx, setZoomIdx] = useState(2) // 1x on the ladder
  const [exportScale, setExportScale] = useState(1)
  const [whiteBg, setWhiteBg] = useState(false)
  const [proof, setProof] = useState<ExportProof | null>(null)
  const [exporting, setExporting] = useState(false)

  const activeText = fileText ?? draft
  const imgRef = useRef<HTMLImageElement | null>(null)
  const stageRef = useRef<HTMLDivElement | null>(null)
  const urlRef = useRef<string | null>(null)
  const proofUrlsRef = useRef<string[]>([])

  // Debounced object URL from the active text — typing in the paste box never
  // mints a blob per keystroke.
  const [imgUrl, setImgUrl] = useState<string | null>(null)
  useEffect(() => {
    const t = window.setTimeout(() => {
      const next = activeText.trim() ? URL.createObjectURL(new Blob([activeText], { type: 'image/svg+xml' })) : null
      const old = urlRef.current
      urlRef.current = next
      setImgUrl(next)
      setRenderError(null)
      setNatural(null)
      if (old) URL.revokeObjectURL(old)
    }, 350)
    return () => window.clearTimeout(t)
  }, [activeText])

  // Revocation lives behind a stable callback: the proof list grows after
  // mount, so the unmount sweep must read the ref at call time — a cleanup
  // that captured proofUrlsRef.current once would free only the URLs that
  // existed on mount day and leak every export after it.
  const revokeProofUrls = useCallback(() => {
    for (const u of proofUrlsRef.current) URL.revokeObjectURL(u)
    proofUrlsRef.current = []
  }, [])

  useEffect(() => {
    return () => {
      if (urlRef.current) URL.revokeObjectURL(urlRef.current)
      revokeProofUrls()
    }
  }, [revokeProofUrls])

  const info = useMemo(() => parseSvgInfo(activeText), [activeText])

  const handleFiles = useCallback(
    (files: File[]) => {
      const f = files[0]
      if (!f) return
      if (!isSvgName(f.name, f.type)) {
        setError(`"${f.name}" is not an .svg — this viewer takes SVG markup only.`)
        return
      }
      if (f.size > MAX_BYTES) {
        setError(`"${f.name}" is ${formatBytes(f.size)} — the cap here is 5 MB of markup, parsed as text in this tab.`)
        return
      }
      setError(null)
      setProof(null)
      f.text()
        .then((text) => {
          setFileText(text)
          setFileName(f.name)
          setFileBytes(f.size)
        })
        .catch(() => setError(`"${f.name}" could not be read in this tab — the browser refused the file read.`))
    },
    [],
  )

  function editDraft(v: string) {
    // Typing in the box switches the source to the (persisted) pasted markup
    // and drops the in-memory file copy — one active source, honestly labeled.
    if (fileText != null) {
      setFileText(null)
      setFileName(null)
      setFileBytes(0)
    }
    setDraft(v)
  }

  function clearAll() {
    setFileText(null)
    setFileName(null)
    setFileBytes(0)
    setDraft('')
    setError(null)
    setRenderError(null)
    setNatural(null)
    setProof(null)
    setZoomIdx(2)
  }

  function loadSample() {
    setFileText(null)
    setFileName(null)
    setFileBytes(0)
    setError(null)
    setProof(null)
    setDraft(SAMPLE_SVG)
  }

  const zoom = LADDER[zoomIdx]

  function fitZoom() {
    const stage = stageRef.current
    if (!stage || !natural || natural.w === 0 || natural.h === 0) return
    const pad = 32
    const fit = Math.min(
      (stage.clientWidth - pad) / natural.w,
      (stage.clientHeight - pad) / natural.h,
    )
    let best = 0
    for (let i = 0; i < LADDER.length; i++) {
      if (LADDER[i] <= fit) best = i
    }
    setZoomIdx(best)
  }

  const rasterize = useCallback(
    (scale: number): Promise<Blob | null> =>
      new Promise((resolve) => {
        const img = imgRef.current
        if (!img || !imgUrl || !natural || natural.w === 0 || natural.h === 0) {
          resolve(null)
          return
        }
        const canvas = document.createElement('canvas')
        canvas.width = Math.max(1, Math.round(natural.w * scale))
        canvas.height = Math.max(1, Math.round(natural.h * scale))
        const ctx = canvas.getContext('2d')
        if (!ctx) {
          resolve(null)
          return
        }
        if (whiteBg) {
          ctx.fillStyle = '#ffffff'
          ctx.fillRect(0, 0, canvas.width, canvas.height)
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
        canvas.toBlob((blob) => resolve(blob), 'image/png')
      }),
    [imgUrl, natural, whiteBg],
  )

  async function runExport() {
    if (!imgUrl || !natural) return
    setExporting(true)
    try {
      const scale = exportScale
      const outBlob = await rasterize(scale)
      if (!outBlob) {
        setRenderError('The export could not rasterize — the render must be loaded and have a natural size first.')
        return
      }
      const stem = fileName ? fileName.replace(/\.svg$/i, '') : 'svg-preview'
      downloadBlob(outBlob, `${stem}-${scale}x.png`)
      // The proof pair always compares at 1x — the live render against the
      // exported PNG at the same scale — so a mismatch is visible at all.
      const proofBlob = await rasterize(1)
      if (proofBlob) {
        const beforeUrl = imgUrl
        const afterUrl = URL.createObjectURL(proofBlob)
        proofUrlsRef.current.push(afterUrl)
        setProof({ beforeUrl, afterUrl, scaleLabel: `${scale}x`, bgLabel: whiteBg ? 'white background' : 'transparent background' })
      }
    } finally {
      setExporting(false)
    }
  }

  const naturalNote =
    natural && natural.w > 0 && natural.h > 0
      ? `${natural.w}\u00d7${natural.h} px (reported by the browser)`
      : 'The browser has not reported a natural size yet — an SVG with no width/height attributes has no intrinsic pixel size until something sizes it.'

  return (
    <div>
      {!fileText && !draft.trim() ? (
        <div>
          <DropZone
            onFiles={handleFiles}
            accept=".svg,image/svg+xml"
            multiple={false}
            title="Drop an SVG to preview it safely"
            hint="One .svg up to 5 MB — rendered inside an <img> sandbox, where scripts never run. Pasted markup works too."
          />
          <div className="mt-4 rounded-xl border bg-card p-4">
            <Label htmlFor="svg-view-paste">Or paste SVG markup</Label>
            <Textarea
              id="svg-view-paste"
              value={draft}
              onChange={(e) => editDraft(e.target.value)}
              placeholder={'<svg xmlns="http://www.w3.org/2000/svg" …>'}
              className="mt-2 min-h-32 font-mono text-xs"
              aria-describedby="svg-view-paste-note"
            />
            <p id="svg-view-paste-note" className="mt-1 text-xs text-muted-foreground">
              Draft autosaves in this browser (sow-svg-view-markup-v1). The render appears as soon as the markup parses.
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <Button variant="secondary" className="min-h-11" onClick={loadSample} data-testid="svg-view-sample">
                Try a sample badge SVG (built in this tab)
              </Button>
              <p className="text-xs text-muted-foreground">A hand-written badge: rounded rect, path, circle, text.</p>
            </div>
          </div>
          {error && (
            <p role="alert" className="mt-3 rounded-lg border border-destructive/40 bg-destructive/5 px-3 py-2 text-sm text-destructive">
              {error}
            </p>
          )}
          <PrivacyStrip detail="The SVG renders inside an <img> element — the browser's own sandbox, where scripts never run and external references do not execute. The markup is parsed on this device for the info panel and never re-injected into the page; nothing uploads." />
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card p-4">
            <p className="flex min-w-0 items-center gap-2 text-sm font-medium">
              <FileSearch className="size-4 shrink-0 text-primary" aria-hidden="true" />
              <span className="truncate">
                {fileName ?? 'Pasted markup'}
                {fileBytes > 0 ? ` · ${formatBytes(fileBytes)}` : ''}
                {fileName && <span className="text-xs font-normal text-muted-foreground"> (file text stays in memory, never persisted)</span>}
              </span>
            </p>
            <div className="flex items-center gap-2">
              <Button size="sm" variant="outline" onClick={loadSample} data-testid="svg-view-sample">
                Load sample markup
              </Button>
              <TwoStepClear
                question="Clear this SVG and the info panels?"
                onErase={clearAll}
                testId="svg-view-clear"
                trigger={
                  <>
                    <Trash2 className="size-4" aria-hidden="true" /> Start over
                  </>
                }
              />
            </div>
          </div>

          {!fileName && (
            <div className="rounded-xl border bg-card p-4">
              <Label htmlFor="svg-view-paste-live">Pasted markup (edit to re-render)</Label>
              <Textarea
                id="svg-view-paste-live"
                value={draft}
                onChange={(e) => editDraft(e.target.value)}
                className="mt-2 min-h-32 font-mono text-xs"
                aria-describedby="svg-view-paste-note"
              />
            </div>
          )}

          {error && (
            <p role="alert" className="rounded-lg border border-destructive/40 bg-destructive/5 px-3 py-2 text-sm text-destructive">
              {error}
            </p>
          )}

          {/* stage */}
          <section className="rounded-xl border bg-card p-4" data-testid="svg-view-stage" aria-label="SVG stage">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-1">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setZoomIdx((i) => Math.max(0, i - 1))}
                  disabled={zoomIdx === 0}
                  aria-label="Zoom out"
                >
                  −
                </Button>
                <span className="min-w-16 text-center font-mono text-sm" aria-live="polite">
                  {zoom}×
                </span>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setZoomIdx((i) => Math.min(LADDER.length - 1, i + 1))}
                  disabled={zoomIdx === LADDER.length - 1}
                  aria-label="Zoom in"
                >
                  +
                </Button>
                <Button size="sm" variant="ghost" onClick={fitZoom} aria-label="Fit the SVG to the stage">
                  Fit
                </Button>
              </div>
              <Button
                size="sm"
                variant={settings.checker ? 'default' : 'outline'}
                aria-pressed={settings.checker}
                onClick={() => setSettings({ checker: !settings.checker })}
              >
                Checkerboard {settings.checker ? 'on' : 'off'}
              </Button>
              <p className="text-xs text-muted-foreground" aria-live="polite">
                Natural size: {naturalNote}
              </p>
            </div>
            <div
              ref={stageRef}
              className="mt-3 flex max-h-[28rem] min-h-64 items-center justify-center overflow-auto rounded-lg border p-4"
              style={
                settings.checker
                  ? {
                      backgroundImage:
                        'conic-gradient(#e4e4e7 90deg, #ffffff 90deg 180deg, #e4e4e7 180deg 270deg, #ffffff 270deg)',
                      backgroundSize: '16px 16px',
                    }
                  : { backgroundColor: 'var(--muted-30, transparent)' }
              }
            >
              {imgUrl ? (
                <img
                  ref={imgRef}
                  src={imgUrl}
                  alt="SVG preview"
                  className="max-w-none"
                  style={{ width: natural && natural.w > 0 ? Math.round(natural.w * zoom) : undefined, height: natural && natural.h > 0 ? Math.round(natural.h * zoom) : undefined }}
                  onLoad={(e) => {
                    const el = e.currentTarget
                    setNatural({ w: el.naturalWidth, h: el.naturalHeight })
                  }}
                  onError={() => {
                    setNatural(null)
                    setRenderError(
                      'The browser refused to render this markup as an image — either the XML does not parse, or the root element is not an <svg> it accepts.',
                    )
                  }}
                />
              ) : (
                <p className="text-sm text-muted-foreground">Markup will render here.</p>
              )}
            </div>
            {renderError && (
              <p role="alert" className="mt-2 rounded-lg border border-destructive/40 bg-destructive/5 px-3 py-2 text-xs text-destructive">
                {renderError}
              </p>
            )}
            <p className="mt-2 text-xs text-muted-foreground">
              Security model, in one sentence: this renders inside an &lt;img&gt;, where scripts never run and external
              references do not execute — and the info panel below comes from a detached parse that never touches the
              live page.
            </p>
          </section>

          {/* info panel */}
          <section className="rounded-xl border bg-card p-4" data-testid="svg-view-info" aria-label="SVG structure information">
            <p className="text-sm font-medium">Info (DOMParser walk)</p>
            {info.parseError ? (
              <p role="alert" className="mt-2 text-sm text-destructive">
                {info.parseError}
              </p>
            ) : (
              <div className="mt-2 space-y-3">
                <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                  <div className="rounded-lg border px-3 py-2">
                    <p className="text-xs text-muted-foreground">Width attr</p>
                    <p className="font-mono text-xs">{info.width ?? 'absent'}</p>
                  </div>
                  <div className="rounded-lg border px-3 py-2">
                    <p className="text-xs text-muted-foreground">Height attr</p>
                    <p className="font-mono text-xs">{info.height ?? 'absent'}</p>
                  </div>
                  <div className="rounded-lg border px-3 py-2">
                    <p className="text-xs text-muted-foreground">viewBox</p>
                    <p className="font-mono text-xs">{info.viewBox ?? 'absent'}</p>
                  </div>
                  <div className="rounded-lg border px-3 py-2">
                    <p className="text-xs text-muted-foreground">Root children / elements</p>
                    <p className="font-mono text-xs">
                      {info.rootChildren} / {info.totalElements}
                    </p>
                  </div>
                </div>
                {!info.viewBox && (
                  <p className="text-xs text-muted-foreground">
                    Honesty note: there is no viewBox attribute. Without one, scaling and coordinate math depend purely
                    on the width/height attributes, and responsive sizing behaves differently than designers expect.
                  </p>
                )}
                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Element census</p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {info.counts.map((c) => (
                      <span key={c.tag} className="rounded-full border bg-muted px-2 py-0.5 font-mono text-xs">
                        &lt;{c.tag}&gt; × {c.count}
                      </span>
                    ))}
                  </div>
                </div>
                {info.images.length > 0 && (
                  <div>
                    <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Embedded images</p>
                    <ul className="mt-1.5 space-y-1 text-xs">
                      {info.images.map((im, i) => (
                        <li key={i} className="font-mono">
                          {im.kind}: <span className="break-all">{im.href}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                {(info.hasScript || info.handlerAttrs > 0) && (
                  <p className="rounded-lg border border-amber-500/50 bg-amber-500/10 px-3 py-2 text-xs text-amber-700 dark:text-amber-400">
                    Script content present: {info.hasScript ? '<script> element(s) found; ' : ''}
                    {info.handlerAttrs > 0 ? `${info.handlerAttrs} on* handler attribute(s) found. ` : ''}
                    Inside the &lt;img&gt; render none of it can execute — it stays inert, and this page names it rather
                    than stripping it.
                  </p>
                )}
                {info.colors.length > 0 && (
                  <div>
                    <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                      Fill/stroke color census (top {info.colors.length})
                    </p>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {info.colors.map((c) => (
                        <span key={c.color} className="inline-flex items-center gap-1.5 rounded-full border bg-muted px-2 py-0.5 text-xs">
                          <span
                            aria-hidden="true"
                            className="inline-block size-3 rounded-full border"
                            style={{ backgroundColor: c.color }}
                          />
                          <span className="font-mono">{c.color}</span>
                          <span className="text-muted-foreground">× {c.count}</span>
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </section>

          {/* export */}
          <section className="rounded-xl border bg-card p-4" data-testid="svg-view-export" aria-label="PNG export">
            <p className="text-sm font-medium">PNG export</p>
            <div className="mt-3 flex flex-wrap items-center gap-4">
              <div className="flex flex-col gap-1">
                <span className="text-xs font-medium">Scale</span>
                <div className="flex gap-1">
                  {[1, 2, 4].map((s) => (
                    <Button
                      key={s}
                      type="button"
                      size="sm"
                      variant={exportScale === s ? 'default' : 'outline'}
                      aria-pressed={exportScale === s}
                      onClick={() => setExportScale(s)}
                    >
                      {s}×
                    </Button>
                  ))}
                </div>
              </div>
              <div className="flex flex-col gap-1">
                <span className="text-xs font-medium">Background</span>
                <div className="flex gap-1">
                  <Button
                    type="button"
                    size="sm"
                    variant={!whiteBg ? 'default' : 'outline'}
                    aria-pressed={!whiteBg}
                    onClick={() => setWhiteBg(false)}
                  >
                    Transparent
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant={whiteBg ? 'default' : 'outline'}
                    aria-pressed={whiteBg}
                    onClick={() => setWhiteBg(true)}
                  >
                    White
                  </Button>
                </div>
              </div>
              <Button type="button" className="min-h-11" onClick={() => void runExport()} disabled={!imgUrl || !natural || exporting}>
                {exporting ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <Download className="size-4" aria-hidden="true" />}
                Export PNG ({exportScale}×, {whiteBg ? 'white' : 'transparent'})
              </Button>
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              {natural && natural.w > 0
                ? `Output size: ${Math.round(natural.w * exportScale)}×${Math.round(natural.h * exportScale)} px.`
                : 'Output size appears once the render reports a natural size.'}
            </p>
            {proof && (
              <div className="mt-3">
                <ProofPair
                  beforeUrl={proof.beforeUrl}
                  afterUrl={proof.afterUrl}
                  beforeLabel="Live render"
                  afterLabel="Exported PNG (1×)"
                  alt="SVG export proof"
                  beforeMeta="the <img> as the browser renders it"
                  afterMeta={`1× raster${proof.bgLabel === 'white background' ? ', white background' : ', transparent'}`}
                />
                <p className="mt-1 text-xs text-muted-foreground">
                  The proof always compares at 1× so a mismatch is visible; the download above carries the scale you
                  chose ({proof.scaleLabel}, {proof.bgLabel}).
                </p>
              </div>
            )}
          </section>

          <PrivacyStrip detail="Rendering, parsing and the PNG export all happen in this tab. Pasted markup persists (sow-svg-view-markup-v1); a dropped file's text stays in memory only, and a dropped file's bytes never persist." />
        </div>
      )}
    </div>
  )
}
