'use client'

// URL Parser: the teardown and rebuild bench for the strings that arrive
// half-broken. One input, and the browser's own URL API does the parsing —
// every part in its own row (protocol, hostname, port with the default named
// when absent, credentials reported but never echoed, fragment, path chips),
// and a query table listing every value decoded beside its raw form, duplicate
// keys counted instead of silently overwritten. The rebuild bench edits the
// same parameters and re-encodes through URLSearchParams; malformed input is
// refused with the browser's own reason named, and nothing is stored anywhere.

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Check, Copy, Eraser, Plus, Wand2, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { PrivacyStrip } from '@/components/instant/instant-kit'

const SAMPLE =
  'https://example.com:8443/search/visual?q=blue+sky&q=green%20hills&ref=nav&utm_source=newsletter#results'

type Row = { key: string; value: string }
type Pair = { rawKey: string; rawValue: string }

/** Split a search string into raw pairs, exactly as written — this is what
 *  keeps the raw column honest (URLSearchParams.entries() decodes). */
function rawPairs(search: string): Pair[] {
  const qs = search.startsWith('?') ? search.slice(1) : search
  if (qs === '') return []
  return qs.split('&').filter((part) => part !== '').map((part) => {
    const eq = part.indexOf('=')
    return { rawKey: eq === -1 ? part : part.slice(0, eq), rawValue: eq === -1 ? '' : part.slice(eq + 1) }
  })
}

/** URLSearchParams decoding semantics: '+' is a space, then percent-decode.
 *  A malformed escape is left as written rather than throwing. */
function decodePart(raw: string): string {
  try { return decodeURIComponent(raw.replace(/\+/g, ' ')) } catch { return raw }
}

/** Group pairs by decoded key, first occurrence first — duplicates keep
 *  every value they arrived with, none overwritten. */
function groupPairs(pairs: Pair[]): Array<{ key: string; values: Array<{ raw: string; decoded: string }> }> {
  const order: string[] = []
  const byKey = new Map<string, Array<{ raw: string; decoded: string }>>()
  for (const p of pairs) {
    const key = decodePart(p.rawKey)
    const list = byKey.get(key)
    const entry = { raw: p.rawValue, decoded: decodePart(p.rawValue) }
    if (list) list.push(entry)
    else { byKey.set(key, [entry]); order.push(key) }
  }
  return order.map((key) => ({ key, values: byKey.get(key) ?? [] }))
}

export function UrlParserTool() {
  const [input, setInput] = useState('')
  const [rows, setRows] = useState<Row[]>([])
  const [copied, setCopied] = useState(false)
  const copyTimer = useRef<number | undefined>(undefined)

  useEffect(() => () => window.clearTimeout(copyTimer.current), [])

  let url: URL | null = null
  let parseError = ''
  if (input.trim() !== '') {
    try { url = new URL(input) } catch (err) { parseError = err instanceof Error ? err.message : String(err) }
  }

  const queryGroups = url ? groupPairs(rawPairs(url.search)) : []
  const segments = url ? url.pathname.split('/').filter((s) => s !== '') : []

  const rebuilt = (() => {
    if (!url) return ''
    const qs = new URLSearchParams()
    for (const r of rows) if (r.key !== '' || r.value !== '') qs.append(r.key, r.value)
    const s = qs.toString()
    return `${url.origin}${url.pathname}${s === '' ? '' : `?${s}`}${url.hash}`
  })()

  const applyInput = (value: string) => {
    setInput(value)
    try { setRows(rawPairs(new URL(value).search).map((p) => ({ key: decodePart(p.rawKey), value: decodePart(p.rawValue) }))) }
    catch { setRows([]) }
  }

  const clearAll = () => { setInput(''); setRows([]); setCopied(false); window.clearTimeout(copyTimer.current) }

  const copyRebuilt = async () => {
    try { await navigator.clipboard.writeText(rebuilt) }
    catch { return /* clipboard unavailable or refused — select nothing, just ignore */ }
    setCopied(true)
    window.clearTimeout(copyTimer.current)
    copyTimer.current = window.setTimeout(() => setCopied(false), 2000)
  }

  const addRow = () => setRows((rs) => [...rs, { key: '', value: '' }])
  const removeRow = (i: number) => setRows((rs) => rs.filter((_, idx) => idx !== i))
  const editRow = (i: number, patch: Partial<Row>) =>
    setRows((rs) => rs.map((r, idx) => (idx === i ? { ...r, ...patch } : r)))

  const partList: Array<{ label: string; chip?: boolean; value: ReactNode }> = url
    ? [
        { label: 'Protocol', value: url.protocol },
        { label: 'Hostname', value: url.hostname },
        { label: 'Port', value: url.port === '' ? 'default for the scheme' : url.port },
        { label: 'Credentials', value: url.username !== '' || url.password !== '' ? 'present — never shown' : 'absent' },
        { label: 'Fragment', value: url.hash === '' ? '—' : url.hash.slice(1) },
        {
          label: 'Path segments', chip: true,
          value: segments.length === 0 ? <span className="font-mono text-xs">—</span> : segments.map((seg, i) => (
            <span key={`${seg}-${i}`} className="rounded-full border px-2.5 py-0.5 font-mono text-xs">{seg}</span>
          )),
        },
      ]
    : []

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button type="button" variant="ghost" size="sm" onClick={clearAll}>
          <Eraser className="size-3.5" aria-hidden="true" /> Clear all
        </Button>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="url-parser-input">URL to tear down</Label>
        <Input
          id="url-parser-input" type="text" inputMode="url" autoCapitalize="off" autoCorrect="off" spellCheck={false}
          placeholder="https://example.com:8443/search/visual?q=blue+sky#results" className="font-mono text-xs"
          value={input} onChange={(e) => applyInput(e.target.value)}
        />
        <div>
          <Button type="button" variant="ghost" size="sm" onClick={() => applyInput(SAMPLE)}>
            <Wand2 className="size-3.5" aria-hidden="true" /> Try a sample URL
          </Button>
        </div>
      </div>

      <div aria-live="polite" className="space-y-4">
        {url === null ? (
          parseError === '' ? (
            <p className="text-xs text-muted-foreground">Paste a URL above — the teardown fills live, in this tab.</p>
          ) : (
            <p className="rounded-lg border border-destructive/40 bg-destructive/5 px-3 py-2 text-xs text-destructive">
              The browser&apos;s URL parser refused this input: {parseError} — the same rules as the address bar.
            </p>
          )
        ) : (
          <>
            <div data-testid="url-parts" className="rounded-xl border bg-card p-4">
              <p className="text-xs font-medium text-muted-foreground">Every part, in its own row</p>
              <dl className="mt-3 space-y-2.5">
                {partList.map((p) => (
                  <div key={p.label} className="grid grid-cols-[7.5rem_1fr] items-baseline gap-x-3">
                    <dt className="text-xs font-medium text-muted-foreground">{p.label}</dt>
                    <dd className={p.chip ? 'flex flex-wrap gap-1.5' : 'break-all font-mono text-xs'}>{p.value}</dd>
                  </div>
                ))}
              </dl>
            </div>

            <div data-testid="query-table" className="overflow-hidden rounded-xl border">
              <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <caption className="sr-only">Query parameters, each decoded value beside the raw form it arrived in</caption>
                <thead>
                  <tr className="border-b bg-muted/40 text-left">
                    <th scope="col" className="px-4 py-2.5 font-medium text-muted-foreground">Parameter</th>
                    <th scope="col" className="px-4 py-2.5 font-medium text-muted-foreground">Values — decoded, raw beside</th>
                  </tr>
                </thead>
                <tbody>
                  {queryGroups.length === 0 ? (
                    <tr className="border-t">
                      <td colSpan={2} className="px-4 py-2.5 text-xs text-muted-foreground">No query parameters in this URL.</td>
                    </tr>
                  ) : (
                    queryGroups.map((g) => (
                      <tr key={g.key} className="border-t align-top">
                        <td className="px-4 py-2.5">
                          <span className="break-all font-mono text-xs">{g.key === '' ? '(blank key)' : g.key}</span>
                          {g.values.length > 1 && (
                            <span className="ml-2 rounded-full border px-2.5 py-0.5 text-xs tabular-nums">×{g.values.length}</span>
                          )}
                        </td>
                        <td className="space-y-1 px-4 py-2.5">
                          {g.values.map((v, i) => (
                            <div key={i} className="flex flex-wrap items-baseline gap-x-2">
                              <span className="break-all font-mono text-xs">{v.decoded === '' ? '(empty)' : v.decoded}</span>
                              <span className="break-all font-mono text-xs text-muted-foreground">raw: {v.raw === '' ? '(empty)' : v.raw}</span>
                            </div>
                          ))}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
              </div>
            </div>

            <div className="rounded-xl border bg-card p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-medium text-muted-foreground">Rebuild — edit, add or remove a parameter and the URL re-encodes live</p>
                <Button type="button" variant="ghost" size="sm" onClick={addRow}>
                  <Plus className="size-3.5" aria-hidden="true" /> Add parameter
                </Button>
              </div>
              <div className="mt-3 space-y-2">
                {rows.map((r, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <Input
                      value={r.key} onChange={(e) => editRow(i, { key: e.target.value })} placeholder="key"
                      aria-label={`Parameter ${i + 1} key`} className="h-8 min-w-0 flex-1 font-mono text-xs"
                    />
                    <Input
                      value={r.value} onChange={(e) => editRow(i, { value: e.target.value })} placeholder="value"
                      aria-label={`Parameter ${i + 1} value`} className="h-8 min-w-0 flex-1 font-mono text-xs"
                    />
                    <Button
                      type="button" variant="ghost" size="icon" className="size-8 shrink-0"
                      aria-label={`Remove parameter ${i + 1}`} onClick={() => removeRow(i)}
                    >
                      <X className="size-3.5" aria-hidden="true" />
                    </Button>
                  </div>
                ))}
                {rows.length === 0 && <p className="text-xs text-muted-foreground">No parameters — add one, or paste a URL with a query string.</p>}
              </div>
              <div className="mt-3 flex items-start gap-2">
                <div data-testid="rebuilt-url" className="min-w-0 flex-1 break-all rounded-lg border bg-muted/40 px-3 py-2 font-mono text-xs">
                  {rebuilt === '' ? '—' : rebuilt}
                </div>
                <Button
                  type="button" variant="outline" size="icon" className="size-8 shrink-0"
                  aria-label="Copy rebuilt URL" onClick={() => { void copyRebuilt() }}
                >
                  {copied ? <Check className="size-3.5 text-primary" aria-hidden="true" /> : <Copy className="size-3.5" aria-hidden="true" />}
                </Button>
              </div>
            </div>
          </>
        )}
      </div>

      <p className="rounded-lg border bg-muted/40 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
        What counts as a URL here is decided by the browser&apos;s own URL API — the same rules as the address bar,
        so a string it refuses there is refused here, with its reason named. Credentials are reported as present and
        never echoed back. The rebuild re-encodes every value with URLSearchParams&apos; standard encoding, so the
        rebuilt string can differ cosmetically from what you pasted (a %20 becoming a +, an optional = appearing)
        while remaining the same URL to any server that reads it.
      </p>

      <PrivacyStrip detail="The parsing and rebuilding run in this tab per keystroke on the browser's built-in URL API — no network code, and no storage key exists, so reload clears the panel. Credentials are detected but never displayed or kept." />
    </div>
  )
}
