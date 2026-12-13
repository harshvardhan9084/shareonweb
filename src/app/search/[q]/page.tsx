// /search/[q] — the crawlable search pages (R17). Server-rendered, static
// for every seed query, dynamic for anything else. Metadata still describes
// the page honestly: the matching tool names, the noindex on zero-match
// slugs, the OG card — all computed from the same TF-IDF matcher (matchTools)
// the in-app results use.
//
// R29 (owner directive): the bespoke chrome is GONE. These pages used to
// render their own bare header/footer strip — a cramped results list in a
// visual shell no other page shared — and the owner called it out: search
// results must feel native to the site and offer direct actions (refine the
// query, join a session code, open a category, request the tool), not sit on
// a separate landing page. So the page now boots the real application shell
// with the search view preloaded: same header, same footer, same cards, same
// behavior as /?s=<query>. generateStaticParams still prerenders every seed
// slug, and the shell server-renders the initial view, so crawlers still get
// real HTML with the results in it.

import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'
import { AppShell } from '@/components/platform/app-shell'
import { SITE_NAME, SITE_URL } from '@/lib/site'
import { matchTools, searchSeeds, unslugifyQuery } from '@/lib/search-seeds'
import { SITE_FEED_ALTERNATE_TYPES, clampDescription } from '@/lib/seo-pages'

export const dynamicParams = true

export function generateStaticParams(): Array<{ q: string }> {
  return searchSeeds().map((q) => ({ q }))
}

const TITLE_MAX = 70

function pageTitle(q: string): string {
  const base = `${q} — free tools · ${SITE_NAME}`
  if (base.length <= TITLE_MAX) return base
  const room = TITLE_MAX - ` — free tools · ${SITE_NAME}`.length
  return `${q.slice(0, Math.max(8, room))} — free tools · ${SITE_NAME}`
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ q: string }>
}): Promise<Metadata> {
  const { q: slug } = await params
  const query = unslugifyQuery(slug)
  const matches = matchTools(query)
  const base: Metadata = {
    title: pageTitle(query),
    alternates: { canonical: `/search/${slug}`, types: SITE_FEED_ALTERNATE_TYPES },
  }
  if (matches.length === 0) {
    // Zero-match pages are real noindex pages, not 404s: restore the same OG
    // card the matched branch uses, or they inherit the home og:title/og:url.
    return {
      ...base,
      robots: { index: false, follow: true },
      openGraph: searchOg(query, slug, 0),
    }
  }
  const names = matches.slice(0, 4).map((a) => a.name).join(', ')
  return {
    ...base,
    description: clampDescription(
      `${matches.length} free tool${matches.length === 1 ? '' : 's'} for “${query}” on ShareOnWeb: ${names}. No sign-up, no accounts.`,
    ),
    openGraph: searchOg(query, slug, matches.length),
  }
}

/** Shared OG card for /search/<q> — one object so both branches stay equal. */
function searchOg(query: string, slug: string, matchCount: number): Metadata['openGraph'] {
  return {
    title: pageTitle(query),
    // Same clamp as the meta description: unslugified queries are unbounded,
    // so the OG card gets the ≤158 budget too.
    description: clampDescription(
      `${matchCount} free tool${matchCount === 1 ? '' : 's'} for “${query}”.`,
    ),
    url: `${SITE_URL}/search/${slug}`,
    siteName: SITE_NAME,
    type: 'website',
    // Segment metadata merges shallowly — without this, the root /og.png
    // card is lost on every seeded /search/<q> page.
    images: [
      {
        url: '/og.png',
        width: 1200,
        height: 630,
        alt: pageTitle(query),
      },
    ],
  }
}

export default async function SearchPage({ params }: { params: Promise<{ q: string }> }) {
  const { q: rawSlug } = await params
  // Case-forgiving like /[slug] (FIX-2): /search/PDF redirects to /search/pdf
  // instead of 404ing. Trim, lowercase, and redirect only when the canonical
  // form actually differs and passes the same slug rule validated below —
  // genuinely invalid input (>60 chars, disallowed characters) still 404s.
  // Plain redirect(), the same helper /[slug]/page.tsx uses for its case
  // canonicalization, so both namespaces behave identically.
  const slug = rawSlug.trim().toLowerCase()
  if (slug !== rawSlug && /^[a-z0-9-]{1,60}$/.test(slug)) redirect(`/search/${slug}`)
  if (!/^[a-z0-9-]{1,60}$/.test(slug)) notFound()
  const query = unslugifyQuery(slug)
  if (!query) notFound()
  return <AppShell initialView={{ name: 'search', query }} />
}
