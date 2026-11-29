import type { Metadata } from 'next'
import { AppShell } from '@/components/platform/app-shell'
import { SITE_NAME } from '@/lib/site'
import { pageMeta, webPageJsonLd } from '@/lib/seo-pages'

// Rate at its own real path.

export const metadata: Metadata = pageMeta({
  path: '/rate',
  title: `Rate ShareOnWeb · ${SITE_NAME}`,
  description:
    'Rate ShareOnWeb with stars and an optional note — stored only in your browser, since there is no account and no server to send it to. The public feedback paths are the GitHub star and a shared link.',
  keywords: ['rate shareonweb', 'feedback', 'star on github'],
})

export default function RatePage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: webPageJsonLd(
            '/rate',
            `Rate ShareOnWeb · ${SITE_NAME}`,
            'Give an honest rating — kept on your device only — and the public ways to support the project.',
          ),
        }}
      />
      <AppShell initialView={{ name: 'rate' }} />
    </>
  )
}
