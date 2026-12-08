// Shared metadata + JSON-LD for the flat content pages (about, blog, legal,
// …). The tool pages keep their own richer pipeline in seo.ts; these pages
// are static prose with one canonical URL each. Every claim mirrors the
// actual page content — nothing here is written for crawlers only.

import type { Metadata } from 'next'
import { SITE_URL, SITE_NAME, GITHUB_PROFILE_URL } from '@/lib/site'
import type { BlogPost } from '@/lib/blog'

// Feed autodiscovery, advertised exactly once per page. NOTE: Next merges
// segment metadata by REPLACING the whole alternates object whenever a page
// defines its own, so every alternates-setting surface (pageMeta, the root
// layout, the home/blog/search/tool pages) must carry this same block — one
// shared constant keeps the type+title strings identical everywhere.
export const SITE_FEED_ALTERNATE_TYPES = {
  'application/rss+xml': '/feed.xml',
  'application/atom+xml': '/atom.xml',
} as const

export function pageMeta(opts: {
  path: string
  title: string
  description: string
  keywords?: string[]
}): Metadata {
  const url = `${SITE_URL}${opts.path}`
  return {
    title: opts.title,
    description: opts.description,
    ...(opts.keywords ? { keywords: opts.keywords } : {}),
    alternates: {
      canonical: url,
      // Feed autodiscovery: the flat pages (incl. the blog index) advertise
      // the two real feeds so readers and engines can subscribe unaided.
      types: SITE_FEED_ALTERNATE_TYPES,
    },
    openGraph: {
      title: opts.title,
      description: opts.description,
      siteName: SITE_NAME,
      type: 'website',
      url,
      locale: 'en_US',
      images: [{ url: '/og.png', width: 1200, height: 630, alt: opts.title }],
    },
    twitter: {
      card: 'summary_large_image',
      title: opts.title,
      description: opts.description,
      images: ['/og.png'],
    },
  }
}

/** WebPage node for a flat content page. */
export function webPageJsonLd(path: string, name: string, description: string): string {
  return JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebPage',
        '@id': `${SITE_URL}${path}#page`,
        url: `${SITE_URL}${path}`,
        name,
        description,
        isPartOf: { '@id': `${SITE_URL}/#website` },
        inLanguage: 'en',
        // AEO speakable: the flat pages' headings and prose are written to
        // stand alone, so a voice assistant can quote them with context.
        speakable: {
          '@type': 'SpeakableSpecification',
          cssSelector: ['h1', 'article'],
        },
      },
    ],
  })
}

/** Article node for a blog post — author is the builder (Person, in layout). */
export function articleJsonLd(post: BlogPost): string {
  const url = `${SITE_URL}/blog/${post.slug}`
  return JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Article',
        '@id': `${url}#article`,
        headline: post.title,
        description: post.description,
        image: [`${SITE_URL}/og.png`],
        datePublished: post.date,
        // Posts are single-commit essays: the publish date is the last
        // meaningful modification (BlogPost carries one date by design).
        dateModified: post.date,
        author: {
          '@type': 'Person',
          name: 'Harsh Vardhan',
          url: GITHUB_PROFILE_URL,
        },
        // Same publisher node the layout graph declares (Person @builder).
        publisher: { '@id': `${SITE_URL}/#builder` },
        mainEntityOfPage: url,
        isPartOf: { '@id': `${SITE_URL}/#website` },
        inLanguage: 'en',
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: SITE_NAME, item: `${SITE_URL}/` },
          { '@type': 'ListItem', position: 2, name: 'Blog', item: `${SITE_URL}/blog` },
          { '@type': 'ListItem', position: 3, name: post.title, item: url },
        ],
      },
    ],
  })
}
