import { APPS, CATEGORIES } from '@/lib/registry'
import { POSTS } from '@/lib/blog'
import { SITE_NAME, SITE_URL, LIVE_TOOL_COUNT } from '@/lib/site'

// The flat content pages — mirrored from CONTENT_PATHS in src/lib/store.ts
// (that module builds the client-side zustand store, so it is deliberately
// NOT imported here; a route handler should not pull the store graph).

// /slugs.txt — every slug and sub-slug this site serves, one line each
// (owner directive, R13: "a new '/slugs.txt' which contain each and every
// 'slug', 'sub-slug' our site has with just one line description").
//
// Generated from the registry at request time — the same source the site
// itself renders from — so a new tool or theme appears here the day it
// ships, with no second list to maintain. Line format:
//
//   /<slug> — <one-line description>

const PAGE_NOTES: Record<string, string> = {
  '/themes': `all ${CATEGORIES.length} working themes on one shelf — the catalog sorted by the job`,
  '/about': 'who built this, why, and the story behind the catalog',
  '/how-to-use': 'the three-step tour: open a tool, share the code, end it',
  '/blog': 'short honest essays about how the tools work and why',
  '/changelog': 'everything that shipped, dated — the diary of the site',
  '/roadmap': 'what is being built right now and what is queued next',
  '/rate': 'rate ShareOnWeb — the feedback that steers the catalog',
  '/feature-request': 'request a tool or feature: describe the job, the builder builds it',
  '/contact': 'reach the builder directly — GitHub issues are the inbox',
  '/security': 'the security model: what runs where, what is stored, how to report',
  '/accessibility': 'the accessibility statement and the full keyboard map',
  '/press': 'the press kit — name, mark, palette and type in one page',
  '/pricing': 'the whole price list — everything on the site is free',
  '/status': 'a live relay check run from your own browser',
  '/search-visibility': 'what AEO, GEO, AIO and SXO mean on this site, with the artifacts',
  '/sitemap': 'the human-readable directory of every page',
  '/privacy': 'the privacy policy — temporary by construction, nothing stored',
  '/terms': 'the terms of use, in plain language',
  '/links': 'the builder’s story and every project made public',
  '/help': 'the help center — sessions, codes, devices, troubleshooting',
}

const CONTENT_PAGE_PATHS = [
  '/themes',
  '/about',
  '/how-to-use',
  '/blog',
  '/changelog',
  '/roadmap',
  '/rate',
  '/feature-request',
  '/contact',
  '/security',
  '/accessibility',
  '/press',
  '/pricing',
  '/status',
  '/search-visibility',
  '/sitemap',
  '/privacy',
  '/terms',
  '/links',
] as const

export function GET() {
  const lines: string[] = []

  lines.push(`# ${SITE_NAME} — every slug on this site, one line each`)
  lines.push(`# Base: ${SITE_URL}`)
  lines.push('# Format: <path> — <one-line description>')
  lines.push('# Generated from the live tool registry, so it is current the moment a tool or theme ships.')
  lines.push('')

  // ---- tools (top-level slugs) ------------------------------------
  lines.push('# TOOLS — one slug per tool, the tool page everything links to')
  for (const app of APPS) {
    // The bracket tag names the data flow, not just the kind: an instant
    // tool that makes one stated gateway stop says so here, the same honesty
    // the tool's own page leads with.
    const kind =
      app.kind === 'instant'
        ? app.serverAssisted
          ? 'gateway-assisted'
          : 'on-device'
        : 'live session'
    const state = app.status === 'live' ? '' : ' (on the way)'
    lines.push(`/${app.id} — ${app.name}: ${app.tagline} [${kind}${state}]`)
  }
  lines.push('')

  // ---- tool sub-slugs (variant ids) --------------------------------
  const variantRows: string[] = []
  for (const app of APPS) {
    for (const v of app.variants ?? []) {
      variantRows.push(
        `/${v.id} — ${v.name} (the ${app.name} tool, ${v.name} mode): ${v.tagline}`,
      )
    }
  }
  lines.push('# TOOL SUB-SLUGS — variant modes that open the merged tool page')
  for (const row of variantRows) lines.push(row)
  lines.push('')

  // ---- themes -------------------------------------------------------
  lines.push('# THEMES — one page per working theme, plus the shelf')
  lines.push(`/themes — all ${CATEGORIES.length} working themes on one page`)
  for (const c of CATEGORIES) {
    const n = APPS.filter((a) => a.category === c.id && a.status === 'live').length
    lines.push(`/themes/${c.id} — ${c.label}: ${c.purpose} (${n} live tools)`)
  }
  lines.push('')

  // ---- sessions -----------------------------------------------------
  lines.push('# SESSIONS — codes are 6 characters and always START WITH A NUMBER')
  lines.push('/<code> — a live session room; codes look like 7K2-T29 and expire after 24 hours')
  lines.push('/sessions — my sessions on this device: recent rooms, one-click rejoin')
  lines.push('/?s=<code> — join a session when the value starts with a number')
  lines.push('')

  // ---- search -------------------------------------------------------
  lines.push('# SEARCH')
  lines.push('/?s=<query> — the search results page: matching tools, themes and reads; nothing found becomes a tool request')
  lines.push('')

  // ---- pages --------------------------------------------------------
  lines.push('# PAGES — the flat content and trust pages')
  for (const path of CONTENT_PAGE_PATHS) {
    const note = PAGE_NOTES[path] ?? 'a ShareOnWeb page'
    lines.push(`${path} — ${note}`)
  }
  const listed = new Set<string>(CONTENT_PAGE_PATHS)
  for (const p of ['/help'] as const) {
    if (!listed.has(p)) lines.push(`${p} — ${PAGE_NOTES[p] ?? 'a ShareOnWeb page'}`)
  }
  lines.push('')

  // ---- blog ---------------------------------------------------------
  lines.push('# READS — the blog, one slug per post')
  lines.push('/blog — every post, newest first')
  for (const p of POSTS) {
    lines.push(`/blog/${p.slug} — ${p.title} (${p.readingMinutes} min): ${p.description}`)
  }
  lines.push('')

  // ---- feeds, indexes, system ---------------------------------------
  lines.push('# FEEDS, INDEXES AND SYSTEM ROUTES')
  lines.push('/robots.txt — crawler policy and the sitemap index pointer')
  lines.push('/sitemap.xml — sitemap index over the pages, posts and images')
  lines.push('/sitemap-pages.xml — every static page and theme page')
  lines.push('/sitemap-posts.xml — every blog post')
  lines.push('/sitemap-images.xml — the OG images')
  lines.push('/llms.txt — the site summary for answer engines: what this is, what is here, who built it')
  lines.push('/llms-full.txt — the same, expanded with the full catalog and posts')
  lines.push('/feed.xml and /atom.xml — the RSS/Atom feeds of the blog')
  lines.push('/slugs.txt — this file: every slug and sub-slug with one line each')
  lines.push('/manifest.webmanifest — the PWA install manifest')
  lines.push('/api/sessions (POST) — create a session; /api/sessions/<code> (GET/PATCH) — read or end one')
  lines.push('/api/relay-config — the live-relay endpoint the client dials')
  lines.push('/api/translate — the on-device translation endpoint used by the caption tool')
  lines.push('')

  lines.push(
    `Totals: ${APPS.length} tools (${LIVE_TOOL_COUNT} live), ${variantRows.length} sub-slugs, ${CATEGORIES.length} themes, ${POSTS.length} posts.`,
  )

  return new Response(lines.join('\n') + '\n', {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  })
}
