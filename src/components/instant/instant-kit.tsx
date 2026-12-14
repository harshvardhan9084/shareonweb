'use client'

// Shared plumbing for instant tools: the privacy strip, the drop zone and the
// result/download patterns. Every instant tool composes these so the pages
// stay consistent — same spacing, same states, same voice.

import { useCallback, useEffect, useRef, useState } from 'react'
import { ClipboardPaste, Download, FolderOpen, ShieldCheck, Upload } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

/** The one privacy line every instant tool carries. */
export function PrivacyStrip({ detail }: { detail: string }) {
  return (
    <p className="mt-4 flex items-start gap-2 text-xs leading-relaxed text-muted-foreground">
      <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-primary" aria-hidden="true" />
      {detail}
    </p>
  )
}

/** A subtle "paste from clipboard" icon button for paste-heavy inputs.
 *
 *  Reads the clipboard with navigator.clipboard.readText() and hands the text
 *  to onPaste. Support is probed after mount (the repo's deferred-probe
 *  pattern, like the color tool's EyeDropper check): these pages are
 *  server-rendered, and a render-time navigator check would mismatch. When
 *  the browser has no clipboard-reading API the button renders disabled with
 *  an explanatory title, and an sr-only note referenced by aria-describedby
 *  spells out the reason for assistive tech instead of failing at click time.
 */
export function PasteButton({ target, onPaste, className }: {
  /** Where the text lands, woven into the accessible name — "JSON input",
   *  "original text", and so on. */
  target: string
  onPaste: (text: string) => void
  className?: string
}) {
  const [supported, setSupported] = useState(false)
  useEffect(() => {
    const t = window.setTimeout(
      () =>
        setSupported(
          typeof navigator !== 'undefined' &&
            !!navigator.clipboard &&
            typeof navigator.clipboard.readText === 'function',
        ),
      0,
    )
    return () => window.clearTimeout(t)
  }, [])

  function paste() {
    navigator.clipboard
      .readText()
      .then((text) => {
        if (text) onPaste(text)
        else toast.error('The clipboard is empty — nothing to paste.')
      })
      .catch(() => toast.error('Clipboard blocked — paste with Ctrl+V instead.'))
  }

  return (
    <>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className={cn('size-9 shrink-0 text-muted-foreground', className)}
        aria-label={`Paste into ${target}`}
        aria-describedby={supported ? undefined : 'paste-unsupported-note'}
        title={supported ? undefined : 'Clipboard reading not supported here'}
        disabled={!supported}
        onClick={paste}
      >
        <ClipboardPaste className="size-4" aria-hidden="true" />
      </Button>
      {!supported && (
        <span id="paste-unsupported-note" className="sr-only">
          Clipboard reading is not supported in this browser
        </span>
      )}
    </>
  )
}

/** Copy text to the clipboard with honest feedback. Awaits the clipboard
 *  write (never optimistic) and returns whether it succeeded. Guards the
 *  clipboard API being missing (insecure contexts, older browsers); on
 *  failure it toasts the house line and returns false — callers must only
 *  flip their "copied" state when this resolves true. Cross-origin embeds
 *  need allow="clipboard-write" on the iframe for the write to succeed.
 *  Pass { silent: true } to skip the toast and handle the failure yourself. */
export async function copyWithFeedback(text: string, opts?: { silent?: boolean }): Promise<boolean> {
  try {
    if (typeof navigator === 'undefined' || !navigator.clipboard) {
      throw new Error('Clipboard API unavailable')
    }
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    if (!opts?.silent) toast.error('Copy failed — select and copy manually')
    return false
  }
}

/** Bytes → a short human string on the DECIMAL (SI) family: KB = 10³ B,
 *  MB = 10⁶ B, GB = 10⁹ B, TB = 10¹² B — the same doctrine the unit
 *  converter teaches (the units drive makers quote). The old 1024 divisors
 *  printed binary quantities under SI names (a 2 GiB file read "2048.00 MB");
 *  these divisors make the label match the math. Shapes are unchanged:
 *  B integer, KB one decimal, MB and above two. Nothing here is intentionally
 *  binary-labeled, so no KiB/MiB tier exists — callers with true binary
 *  semantics must label it themselves. */
export function formatBytes(n: number): string {
  if (n < 1e3) return `${n} B`
  if (n < 1e6) return `${(n / 1e3).toFixed(1)} KB`
  if (n < 1e9) return `${(n / 1e6).toFixed(2)} MB`
  if (n < 1e12) return `${(n / 1e9).toFixed(2)} GB`
  return `${(n / 1e12).toFixed(2)} TB`
}

/** yyyy-mm-dd from a Date in LOCAL time. Never toISOString(), which is UTC
 *  and reads as yesterday between local midnight and UTC midnight in UTC+
 *  zones — the same logic date-calculator-tool ships. */
export function localYMD(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/** Today's local date as an input[type=date]-shaped yyyy-mm-dd string. */
export function todayYMD(): string {
  return localYMD(new Date())
}

/** Click a hidden input programmatically. Pass onFiles to have the hidden
 *  input's change event routed straight to your handler (the input is
 *  sr-only, so it never renders its own visible UI). */
export function useFilePick(
  accept?: string,
  multiple = true,
  directory = false,
  onFiles?: (files: File[]) => void,
) {
  const ref = useRef<HTMLInputElement>(null)
  const pick = useCallback(() => ref.current?.click(), [])
  const input = (
    <input
      ref={ref}
      type="file"
      className="sr-only"
      aria-hidden="true"
      tabIndex={-1}
      accept={directory ? undefined : accept}
      multiple={multiple}
      onChange={(e) => {
        const files = Array.from(e.target.files ?? [])
        if (files.length) onFiles?.(files)
        e.target.value = ''
      }}
      {...(directory ? { webkitdirectory: '', directory: '' } : {})}
    />
  )
  return { pick, input }
}

interface DropZoneProps {
  onFiles: (files: File[]) => void
  accept?: string
  multiple?: boolean
  directory?: boolean
  title: string
  hint: string
  compact?: boolean
  /** Overrides the built-in "Choose a file/files" label (tool-page audit:
   *  the compressor takes one PDF but reads the plural, like /image). */
  chooseLabel?: string
  /** Renders the choose button as the composition's primary CTA (h-11,
   *  filled) — for empty states where this button IS the page's main action
   *  and "Try a sample" sits beneath it as the secondary. Default keeps the
   *  quiet outline sm button every other tool uses. */
  choosePrimary?: boolean
  /** The empty state's "what happens next" line, in the developer's first
   *  person — what I'll do with the dropped files before anything runs.
   *  Optional because only the tool's author knows its honest sequence; the
   *  busiest tools state it, and no default is invented here that could lie
   *  for a tool with a server-assisted step. */
  promise?: string
}

/** Drag-and-drop target with a click-to-pick fallback and folder support.
 *
 *  Border doctrine (tool-page audit, the one shared treatment for every tool
 *  that drops here): the resting dashes are the primary teal-green — full
 *  primary in light mode (~5.2:1 on the paper, the documented accessible
 *  step), 40% alpha in dark (above the 35% visibility floor for hairlines on
 *  deep paper). Hover is a defined state: the dashes hold and a first tint
 *  of mint fills in (dark brightens the dashes further). Drag-over stays the
 *  strong mint: full-primary dashes over a 6% primary fill (10% in dark). */
export function DropZone({
  onFiles,
  accept,
  multiple = true,
  directory = false,
  title,
  hint,
  compact = false,
  chooseLabel,
  choosePrimary = false,
  promise,
}: DropZoneProps) {
  const [dragging, setDragging] = useState(false)
  const depthRef = useRef(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const dirInputRef = useRef<HTMLInputElement>(null)

  const emit = useCallback(
    (list: FileList | null) => {
      const files = Array.from(list ?? [])
      if (files.length) onFiles(files)
    },
    [onFiles],
  )

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label={title}
      onClick={() => inputRef.current?.click()}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          inputRef.current?.click()
        }
      }}
      onDragOver={(e) => {
        e.preventDefault()
        setDragging(true)
      }}
      onDragEnter={(e) => {
        e.preventDefault()
        depthRef.current += 1
        setDragging(true)
      }}
      onDragLeave={(e) => {
        e.preventDefault()
        depthRef.current -= 1
        if (depthRef.current <= 0) setDragging(false)
      }}
      onDrop={(e) => {
        e.preventDefault()
        depthRef.current = 0
        setDragging(false)
        emit(e.dataTransfer.files)
      }}
      className={cn(
        'flex w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed text-center transition-colors',
        'cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary',
        compact ? 'px-4 py-6' : 'px-6 py-12',
        dragging
          ? 'border-primary bg-primary/[0.06] dark:bg-primary/10'
          : 'border-primary bg-muted/30 hover:border-primary hover:bg-primary/[0.04] dark:border-primary/40 dark:hover:border-primary/60 dark:hover:bg-primary/10',
      )}
    >
      {directory ? (
        <FolderOpen className="size-6 text-muted-foreground" aria-hidden="true" />
      ) : (
        <Upload className="size-6 text-muted-foreground" aria-hidden="true" />
      )}
      <div>
        <p className="text-sm font-medium">{title}</p>
        {/* tabular-nums: hints carry the honest limits ("over 100 MP", "capped
            at 100 MB") and aligned digits keep them steady while reading. */}
        <p className="mt-0.5 text-xs tabular-nums text-muted-foreground">{hint}</p>
      </div>
      <div className="mt-1 flex flex-wrap justify-center gap-2">
        <Button
          type="button"
          size={choosePrimary ? 'default' : 'sm'}
          variant={choosePrimary ? 'default' : 'outline'}
          // Tap-target floor: 44px on touch screens (h-11), the compact
          // desktop scale returns at sm and up.
          className={choosePrimary ? 'h-11 px-5' : 'h-11 sm:h-9'}
          onClick={(e) => { e.stopPropagation(); inputRef.current?.click() }}
        >
          {chooseLabel ?? `Choose ${multiple ? 'files' : 'a file'}`}
        </Button>
        {directory && (
          <Button type="button" size="sm" variant="outline" className="h-11 sm:h-9" onClick={(e) => { e.stopPropagation(); dirInputRef.current?.click() }}>
            <FolderOpen className="size-4" aria-hidden="true" /> Choose a folder
          </Button>
        )}
      </div>
      {/* The one-line "what happens next" (empty-state audit): first-person,
          stated where the file types are stated, so the dropzone alone tells
          the whole story — what lands here, what I'll do, one next step. */}
      {promise && (
        <p className="mt-1 max-w-[52ch] text-xs leading-relaxed text-muted-foreground">{promise}</p>
      )}
      <input
        ref={inputRef}
        type="file"
        className="sr-only"
        aria-hidden="true"
        tabIndex={-1}
        accept={accept}
        multiple={multiple}
        onChange={(e) => {
          emit(e.target.files)
          e.target.value = ''
        }}
      />
      {directory && (
        <input
          ref={dirInputRef}
          type="file"
          className="sr-only"
          aria-hidden="true"
          tabIndex={-1}
          multiple
          // @ts-expect-error — non-standard but universally supported folder pick
          webkitdirectory=""
          directory=""
          onChange={(e) => {
            emit(e.target.files)
            e.target.value = ''
          }}
        />
      )}
    </div>
  )
}

/** Sanitize arbitrary (often user-typed) text into a safe download filename:
 *  path separators, OS-reserved characters and control chars become spaces,
 *  whitespace collapses, leading dots disappear (hidden files / traversal),
 *  and the result is capped at 120 characters (code points, so a cut never
 *  splits a surrogate pair) with a fallback so it is never empty. Callers
 *  feed raw user text here — tool names, archive names, OCR
 *  output names — and get something every OS can write. */
export function safeFilename(name: string, fallback = 'download'): string {
  const cleaned = name
    .replace(/[\u0000-\u001f\u007f/\\:*?"<>|]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^\.+/, '')
    .replace(/[. ]+$/, '') // trailing dots/spaces are invalid on Windows
  // Cut by code points, not UTF-16 units: a plain .slice(0, 120) can split a
  // surrogate pair, leaving a lone trailing surrogate that renders as U+FFFD
  // in the download attribute (a 120-emoji filename did exactly that).
  const capped = [...cleaned].slice(0, 120).join('')
  return capped.trim() || fallback
}

/** Trigger a browser download for a Blob. The filename is sanitized HERE so
 *  every caller gets the guard at once — raw user text never reaches the
 *  download attribute. */
export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = safeFilename(filename)
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 5000)
}

export function DownloadAllButton({ files, archiveName, className }: { files: Array<{ name: string; blob: Blob }>; archiveName: string; /** Optional sizing hooks (h-11 on the tool pages' CTA-height scale). */ className?: string }) {
  const [busy, setBusy] = useState(false)
  if (files.length < 2) return null
  return (
    <Button
      variant="outline"
      size="sm"
      className={className}
      disabled={busy}
      onClick={async () => {
        setBusy(true)
        try {
          const { default: JSZip } = await import('jszip')
          const zip = new JSZip()
          for (const f of files) zip.file(f.name, f.blob)
          const out = await zip.generateAsync({ type: 'blob' })
          downloadBlob(out, archiveName)
        } catch {
          // A dead click reads as a broken button — name the failure instead.
          toast.error('Could not build the download — try again')
        } finally {
          setBusy(false)
        }
      }}
    >
      <Download className="size-4" aria-hidden="true" />
      {busy ? 'Packing…' : `Download all ${files.length} as ZIP`}
    </Button>
  )
}

/** Shared run shortcut for the editor-style tools: fires onRun on
 *  Ctrl/Cmd+Enter, wherever focus sits on the page (document-level listener).
 *  No-ops while an IME composition is in flight, so typing with an input
 *  method never triggers a run mid-composition. */
export function useRunShortcut(onRun: () => void) {
  const runRef = useRef(onRun)
  useEffect(() => {
    runRef.current = onRun
  }, [onRun])
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter' && !e.isComposing) {
        e.preventDefault()
        runRef.current()
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [])
}
