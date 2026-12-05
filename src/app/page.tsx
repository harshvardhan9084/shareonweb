import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { AppShell } from '@/components/platform/app-shell'
import { HOME_FAQS } from '@/lib/seo'
import { looksLikeSessionCode } from '@/lib/code'
import { slugifyQuery } from '@/lib/search-seeds'
import { SITE_URL, SITE_NAME, SITE_TITLE, SITE_DESCRIPTION } from '@/lib/site'

// Home: the hub. Every tool lives at its own real path (/share, /zip); every
// session at its own path (/7K2T29). This page carries the site-level FAQ and
// the narrative a new visitor reads first.

export const metadata: Metadata = {
  title: SITE_TITLE,
  description: SITE_DESCRIPTION,
  alternates: { canonical: '/' },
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

function homeJsonLd(): string {
  return JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        '@id': `${SITE_URL}/#website`,
        url: SITE_URL,
        name: SITE_NAME,
        description: SITE_DESCRIPTION,
        publisher: { '@id': `${SITE_URL}/#website` },
      },
      {
        '@type': 'FAQPage',
        '@id': `${SITE_URL}/#faq`,
        mainEntity: HOME_FAQS.map((f) => ({
          '@type': 'Question',
          name: f.q,
          acceptedAnswer: { '@type': 'Answer', text: f.a },
        })),
      },
    ],
  })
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
        dangerouslySetInnerHTML={{ __html: homeJsonLd() }}
      />
      <AppShell initialView={{ name: 'home' }} />
    </>
  )
}
