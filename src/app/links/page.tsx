import type { Metadata } from 'next'
import { AppShell } from '@/components/platform/app-shell'
import { SITE_NAME, SITE_URL } from '@/lib/site'
import { pageMeta, webPageJsonLd } from '@/lib/seo-pages'
import { OWNER_LINKS } from '@/lib/links'

// Links at their own real path — the crawlable backlink page: every public
// URL connected to the project and its builder, with honest descriptions.

export const metadata: Metadata = pageMeta({
  path: '/links',
  title: `Links · ${SITE_NAME}`,
  description:
    'Every public URL connected to ShareOnWeb and its builder: the GitHub profile and repository, the other open-source projects (Strip, AKTU Syllabus, Mausam, LLM API Playground), and the personal pages.',
  keywords: ['harshvardhan projects', 'shareonweb links', 'open source projects'],
})

export default function LinksPage() {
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
                '@id': `${SITE_URL}/links#page`,
                url: `${SITE_URL}/links`,
                name: `Links · ${SITE_NAME}`,
                description:
                  'The complete, crawlable list of public URLs connected to ShareOnWeb and its builder.',
                isPartOf: { '@id': `${SITE_URL}/#website` },
                inLanguage: 'en',
              },
              {
                '@type': 'ItemList',
                name: 'Public links',
                itemListElement: OWNER_LINKS.map((link, i) => ({
                  '@type': 'ListItem',
                  position: i + 1,
                  url: link.url,
                  name: link.label,
                  description: link.description,
                })),
              },
            ],
          }),
        }}
      />
      <AppShell initialView={{ name: 'links' }} />
    </>
  )
}
