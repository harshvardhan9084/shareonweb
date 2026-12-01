import type { Metadata } from 'next'
import { AppShell } from '@/components/platform/app-shell'
import { SITE_NAME } from '@/lib/site'
import { pageMeta, webPageJsonLd } from '@/lib/seo-pages'

// Feature requests at their own real path.

export const metadata: Metadata = pageMeta({
  path: '/feature-request',
  title: `Request a tool or feature — built for you · ${SITE_NAME}`,
  description:
    'Ask ShareOnWeb for any tool or feature — describe the job in 30 seconds and Harsh Vardhan builds it, free, in the open. The catalog is not limited to what exists today: tell me what should exist and it becomes the next tool.',
  keywords: ['request a tool', 'feature request', 'suggest a tool', 'shareonweb requests'],
})

export default function FeatureRequestPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: webPageJsonLd(
            '/feature-request',
            `Request a tool or feature — built for you · ${SITE_NAME}`,
            'Describe the tool you need in 30 seconds; the developer builds it free and open-source, with you credited in the changelog.',
          ),
        }}
      />
      <AppShell initialView={{ name: 'feature-request' }} />
    </>
  )
}
