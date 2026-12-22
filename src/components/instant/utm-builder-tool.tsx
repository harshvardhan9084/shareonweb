'use client'

// UTM Campaign Builder: the tagged link a campaign needs, built and checked
// the way you would. The base URL is validated through the browser's own URL
// API (a malformed one is refused with the browser's reason named); the five
// analytics fields fill from presets or free text; the built URL
// percent-encodes correctly as you type, and the parameter table shows every
// value raw beside decoded. The checks most builders skip live here: utm_*
// parameters already on the base URL are flagged, counted, listed and
// REPLACED on rebuild (never stacked); a missing source or medium is warned
// about (a tagged link without them tracks nothing worth having); and the
// parse-back field takes any existing campaign link and fills the fields
// from it. No storage, no network: reload wipes every field.
import { useCallback, useMemo, useState } from 'react'
import { Check, Copy, Eraser } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'

const SOURCES = ['instagram', 'youtube', 'x', 'linkedin', 'newsletter', 'whatsapp']
const MEDIUMS = ['social', 'email', 'cpc', 'video', 'referral', 'bio']

const UTM_FIELDS = [
  { key: 'utm_source', label: 'utm_source', required: true, hint: 'Where the click comes from — the platform or list' },
  { key: 'utm_medium', label: 'utm_medium', required: true, hint: 'The kind of traffic — social, email, cpc' },
  { key: 'utm_campaign', label: 'utm_campaign', required: false, hint: 'The campaign name, your own convention' },
  { key: 'utm_term', label: 'utm_term', required: false, hint: 'Optional — the keyword, for paid search' },
  { key: 'utm_content', label: 'utm_content', required: false, hint: 'Optional — which link or creative inside the campaign' },
] as const

const SAMPLE_BASE = 'https://example.com/pricing'

/** The base URL's verdict: parsed through the browser's URL API, or refused
 *  with the reason named. A tagged union so every consumer narrows honestly. */
type BaseParsed = { ok: true; url: URL } | { ok: false; error: string }

export function UtmBuilderTool() {
  const [base, setBase] = useState('')
  const [fields, setFields] = useState<Record<string, string>>({
    utm_source: '',
    utm_medium: '',
    utm_campaign: '',
    utm_term: '',
    utm_content: '',
  })
  const [parseIn, setParseIn] = useState('')
  const [copied, setCopied] = useState(false)

  const setField = (key: string, value: string) => setFields((f) => ({ ...f, [key]: value }))

  // The base URL through the browser's own URL API — the error surfaces with
  // the browser's reason named, not a generic string.
  const baseParsed = useMemo<BaseParsed | null>(() => {
    const v = base.trim()
    if (!v) return null
    try {
      const u = new URL(v)
      if (u.protocol !== 'http:' && u.protocol !== 'https:') {
        return { ok: false, error: `The scheme "${u.protocol}" is not a web page — UTM tags belong on http and https links.` }
      }
      return { ok: true, url: u }
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : 'not a valid URL' }
    }
  }, [base])

  // Existing utm_* params on the base URL: flagged, counted, listed, replaced.
  const existingUtm = useMemo(() => {
    if (!baseParsed || !baseParsed.ok) return []
    const found: string[] = []
    for (const key of Array.from(new Set(baseParsed.url.searchParams.keys()))) {
      if (key.toLowerCase().startsWith('utm_')) found.push(key)
    }
    return found
  }, [baseParsed])

  const missingRequired = useMemo(
    () => UTM_FIELDS.filter((f) => f.required && fields[f.key].trim() === '').map((f) => f.label),
    [fields],
  )

  const built = useMemo(() => {
    if (!baseParsed || !baseParsed.ok) return null
    const u = new URL(baseParsed.url.toString())
    for (const key of Array.from(new Set(u.searchParams.keys()))) {
      if (key.toLowerCase().startsWith('utm_')) u.searchParams.delete(key)
    }
    for (const f of UTM_FIELDS) {
      const v = fields[f.key].trim()
      if (v) u.searchParams.set(f.key, v)
    }
    return u.toString()
  }, [baseParsed, fields])

  const paramRows = useMemo(() => {
    if (!baseParsed || !baseParsed.ok) return []
    const u = new URL(baseParsed.url.toString())
    for (const key of Array.from(new Set(u.searchParams.keys()))) {
      if (key.toLowerCase().startsWith('utm_')) u.searchParams.delete(key)
    }
    for (const f of UTM_FIELDS) {
      const v = fields[f.key].trim()
      if (v) u.searchParams.set(f.key, v)
    }
    return Array.from(u.searchParams.entries()).map(([k, v]) => ({ key: k, raw: v, decoded: decodeURIComponent(v) }))
  }, [baseParsed, fields])

  // Parse-back: an existing campaign link fills the fields.
  const parseBack = useCallback(() => {
    const v = parseIn.trim()
    if (!v) return
    try {
      const u = new URL(v)
      setBase(u.origin + u.pathname + (u.hash ?? ''))
      const next: Record<string, string> = { ...fields }
      for (const f of UTM_FIELDS) {
        const val = u.searchParams.get(f.key)
        if (val) next[f.key] = val
      }
      setFields(next)
      setParseIn('')
    } catch {
      // The field keeps what was typed; the built panel simply does not move.
    }
  }, [parseIn, fields])

  const copy = useCallback(async () => {
    if (!built) return
    const ok = await copyWithFeedback(built)
    if (ok) {
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1500)
    }
  }, [built])

  const loadSample = useCallback(() => {
    setBase(SAMPLE_BASE)
    setFields({ utm_source: 'instagram', utm_medium: 'social', utm_campaign: 'spring-launch', utm_term: '', utm_content: 'bio link' })
    setParseIn('')
  }, [])

  const clearAll = useCallback(() => {
    setBase('')
    setFields({ utm_source: '', utm_medium: '', utm_campaign: '', utm_term: '', utm_content: '' })
    setParseIn('')
    setCopied(false)
  }, [])

  return (
    <div className="space-y-4">
      <div className="flex justify-between gap-2">
        <Button type="button" variant="ghost" size="sm" onClick={loadSample}>
          Try a sample
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={clearAll}>
          <Eraser className="size-3.5" aria-hidden="true" /> Clear all
        </Button>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="utm-base">Page URL</Label>
        <Input
          id="utm-base"
          data-testid="utm-base"
          type="text"
          inputMode="url"
          value={base}
          onChange={(e) => setBase(e.target.value)}
          placeholder="https://example.com/pricing"
          className="font-mono text-sm"
        />
        {baseParsed && !baseParsed.ok && (
          <p role="alert" data-testid="utm-base-error" className="text-xs text-destructive">
            {baseParsed.error}
          </p>
        )}
        {existingUtm.length > 0 && (
          <p data-testid="utm-existing" className="text-xs text-amber-600 dark:text-amber-400">
            This URL already carries {existingUtm.length} utm parameter{existingUtm.length === 1 ? '' : 's'} (
            {existingUtm.join(', ')}) — the rebuild below replaces {existingUtm.length === 1 ? 'it' : 'them'} instead of
            stacking a second set.
          </p>
        )}
      </div>

      <div className="space-y-3">
        {UTM_FIELDS.map((f) => (
          <div key={f.key} className="space-y-1.5">
            <Label htmlFor={`utm-${f.key}`}>
              {f.label}
              {f.required ? '' : ' (optional)'}
            </Label>
            <div className="flex flex-wrap items-center gap-1.5">
              <Input
                id={`utm-${f.key}`}
                data-testid={`utm-${f.key}`}
                type="text"
                value={fields[f.key]}
                onChange={(e) => setField(f.key, e.target.value)}
                placeholder={f.key === 'utm_campaign' ? 'e.g. spring-launch' : f.label.replace('utm_', '')}
                className="min-w-40 flex-1"
              />
              {f.key === 'utm_source' && (
                <span className="flex flex-wrap gap-1.5">
                  {SOURCES.map((s) => (
                    <Button
                      key={s}
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-8 px-2.5 text-xs"
                      onClick={() => setField('utm_source', s)}
                    >
                      {s}
                    </Button>
                  ))}
                </span>
              )}
              {f.key === 'utm_medium' && (
                <span className="flex flex-wrap gap-1.5">
                  {MEDIUMS.map((m) => (
                    <Button
                      key={m}
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-8 px-2.5 text-xs"
                      onClick={() => setField('utm_medium', m)}
                    >
                      {m}
                    </Button>
                  ))}
                </span>
              )}
            </div>
            <p className="text-xs text-muted-foreground">{f.hint}</p>
          </div>
        ))}
        {missingRequired.length > 0 && built && (
          <p data-testid="utm-missing" className="text-xs text-amber-600 dark:text-amber-400">
            Built without {missingRequired.join(' and ')} — a tagged link without them tracks nothing worth having.
          </p>
        )}
      </div>

      {built && (
        <div className="space-y-3" aria-live="polite">
          <div className="space-y-1.5">
            <Label htmlFor="utm-built">The tagged URL</Label>
            <div
              data-testid="utm-built"
              className="max-h-40 overflow-y-auto break-all rounded-lg border bg-muted/40 p-3 font-mono text-xs leading-relaxed"
            >
              {built}
            </div>
            <Button type="button" size="sm" onClick={() => void copy()} data-testid="utm-copy">
              {copied ? (
                <Check className="size-3.5 text-primary" aria-hidden="true" />
              ) : (
                <Copy className="size-3.5" aria-hidden="true" />
              )}
              {copied ? 'Copied' : 'Copy the URL'}
            </Button>
          </div>

          {paramRows.length > 0 && (
            <div className="overflow-x-auto rounded-lg border">
              <table className="w-full text-xs">
                <thead className="bg-muted/50 text-left text-muted-foreground">
                  <tr>
                    <th className="px-3 py-2 font-medium">Parameter</th>
                    <th className="px-3 py-2 font-medium">As encoded</th>
                    <th className="px-3 py-2 font-medium">Decoded</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {paramRows.map((r) => (
                    <tr key={r.key}>
                      <td className="px-3 py-2 font-mono">{r.key}</td>
                      <td className="max-w-[16rem] truncate px-3 py-2 font-mono" title={r.raw}>
                        {r.raw}
                      </td>
                      <td className="max-w-[16rem] truncate px-3 py-2" title={r.decoded}>
                        {r.decoded}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      <div className="space-y-1.5 border-t pt-4">
        <Label htmlFor="utm-parse">Check an existing campaign link</Label>
        <div className="flex flex-wrap items-center gap-2">
          <Input
            id="utm-parse"
            type="text"
            inputMode="url"
            value={parseIn}
            onChange={(e) => setParseIn(e.target.value)}
            placeholder="Paste any tagged link — its utm fields fill above"
            className="min-w-56 flex-1 font-mono text-sm"
          />
          <Button type="button" variant="outline" size="sm" onClick={parseBack} disabled={parseIn.trim() === ''}>
            Parse back
          </Button>
        </div>
      </div>

      <p className="rounded-lg border bg-muted/40 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
        The tags ride on the URL you already publish — nothing is registered anywhere here, so the link tracks only if
        your analytics platform reads the utm_* parameters. Values are percent-encoded exactly once: a space becomes
        %20, and the table shows both forms so what you copy is what the platform sees.
      </p>

      <PrivacyStrip detail="The tagging is string work on this device: the browser's own URL API parses and encodes, and no network call exists on this page. Nothing is stored — no localStorage key, so reload clears the base URL and every field." />
    </div>
  )
}
