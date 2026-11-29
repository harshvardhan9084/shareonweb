import type { Metadata } from 'next'
import { AppShell } from '@/components/platform/app-shell'
import { SITE_NAME } from '@/lib/site'
import { pageMeta, webPageJsonLd } from '@/lib/seo-pages'

// Feature requests at their own real path.

export const metadata: Metadata = pageMeta({
  path: '/feature-request',
  title: `Suggest a feature · ${SITE_NAME}`,
  description:
    'Describe the job you are trying to get done — this page turns it into a ready-to-file GitHub issue on the ShareOnWeb repository. The catalog grows around real intentions.',
  keywords: ['feature request', 'suggest a tool', 'request a feature'],
})

export default function FeatureRequestPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: webPageJsonLd(
            '/feature-request',
            `Suggest a feature · ${SITE_NAME}`,
            'Turn a plain-language description into a ready-to-file GitHub issue.',
          ),
        }}
      />
      <AppShell initialView={{ name: 'feature-request' }} />
    </>
  )
}
