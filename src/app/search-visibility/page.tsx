import type { Metadata } from 'next'
import { AppShell } from '@/components/platform/app-shell'
import { SITE_NAME } from '@/lib/site'
import { pageMeta, webPageJsonLd } from '@/lib/seo-pages'

// /search-visibility — the AEO/GEO/AIO/SXO explainer (owner directive R12):
// what each term means and exactly what this site ships for it, with the
// real artifacts linked. The page is part of the layer it describes.

export const metadata: Metadata = pageMeta({
  path: '/search-visibility',
  title: `Search visibility: AEO, GEO, AIO, SXO · ${SITE_NAME}`,
  description:
    'What AEO, GEO, AIO and SXO mean on ShareOnWeb, in plain words: FAQ schema on every tool page, llms.txt for AI readers, semantic HTML, sitemaps and titles that never truncate — with each claim linked so you can verify it.',
  keywords: ['AEO', 'GEO', 'AIO', 'SXO', 'answer engine optimization', 'generative engine optimization', 'shareonweb seo'],
})

export default function SearchVisibilityPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: webPageJsonLd(
            '/search-visibility',
            `Search visibility: AEO, GEO, AIO, SXO · ${SITE_NAME}`,
            'What AEO, GEO, AIO and SXO mean on ShareOnWeb and what the site ships for each — FAQ schema, llms.txt, feeds, theme hubs, fast honest pages.',
          ),
        }}
      />
      <AppShell initialView={{ name: 'search-visibility' }} />
    </>
  )
}
