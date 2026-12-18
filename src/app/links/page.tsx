import type { Metadata } from 'next'
import { AppShell } from '@/components/platform/app-shell'
import { SITE_NAME, SITE_URL } from '@/lib/site'
import { pageMeta, webPageJsonLd } from '@/lib/seo-pages'
import { OWNER_LINKS } from '@/lib/links'

// Links at their own real path — the crawlable page about the person behind
// the project. The JSON-LD ItemList mirrors OWNER_LINKS (which also feeds
// the schema.org sameAs list in the root layout), while the page copy is
// written in the owner's first-person voice for human readers.

export const metadata: Metadata = pageMeta({
  path: '/links',
  title: `Links · ${SITE_NAME}`,
  description:
    `Hi, I'm Harsh Vardhan, and I build ShareOnWeb. Here is my story and every project I have made public: my GitHub and its repositories (Strip, AKTU Syllabus API, Mausam, LLM API Playground), my live web apps (AKTU PYQ, Your Life Stats), my homepage, and the social pages where I actually reply.`,
  keywords: ['harshvardhan projects', 'shareonweb links', 'open source projects', 'who built shareonweb'],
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
                  'The builder of ShareOnWeb introduces himself: his story, his source code, his other projects and every place readers can reach him.',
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
