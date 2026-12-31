import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { AppShell } from '@/components/platform/app-shell'
import { looksLikeSessionCode } from '@/lib/code'
import { slugifyQuery } from '@/lib/search-seeds'
import { APPS } from '@/lib/registry'
import { HOME_FAQS } from '@/lib/seo'
import { SITE_FEED_ALTERNATE_TYPES } from '@/lib/seo-pages'
import { SITE_URL, SITE_NAME, SITE_TITLE, SITE_DESCRIPTION } from '@/lib/site'

// Home: the hub. Every tool lives at its own real path (/share, /zip); every
// session at its own path (/7K2T29). This page carries the site-level FAQ and
// the narrative a new visitor reads first.

export const metadata: Metadata = {
  title: SITE_TITLE,
  description: SITE_DESCRIPTION,
  alternates: { canonical: '/', types: SITE_FEED_ALTERNATE_TYPES },
  openGraph: {
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    siteName: SITE_NAME,
    type: 'website',
    url: SITE_URL,
    locale: 'en_US',
    images: [{ url: '/og.png', width: 1200, height: 630, alt: SITE_NAME }],
  },
  twitter: {
    card: 'summary_large_image',
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: ['/og.png'],
  },
}

// JSON-LD split (finding: the layout graph shipped on every route):
// - Root layout (layout.tsx) carries the two site-wide entities every route
//   may reference by @id — WebSite #website and the Person builder node.
// - This page carries the home-only entities — WebApplication #app, ItemList
//   #tools, FAQPage #faq (the HOME_FAQS actually rendered here) and the
//   speakable WebPage #webpage (url=/). The layout @ids are never
//   re-declared here — a page-level re-declaration with a circular publisher
//   used to duplicate them on every crawl.

const CATEGORY_SCHEMA: Record<string, string> = {
  live: 'CommunicationApplication',
  ai: 'UtilitiesApplication',
  pdf: 'UtilitiesApplication',
  images: 'MultimediaApplication',
  video: 'MultimediaApplication',
  audio: 'MultimediaApplication',
  documents: 'UtilitiesApplication',
  viewers: 'UtilitiesApplication',
  data: 'DeveloperApplication',
  developer: 'DeveloperApplication',
  design: 'DesignApplication',
  text: 'UtilitiesApplication',
  converters: 'UtilitiesApplication',
  calculators: 'UtilitiesApplication',
  finance: 'UtilitiesApplication',
  health: 'HealthAndBeautyApplication',
  learning: 'EducationalApplication',
  workshop: 'UtilitiesApplication',
  garden: 'UtilitiesApplication',
  games: 'GameApplication',
  security: 'SecurityApplication',
  codes: 'UtilitiesApplication',
  business: 'BusinessApplication',
  everyday: 'UtilitiesApplication',
}

function buildHomeJsonLd(): string {
  const liveApps = APPS.filter((a) => a.status === 'live')
  const graph = [
    {
      '@type': 'WebApplication',
      '@id': `${SITE_URL}/#app`,
      name: SITE_NAME,
      url: `${SITE_URL}/`,
      applicationCategory: 'UtilitiesApplication',
      operatingSystem: 'Any modern web browser',
      browserRequirements: 'Requires JavaScript',
      description: SITE_DESCRIPTION,
      featureList: liveApps.map((a) => a.name),
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
      author: { '@id': `${SITE_URL}/#builder` },
    },
    {
      '@type': 'ItemList',
      '@id': `${SITE_URL}/#tools`,
      name: 'ShareOnWeb tools',
      itemListElement: APPS.map((a, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        item: {
          '@type': 'WebApplication',
          name: a.name,
          description: a.tagline,
          applicationCategory: CATEGORY_SCHEMA[a.category] ?? 'UtilitiesApplication',
          ...(a.status === 'live'
            ? {
                url: `${SITE_URL}/${a.id}`,
                offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
              }
            : {}),
        },
      })),
    },
    {
      // Mirrors the FAQ section rendered on the home page (HOME_FAQS).
      '@type': 'FAQPage',
      '@id': `${SITE_URL}/#faq`,
      mainEntity: HOME_FAQS.map((f) => ({
        '@type': 'Question',
        name: f.q,
        acceptedAnswer: { '@type': 'Answer', text: f.a },
      })),
    },
    {
      // AEO speakable: names the elements voice assistants and answer
      // engines should read aloud — the headline and the self-contained
      // description. Both carry brand context on their own.
      '@type': 'WebPage',
      '@id': `${SITE_URL}/#webpage`,
      url: `${SITE_URL}/`,
      name: SITE_TITLE,
      description: SITE_DESCRIPTION,
      isPartOf: { '@id': `${SITE_URL}/#website` },
      inLanguage: 'en',
      speakable: {
        '@type': 'SpeakableSpecification',
        cssSelector: ['h1', 'main p'],
      },
    },
  ]
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': graph })
}

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  // R17 search-SEO: a non-code ?s= query redirects to its crawlable
  // /search/<q> page — the hub stays the hub, and Google gets real static
  // pages to rank (the owner's search-keyword pattern, done the honest way).
  // Digit-first code-shaped values pass through to the client join flow.
  const sp = await searchParams
  const s = typeof sp.s === 'string' ? sp.s.trim() : ''
  if (s && !looksLikeSessionCode(s)) {
    redirect(`/search/${slugifyQuery(s)}`)
  }
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: buildHomeJsonLd() }}
      />
      <AppShell initialView={{ name: 'home' }} />
    </>
  )
}
