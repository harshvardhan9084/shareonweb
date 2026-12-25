'use client'

// Word to PDF: one .docx in, a clean A4 PDF out, printed by the browser's
// own engine. mammoth reads the document in this tab; a small pass strips
// script tags and event handler attributes before the HTML is injected;
// print isolates the article in a detached root under a body class. The
// honesty card states the real edges before any file is chosen: structure
// converts, the file's fonts do not. Refusals name themselves: legacy .doc,
// foreign types, oversized files. Nothing is uploaded or stored; closing the
// tab forgets the document.

import { useEffect, useRef, useState } from 'react'
import { Check, FileDown, FileText, Loader2, Printer, RotateCcw, X } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  DropZone,
  PrivacyStrip,
  downloadBlob,
  formatBytes,
} from '@/components/instant/instant-kit'

const MAX_BYTES = 50 * 1000 * 1000

const PRINT_CLASS = 'sow-printing-word-to-pdf'
const PRINT_ROOT_ID = 'sow-word-to-pdf-print-root'

const CONVERTS = [
  'Headings',
  'Paragraphs',
  'Bold, italic and underline',
  'Lists',
  'Tables',
  'Images embedded in the document',
  'Hyperlinks',
]

const DOES_NOT_CONVERT = [
  'Multi-column layouts',
  'Headers and footers',
  'Text boxes',
  'Comments and tracked changes',
  'The document’s exact fonts; the PDF’s fonts come from your browser, not the file',
]

// Screen preview styles read the theme tokens, so the preview follows light
// and dark like every other surface. Structural rules stay here so the
// article reads as a document: headings, bordered tables, scrolling shells
// for wide tables, underlined links.
const DOC_SCREEN_CSS = `
.docx-table-wrap { overflow-x: auto; }
.docx-document { font-family: Georgia, 'Times New Roman', serif; font-size: 0.9375rem; line-height: 1.7; color: var(--foreground); overflow-wrap: break-word; }
.docx-document h1 { font-size: 1.5rem; font-weight: 700; line-height: 1.25; margin: 1.3em 0 0.5em; }
.docx-document h2 { font-size: 1.25rem; font-weight: 700; line-height: 1.3; margin: 1.25em 0 0.45em; }
.docx-document h3 { font-size: 1.08rem; font-weight: 600; margin: 1.15em 0 0.4em; }
.docx-document h4, .docx-document h5, .docx-document h6 { font-size: 1rem; font-weight: 600; margin: 1em 0 0.35em; }
.docx-document p { margin: 0.6em 0; }
.docx-document ul, .docx-document ol { margin: 0.6em 0; padding-left: 1.6em; }
.docx-document table { border-collapse: collapse; width: 100%; margin: 1em 0; font-size: 0.9em; }
.docx-document th, .docx-document td { border: 1px solid var(--border); padding: 6px 10px; text-align: left; vertical-align: top; }
.docx-document img { max-width: 100%; height: auto; }
.docx-document blockquote { border-left: 3px solid var(--border); margin: 1em 0; padding: 0.15em 1.1em; color: var(--muted-foreground); }
.docx-document a { color: var(--primary); text-decoration: underline; text-underline-offset: 2px; }
`

// Print and export rules use literal ink on white paper on purpose: the PDF
// must stay readable with dark mode switched on, and paper never changes.
// Shared by the injected print stylesheet and the downloaded HTML file so
// both produce the same pages.
const DOC_INK_CSS = `
.docx-document { font-family: Georgia, 'Times New Roman', serif; font-size: 11pt; line-height: 1.6; color: #1a1a1a; overflow-wrap: break-word; }
.docx-document h1 { font-size: 20pt; font-weight: 700; line-height: 1.25; margin: 1.2em 0 0.4em; }
.docx-document h2 { font-size: 16pt; font-weight: 700; line-height: 1.3; margin: 1.2em 0 0.4em; }
.docx-document h3 { font-size: 13pt; font-weight: 700; margin: 1.1em 0 0.35em; }
.docx-document h4, .docx-document h5, .docx-document h6 { font-size: 11.5pt; font-weight: 700; margin: 1em 0 0.3em; }
.docx-document p { margin: 0.55em 0; }
.docx-document ul, .docx-document ol { margin: 0.55em 0; padding-left: 1.6em; }
.docx-document table { border-collapse: collapse; width: 100%; margin: 0.9em 0; font-size: 10pt; }
.docx-document th, .docx-document td { border: 1px solid #c9c9c9; padding: 5px 8px; text-align: left; vertical-align: top; }
.docx-document img { max-width: 100%; height: auto; }
.docx-document blockquote { border-left: 3px solid #c9c9c9; margin: 0.9em 0; padding: 0.15em 1em; color: #444444; }
.docx-document a { color: #00866d; text-decoration: underline; text-underline-offset: 2px; }
.docx-table-wrap { overflow-x: auto; }
`

// The stylesheet the print button injects: the detached root stays hidden on
// screen, and under @media print the body class hides everything except the
// root while the article gets the A4 page box and the ink rules.
const PRINT_CSS = `
#${PRINT_ROOT_ID} { display: none; }
@media print {
  @page { size: A4; margin: 20mm 18mm; }
  html, body { background: #ffffff !important; }
  body.${PRINT_CLASS} > *:not(#${PRINT_ROOT_ID}) { display: none !important; }
  body.${PRINT_CLASS} #${PRINT_ROOT_ID} { display: block !important; }
  .docx-table-wrap { overflow: visible !important; }
  ${DOC_INK_CSS}
  .docx-document h1, .docx-document h2, .docx-document h3 { break-after: avoid; page-break-after: avoid; }
  .docx-document img, .docx-document blockquote { break-inside: avoid; page-break-inside: avoid; }
}
`

// Styles baked into the downloaded HTML file: a self-contained page with no
// scripts that carries the same ink rules, so printing it anywhere produces
// the same A4 pages.
const EXPORT_CSS = `
body { margin: 0; padding: 40px 20px; background: #ffffff; }
${DOC_INK_CSS}
@media print {
  @page { size: A4; margin: 20mm 18mm; }
  body { padding: 0; }
  .docx-table-wrap { overflow: visible; }
  .docx-document h1, .docx-document h2, .docx-document h3 { break-after: avoid; page-break-after: avoid; }
  .docx-document img, .docx-document blockquote { break-inside: avoid; page-break-inside: avoid; }
}
`

interface DocStats {
  words: number
  characters: number
  images: number
  tables: number
  links: number
}

// mammoth's output is trusted structurally, so this pass does exactly two
// things and counts them: drop script tags (open, closed, or self-closing)
// and drop on* event handler attributes. The count is surfaced on the page
// whenever it is above zero, because silent edits are how trust erodes.
const SCRIPT_TAG_RE = /<script\b[^>]*>[\s\S]*?<\/script\s*>|<script\b[^>]*\/?>/gi
const EVENT_ATTR_RE = /\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi

function stripScriptsAndHandlers(html: string): { html: string; removed: number } {
  let removed = 0
  const withoutScripts = html.replace(SCRIPT_TAG_RE, () => {
    removed += 1
    return ''
  })
  const cleaned = withoutScripts.replace(EVENT_ATTR_RE, () => {
    removed += 1
    return ''
  })
  return { html: cleaned, removed }
}

// The refusal names the file's type: its extension when there is one, the
// MIME type otherwise, and an honest admission when the file has neither.
function describeFileType(file: File): string {
  const dot = file.name.lastIndexOf('.')
  if (dot > 0 && dot < file.name.length - 1) return `.${file.name.slice(dot + 1).toLowerCase()}`
  if (file.type) return file.type
  return 'of an unknown type'
}

// Wide tables would push the preview past a 375px viewport, so every table
// gets a horizontal scroll shell. Done in the rendered DOM (not with string
// surgery) because documents can carry nested tables and a regex cannot pair
// their closing tags.
function wrapWideTables(root: HTMLElement): void {
  root.querySelectorAll('table').forEach((table) => {
    if (table.parentElement?.classList.contains('docx-table-wrap')) return
    const wrap = document.createElement('div')
    wrap.className = 'docx-table-wrap'
    table.replaceWith(wrap)
    wrap.appendChild(table)
  })
}

// The stats line reads the rendered DOM, not the source string: after the
// wrapping pass the DOM is the truth of what the user actually sees.
function collectDocStats(root: HTMLElement): DocStats {
  const raw = root.textContent ?? ''
  const text = raw.replace(/\s+/g, ' ').trim()
  return {
    words: text === '' ? 0 : text.split(' ').length,
    characters: raw.length,
    images: root.querySelectorAll('img').length,
    tables: root.querySelectorAll('table').length,
    links: root.querySelectorAll('a[href]').length,
  }
}

function pluralCount(n: number, one: string, many: string): string {
  return `${n.toLocaleString()} ${n === 1 ? one : many}`
}

// The downloaded file's title comes from the filename, which is user text;
// escape it so a document named with angle brackets cannot bend the markup.
function escapeHtmlText(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function HonestyCard() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>What converts, and what does not</CardTitle>
        <CardDescription>
          The PDF is produced by your browser’s own print engine; nothing is uploaded.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid gap-6 sm:grid-cols-2">
          <div className="min-w-0">
            <p className="text-sm font-medium">Converts</p>
            <ul className="mt-2 space-y-1.5">
              {CONVERTS.map((item) => (
                <li key={item} className="flex items-start gap-2 text-sm leading-relaxed">
                  <Check className="mt-0.5 size-3.5 shrink-0 text-primary" aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="min-w-0">
            <p className="text-sm font-medium">Does not convert</p>
            <ul className="mt-2 space-y-1.5">
              {DOES_NOT_CONVERT.map((item) => (
                <li key={item} className="flex items-start gap-2 text-sm leading-relaxed text-muted-foreground">
                  <X className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

export function WordToPdfTool() {
  const [file, setFile] = useState<File | null>(null)
  const [previewHtml, setPreviewHtml] = useState<string | null>(null)
  const [stripped, setStripped] = useState(0)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [stats, setStats] = useState<DocStats | null>(null)
  const previewRef = useRef<HTMLElement | null>(null)

  // After each new HTML lands in the article, wrap its tables for scrolling
  // and read the stats back from the same rendered DOM.
  useEffect(() => {
    const root = previewRef.current
    if (!previewHtml || !root) {
      setStats(null)
      return
    }
    wrapWideTables(root)
    setStats(collectDocStats(root))
  }, [previewHtml])

  function onFiles(files: File[]) {
    const f = files[0]
    if (!f) return
    setError(null)
    setFile(null)
    setPreviewHtml(null)
    setStats(null)
    setStripped(0)
    const name = f.name.toLowerCase()
    if (!name.endsWith('.docx')) {
      setError(
        name.endsWith('.doc')
          ? 'The legacy .doc format is not supported; open it in Word and save as .docx first.'
          : `This tool reads .docx only; that file is ${describeFileType(f)}.`,
      )
      return
    }
    if (f.size > MAX_BYTES) {
      setError(
        `This document is ${formatBytes(f.size)}; the limit for this tool is 50 MB. Split it or drop the largest embedded media first.`,
      )
      return
    }
    setFile(f)
    void loadDocx(f)
  }

  async function loadDocx(f: File) {
    setLoading(true)
    try {
      const mammoth = (await import('mammoth/mammoth.browser.min.js')).default
      const result = await mammoth.convertToHtml({ arrayBuffer: await f.arrayBuffer() })
      const clean = stripScriptsAndHandlers(result.value)
      setStripped(clean.removed)
      setPreviewHtml(clean.html)
    } catch {
      setError(
        'This file could not be read as .docx; it may be corrupted, password protected, or an older format wearing a .docx name.',
      )
      setFile(null)
    } finally {
      setLoading(false)
    }
  }

  function startOver() {
    setFile(null)
    setPreviewHtml(null)
    setStats(null)
    setStripped(0)
    setError(null)
  }

  function printToPdf() {
    if (!previewHtml || document.getElementById(PRINT_ROOT_ID)) return
    const style = document.createElement('style')
    style.textContent = PRINT_CSS
    document.head.appendChild(style)
    const root = document.createElement('div')
    root.id = PRINT_ROOT_ID
    root.setAttribute('aria-hidden', 'true')
    root.innerHTML = `<article class="docx-document">${previewHtml}</article>`
    wrapWideTables(root)
    document.body.appendChild(root)
    document.body.classList.add(PRINT_CLASS)

    // One idempotent cleanup, reached by afterprint and by the fallback
    // timer, whichever fires first. Every step is a no-op when already done.
    function finish() {
      window.removeEventListener('afterprint', finish)
      window.clearTimeout(fallback)
      document.body.classList.remove(PRINT_CLASS)
      root.remove()
      style.remove()
    }
    window.addEventListener('afterprint', finish)
    const fallback = window.setTimeout(finish, 500)
    window.print()
  }

  function downloadHtml() {
    if (!previewHtml || !file) return
    const doc = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtmlText(file.name)}</title>
<style>${EXPORT_CSS}</style>
</head>
<body>
<article class="docx-document">
${previewHtml}
</article>
</body>
</html>`
    const base = file.name.replace(/\.docx$/i, '')
    downloadBlob(new Blob([doc], { type: 'text/html;charset=utf-8' }), `${base}.html`)
  }

  const docText = previewHtml ? previewHtml.replace(/<[^>]+>/g, '').trim() : ''
  const hasVisibleContent = docText !== '' || (previewHtml?.toLowerCase().includes('<img') ?? false)

  return (
    <div className="space-y-4">
      <style dangerouslySetInnerHTML={{ __html: DOC_SCREEN_CSS }} />

      {!file ? (
        <>
          <DropZone
            onFiles={onFiles}
            accept=".docx"
            multiple={false}
            title="Drop a Word document to turn it into a PDF"
            hint="One .docx at a time, up to 50 MB. The PDF comes from your browser’s own print engine; nothing is uploaded."
            promise="I read the document with mammoth in this tab, show a preview of what the print run will produce, and hand the print job to your browser."
          />
          {error && (
            <p
              role="alert"
              className="rounded-lg border border-destructive/40 bg-destructive/5 px-3 py-2 text-sm text-destructive"
            >
              {error}
            </p>
          )}
          <HonestyCard />
        </>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card p-4">
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10">
                <FileText className="size-5 text-primary" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p data-testid="docx-file-name" className="truncate text-sm font-medium">
                  {file.name}
                </p>
                <p className="text-xs tabular-nums text-muted-foreground">{formatBytes(file.size)}</p>
              </div>
              <Badge variant="outline" className="shrink-0">
                .docx
              </Badge>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-11 sm:h-9"
              onClick={startOver}
              data-testid="docx-start-over"
            >
              <RotateCcw className="size-4" aria-hidden="true" /> Start over
            </Button>
          </div>

          {loading && (
            <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="size-4 animate-spin" aria-hidden="true" /> Reading {file.name}…
            </p>
          )}

          {error && (
            <p
              role="alert"
              className="rounded-lg border border-destructive/40 bg-destructive/5 px-3 py-2 text-sm text-destructive"
            >
              {error}
            </p>
          )}

          {stripped > 0 && (
            <p className="rounded-lg border bg-muted/40 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
              Sanity pass before render: removed {stripped} script/event attributes.
            </p>
          )}

          {previewHtml && hasVisibleContent && (
            <>
              <div className="rounded-xl border bg-card p-4 sm:p-6">
                <p className="text-xs font-medium text-muted-foreground">Document preview</p>
                <article
                  ref={previewRef}
                  data-testid="docx-preview"
                  className="docx-document mx-auto mt-3 w-full max-w-[44rem] min-w-0"
                  dangerouslySetInnerHTML={{ __html: previewHtml }}
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <p
                  data-testid="docx-stats"
                  aria-live="polite"
                  className="min-w-0 text-xs tabular-nums text-muted-foreground"
                >
                  {stats
                    ? [
                        pluralCount(stats.words, 'word', 'words'),
                        pluralCount(stats.characters, 'character', 'characters'),
                        pluralCount(stats.images, 'image', 'images'),
                        pluralCount(stats.tables, 'table', 'tables'),
                        pluralCount(stats.links, 'link', 'links'),
                      ].join(' · ')
                    : 'Counting the rendered document…'}
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    className="h-11 sm:h-9"
                    onClick={printToPdf}
                    data-testid="docx-print-button"
                  >
                    <Printer className="size-4" aria-hidden="true" /> Print to PDF
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    className="h-11 sm:h-9"
                    onClick={downloadHtml}
                    data-testid="docx-download-html"
                  >
                    <FileDown className="size-4" aria-hidden="true" /> Download HTML
                  </Button>
                </div>
              </div>

              <p className="text-xs leading-relaxed text-muted-foreground">
                Print opens your browser’s dialog; choose “Save as PDF” for a clean A4. The HTML
                download is the same document with its styles baked in, printable anywhere.
              </p>
            </>
          )}

          {previewHtml && !hasVisibleContent && !loading && (
            <p className="rounded-lg border bg-muted/40 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
              This document opened, but it carries no visible text or images; there is nothing to
              print.
            </p>
          )}
        </>
      )}

      <PrivacyStrip detail="The document is read and rendered entirely in this tab; the PDF comes from your browser’s print engine. No upload, no storage; closing the tab forgets the document." />
    </div>
  )
}
