// GET /api/og-preview?url=… — the Open Graph Preview Tester's fetcher.
// The browser cannot read most sites' meta tags directly (CORS), so this
// route fetches the public HTML once and returns ONLY the social-card tags.
// Guards, because a URL-param fetcher is a classic SSRF foot-gun:
//   - only http/https,
//   - no private/loopback/link-private hosts or IP literals in those ranges,
//   - redirects followed manually (max 3) with every hop re-validated,
//   - 8s timeout, 1 MB response cap, HTML only.
// Nothing is cached, nothing is stored — the fetch is per request.

import { NextRequest, NextResponse } from 'next/server'

const TIMEOUT_MS = 8_000
const MAX_BYTES = 1_000_000
const MAX_REDIRECTS = 3

function isPrivateHost(hostname: string): boolean {
  const h = hostname.toLowerCase().replace(/\.$/, '')
  if (h === 'localhost' || h.endsWith('.localhost') || h.endsWith('.local') || h.endsWith('.internal')) return true
  // IPv6 loopback/private literals
  if (h.startsWith('[') && h.endsWith(']')) {
    const v6 = h.slice(1, -1)
    if (v6 === '::1' || v6.startsWith('fc') || v6.startsWith('fd') || v6.startsWith('fe80')) return true
    return false
  }
  // IPv4 literals and private ranges
  const m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(h)
  if (m) {
    const [a, b] = [Number(m[1]), Number(m[2])]
    if (a === 0 || a === 10 || a === 127) return true
    if (a === 169 && b === 254) return true
    if (a === 172 && b >= 16 && b <= 31) return true
    if (a === 192 && b === 168) return true
    return false
  }
  // Obvious metadata hosts
  if (h === 'metadata.google.internal' || h === '169.254.169.254') return true
  return false
}

function safeTarget(raw: string): URL | null {
  let url: URL
  try {
    url = new URL(raw)
  } catch {
    return null
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return null
  if (isPrivateHost(url.hostname)) return null
  return url
}

interface Tags {
  title: string | null
  description: string | null
  image: string | null
  siteName: string | null
  type: string | null
  url: string | null
  favicon: string | null
}

function absolutize(base: URL, value: string | null): string | null {
  if (!value) return null
  try {
    return new URL(value, base).toString()
  } catch {
    return null
  }
}

function metaContent(html: string, attr: 'property' | 'name', key: string): string | null {
  const re = new RegExp(
    `<meta[^>]*\\s${attr}=["']${key.replace(/[:]/g, '\\:')}["'][^>]*>`,
    'i',
  )
  const tag = re.exec(html)?.[0]
  if (!tag) return null
  const content = /content=["']([^"']*)["']/i.exec(tag)?.[1]
  return content ? decodeEntities(content) : null
}

function decodeEntities(s: string): string {
  return s
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
}

function extract(html: string, finalUrl: URL): Tags {
  const titleTag = /<title[^>]*>([^<]*)<\/title>/i.exec(html)?.[1]
  const faviconRel =
    /<link[^>]*rel=["'](?:shortcut )?icon["'][^>]*>/i.exec(html)?.[0] ?? null
  const faviconHref = faviconRel ? /href=["']([^"']*)["']/i.exec(faviconRel)?.[1] ?? null : null
  return {
    title: decodeEntities(titleTag?.trim() || '') || metaContent(html, 'property', 'og:title'),
    description:
      metaContent(html, 'property', 'og:description') ||
      metaContent(html, 'name', 'description'),
    image: metaContent(html, 'property', 'og:image') || metaContent(html, 'name', 'twitter:image'),
    siteName: metaContent(html, 'property', 'og:site_name'),
    type: metaContent(html, 'property', 'og:type'),
    url: metaContent(html, 'property', 'og:url'),
    favicon: faviconHref,
  }
}

export async function GET(req: NextRequest) {
  const raw = req.nextUrl.searchParams.get('url') || ''
  const target = safeTarget(raw)
  if (!target) {
    return NextResponse.json(
      { ok: false, error: 'That does not look like a fetchable public http(s) URL.' },
      { status: 400 },
    )
  }

  let current = target
  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    const ctrl = new AbortController()
    const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS)
    try {
      const res = await fetch(current, {
        redirect: 'manual',
        signal: ctrl.signal,
        headers: {
          // A browser-like UA: many sites hide their tags from bare fetchers.
          'User-Agent':
            'Mozilla/5.0 (compatible; ShareOnWebOGPreview/1.0; +https://shareonweb.vercel.app)',
          Accept: 'text/html,application/xhtml+xml',
        },
      })
      if (res.status >= 300 && res.status < 400) {
        const loc = res.headers.get('location')
        if (!loc) break
        const next = safeTarget(new URL(loc, current).toString())
        if (!next) {
          return NextResponse.json(
            { ok: false, error: 'This URL redirects somewhere that is not fetchable.' },
            { status: 400 },
          )
        }
        current = next
        continue
      }
      if (!res.ok) {
        return NextResponse.json(
          { ok: false, error: `The page answered ${res.status} ${res.statusText}.` },
          { status: 502 },
        )
      }
      const ctype = res.headers.get('content-type') || ''
      if (!/text\/html|application\/xhtml/i.test(ctype)) {
        return NextResponse.json(
          { ok: false, error: 'That URL does not serve an HTML page.' },
          { status: 415 },
        )
      }
      const reader = res.body?.getReader()
      let html = ''
      if (reader) {
        let received = 0
        for (;;) {
          const { done, value } = await reader.read()
          if (done) break
          received += value.byteLength
          html += new TextDecoder().decode(value, { stream: true })
          if (received > MAX_BYTES) {
            await reader.cancel()
            break // tags almost always live in the first kilobytes
          }
        }
      } else {
        html = await res.text()
      }
      const tags = extract(html, current)
      const data = {
        title: tags.title,
        description: tags.description,
        image: absolutize(current, tags.image),
        siteName: tags.siteName,
        type: tags.type,
        url: absolutize(current, tags.url) || current.toString(),
        favicon: absolutize(current, tags.favicon),
      }
      if (!data.title && !data.description && !data.image) {
        return NextResponse.json(
          {
            ok: false,
            error: 'The page loaded but published no social-card tags at all.',
          },
          { status: 422 },
        )
      }
      return NextResponse.json({ ok: true, data }, { headers: { 'Cache-Control': 'no-store' } })
    } catch (err) {
      const aborted = err instanceof Error && err.name === 'AbortError'
      return NextResponse.json(
        {
          ok: false,
          error: aborted
            ? 'The page took longer than 8 seconds to answer.'
            : 'The page could not be reached from here.',
        },
        { status: 504 },
      )
    } finally {
      clearTimeout(timer)
    }
  }
  return NextResponse.json(
    { ok: false, error: 'Too many redirects.' },
    { status: 508 },
  )
}
