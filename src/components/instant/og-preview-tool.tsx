'use client'

// OG Preview — fetch a link's public meta tags through ShareOnWeb's own
// /api/og-preview endpoint (one same-origin GET, nothing stored) and render
// how its social card should look on Facebook/WhatsApp/LinkedIn, X/Twitter
// and Slack, plus a tag inspector that makes missing tags visible instead of
// quietly showing empty boxes.

import { useMemo, useState, type FormEvent } from 'react'
import { Check, Copy, ExternalLink, Globe, Image as ImageIcon, Link2, Loader2 } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

// ------------------------------------------------------------------- types

/** The response contract of GET /api/og-preview — every field may be null. */
interface OgData {
  title: string | null
  description: string | null
  image: string | null
  siteName: string | null
  type: string | null
  url: string | null
  favicon: string | null
}

/** Card frames the toggle can rescale to. Proportions are documented approximations. */
type Platform = 'google' | 'x' | 'facebook' | 'linkedin'

const PLATFORMS: Array<{ key: Platform; label: string; note: string }> = [
  { key: 'google', label: 'Google', note: 'text snippet — narrow title + description, no image card' },
  { key: 'x', label: 'X (Twitter)', note: 'summary_large_image — image at 2 : 1' },
  { key: 'facebook', label: 'Facebook', note: 'link card — image at 1.91 : 1' },
  { key: 'linkedin', label: 'LinkedIn', note: '1.91 : 1, tighter center crop and shorter text' },
]

// Persisted control settings (sow-ogpreview-settings-v1): the last card
// frame you looked at. The URL you check is not stored — it is typed or
// pasted per visit, and the server fetch keeps no record either.
const DEFAULTS = {
  platform: 'facebook' as Platform,
}

interface TagRow {
  tag: string
  value: string | null
  status: 'present' | 'missing' | 'assumed' | 'fallback'
  critical?: boolean
  note?: string
}

// ----------------------------------------------------------------- helpers

/** Prepend https:// when the scheme is missing; null when it is not a URL. */
function normalizeUrl(raw: string): string | null {
  const trimmed = raw.trim()
  if (trimmed === '') return null
  const withScheme = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`
  try {
    const u = new URL(withScheme)
    return u.hostname === '' ? null : u.toString()
  } catch {
    return null
  }
}

function domainOf(u: string): string {
  try {
    return new URL(u).hostname
  } catch {
    return u
  }
}

/** Resolve a reported (possibly relative) image/favicon against the page URL. */
function absoluteUrl(u: string | null, base: string): string | null {
  if (!u) return null
  try {
    return new URL(u, base || 'https://example.invalid').toString()
  } catch {
    return null
  }
}

function isFailShape(v: unknown): v is { ok: false; error: string } {
  if (typeof v !== 'object' || v === null) return false
  const rec = v as Record<string, unknown>
  return rec.ok === false && typeof rec.error === 'string'
}

function asOgData(v: unknown): OgData | null {
  if (typeof v !== 'object' || v === null) return null
  const rec = v as Record<string, unknown>
  const str = (k: string): string | null => {
    const field = rec[k]
    return typeof field === 'string' && field !== '' ? field : null
  }
  return {
    title: str('title'),
    description: str('description'),
    image: str('image'),
    siteName: str('siteName'),
    type: str('type'),
    url: str('url'),
    favicon: str('favicon'),
  }
}

/** Dashed placeholder so a missing tag is visible, not just blank. */
function NotSet({ label = 'not set' }: { label?: string }) {
  return (
    <span className="inline-block rounded-md border border-dashed px-1.5 py-0.5 text-xs text-muted-foreground">
      {label}
    </span>
  )
}

// --------------------------------------------------------------- component

export function OgPreviewTool() {
  // The card frame choice persists (sow-ogpreview-settings-v1); the URL is
  // per-visit input, never stored.
  const [settings, setPlatformSetting] = useToolSettings('ogpreview', DEFAULTS)
  const platform = settings.platform
  const [urlInput, setUrlInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [data, setData] = useState<OgData | null>(null)
  const [pageUrl, setPageUrl] = useState('')
  const [copied, setCopied] = useState(false)
  const [imgFailed, setImgFailed] = useState(false)
  const [favFailed, setFavFailed] = useState(false)

  const run = async () => {
    const target = normalizeUrl(urlInput)
    if (!target) {
      setError('Enter a valid URL — for example example.com or https://example.com/page.')
      return
    }
    setLoading(true)
    setError(null)
    setData(null)
    setPageUrl('')
    setImgFailed(false)
    setFavFailed(false)
    setCopied(false)
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 20000)
    try {
      const res = await fetch(`/api/og-preview?url=${encodeURIComponent(target)}`, { signal: controller.signal })
      let payload: unknown = null
      try {
        payload = await res.json()
      } catch {
        payload = null
      }
      if (!res.ok) {
        throw new Error(isFailShape(payload) ? payload.error : `The preview service responded with HTTP ${res.status}.`)
      }
      if (isFailShape(payload)) throw new Error(payload.error)
      const rec = (payload ?? {}) as Record<string, unknown>
      if (rec.ok !== true) throw new Error('The preview service returned an unexpected response shape.')
      const parsed = asOgData(rec.data)
      if (!parsed) throw new Error('The preview service returned no readable tag data.')
      setData(parsed)
      setPageUrl(parsed.url ?? target)
    } catch (e) {
      setData(null)
      setPageUrl('')
      if (e instanceof DOMException && e.name === 'AbortError') {
        setError('Timed out after 20 seconds — the site may be slow or unreachable.')
      } else if (e instanceof TypeError) {
        setError('Could not reach the preview service — check the connection and try again.')
      } else {
        setError(e instanceof Error ? e.message : 'Something went wrong while fetching the preview.')
      }
    } finally {
      clearTimeout(timer)
      setLoading(false)
    }
  }

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    void run()
  }

  const domain = pageUrl ? domainOf(pageUrl) : ''
  const imgSrc = useMemo(() => absoluteUrl(data?.image ?? null, pageUrl), [data, pageUrl])
  const favSrc = useMemo(() => absoluteUrl(data?.favicon ?? null, pageUrl), [data, pageUrl])

  const rows = useMemo<TagRow[]>(() => {
    if (!data) return []
    const twitterCard = data.image ? 'summary_large_image' : 'summary'
    return [
      { tag: 'og:title', value: data.title, status: data.title ? 'present' : 'missing', critical: true },
      { tag: 'og:description', value: data.description, status: data.description ? 'present' : 'missing' },
      { tag: 'og:image', value: data.image, status: data.image ? 'present' : 'missing', critical: true },
      { tag: 'og:url', value: data.url, status: data.url ? 'present' : 'missing' },
      { tag: 'og:type', value: data.type, status: data.type ? 'present' : 'missing' },
      { tag: 'og:site_name', value: data.siteName, status: data.siteName ? 'present' : 'missing' },
      {
        tag: 'twitter:card',
        value: twitterCard,
        status: 'assumed',
        note: 'Not read by this checker — the X preview below assumes this from og:image.',
      },
      {
        tag: 'twitter:title',
        value: data.title,
        status: data.title ? 'fallback' : 'missing',
        note: 'Falls back to og:title when absent.',
      },
    ]
  }, [data])

  const copyJson = async () => {
    if (!data) return
    const obj: Record<string, string | null> = {
      'og:title': data.title,
      'og:description': data.description,
      'og:image': data.image,
      'og:url': data.url,
      'og:type': data.type,
      'og:site_name': data.siteName,
      'twitter:card': data.image ? 'summary_large_image' : 'summary',
      'twitter:title': data.title,
    }
    try {
      await navigator.clipboard.writeText(JSON.stringify(obj, null, 2))
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch {
      // clipboard unavailable — the inspector table still shows every value
    }
  }

  // ---------------------------------------------------------------- render

  return (
    <div className="space-y-4">
      {/* --------------------------------------------- fetch: action first */}
      <div className="rounded-xl border bg-card p-4 sm:p-6">
        <Label htmlFor="og-url">Page URL</Label>
        <form onSubmit={onSubmit} className="mt-1.5 flex flex-col gap-2 sm:flex-row">
          <Input
            id="og-url"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            placeholder="example.com/article"
            inputMode="url"
            autoComplete="off"
            spellCheck={false}
            className="h-13 flex-1"
            disabled={loading}
          />
          <Button type="submit" disabled={loading} className="h-13 sm:w-44">
            {loading ? (
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            ) : (
              <Link2 className="size-4" aria-hidden="true" />
            )}
            {loading ? 'Fetching…' : 'Fetch preview'}
          </Button>
        </form>
        <div aria-live="polite" className="mt-3 space-y-1">
          {loading && (
            <p role="status" className="text-xs text-muted-foreground">
              Reading public meta tags — this takes a moment…
            </p>
          )}
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          {pageUrl && !loading && (
            <p className="text-xs text-muted-foreground">
              Fetched: <span className="break-all">{pageUrl}</span>
            </p>
          )}
        </div>
        <PrivacyStrip detail="The URL is fetched once by ShareOnWeb's server only to read its public meta tags — nothing is stored, and the page itself is never proxied to you. Your card platform choice persists in this browser (sow-ogpreview-settings-v1); the URL never does." />
      </div>

      {/* ------------------------------------------------------- previews */}
      {!data && !loading && !error && (
        <div className="rounded-xl border border-dashed bg-card/50 p-8 text-center">
          <p className="text-sm font-medium">Paste a link above to preview its social card</p>
          <p className="mt-1 text-xs text-muted-foreground">
            The network previews, the tag inspector and the JSON copy appear here once a page is fetched.
          </p>
        </div>
      )}
      {error && !data && (
        <div className="rounded-xl border border-dashed bg-card/50 p-8 text-center">
          <p className="text-sm font-medium">No preview yet</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Fix the error above and fetch again — nothing was cached, so every fetch is fresh.
          </p>
        </div>
      )}

      {data && (
        <div className="space-y-4">
          {/* a0) platform toggle — one frame rescaled per network */}
          <section aria-label="Platform card size toggle" className="rounded-xl border bg-card">
            <header className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b px-4 py-2.5">
              <h2 className="text-sm font-semibold">Card sizes per platform</h2>
              <span className="text-xs text-muted-foreground">approximate proportions</span>
              <div role="group" aria-label="Choose a platform card" className="ml-auto flex flex-wrap gap-1.5">
                {PLATFORMS.map((p) => (
                  <button
                    key={p.key}
                    type="button"
                    aria-pressed={platform === p.key}
                    aria-label={`${p.label} card preview — ${p.note}`}
                    title={p.note}
                    onClick={() => setPlatformSetting({ platform: p.key })}
                    data-testid={`og-platform-${p.key}`}
                    className={
                      platform === p.key
                        ? 'rounded-full bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground'
                        : 'rounded-full border bg-card px-3 py-1.5 text-xs font-medium text-muted-foreground hover:bg-accent hover:text-foreground'
                    }
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </header>
            <div className="p-4 sm:p-5">
              <p className="mb-3 text-xs text-muted-foreground" aria-live="polite">
                {PLATFORMS.find((p) => p.key === platform)?.note}
              </p>

              {platform === 'google' && (
                <div className="mx-auto max-w-[480px]" data-testid="og-frame-google">
                  <div className="rounded-lg border bg-background p-4">
                    <div className="flex items-center gap-2">
                      {favSrc && !favFailed ? (
                        <img src={favSrc} alt="" loading="lazy" onError={() => setFavFailed(true)} className="size-4 rounded-sm" />
                      ) : (
                        <Globe className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                      )}
                      <p className="min-w-0 truncate text-xs font-medium">{data.siteName || domain || <NotSet label="site_name not set" />}</p>
                    </div>
                    <p className="mt-1.5 truncate text-[15px] font-medium leading-snug">{data.title ?? <NotSet />}</p>
                    <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted-foreground">{data.description ?? <NotSet />}</p>
                    <p className="mt-1.5 truncate text-xs text-muted-foreground">{pageUrl}</p>
                  </div>
                </div>
              )}

              {platform === 'x' && (
                <div className="mx-auto max-w-[588px]" data-testid="og-frame-x">
                  <div className="overflow-hidden rounded-2xl border">
                    {imgSrc && !imgFailed ? (
                      <img src={imgSrc} alt="Preview of the page's og:image" loading="lazy" onError={() => setImgFailed(true)} className="aspect-[2/1] w-full bg-muted object-cover" />
                    ) : (
                      <div className="flex aspect-[2/1] w-full flex-col items-center justify-center gap-1.5 bg-muted/40 text-center">
                        <ImageIcon className="size-7 text-muted-foreground" aria-hidden="true" />
                        <p className="text-xs font-medium text-muted-foreground">{data.siteName ?? domain}</p>
                        <p className="max-w-[40ch] text-[11px] text-muted-foreground">
                          {imgFailed ? 'The og:image did not load in this preview.' : 'No og:image — X falls back to a small summary card.'}
                        </p>
                      </div>
                    )}
                    <div className="p-3">
                      <p className="text-xs text-muted-foreground">{domain}</p>
                      <p className="mt-0.5 line-clamp-2 text-sm font-semibold leading-snug">{data.title ?? <NotSet />}</p>
                      <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted-foreground">{data.description ?? <NotSet />}</p>
                    </div>
                  </div>
                </div>
              )}

              {(platform === 'facebook' || platform === 'linkedin') && (
                <div className="mx-auto max-w-[560px]" data-testid={`og-frame-${platform}`}>
                  <div className="overflow-hidden rounded-lg border">
                    {imgSrc && !imgFailed ? (
                      <img
                        src={imgSrc}
                        alt="Preview of the page's og:image"
                        loading="lazy"
                        onError={() => setImgFailed(true)}
                        className={platform === 'linkedin' ? 'aspect-[1.91/1] w-full scale-[1.12] bg-muted object-cover' : 'aspect-[1.91/1] w-full bg-muted object-cover'}
                      />
                    ) : (
                      <div className="flex aspect-[1.91/1] w-full flex-col items-center justify-center gap-1.5 bg-muted/40 text-center">
                        <ImageIcon className="size-7 text-muted-foreground" aria-hidden="true" />
                        <p className="text-xs font-medium text-muted-foreground">{data.siteName ?? domain}</p>
                        <p className="max-w-[40ch] text-[11px] text-muted-foreground">
                          {imgFailed ? 'The og:image did not load in this preview.' : 'No og:image — a plain block renders instead of a card.'}
                        </p>
                      </div>
                    )}
                    <div className="bg-muted/40 p-3">
                      <p className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                        {data.siteName || domain || <NotSet label="site_name not set" />}
                      </p>
                      <p className="mt-1 line-clamp-2 text-sm font-semibold leading-snug">{data.title ?? <NotSet />}</p>
                      {platform === 'facebook' ? (
                        <p className="mt-1 line-clamp-1 text-xs leading-relaxed text-muted-foreground">{data.description ?? <NotSet />}</p>
                      ) : (
                        <p className="mt-1 line-clamp-1 text-xs leading-relaxed text-muted-foreground">
                          {data.description ? data.description.slice(0, 100) : <NotSet />}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              )}

              <p className="mt-3 text-xs text-muted-foreground">
                Approximate proportions — Google trims the title around 60 characters, X renders summary_large_image at
                2 : 1, Facebook and LinkedIn both crop og:image to 1.91 : 1 (LinkedIn with a tighter center crop and
                shorter text). Each network renders its own final card; verify with the platform's own inspector before
                shipping.
              </p>
            </div>
          </section>

          {/* a) Facebook / WhatsApp / LinkedIn style large card */}
          <section aria-label="Facebook, WhatsApp and LinkedIn style card" className="overflow-hidden rounded-xl border bg-card">
            <header className="flex items-center gap-3 border-b px-4 py-2.5">
              <h2 className="text-sm font-semibold">Facebook · WhatsApp · LinkedIn</h2>
              <span className="text-xs text-muted-foreground">og:image shown at 1.91 : 1</span>
            </header>
            {imgSrc && !imgFailed ? (
              <img
                src={imgSrc}
                alt="Preview of the page's og:image"
                loading="lazy"
                onError={() => setImgFailed(true)}
                className="aspect-[1.91/1] w-full bg-muted object-cover"
              />
            ) : (
              <div className="flex aspect-[1.91/1] flex-col items-center justify-center gap-1.5 bg-muted/40 text-center">
                <ImageIcon className="size-8 text-muted-foreground" aria-hidden="true" />
                <p className="text-sm font-medium text-muted-foreground">{data.siteName ?? domain}</p>
                <p className="max-w-[42ch] text-xs text-muted-foreground">
                  {imgFailed
                    ? 'The og:image URL did not load in this preview — it may be blocked or broken.'
                    : 'No og:image — networks render a plain block like this instead of a card.'}
                </p>
              </div>
            )}
            <div className="p-4">
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                {data.siteName || domain || <NotSet label="site_name not set" />}
              </p>
              <p className="mt-1.5 line-clamp-2 text-sm font-semibold leading-snug">
                {data.title ?? <NotSet />}
              </p>
              <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                {data.description ?? <NotSet />}
              </p>
            </div>
            {data.image && data.image.startsWith('http://') && (
              <p className="border-t bg-warning/10 px-4 py-2 text-xs text-warning-foreground">
                The og:image is served over http — browsers on https pages may block it.
              </p>
            )}
          </section>

          {/* b) X / Twitter compact card */}
          <section aria-label="X and Twitter card" className="rounded-xl border bg-card">
            <header className="flex items-center gap-3 border-b px-4 py-2.5">
              <h2 className="text-sm font-semibold">X (Twitter)</h2>
              <span className="text-xs text-muted-foreground">compact summary layout</span>
            </header>
            <div className="p-4">
              <div className="flex gap-3">
                <div className="size-20 shrink-0 overflow-hidden rounded-lg bg-muted/40">
                  {imgSrc && !imgFailed ? (
                    <img
                      src={imgSrc}
                      alt="Preview of the page's og:image"
                      loading="lazy"
                      onError={() => setImgFailed(true)}
                      className="size-full object-cover"
                    />
                  ) : (
                    <div className="flex size-full flex-col items-center justify-center gap-1 border border-dashed text-muted-foreground">
                      <ImageIcon className="size-5" aria-hidden="true" />
                      <span className="text-[10px]">{imgFailed ? 'not loaded' : 'no image'}</span>
                    </div>
                  )}
                </div>
                <div className="min-w-0">
                  <p className="text-xs text-muted-foreground">{domain}</p>
                  <p className="mt-0.5 line-clamp-2 text-sm font-semibold leading-snug">
                    {data.title ?? <NotSet />}
                  </p>
                  <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                    {data.description ?? <NotSet />}
                  </p>
                </div>
              </div>
              <p className="mt-3 border-t pt-2.5 text-xs text-muted-foreground">
                Rendered as{' '}
                <code className="rounded bg-muted px-1 py-0.5 font-mono text-[11px]">
                  {data.image ? 'summary_large_image' : 'summary'}
                </code>{' '}
                — assumed from {data.image ? 'the presence of og:image' : 'the absence of og:image'}.
              </p>
            </div>
          </section>

          {/* c) Slack-style unfurled link */}
          <section aria-label="Slack style unfurled link" className="rounded-xl border bg-card p-4">
            <header className="flex items-center gap-3 border-b pb-2.5">
              <h2 className="text-sm font-semibold">Slack</h2>
              <span className="text-xs text-muted-foreground">compact unfurled link</span>
            </header>
            <div className="flex items-start gap-2.5 pt-3">
              {favSrc && !favFailed ? (
                <img
                  src={favSrc}
                  alt=""
                  loading="lazy"
                  onError={() => setFavFailed(true)}
                  className="mt-0.5 size-4 shrink-0 rounded"
                />
              ) : (
                <Globe className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              )}
              <div className="min-w-0">
                <p className="text-xs font-medium text-muted-foreground">{domain}</p>
                <p className="mt-0.5 text-sm font-semibold leading-snug">{data.title ?? <NotSet />}</p>
                <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                  {data.description ?? <NotSet />}
                </p>
              </div>
            </div>
          </section>

          {/* ------------------------------------------------- inspector */}
          <section aria-label="Meta tag inspector" className="rounded-xl border bg-card">
            <div className="flex flex-wrap items-center gap-3 border-b px-4 py-2.5">
              <h2 className="text-sm font-semibold">Tag inspector</h2>
              <div className="ml-auto flex gap-2">
                <Button type="button" variant="outline" size="sm" onClick={() => void copyJson()} disabled={!data}>
                  {copied ? (
                    <Check className="size-3.5" aria-hidden="true" />
                  ) : (
                    <Copy className="size-3.5" aria-hidden="true" />
                  )}
                  {copied ? 'Copied' : 'Copy JSON'}
                </Button>
                {pageUrl && (
                  <Button type="button" variant="outline" size="sm" asChild>
                    <a href={pageUrl} target="_blank" rel="noopener noreferrer">
                      <ExternalLink className="size-3.5" aria-hidden="true" />
                      Open page
                    </a>
                  </Button>
                )}
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] text-sm">
                <thead>
                  <tr className="border-b">
                    <th scope="col" className="px-4 py-2 text-left text-xs font-medium text-muted-foreground">Tag</th>
                    <th scope="col" className="px-4 py-2 text-left text-xs font-medium text-muted-foreground">Status</th>
                    <th scope="col" className="px-4 py-2 text-left text-xs font-medium text-muted-foreground">Value</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => {
                    const soft = r.status === 'assumed' || r.status === 'fallback'
                    return (
                      <tr key={r.tag} className="border-b align-top last:border-b-0">
                        <td className="whitespace-nowrap px-4 py-2.5 font-mono text-xs">{r.tag}</td>
                        <td className="px-4 py-2.5">
                          <Badge
                            variant={r.status === 'present' ? 'secondary' : r.status === 'missing' ? 'destructive' : 'outline'}
                            className={soft ? 'text-muted-foreground' : undefined}
                          >
                            {r.status}
                          </Badge>
                        </td>
                        <td className="px-4 py-2.5">
                          {r.value ? (
                            <span className="break-all font-mono text-xs">{r.value}</span>
                          ) : (
                            <NotSet />
                          )}
                          {r.status === 'missing' && r.critical && (
                            <p className="mt-1 text-xs text-warning-foreground">
                              {r.tag === 'og:title'
                                ? 'Fix first — without it networks guess from the page title or show a bare link.'
                                : 'Fix first — without it most networks show a plain link instead of a card.'}
                            </p>
                          )}
                          {r.note && <p className="mt-1 text-xs text-muted-foreground">{r.note}</p>}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
            <p className="border-t px-4 py-2.5 text-xs leading-relaxed text-muted-foreground">
              Rows marked assumed or fallback describe what the previews above use, not what the page declares — the
              fetcher reports the og: tags.
            </p>
          </section>
        </div>
      )}
    </div>
  )
}
