'use client'

// HTML CSS JS Playground — a live, sandboxed front-end scratchpad.
//
// Three editors feed a debounced srcdoc iframe: a small bootstrap inside the
// preview overrides console.log/warn/error and window.onerror and forwards
// everything to the parent through postMessage. The iframe is sandboxed with
// allow-scripts ONLY — no same-origin access, so the preview cannot touch
// ShareOnWeb and ShareOnWeb cannot touch the preview. Ctrl/Cmd+Enter forces
// an immediate run; Format loads js-beautify once from the app bundle.
//
// Two layouts share that same sandbox: the classic three panes, and a
// single-file editor holding one complete HTML document — there the
// bootstrap is the only injection (into <head>, or prepended when the
// document has none), so the console still works while the page renders
// exactly as written. An imported .html file (button, or dropped on the
// editors) fills whichever layout is active; in three-pane mode it is split
// — <style> blocks to CSS, inline <script> blocks without a src to JS, the
// rest stays as markup, and external script tags stay put since they load
// fine in the sandbox. The whole draft — both layouts' code, the active
// mode, the live-preview toggle — autosaves to localStorage under
// sow-playground-v1, so a reload does not eat work: the server render paints
// the samples and the stored draft takes over once mounted (nothing touches
// storage at render time). The preview wrapper goes fullscreen through the
// Fullscreen API and falls back to a much taller iframe where that API is
// missing.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Blocks, Check, Copy, Download, Eraser, Link2, Maximize2, Minimize2, Play, Plus, RotateCcw, Upload, Wand2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { PrivacyStrip, downloadBlob, useFilePick } from '@/components/instant/instant-kit'
import { useDraft } from '@/hooks/use-draft'
import { cn } from '@/lib/utils'

const START_HTML = `<!DOCTYPE html>
<html>
  <body>
    <h1>Hello, playground</h1>
    <p>Edit any pane — the preview re-renders as you pause.</p>
    <button id="btn">Click me</button>
  </body>
</html>`

const START_CSS = `body {
  font-family: system-ui, sans-serif;
  display: grid;
  place-items: center;
  min-height: 100vh;
  margin: 0;
  background: #0e7c6614;
}
h1 { color: #00866d; }`

const START_JS = `const btn = document.getElementById('btn');
btn.addEventListener('click', () => {
  console.log('clicked at', new Date().toLocaleTimeString());
});`

// A complete page for single-file mode — markup, style and script in one
// editor, and it logs to the console so a first-time visitor sees every part
// of the tool working without typing a thing.
const SINGLE_START = `<!DOCTYPE html>
<html>
  <head>
    <meta charset="utf-8">
    <title>My page</title>
    <style>
      body { font-family: system-ui, sans-serif; display: grid; place-items: center; min-height: 100vh; margin: 0; background: #0e7c6614; }
      h1 { color: #00866d; }
      button { padding: 0.5rem 1rem; border-radius: 8px; border: 1px solid #00866d; background: #fff; cursor: pointer; }
    </style>
  </head>
  <body>
    <main>
      <h1>Hello, single file</h1>
      <p>This whole page — markup, style and script — lives in one editor.</p>
      <button id="btn">Click me</button>
    </main>
    <script>
      document.getElementById('btn').addEventListener('click', () => {
        console.log('clicked at', new Date().toLocaleTimeString());
      });
    </script>
  </body>
</html>`

const BOOTSTRAP = `<script>
(function () {
  var send = function (level, args) {
    try {
      var out = Array.prototype.map.call(args, function (a) {
        if (a instanceof Error) return a.message;
        if (typeof a === 'object' && a !== null) { try { return JSON.stringify(a); } catch (e) { return String(a); } }
        return String(a);
      }).join(' ');
      parent.postMessage({ __playground: true, level: level, text: out }, '*');
    } catch (e) { /* never break the page */ }
  };
  ['log', 'warn', 'error'].forEach(function (level) {
    var orig = console[level];
    console[level] = function () { send(level, arguments); if (orig) orig.apply(console, arguments); };
  });
  window.addEventListener('error', function (e) { send('error', [e.message + ' (line ' + e.lineno + ')']); });
  window.addEventListener('unhandledrejection', function (e) { send('error', ['Unhandled promise rejection: ' + e.reason]); });
})();
</script>`

const DRAFT_KEY = 'sow-playground-v1'

// Quick-add CDN libraries — CodePen's external-libs drawer, minus the
// settings. The tags are inserted once; the menu item disables itself once
// the pane already references the library's URL (pasted by hand counts too).
interface CdnLib {
  id: string
  label: string
  hint: string
  match: string
  tag: string
}

const CDN_LIBS: CdnLib[] = [
  {
    id: 'jquery',
    label: 'jQuery 3.7',
    hint: '$, jQuery — the classic DOM helper',
    match: 'code.jquery.com/jquery-3.7.1.min.js',
    tag: '<script src="https://code.jquery.com/jquery-3.7.1.min.js"></script>',
  },
  {
    id: 'lodash',
    label: 'Lodash 4.17',
    hint: '_ — collections, objects, functions',
    match: 'lodash@4.17.21/lodash.min.js',
    tag: '<script src="https://cdn.jsdelivr.net/npm/lodash@4.17.21/lodash.min.js"></script>',
  },
  {
    id: 'tailwind',
    label: 'Tailwind Play CDN',
    hint: 'utility classes, compiled in the browser',
    match: 'cdn.tailwindcss.com',
    tag: '<script src="https://cdn.tailwindcss.com"></script>',
  },
]

interface PlaygroundDraft {
  mode: 'split' | 'single'
  html: string
  css: string
  js: string
  single: string
  autoRun: boolean
}

const INITIAL_DRAFT: PlaygroundDraft = {
  mode: 'split',
  html: START_HTML,
  css: START_CSS,
  js: START_JS,
  single: SINGLE_START,
  autoRun: true,
}

interface LogLine {
  id: number
  level: 'log' | 'warn' | 'error'
  text: string
}

// ------------------------------------------------------------- share links
// CodePen's share-state: the three panes (or the single file) encode into the
// URL's hash, so a workshop's exact code travels inside the link itself — no
// server, no database, nothing transmitted. Base64url of UTF-8 keeps every
// character safe in a URL; the payload is versioned so a future format change
// can coexist with links already pasted around the internet.
interface SharePayload {
  v: 1
  m: 'split' | 'single'
  h: string
  c: string
  j: string
  s: string
  a: 0 | 1
}

const SHARE_HASH_PREFIX = '#p='
const SHARE_MAX_CHARS = 60_000

/** execCommand fallback for the environments where the async clipboard API
 * rejects (older browsers, some webviews) — select-and-copy off-screen. */
function legacyCopy(text: string): boolean {
  try {
    const ta = document.createElement('textarea')
    ta.value = text
    ta.setAttribute('readonly', '')
    ta.style.position = 'fixed'
    ta.style.opacity = '0'
    document.body.appendChild(ta)
    ta.select()
    const ok = document.execCommand('copy')
    document.body.removeChild(ta)
    return ok
  } catch {
    return false
  }
}

function bytesToBase64Url(bytes: Uint8Array): string {
  // chunked so a large document cannot blow the argument limit of
  // String.fromCharCode with a single spread call
  let bin = ''
  const CHUNK = 0x8000
  for (let i = 0; i < bytes.length; i += CHUNK) {
    bin += String.fromCharCode(...bytes.subarray(i, i + CHUNK))
  }
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function base64UrlToBytes(s: string): Uint8Array {
  const bin = atob(s.replace(/-/g, '+').replace(/_/g, '/'))
  const bytes = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
  return bytes
}

function buildShareHash(draft: PlaygroundDraft): string {
  const payload: SharePayload = {
    v: 1,
    m: draft.mode,
    h: draft.html,
    c: draft.css,
    j: draft.js,
    s: draft.single,
    a: draft.autoRun ? 1 : 0,
  }
  const bytes = new TextEncoder().encode(JSON.stringify(payload))
  return `${SHARE_HASH_PREFIX}${bytesToBase64Url(bytes)}`
}

/** Returns the draft fields a share link carries, or null when the hash is
 * absent, malformed, or a version this build does not speak. */
function parseShareHash(hash: string): Omit<SharePayload, 'v'> | null {
  if (!hash.startsWith(SHARE_HASH_PREFIX)) return null
  try {
    const decoded = new TextDecoder().decode(base64UrlToBytes(hash.slice(SHARE_HASH_PREFIX.length)))
    const p = JSON.parse(decoded) as SharePayload
    if (p.v !== 1 || (p.m !== 'split' && p.m !== 'single')) return null
    if (typeof p.h !== 'string' || typeof p.c !== 'string' || typeof p.j !== 'string' || typeof p.s !== 'string') return null
    return { m: p.m, h: p.h, c: p.c, j: p.j, s: p.s, a: p.a === 1 ? 1 : 0 }
  } catch {
    return null
  }
}

const TAB = '  '

function insertTab(el: HTMLTextAreaElement): string {
  const { selectionStart: s, selectionEnd: e, value } = el
  return value.slice(0, s) + TAB + value.slice(e)
}

// Split an imported .html document into panes: every <style> block feeds the
// CSS pane, every inline <script> without a src feeds the JS pane, and the
// remaining markup — external script tags included, they load fine in the
// sandbox — lands in the HTML pane. Regex-based by design; this is a scratch
//pad importer, not a parser.
function splitHtmlFile(source: string): { html: string; css: string; js: string } {
  const cssParts: string[] = []
  const jsParts: string[] = []
  for (const m of source.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)) cssParts.push(m[1].trim())
  for (const m of source.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
    if (!/(?:^|\s)src\s*=/i.test(m[1])) jsParts.push(m[2].trim())
  }
  const htmlPart = source
    .replace(/<style\b[^>]*>([\s\S]*?)<\/style>/gi, '')
    .replace(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi, (match: string, attrs: string) => {
      // An external script stays exactly where it was written.
      if (/(?:^|\s)src\s*=/i.test(attrs)) return match
      return ''
    })
  return {
    html: htmlPart.replace(/\n{3,}/g, '\n\n').trim(),
    css: cssParts.join('\n\n'),
    js: jsParts.join('\n\n'),
  }
}

export function PlaygroundTool() {
  const [draft, setDraft, { reset: resetDraft }] = useDraft(DRAFT_KEY, INITIAL_DRAFT)
  const [logs, setLogs] = useState<LogLine[]>([])
  const [runTick, setRunTick] = useState(0)
  const [dragOver, setDragOver] = useState(false)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [expanded, setExpanded] = useState(false) // fallback when the Fullscreen API is missing
  const [copiedShare, setCopiedShare] = useState(false)
  const [copiedConsole, setCopiedConsole] = useState(false)
  const logId = useRef(0)
  const frameRef = useRef<HTMLIFrameElement>(null)
  const paneRef = useRef<HTMLTextAreaElement | null>(null)
  const previewRef = useRef<HTMLDivElement>(null)
  const dragDepth = useRef(0)
  const [beautify, setBeautify] = useState<typeof import('js-beautify') | null>(null)

  // js-beautify loads once, from the app bundle, when first needed
  useEffect(() => {
    void import('js-beautify')
      .then((m) => setBeautify(m.default ?? m))
      .catch(() => setBeautify(null))
  }, [])

  const doc = useMemo(() => {
    if (draft.mode === 'single') {
      const src = draft.single
      if (src.includes('<head>')) return src.replace('<head>', `<head>${BOOTSTRAP}`)
      if (/<html[^>]*>/i.test(src)) return src.replace(/<html([^>]*)>/i, `<html$1><head>${BOOTSTRAP}</head>`)
      return `${BOOTSTRAP}\n${src}`
    }
    if (draft.html.includes('<head>')) {
      return draft.html
        .replace('<head>', `<head>${BOOTSTRAP}`)
        .replace('</head>', `<style>\n${draft.css}\n</style>\n</head>`)
        .replace('</body>', `<script>\n${draft.js}\n</script>\n</body>`)
    }
    if (/<html[^>]*>/i.test(draft.html)) {
      return draft.html
        .replace(/<html([^>]*)>/i, `<html$1><head>${BOOTSTRAP}</head>`)
        .replace('</head>', `<style>\n${draft.css}\n</style>\n</head>`)
        .replace('</body>', `<script>\n${draft.js}\n</script>\n</body>`)
    }
    // A markup fragment (no <head>, no <html>): the two wraps above would both
    // no-op and the CSS/JS panes would silently never run. Bootstrap the
    // fragment the same way single-file mode does, and carry the style and
    // script panes along as real tags — style before the markup, script after
    // it so DOM lookups in the JS pane see the fragment's elements.
    return `${BOOTSTRAP}\n<style>\n${draft.css}\n</style>\n${draft.html}\n<script>\n${draft.js}\n</script>`
  }, [draft.mode, draft.single, draft.html, draft.css, draft.js])

  // live, debounced re-render — any draft change counts, in either mode
  useEffect(() => {
    if (!draft.autoRun) return
    const t = setTimeout(() => setRunTick((n) => n + 1), 450)
    return () => clearTimeout(t)
  }, [draft])

  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      const d = e.data as { __playground?: boolean; level?: LogLine['level']; text?: string }
      if (!d || d.__playground !== true) return
      logId.current += 1
      setLogs((prev) => [...prev.slice(-199), { id: logId.current, level: d.level ?? 'log', text: d.text ?? '' }])
    }
    window.addEventListener('message', onMessage)
    return () => window.removeEventListener('message', onMessage)
  }, [])

  const runNow = useCallback(() => {
    setLogs([])
    setRunTick((n) => n + 1)
  }, [])

  // A pasted share link wins over the stored draft: opening a link someone
  // sent is an explicit intent to see THAT code, so it applies after the
  // draft's own restore (the short delay orders the two timeouts) and the
  // hash is then stripped from the URL — the code now lives in the draft,
  // and reloads keep it without the link re-asserting itself.
  useEffect(() => {
    const t = window.setTimeout(() => {
      const shared = parseShareHash(window.location.hash)
      if (!shared) return
      setDraft((d) => ({
        ...d,
        mode: shared.m,
        html: shared.h,
        css: shared.c,
        js: shared.j,
        single: shared.s,
        autoRun: shared.a === 1,
      }))
      window.history.replaceState(null, '', window.location.pathname + window.location.search)
      setRunTick((n) => n + 1)
    }, 40)
    return () => window.clearTimeout(t)
  }, [setDraft])

  // Fullscreen preview: the real API when present, a much taller iframe when
  // not. The fullscreenchange listener keeps the toggle honest if the user
  // leaves fullscreen with Esc.
  useEffect(() => {
    const sync = () => {
      const active = previewRef.current != null && document.fullscreenElement === previewRef.current
      setIsFullscreen(active)
      if (active) setExpanded(false)
    }
    document.addEventListener('fullscreenchange', sync)
    return () => document.removeEventListener('fullscreenchange', sync)
  }, [])

  const toggleFullscreen = () => {
    const el = previewRef.current
    if (!el) return
    if (typeof el.requestFullscreen !== 'function') {
      setExpanded((v) => !v)
      return
    }
    if (document.fullscreenElement === el) {
      void document.exitFullscreen().catch(() => { /* fullscreenchange keeps the state honest */ })
    } else {
      void el.requestFullscreen().catch(() => setExpanded((v) => !v))
    }
  }

  const onKeyDown = (e: React.KeyboardEvent, set: (v: string) => void) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault()
      runNow()
      return
    }
    if (e.key === 'Tab') {
      e.preventDefault()
      const el = e.currentTarget as HTMLTextAreaElement
      set(insertTab(el))
      requestAnimationFrame(() => {
        const next = paneRef.current
        if (next) {
          const pos = el.selectionStart
          next.selectionStart = pos
          next.selectionEnd = pos
        }
      })
    }
  }

  const formatJs = () => {
    if (!beautify || draft.mode !== 'split') return
    try {
      setDraft((d) => ({ ...d, js: beautify.js(d.js, { indent_size: 2, wrap_line_length: 100 }) }))
    } catch {
      /* a script mid-typing may not parse; leave it as-is */
    }
  }

  const downloadHtml = () => {
    const out =
      draft.mode === 'single'
        ? draft.single
        : `<!DOCTYPE html>\n<html>\n<head>\n<meta charset="utf-8">\n<style>\n${draft.css}\n</style>\n</head>\n<body>\n${draft.html}\n<script>\n${draft.js}\n</script>\n</body>\n</html>`
    downloadBlob(new Blob([out], { type: 'text/html' }), 'playground.html')
  }

  // Share link: the whole editor state encodes into the URL hash and the
  // link lands on the clipboard. The hash never touches a server; a very
  // long document still copies (browsers handle multi-megabyte hashes) but
  // the button says so honestly instead of promising a tidy link.
  const onShareClick = () => {
    const hash = buildShareHash(draft)
    const url = `${window.location.origin}${window.location.pathname}${hash}`
    const done = () => {
      setCopiedShare(true)
      window.setTimeout(() => setCopiedShare(false), 1600)
    }
    const failed = () => {
      window.alert('Could not reach the clipboard — copy the address from the browser bar instead; the shared code is the #p= part of the link.')
    }
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(url).then(done).catch(() => {
        if (!legacyCopy(url)) failed()
      })
    } else if (!legacyCopy(url)) {
      failed()
    }
    if (hash.length > SHARE_MAX_CHARS) {
      window.alert(`Link copied — but at ${hash.length.toLocaleString()} characters it is longer than most browsers keep in a URL. Download the .html instead for very large work.`)
    }
  }

  const importFile = async (file: File) => {
    const text = await file.text()
    if (draft.mode === 'single') {
      setDraft((d) => ({ ...d, single: text }))
    } else {
      const parts = splitHtmlFile(text)
      setDraft((d) => ({ ...d, html: parts.html, css: parts.css, js: parts.js }))
    }
    runNow()
  }

  const { pick, input } = useFilePick('.html,.htm', false, false, (files) => {
    const file = files[0]
    if (file) void importFile(file)
  })

  const clearAll = () => {
    setDraft((d) => ({ ...d, html: '', css: '', js: '', single: '' }))
    setLogs([])
  }

  // ----------------------------------------------------------- CDN add
  // The target pane: the HTML pane in three-pane mode, the file in single
  // mode. Script/link tags belong at the top — after <head> when the file
  // declares one, otherwise the very top (the browser hoists them anyway).
  const cdnPane = draft.mode === 'single' ? draft.single : draft.html
  const cdnAdded = useMemo(() => CDN_LIBS.map((lib) => cdnPane.includes(lib.match)), [cdnPane])

  const addCdn = (lib: CdnLib) => {
    setDraft((d) => {
      if (d.mode === 'single') {
        if (d.single.includes(lib.match)) return d
        const head = /<head[^>]*>/i.exec(d.single)
        if (head) {
          const at = head.index + head[0].length
          return { ...d, single: d.single.slice(0, at) + `\n    ${lib.tag}` + d.single.slice(at) }
        }
        return { ...d, single: `${lib.tag}\n${d.single}` }
      }
      if (d.html.includes(lib.match)) return d
      return { ...d, html: `${lib.tag}\n${d.html}` }
    })
    runNow()
  }

  const copyConsole = () => {
    const text = logs.map((l) => `${l.level}: ${l.text}`).join('\n')
    if (!text) return
    const done = () => {
      setCopiedConsole(true)
      window.setTimeout(() => setCopiedConsole(false), 1600)
    }
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(() => {
        if (legacyCopy(text)) done()
      })
    } else if (legacyCopy(text)) {
      done()
    }
  }

  const loadSample = () => {
    setDraft((d) => ({ ...d, html: START_HTML, css: START_CSS, js: START_JS, single: SINGLE_START }))
    setLogs([])
  }

  const dragHandlers = {
    onDragEnter: (e: React.DragEvent) => {
      e.preventDefault()
      dragDepth.current += 1
      setDragOver(true)
    },
    onDragOver: (e: React.DragEvent) => {
      e.preventDefault()
    },
    onDragLeave: () => {
      dragDepth.current -= 1
      if (dragDepth.current <= 0) {
        dragDepth.current = 0
        setDragOver(false)
      }
    },
    onDrop: (e: React.DragEvent) => {
      e.preventDefault()
      dragDepth.current = 0
      setDragOver(false)
      const file = Array.from(e.dataTransfer.files).find((f) => f.type === 'text/html' || /\.html?$/i.test(f.name))
      if (file) void importFile(file)
    },
  }

  const editorCls =
    'w-full h-64 sm:h-72 font-mono text-[13px] leading-5 bg-muted/40 rounded-md border p-3 resize-y focus:outline-none focus:ring-1 focus:ring-ring'
  const singleEditorCls =
    'w-full h-80 sm:h-96 font-mono text-[13px] leading-5 bg-muted/40 rounded-md border p-3 resize-y focus:outline-none focus:ring-1 focus:ring-ring'

  const panes: Array<{ label: string; value: string; set: (v: string) => void }> = [
    { label: 'HTML', value: draft.html, set: (v) => setDraft((d) => ({ ...d, html: v })) },
    { label: 'CSS', value: draft.css, set: (v) => setDraft((d) => ({ ...d, css: v })) },
    { label: 'JS', value: draft.js, set: (v) => setDraft((d) => ({ ...d, js: v })) },
  ]

  return (
    <div className="space-y-4" onKeyDown={(e) => { if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); runNow() } }}>
      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" onClick={runNow}>
          <Play className="h-4 w-4 mr-1" /> Run
        </Button>
        <Button size="sm" variant="outline" onClick={formatJs} disabled={!beautify || draft.mode === 'single'}>
          <Wand2 className="h-4 w-4 mr-1" /> Format JS
        </Button>
        <Button size="sm" variant="outline" onClick={pick}>
          <Upload className="h-4 w-4 mr-1" /> Import .html
        </Button>
        {input}
        <Button size="sm" variant="outline" onClick={downloadHtml}>
          <Download className="h-4 w-4 mr-1" /> Download .html
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button size="sm" variant="outline" data-testid="cdn-menu" aria-label="Quick-add a CDN library">
              <Blocks className="h-4 w-4 mr-1" /> Add library
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-80">
            <DropdownMenuLabel>Quick-add CDN libraries</DropdownMenuLabel>
            {CDN_LIBS.map((lib, i) => (
              <DropdownMenuItem
                key={lib.id}
                data-testid={`cdn-add-${lib.id}`}
                disabled={cdnAdded[i]}
                onSelect={() => addCdn(lib)}
              >
                {cdnAdded[i] ? (
                  <Check className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
                ) : (
                  <Plus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                )}
                <span className="flex flex-col">
                  <span>{lib.label}{cdnAdded[i] ? ' — already in the pane' : ''}</span>
                  <span className="text-[11px] font-normal text-muted-foreground">{lib.hint}</span>
                </span>
              </DropdownMenuItem>
            ))}
            <DropdownMenuSeparator />
            <p className="px-2 pb-2 text-[11px] leading-relaxed text-muted-foreground">
              The tag lands at the top of the HTML pane (after <code>&lt;head&gt;</code> in single-file mode), then the preview re-runs. CDN loads need network; the sandboxed preview allows scripts, so they execute there.
            </p>
          </DropdownMenuContent>
        </DropdownMenu>
        <span className="inline-flex flex-col items-start">
          <Button size="sm" variant="outline" onClick={onShareClick}>
            <Link2 className="h-4 w-4 mr-1" /> {copiedShare ? 'Link copied' : 'Share link'}
          </Button>
          <span className="mt-1 text-xs text-muted-foreground">The link carries your code in the URL — nothing is uploaded.</span>
        </span>
        <Button size="sm" variant="ghost" onClick={clearAll}>
          <Eraser className="h-4 w-4 mr-1" /> Clear all
        </Button>
        <Button size="sm" variant="ghost" onClick={loadSample}>
          <RotateCcw className="h-4 w-4 mr-1" /> Load sample
        </Button>
        <label className="ml-auto flex items-center gap-2 text-sm text-muted-foreground">
          <input
            type="checkbox"
            checked={draft.autoRun}
            onChange={(e) => { const v = e.target.checked; setDraft((d) => ({ ...d, autoRun: v })) }}
            className="accent-[hsl(var(--primary))]"
          />
          Live preview
        </label>
      </div>

      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-muted-foreground">Editor</span>
        <div role="group" aria-label="Editor layout" className="flex items-center gap-1 rounded-md border p-1">
          <Button
            size="sm"
            variant={draft.mode === 'split' ? 'secondary' : 'ghost'}
            className="h-9 px-2.5 text-xs"
            aria-pressed={draft.mode === 'split'}
            onClick={() => setDraft((d) => ({ ...d, mode: 'split' }))}
          >
            Three panes
          </Button>
          <Button
            size="sm"
            variant={draft.mode === 'single' ? 'secondary' : 'ghost'}
            className="h-9 px-2.5 text-xs"
            aria-pressed={draft.mode === 'single'}
            onClick={() => setDraft((d) => ({ ...d, mode: 'single' }))}
          >
            Single file
          </Button>
        </div>
      </div>

      <div className={cn('rounded-md', dragOver && 'bg-primary/5 ring-2 ring-primary')} {...dragHandlers}>
        {draft.mode === 'single' ? (
          <div className="space-y-1">
            <span className="text-xs font-semibold text-muted-foreground">HTML file</span>
            <textarea
              ref={paneRef}
              className={singleEditorCls}
              value={draft.single}
              onChange={(e) => { const v = e.target.value; setDraft((d) => ({ ...d, single: v })) }}
              onKeyDown={(e) => onKeyDown(e, (v) => setDraft((d) => ({ ...d, single: v })))}
              aria-label="Single-file HTML editor"
              spellCheck={false}
            />
          </div>
        ) : (
          <div className="grid lg:grid-cols-3 gap-3">
            {panes.map((p) => (
              <div key={p.label} className="space-y-1">
                <span className="text-xs font-semibold text-muted-foreground">{p.label}</span>
                <textarea
                  ref={p.label === 'HTML' ? paneRef : undefined}
                  className={editorCls}
                  value={p.value}
                  onChange={(e) => { const v = e.target.value; p.set(v) }}
                  onKeyDown={(e) => onKeyDown(e, p.set)}
                  aria-label={`${p.label} editor`}
                  spellCheck={false}
                />
              </div>
            ))}
          </div>
        )}
      </div>
      <p className="text-[11px] text-muted-foreground">
        Tip: drop an .html file anywhere on the editors to import it — in three-pane mode its styles and inline scripts are split into their panes.
      </p>

      <div className="space-y-1">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-muted-foreground">Preview</span>
          <Button variant="outline" size="sm" onClick={toggleFullscreen} aria-pressed={isFullscreen || expanded}>
            {isFullscreen || expanded ? <Minimize2 className="h-4 w-4 mr-1" /> : <Maximize2 className="h-4 w-4 mr-1" />}
            {isFullscreen || expanded ? 'Exit fullscreen' : 'Fullscreen'}
          </Button>
        </div>
        <div ref={previewRef} className={cn('relative rounded-md border bg-white overflow-hidden', isFullscreen && 'flex')}>
          <iframe
            key={runTick}
            ref={frameRef}
            title="Live preview"
            sandbox="allow-scripts"
            className={cn('w-full border-0', isFullscreen ? 'h-full' : expanded ? 'h-[80dvh]' : 'h-72 sm:h-80')}
            srcDoc={doc}
          />
          {isFullscreen && (
            <Button variant="outline" size="sm" className="absolute right-2 top-2 z-10" onClick={toggleFullscreen}>
              <Minimize2 className="h-3 w-3 mr-1" /> Exit fullscreen
            </Button>
          )}
        </div>
      </div>

      <Card>
        <CardContent className="p-3 space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-muted-foreground">Console</span>
            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="sm"
                onClick={copyConsole}
                disabled={logs.length === 0}
                data-testid="console-copy-all"
                aria-label="Copy all console output"
              >
                {copiedConsole ? <Check className="h-3 w-3 mr-1 text-primary" aria-hidden="true" /> : <Copy className="h-3 w-3 mr-1" aria-hidden="true" />}
                {copiedConsole ? 'Copied' : 'Copy all'}
              </Button>
              <Button variant="ghost" size="sm" onClick={() => setLogs([])} data-testid="console-clear" aria-label="Clear the console feed">
                <Eraser className="h-3 w-3 mr-1" aria-hidden="true" /> Clear
              </Button>
            </div>
          </div>
          <div className="max-h-48 overflow-y-auto font-mono text-xs space-y-0.5" aria-live="polite">
            {logs.length === 0 && <p className="text-muted-foreground py-2">console.log output and errors appear here.</p>}
            {logs.map((l) => (
              <p key={l.id} className={l.level === 'error' ? 'text-red-600 dark:text-red-400' : l.level === 'warn' ? 'text-amber-700 dark:text-amber-400' : ''}>
                <span className="opacity-50 mr-2">{l.level}</span>
                {l.text}
              </p>
            ))}
          </div>
        </CardContent>
      </Card>

      <PrivacyStrip detail="Your code autosaves to this browser's localStorage (key sow-playground-v1) so a reload does not lose it — the Clear all and Load sample buttons manage it. A share link encodes the panes into the URL's hash, so the code travels inside the link itself and never touches a server. The preview runs in a sandboxed iframe with allow-scripts only — no same-origin access either way — so the page you build cannot reach ShareOnWeb, and ShareOnWeb cannot reach it. Formatting loads js-beautify once from the app bundle itself." />
    </div>
  )
}
