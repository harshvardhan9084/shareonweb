import type { Metadata } from 'next'
import { AppShell } from '@/components/platform/app-shell'
import { SITE_NAME, SITE_URL } from '@/lib/site'
import { pageMeta } from '@/lib/seo-pages'
import { CHANGELOG } from '@/lib/changelog'

// The changelog at its own real path.

export const metadata: Metadata = pageMeta({
  path: '/changelog',
  title: `Changelog · ${SITE_NAME}`,
  description:
    'Everything that shipped on ShareOnWeb, in order, dated from the repository history — from the launch of peer-to-peer sessions to the 100-tool mark and beyond.',
  keywords: ['shareonweb changelog', 'new tools', 'release history'],
})

export default function ChangelogPage() {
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
                '@id': `${SITE_URL}/changelog#page`,
                url: `${SITE_URL}/changelog`,
                name: `Changelog · ${SITE_NAME}`,
                isPartOf: { '@id': `${SITE_URL}/#website` },
                inLanguage: 'en',
              },
              {
                '@type': 'ItemList',
                name: 'Changelog entries',
                itemListElement: CHANGELOG.map((entry, i) => ({
                  '@type': 'ListItem',
                  position: i + 1,
                  item: {
                    '@type': 'CreativeWork',
                    name: entry.title,
                    datePublished: entry.date,
                  },
                })),
              },
            ],
          }),
        }}
      />
      <AppShell initialView={{ name: 'changelog' }} />
    </>
  )
}
