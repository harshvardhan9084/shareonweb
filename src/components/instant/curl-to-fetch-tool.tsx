'use client'

// Curl to Fetch: a text-to-text translator, not a sender. The parser reads the
// everyday curl grammar (methods, repeated headers, the -d family, -F
// multipart, -u auth, quoted strings, backslash continuations) and writes the
// fetch call it names. Flags that need no translation are named with their
// reasons; unknown flags land in a warnings list, never dropped silently. No
// network code exists here — API Tester is the bench that actually sends — and
// no localStorage key does either.
import { useMemo, useState } from 'react'
import { Check, Copy } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { PrivacyStrip } from '@/components/instant/instant-kit'

const SAMPLE = [
  'curl https://api.example.com/v2/items?page=2 \\',
  '  -X POST \\',
  '  -H "Content-Type: application/json" \\',
  '  -H "Authorization: Bearer eyJhbGciOi..." \\',
  "  -d '{\"name\": \"Desk lamp\", \"qty\": 3}'",
].join('\n')

/** Tokenize a curl command: quote-aware, line-continuation-aware. */
function tokenize(input: string): string[] {
  // Join backslash-continued lines first — the command is one logical line.
  const joined = input.replace(/\\\r?\n/g, ' ')
  const tokens: string[] = []
  let cur = ''
  let quote: string | null = null
  for (let i = 0; i < joined.length; i++) {
    const ch = joined[i]
    if (quote) {
      if (ch === quote) quote = null
      else cur += ch
      continue
    }
    if (ch === "'" || ch === '"') {
      quote = ch
      continue
    }
    if (ch === ' ' || ch === '\t' || ch === '\r' || ch === '\n') {
      if (cur) tokens.push(cur)
      cur = ''
      continue
    }
    cur += ch
  }
  if (cur) tokens.push(cur)
  return tokens
}

interface Header {
  name: string
  value: string
}

interface FormPart {
  field: string
  value: string
  isFile: boolean
}

interface Parsed {
  url: string
  query: { name: string; value: string }[]
  method: string
  methodNote: string | null
  headers: Header[]
  body: string
  bodyNote: string | null
  form: FormPart[]
  auth: string | null
  ignored: { flag: string; reason: string }[]
  warnings: string[]
}

const NO_TRANSLATION: Record<string, string> = {
  '-L': 'fetch follows redirects by default, so the flag needs no translation',
  '--location': 'fetch follows redirects by default, so the flag needs no translation',
  '--compressed': 'fetch decompresses the response automatically; the flag needs no translation',
  '-v': 'terminal output control; a browser request has nothing to be verbose about',
  '-s': 'terminal output control (silent mode); nothing to translate in a page',
  '-S': 'terminal output control (show errors); nothing to translate in a page',
}

function parseCurl(input: string): Parsed | null {
  const tokens = tokenize(input.trim())
  if (tokens.length === 0) return null
  if (tokens[0].toLowerCase() !== 'curl') {
    return null
  }

  const p: Parsed = {
    url: '',
    query: [],
    method: '',
    methodNote: null,
    headers: [],
    body: '',
    bodyNote: null,
    form: [],
    auth: null,
    ignored: [],
    warnings: [],
  }

  let sawBody = false
  let sawForm = false

  for (let i = 1; i < tokens.length; i++) {
    const t = tokens[i]
    const next = () => {
      i++
      if (i >= tokens.length) {
        p.warnings.push(`the flag ${t} expects a value and the command ends first — the flag was skipped`)
        return ''
      }
      return tokens[i]
    }
    if (t === '-X' || t === '--request') {
      p.method = next().toUpperCase()
    } else if (t === '-H' || t === '--header') {
      const raw = next()
      const idx = raw.indexOf(':')
      if (idx === -1) {
        p.warnings.push(`the header "${raw}" carries no colon, so it was skipped`)
      } else {
        p.headers.push({ name: raw.slice(0, idx).trim(), value: raw.slice(idx + 1).trim() })
      }
    } else if (t === '-d' || t === '--data' || t === '--data-raw' || t === '--data-binary' || t === '--data-ascii') {
      const raw = next()
      sawBody = true
      p.body = p.body ? p.body + '&' + raw : raw
    } else if (t === '-F' || t === '--form') {
      const raw = next()
      sawForm = true
      const eq = raw.indexOf('=')
      if (eq === -1) {
        p.warnings.push(`the form part "${raw}" carries no = and was skipped`)
      } else {
        const field = raw.slice(0, eq)
        const value = raw.slice(eq + 1)
        p.form.push({ field, value, isFile: value.startsWith('@') })
      }
    } else if (t === '-u' || t === '--user') {
      p.auth = next()
    } else if (t === '--url') {
      p.url = next()
    } else if (t === '-b' || t === '--cookie') {
      p.headers.push({ name: 'Cookie', value: next() })
    } else if (t === '-e' || t === '--referer') {
      p.headers.push({ name: 'Referer', value: next() })
    } else if (t === '-A' || t === '--user-agent') {
      p.headers.push({ name: 'User-Agent', value: next() })
    } else if (NO_TRANSLATION[t]) {
      p.ignored.push({ flag: t, reason: NO_TRANSLATION[t] })
    } else if (t === '-k' || t === '--insecure') {
      p.warnings.push('-k/--insecure has no honest equivalent: fetch has no insecure mode, and a failing certificate fails the request')
    } else if (t === '-m' || t === '--max-time') {
      next()
      p.warnings.push('curl\u2019s timeout has no direct translation — fetch timeouts are AbortController\u2019s job, which is your page\u2019s code, not this line\u2019s')
    } else if (t === '-o' || t === '--output' || t === '-O' || t === '--remote-name') {
      next()
      p.ignored.push({ flag: t, reason: 'the response lands in whatever your code does with it — nothing to translate' })
    } else if (t.startsWith('-') && t.length > 1) {
      // Unknown flag: consume its value if one follows unattached, warn either way.
      const following = tokens[i + 1]
      if (following && !following.startsWith('-')) i++
      p.warnings.push(`the flag ${t} was not understood and was skipped — this parser reads the everyday grammar, not every curl flag`)
    } else {
      if (!p.url) p.url = t
      else p.warnings.push(`a second bare token ("${t}") appeared and was ignored — the first URL wins`)
    }
  }

  if (!p.url) {
    return null
  }

  // Split the query string out for the informational table (the URL keeps it).
  const qIdx = p.url.indexOf('?')
  if (qIdx !== -1) {
    const qs = p.url.slice(qIdx + 1)
    try {
      const params = new URLSearchParams(qs)
      for (const [name, value] of params.entries()) p.query.push({ name, value })
    } catch {
      p.warnings.push('the query string could not be parsed into pairs — it stays in the URL as written')
    }
  }

  if (p.method) {
    // The flag's word is the word.
  } else if (sawBody || sawForm) {
    p.method = 'POST'
    p.methodNote = 'POST was chosen because curl sends a POST when a body rides without an explicit -X'
  } else {
    p.method = 'GET'
    p.methodNote = 'GET was chosen because no method flag and no body appeared'
  }

  return p
}

function needsDefaultFormHeader(p: Parsed): boolean {
  if (!p.body || p.form.length > 0) return false
  return !p.headers.some((h) => h.name.toLowerCase() === 'content-type')
}

function quote(value: string): string {
  return '"' + value.replace(/\\/g, '\\\\').replace(/"/g, '\\"') + '"'
}

function buildFetch(p: Parsed): string {
  const lines: string[] = []
  const headerEntries = [...p.headers]
  if (needsDefaultFormHeader(p)) {
    headerEntries.push({
      name: 'Content-Type',
      value: 'application/x-www-form-urlencoded (curl\u2019s own default for -d, printed here because fetch does not add it)',
    })
  }

  if (p.form.length > 0) {
    lines.push('// The file part assumes an <input type="file"> on your page;')
    lines.push('// no Content-Type header goes on the call — the browser sets the multipart boundary.')
    lines.push('const form = new FormData()')
    for (const part of p.form) {
      if (part.isFile) {
        lines.push(`form.append(${quote(part.field)}, fileInput.files[0]) // was ${quote('@' + part.value.slice(1))} in the command`)
      } else {
        lines.push(`form.append(${quote(part.field)}, ${quote(part.value)})`)
      }
    }
    lines.push('')
    lines.push(`const response = await fetch(${quote(p.url)}, {`)
    lines.push(`  method: ${quote(p.method)},`)
    if (headerEntries.length > 0) {
      lines.push('  headers: {')
      for (const h of headerEntries) lines.push(`    ${quote(h.name)}: ${quote(h.value)},`)
      lines.push('  },')
    }
    lines.push('  body: form,')
    lines.push('})')
    return lines.join('\n')
  }

  const usesAuth = p.auth !== null
  if (usesAuth && p.auth) {
    const headerEntriesWithoutAuth = headerEntries.filter((h) => h.name.toLowerCase() !== 'authorization')
    const btoa = p.auth.replace(/"/g, '\\"')
    lines.push(`const response = await fetch(${quote(p.url)}, {`)
    lines.push(`  method: ${quote(p.method)},`)
    lines.push('  headers: {')
    for (const h of headerEntriesWithoutAuth) lines.push(`    ${quote(h.name)}: ${quote(h.value)},`)
    lines.push(`    Authorization: 'Basic ' + btoa(${quote(btoa)}), // was -u ${quote(p.auth)}`)
    lines.push('  },')
    if (p.body) lines.push(`  body: ${quote(p.body)},`)
    lines.push('})')
    return lines.join('\n')
  }

  const jsonBody = p.body ? tryParseJson(p.body) : null
  lines.push(`const response = await fetch(${quote(p.url)}, {`)
  lines.push(`  method: ${quote(p.method)},`)
  if (headerEntries.length > 0 || jsonBody) {
    lines.push('  headers: {')
    for (const h of headerEntries) lines.push(`    ${quote(h.name)}: ${quote(h.value)},`)
    lines.push('  },')
  }
  if (jsonBody) {
    lines.push('  body: JSON.stringify({')
    for (const line of jsonBody) lines.push('    ' + line)
    lines.push('  }),')
  } else if (p.body) {
    lines.push(`  body: ${quote(p.body)},`)
  }
  lines.push('})')
  return lines.join('\n')
}

/** Render a parsed JSON object as indented `key: value` lines for the
 *  JSON.stringify block. Returns null for anything that is not an object. */
function tryParseJson(body: string): string[] | null {
  try {
    const data = JSON.parse(body)
    if (data === null || typeof data !== 'object' || Array.isArray(data)) return null
    const out: string[] = []
    for (const [k, v] of Object.entries(data)) {
      const value = typeof v === 'string' ? `'${v.replace(/'/g, "\\'")}'` : JSON.stringify(v)
      out.push(`${JSON.stringify(k)}: ${value},`)
    }
    return out
  } catch {
    return null
  }
}

export function CurlToFetchTool() {
  const [input, setInput] = useState('')
  const [copied, setCopied] = useState(false)

  const parsed = useMemo(() => (input.trim() ? parseCurl(input) : null), [input])
  const refused = input.trim().length > 0 && (!parsed || !parsed.url)
  const code = useMemo(() => (parsed && parsed.url ? buildFetch(parsed) : ''), [parsed])

  const copy = () => {
    if (!code) return
    void navigator.clipboard
      .writeText(code)
      .then(() => {
        setCopied(true)
        setTimeout(() => setCopied(false), 1500)
      })
      .catch(() => {})
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap justify-between gap-2">
        <Button type="button" variant="ghost" size="sm" onClick={() => setInput(SAMPLE)}>
          Fill a sample command
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={copy} disabled={!code}>
          {copied ? (
            <Check className="size-3.5" aria-hidden="true" />
          ) : (
            <Copy className="size-3.5" aria-hidden="true" />
          )}
          {copied ? 'Copied' : 'Copy the fetch call'}
        </Button>
      </div>

      <div className="space-y-1.5">
        <label htmlFor="curl-input" className="text-sm font-medium">
          The curl command
        </label>
        <Textarea
          id="curl-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={'curl https://api.example.com/v2/items \\\n  -H "Authorization: Bearer ..." \\\n  -d \'{"q": "lamp"}\''}
          className="min-h-32 font-mono text-xs"
          spellCheck={false}
        />
        <p className="text-xs text-muted-foreground">
          quoted strings and backslash line continuations survive the paste — this is a reader, not a terminal
        </p>
      </div>

      {refused && (
        <p className="rounded-xl border border-destructive/40 bg-destructive/5 p-4 text-sm" aria-live="polite">
          this reads curl commands, and the paste does not start with one — begin with the word curl and the URL
        </p>
      )}

      {parsed && parsed.url && (
        <div className="space-y-3" aria-live="polite">
          <div className="rounded-xl border bg-card p-4" data-testid="curl-output">
            <p className="text-xs font-medium text-muted-foreground">
              The fetch call{parsed.methodNote ? ` \u2014 ${parsed.methodNote}` : ''}
            </p>
            <pre className="mt-2 overflow-x-auto rounded-lg bg-muted/50 p-3 font-mono text-xs leading-relaxed">
              {code}
            </pre>
          </div>

          {parsed.query.length > 0 && (
            <div className="rounded-xl border bg-card p-4">
              <p className="text-xs font-medium text-muted-foreground">Query pairs, read from the URL (which keeps them as written)</p>
              <div className="overflow-x-auto">
              <table className="mt-2 w-full text-sm">
                <caption className="sr-only">Query parameters parsed from the URL</caption>
                <thead>
                  <tr className="text-left text-xs text-muted-foreground">
                    <th scope="col" className="pb-1 font-medium">Name</th>
                    <th scope="col" className="pb-1 font-medium">Value</th>
                  </tr>
                </thead>
                <tbody>
                  {parsed.query.map((q) => (
                    <tr key={q.name} className="border-t">
                      <td className="py-1.5 pr-3 font-medium">{q.name}</td>
                      <td className="py-1.5 font-mono text-xs">{q.value}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              </div>
            </div>
          )}

          {parsed.ignored.length > 0 && (
            <div className="rounded-xl border bg-card p-4">
              <p className="text-xs font-medium text-muted-foreground">Flags that need no translation, each with its reason</p>
              <ul className="mt-2 space-y-1.5 text-sm">
                {parsed.ignored.map((f) => (
                  <li key={f.flag} className="leading-relaxed">
                    <span className="font-mono text-xs">{f.flag}</span> — {f.reason}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {parsed.warnings.length > 0 && (
            <div className="rounded-xl border border-amber-500/40 bg-amber-500/5 p-4" data-testid="curl-warnings">
              <p className="text-xs font-medium text-muted-foreground">Warnings, named rather than swallowed</p>
              <ul className="mt-2 space-y-1.5 text-sm">
                {parsed.warnings.map((w, i) => (
                  <li key={i} className="leading-relaxed">
                    {w}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {!input.trim() && (
        <p className="rounded-xl border bg-card p-4 text-sm text-muted-foreground" aria-live="polite">
          paste a curl command above and the fetch call fills in beside its notes
        </p>
      )}

      <PrivacyStrip detail="The translation is a text-to-text parse computed in this tab: the command is never executed, the request is never sent, and no network code exists on the page. Nothing is stored — no localStorage key, so reload clears the command entirely." />
    </div>
  )
}
