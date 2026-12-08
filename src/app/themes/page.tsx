import type { Metadata } from 'next'
import { AppShell } from '@/components/platform/app-shell'
import { CATEGORIES, getLiveApps } from '@/lib/registry'
import { SITE_NAME, SITE_URL, SITE_TAGLINE, LIVE_TOOL_COUNT } from '@/lib/site'
import { pageMeta } from '@/lib/seo-pages'

// /themes — the dedicated shelf of every working theme (owner directive,
// R13). One page above the seventeen /themes/<id> pages: the mesh's roof, the
// breadcrumb home of every theme, and the single URL an engine can read to
// see the whole catalog's structure at once.

export const metadata: Metadata = pageMeta({
  path: '/themes',
  // ≤70 chars (Bing rule): "All 17 tool themes · ShareOnWeb".
  title: `All ${CATEGORIES.length} tool themes · ${SITE_NAME}`,
  description: `Every ShareOnWeb tool sorted into ${CATEGORIES.length} working themes — transfer, meet, create, files, images, audio, calculators, converters, security and more. ${LIVE_TOOL_COUNT} free tools, no accounts, nothing uploaded.`,
  keywords: [
    'tool categories',
    'browser tool themes',
    'free web tools list',
    'file transfer tools',
    'online calculators free',
    'shareonweb themes',
  ],
})

export default function ThemesIndexPage() {
  const live = getLiveApps()
  const jsonLd = JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        '@id': `${SITE_URL}/themes#page`,
        url: `${SITE_URL}/themes`,
        name: `All ${CATEGORIES.length} tool themes · ${SITE_NAME}`,
        description: `The ${CATEGORIES.length} working themes of ${SITE_NAME} — ${live.length} free tools sorted by the job they do. ${SITE_TAGLINE}`,
        isPartOf: { '@id': `${SITE_URL}/#website` },
        inLanguage: 'en',
        speakable: { '@type': 'SpeakableSpecification', cssSelector: ['h1', 'article p'] },
        mainEntity: {
          '@type': 'ItemList',
          name: `${SITE_NAME} working themes`,
          itemListElement: CATEGORIES.map((c, i) => ({
            '@type': 'ListItem',
            position: i + 1,
            name: `${c.label} — ${c.purpose}`,
            url: `${SITE_URL}/themes/${c.id}`,
          })),
        },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: SITE_NAME, item: `${SITE_URL}/` },
          { '@type': 'ListItem', position: 2, name: 'Themes', item: `${SITE_URL}/themes` },
        ],
      },
    ],
  })
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />
      <AppShell initialView={{ name: 'themes' }} />
    </>
  )
}
