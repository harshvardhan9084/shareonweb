import type { Metadata } from 'next'
import { AppShell } from '@/components/platform/app-shell'
import { SITE_NAME } from '@/lib/site'
import { pageMeta, webPageJsonLd } from '@/lib/seo-pages'

// Press kit at its own real path.

export const metadata: Metadata = pageMeta({
  path: '/press',
  title: `Press kit · ${SITE_NAME}`,
  description:
    'The ShareOnWeb brand kit for writers and publishers: the permanent palette with exact values, the mark at working sizes with SVG downloads, the name rules, and the three typefaces under the SIL Open Font License.',
  keywords: ['shareonweb press kit', 'brand assets', 'logo download', 'brand colors'],
})

export default function PressPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: webPageJsonLd(
            '/press',
            `Press kit · ${SITE_NAME}`,
            'Palette, mark, name and type — the assets needed to write about ShareOnWeb, matching exactly what the product renders.',
          ),
        }}
      />
      <AppShell initialView={{ name: 'press' }} />
    </>
  )
}
