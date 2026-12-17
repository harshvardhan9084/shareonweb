import type { Metadata } from 'next'
import { AppShell } from '@/components/platform/app-shell'
import { SITE_NAME, SITE_URL } from '@/lib/site'
import { pageMeta } from '@/lib/seo-pages'
import { POSTS } from '@/lib/blog'

// The blog index at its own real path, with an ItemList of the posts.

export const metadata: Metadata = pageMeta({
  path: '/blog',
  title: `Blog · ${SITE_NAME}`,
  description:
    'Essays by Harsh Vardhan on privacy, the browser, and small software: how the tools on ShareOnWeb work, why they run on your device, what they refuse to do, and the sibling projects around them.',
  keywords: ['shareonweb blog', 'local first web tools', 'keyboard navigation', 'web tools engineering'],
})

export default function BlogPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@graph': [
              {
                '@type': 'WebPage',
                '@id': `${SITE_URL}/blog#page`,
                url: `${SITE_URL}/blog`,
                name: `Blog · ${SITE_NAME}`,
                isPartOf: { '@id': `${SITE_URL}/#website` },
                inLanguage: 'en',
              },
              {
                '@type': 'ItemList',
                name: `${SITE_NAME} blog posts`,
                itemListElement: POSTS.map((p, i) => ({
                  '@type': 'ListItem',
                  position: i + 1,
                  url: `${SITE_URL}/blog/${p.slug}`,
                  name: p.title,
                })),
              },
            ],
          }),
        }}
      />
      <AppShell initialView={{ name: 'blog' }} />
    </>
  )
}
