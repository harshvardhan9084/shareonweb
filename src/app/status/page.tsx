import type { Metadata } from 'next'
import { AppShell } from '@/components/platform/app-shell'
import { SITE_NAME } from '@/lib/site'
import { pageMeta, webPageJsonLd } from '@/lib/seo-pages'

// Status at its own real path.

export const metadata: Metadata = pageMeta({
  path: '/status',
  title: `Status · ${SITE_NAME}`,
  description:
    'A live status check that runs from your browser: instant tools compute on-device (the few with a network step are named on their own pages), and the page asks the config endpoint which relay this deployment uses, timing the round-trip — no invented uptime numbers.',
  keywords: ['shareonweb status', 'relay status', 'is it down', 'service status'],
})

export default function StatusPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: webPageJsonLd(
            '/status',
            `Status · ${SITE_NAME}`,
            'What your browser can verify right now: the relay configuration endpoint, timed from your own connection, reported honestly.',
          ),
        }}
      />
      <AppShell initialView={{ name: 'status' }} />
    </>
  )
}
