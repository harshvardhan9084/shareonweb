import { NextResponse } from 'next/server'
import { getLiveApps, resolveAppId, type AppDef } from '@/lib/registry'
import { SITE_NAME, SITE_URL } from '@/lib/site'

export const dynamic = 'force-dynamic'

// /api/oembed — the oEmbed 1.0 endpoint for the embeds line. A consumer (a
// CMS, an editor, a chat app) sends a ShareOnWeb tool link as url=… and gets
// back discovery JSON whose html field is a ready-to-paste <iframe> pointing
// at the embed twin page, /embed/<id>. The embeddable rule, the snippet shape
// and the Copy embed button on tool pages are one line, kept in sync with:
//   - src/app/embed/[slug]/page.tsx  (what embeds — the source of truth)
//   - src/components/instant/instant-surface.tsx (the Copy embed button)
//   - src/components/platform/help-view.tsx (the help section that documents it)

// oEmbed consumers live on other origins, so every response carries the star
// CORS header and a preflight gets a bare 204 back.
const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
}

// Same set as embeddableIds() in src/app/embed/[slug]/page.tsx (lines 28-34):
// every LIVE tool whose kind is 'instant'. That page is the source of truth
// for what embeds — session tools need their relay context and cannot run in
// someone else's iframe, so they 404 here exactly as the embed page renders
// its honest panel for them. The set is derived from the same registry fields
// rather than imported, because the embed page keeps its helper local to its
// own module and must not be edited from this task.
function embeddableApp(id: string | undefined): AppDef | undefined {
  if (!id) return undefined
  return getLiveApps().find((a) => a.id === id && a.kind === 'instant')
}

// The deployment origin for THIS request. Follows the repo's request-time
// convention (see /api/relay-config: nothing read at build that the request
// should decide): proxies surface the public host in x-forwarded-host and the
// scheme in x-forwarded-proto, the parsed request URL is the fallback. The
// canonical SITE_URL is deliberately not the primary source — a consumer
// calling a preview deployment should get back a snippet that embeds that
// same deployment.
function requestOrigin(request: Request): string {
  const parsed = new URL(request.url)
  const host =
    request.headers.get('x-forwarded-host')?.split(',')[0]?.trim() ||
    request.headers.get('host')?.trim()
  if (!host) return parsed.origin
  const proto =
    request.headers.get('x-forwarded-proto')?.split(',')[0]?.trim() ||
    parsed.protocol.replace(':', '')
  return `${proto}://${host}`
}

export async function GET(request: Request) {
  const target = new URL(request.url).searchParams.get('url')
  if (!target) {
    return NextResponse.json({ error: 'missing url' }, { status: 400, headers: CORS_HEADERS })
  }

  const origin = requestOrigin(request)

  let parsed: URL | null = null
  try {
    parsed = new URL(target)
  } catch {
    // A malformed link is not a ShareOnWeb tool link — same honest answer as
    // an unknown tool below (oEmbed 404s for unresolvable URLs).
  }

  // The endpoint answers for ShareOnWeb pages only: the link must be an
  // http(s) URL pointing at this deployment's own origin, or at the canonical
  // SITE_URL for deployments whose proxy reports a different internal host.
  // Anything else would dress a foreign URL up in a ShareOnWeb-shaped answer.
  if (
    !parsed ||
    (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') ||
    (parsed.origin !== origin && parsed.origin !== SITE_URL)
  ) {
    return NextResponse.json({ error: 'unknown tool' }, { status: 404, headers: CORS_HEADERS })
  }

  // Only /<slug> — one path segment (trailing slash tolerated) that resolves
  // through the registry to an embeddable tool. resolveAppId canonicalizes
  // variant/alias slugs first, the same normalization the embed page applies
  // before its membership check. Everything else 404s the way the embed page
  // notFounds unknown slugs.
  const path = parsed.pathname.replace(/\/+$/, '')
  const slug = path.slice(1)
  const canonicalId = slug && !slug.includes('/') ? resolveAppId(slug) : undefined
  const app = embeddableApp(canonicalId)
  if (!app) {
    return NextResponse.json({ error: 'unknown tool' }, { status: 404, headers: CORS_HEADERS })
  }

  // app.name comes from the registry (controlled constants, never user
  // input), so it is safe unescaped inside the title attribute.
  const title = `${app.name} — ${SITE_NAME}`

  // Every URL in the answer (iframe src, provider_url, thumbnail_url) uses
  // the request-derived origin so the snippet embeds the host the consumer
  // actually called. No HTTP caching is set on purpose — the response varies
  // by that origin, so caching is left to the consumer via cache_age.
  // thumbnail_url points at the per-tool card even for brand-new tools
  // without one yet: a 404 thumbnail is acceptable per oEmbed, and the route
  // stays pure (no filesystem probing).
  return NextResponse.json(
    {
      version: '1.0',
      type: 'rich',
      title,
      provider_name: SITE_NAME,
      provider_url: origin,
      author_name: SITE_NAME,
      html: `<iframe src="${origin}/embed/${app.id}" width="800" height="600" title="${title}" loading="lazy" style="border:0;border-radius:12px" allowfullscreen></iframe>`,
      width: 800,
      height: 600,
      thumbnail_url: `${origin}/og/${app.id}.png`,
      cache_age: 86400,
    },
    { headers: CORS_HEADERS },
  )
}

export async function OPTIONS() {
  return new Response(null, { status: 204, headers: CORS_HEADERS })
}
