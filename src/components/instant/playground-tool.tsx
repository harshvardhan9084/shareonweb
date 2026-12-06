'use client'

// HTML CSS JS Playground — a live, sandboxed front-end scratchpad.
//
// Three editors feed a debounced srcdoc iframe: a small bootstrap inside the
// preview overrides console.log/warn/error and window.onerror and forwards
// everything to the parent through postMessage. The iframe is sandboxed with
// allow-scripts ONLY — no same-origin access, so the preview cannot touch
// ShareOnWeb and ShareOnWeb cannot touch the preview. Ctrl/Cmd+Enter forces
// an immediate run; Format loads js-beautify once from the app bundle.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Download, Eraser, Play, Wand2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { PrivacyStrip, downloadBlob } from '@/components/instant/instant-kit'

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

interface LogLine {
  id: number
  level: 'log' | 'warn' | 'error'
  text: string
}

const TAB = '  '

function insertTab(el: HTMLTextAreaElement): string {
  const { selectionStart: s, selectionEnd: e, value } = el
  return value.slice(0, s) + TAB + value.slice(e)
}

export function PlaygroundTool() {
  const [html, setHtml] = useState(START_HTML)
  const [css, setCss] = useState(START_CSS)
  const [js, setJs] = useState(START_JS)
  const [logs, setLogs] = useState<LogLine[]>([])
  const [autoRun, setAutoRun] = useState(true)
  const [runTick, setRunTick] = useState(0)
  const logId = useRef(0)
  const frameRef = useRef<HTMLIFrameElement>(null)
  const paneRef = useRef<HTMLTextAreaElement | null>(null)
  const [beautify, setBeautify] = useState<typeof import('js-beautify') | null>(null)

  // js-beautify loads once, from the app bundle, when first needed
  useEffect(() => {
    void import('js-beautify')
      .then((m) => setBeautify(m.default ?? m))
      .catch(() => setBeautify(null))
  }, [])

  const doc = useMemo(() => {
    const base = html.includes('<head>')
      ? html.replace('<head>', `<head>${BOOTSTRAP}`)
      : html.replace(/<html([^>]*)>/i, `<html$1><head>${BOOTSTRAP}</head>`)
    return base.replace('</head>', `<style>\n${css}\n</style>\n</head>`).replace('</body>', `<script>\n${js}\n</script>\n</body>`)
  }, [html, css, js, runTick])

  // live, debounced re-render
  useEffect(() => {
    if (!autoRun) return
    const t = setTimeout(() => setRunTick((n) => n + 1), 450)
    return () => clearTimeout(t)
  }, [html, css, js, autoRun])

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
    if (!beautify) return
    try {
      setJs(beautify.js(js, { indent_size: 2, wrap_line_length: 100 }))
    } catch {
      /* a script mid-typing may not parse; leave it as-is */
    }
  }

  const downloadHtml = () => {
    const out = `<!DOCTYPE html>\n<html>\n<head>\n<meta charset="utf-8">\n<style>\n${css}\n</style>\n</head>\n<body>\n${html}\n<script>\n${js}\n</script>\n</body>\n</html>`
    downloadBlob(new Blob([out], { type: 'text/html' }), 'playground.html')
  }

  const editorCls =
    'w-full h-64 sm:h-72 font-mono text-[13px] leading-5 bg-muted/40 rounded-md border p-3 resize-y focus:outline-none focus:ring-1 focus:ring-ring'

  const panes: Array<{ label: string; value: string; set: (v: string) => void; spellcheck: boolean }> = [
    { label: 'HTML', value: html, set: setHtml, spellcheck: false },
    { label: 'CSS', value: css, set: setCss, spellcheck: false },
    { label: 'JS', value: js, set: setJs, spellcheck: false },
  ]

  return (
    <div className="space-y-4" onKeyDown={(e) => { if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); runNow() } }}>
      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" onClick={runNow}>
          <Play className="h-4 w-4 mr-1" /> Run
        </Button>
        <Button size="sm" variant="outline" onClick={formatJs} disabled={!beautify}>
          <Wand2 className="h-4 w-4 mr-1" /> Format JS
        </Button>
        <Button size="sm" variant="outline" onClick={downloadHtml}>
          <Download className="h-4 w-4 mr-1" /> Download .html
        </Button>
        <Button size="sm" variant="ghost" onClick={() => { setHtml(START_HTML); setCss(START_CSS); setJs(START_JS); setLogs([]) }}>
          <Eraser className="h-4 w-4 mr-1" /> Reset
        </Button>
        <label className="ml-auto flex items-center gap-2 text-sm text-muted-foreground">
          <input type="checkbox" checked={autoRun} onChange={(e) => setAutoRun(e.target.checked)} className="accent-[hsl(var(--primary))]" />
          Live preview
        </label>
      </div>

      <div className="grid lg:grid-cols-3 gap-3">
        {panes.map((p) => (
          <div key={p.label} className="space-y-1">
            <span className="text-xs font-semibold text-muted-foreground">{p.label}</span>
            <textarea
              ref={p.label === 'HTML' ? paneRef : undefined}
              className={editorCls}
              value={p.value}
              onChange={(e) => p.set(e.target.value)}
              onKeyDown={(e) => onKeyDown(e, p.set)}
              aria-label={`${p.label} editor`}
              spellCheck={false}
            />
          </div>
        ))}
      </div>

      <div className="space-y-1">
        <span className="text-xs font-semibold text-muted-foreground">Preview</span>
        <div className="rounded-md border bg-white overflow-hidden">
          <iframe
            key={runTick}
            ref={frameRef}
            title="Live preview"
            sandbox="allow-scripts"
            className="w-full h-72 sm:h-80 border-0"
            srcDoc={doc}
          />
        </div>
      </div>

      <Card>
        <CardContent className="p-3 space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-muted-foreground">Console</span>
            <Button variant="ghost" size="sm" onClick={() => setLogs([])}>
              <Eraser className="h-3 w-3 mr-1" /> Clear
            </Button>
          </div>
          <div className="max-h-48 overflow-y-auto font-mono text-xs space-y-0.5" aria-live="polite">
            {logs.length === 0 && <p className="text-muted-foreground py-2">console.log output and errors appear here.</p>}
            {logs.map((l) => (
              <p key={l.id} className={l.level === 'error' ? 'text-red-600 dark:text-red-400' : l.level === 'warn' ? 'text-amber-600 dark:text-amber-400' : ''}>
                <span className="opacity-50 mr-2">{l.level}</span>
                {l.text}
              </p>
            ))}
          </div>
        </CardContent>
      </Card>

      <PrivacyStrip detail="Your HTML, CSS and JS stay in this tab. The preview runs in a sandboxed iframe with scripts only — no same-origin access either way — so the page you build cannot reach ShareOnWeb, and ShareOnWeb cannot reach it. Formatting loads js-beautify once from the app bundle itself." />
    </div>
  )
}
