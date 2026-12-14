import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'
import { AppShell } from '@/components/platform/app-shell'
import { CATEGORIES, getCategory, appsByCategory, getLiveApps } from '@/lib/registry'
import { SITE_URL, SITE_NAME, SITE_TAGLINE } from '@/lib/site'
import { pageMeta } from '@/lib/seo-pages'

// One theme page per working theme, at its own real path (/themes/files).
// R12: the footer's Sections links open these pages; each page carries the
// theme's intro, its tool grid, similar themes and the request invitation —
// the sitemap mesh's spine, one hub per theme with real prose for engines.

type Params = Promise<{ id: string }>

// Known themes prerender statically via generateStaticParams. Unknown params
// render on demand and hit the no-dead-end redirect in the page (R29, the same
// law [slug] applies): an unrecognized theme path becomes an in-site search
// instead of a 404.
export const dynamicParams = true

export function generateStaticParams(): Array<{ id: string }> {
  return CATEGORIES.map((c) => ({ id: c.id }))
}

// ≤70 chars at any theme size (Bing rule): "<Label> tools · ShareOnWeb" —
// unless the label already ends in "tool(s)" (Developer Tools), which would
// read "Developer Tools tools": strip a trailing tools/tool from the label
// first (case-insensitive) before appending.
function themeTitle(label: string): string {
  const stem = label.replace(/\s+tools?\s*$/i, '').trim()
  return `${stem} tools · ${SITE_NAME}`
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { id } = await params
  if (!CATEGORIES.some((c) => c.id === id)) {
    // R33 6-d finding 1: unknown themes inherited the home title, a canonical
    // to "/" and the layout's indexable robots. Mirror the [slug] 404 branch:
    // noindex, nofollow — and canonical:null so the layout default canonical
    // does NOT leak onto the 404 either.
    return {
      title: 'Page not found · ShareOnWeb',
      robots: { index: false, follow: false },
      alternates: { canonical: null },
    }
  }
  const cat = getCategory(id as never)
  const count = getLiveApps().filter((a) => a.category === cat.id).length
  // ≤70 chars at any theme size (Bing rule): "<Label> tools · ShareOnWeb".
  const title = themeTitle(cat.label)
  // R23: the data-flow sentence is per-theme. The default is true of the
  // fifteen on-device/live themes; the AI theme overrides it with its honest
  // gateway sentence (CategoryDef.privacyLine) instead of claiming
  // "everything runs in your browser".
  const description = `${cat.label} on ShareOnWeb: ${count} free tools — ${cat.purpose}. ${
    cat.privacyLine ?? 'Everything runs in your browser or between devices live; nothing is stored.'
  }`
  return pageMeta({
    path: `/themes/${cat.id}`,
    title,
    description,
    keywords: [
      `${cat.label.toLowerCase()} tools`,
      'free browser tools',
      'no signup tools',
      'shareonweb',
    ],
  })
}

export default async function ThemePage({ params }: { params: Params }) {
  const { id } = await params
  // Canonicalize first (trim + lowercase), then the no-dead-end law: an id
  // that names no known theme becomes an in-site search, not a dead end —
  // /themes/developer-tools lands on the results for "developer-tools" — with
  // the same slug sanitization [slug] applies before it redirects to /search.
  const normalized = id.trim().toLowerCase()
  if (!CATEGORIES.some((c) => c.id === normalized)) {
    const searchId = normalized
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 60)
    if (/^[a-z0-9](-?[a-z0-9])*$/i.test(searchId)) redirect(`/search/${searchId}`)
    notFound()
  }
  const cat = getCategory(normalized as never)
  const apps = appsByCategory(cat.id).filter((a) => a.status === 'live')
  const url = `${SITE_URL}/themes/${cat.id}`
  const jsonLd = JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        '@id': `${url}#page`,
        url,
        name: themeTitle(cat.label),
        description: `${cat.label} on ${SITE_NAME} — ${apps.length} free tools. ${SITE_TAGLINE}`,
        isPartOf: { '@id': `${SITE_URL}/#website` },
        inLanguage: 'en',
        speakable: { '@type': 'SpeakableSpecification', cssSelector: ['h1', 'article p'] },
        mainEntity: {
          '@type': 'ItemList',
          itemListElement: apps.map((a, i) => ({
            '@type': 'ListItem',
            position: i + 1,
            url: `${SITE_URL}/${a.id}`,
            name: `${a.name} — ${a.tagline}`,
          })),
        },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: SITE_NAME, item: `${SITE_URL}/` },
          { '@type': 'ListItem', position: 2, name: cat.label, item: url },
        ],
      },
    ],
  })
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />
      <AppShell initialView={{ name: 'category', categoryId: cat.id }} />
    </>
  )
}
