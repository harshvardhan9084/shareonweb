import type { Metadata } from 'next'
import { AppShell } from '@/components/platform/app-shell'
import { SITE_NAME } from '@/lib/site'
import { pageMeta, webPageJsonLd } from '@/lib/seo-pages'

// Terms at their own real path.

export const metadata: Metadata = pageMeta({
  path: '/terms',
  title: `Terms of use · ${SITE_NAME}`,
  description:
    'Plain-language terms for a free, account-free utility site: the service is as-is, your content stays yours, acceptable use is common sense, and the source is public to audit.',
  keywords: ['shareonweb terms', 'terms of use', 'acceptable use'],
})

export default function TermsPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: webPageJsonLd(
            '/terms',
            `Terms of use · ${SITE_NAME}`,
            'Plain-language terms of use: as-is service, your content stays yours, honest acceptable-use rules.',
          ),
        }}
      />
      <AppShell initialView={{ name: 'terms' }} />
    </>
  )
}
