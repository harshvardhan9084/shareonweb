import type { Metadata } from 'next'
import { AppShell } from '@/components/platform/app-shell'
import { LIVE_TOOL_COUNT, SITE_NAME } from '@/lib/site'
import { pageMeta, webPageJsonLd } from '@/lib/seo-pages'

// About at its own real path: server-rendered metadata + JSON-LD, then the
// app shell (which renders the client view inside the shared chrome).

export const metadata: Metadata = pageMeta({
  path: '/about',
  title: `About · ${SITE_NAME}`,
  description:
    `What ShareOnWeb is: ${LIVE_TOOL_COUNT} instant tools that run on your device, live peer-to-peer sessions between browsers, no accounts — built solo by Harsh Vardhan, source public on GitHub.`,
  keywords: ['about shareonweb', 'free browser tools', 'no signup tools', 'open source tools'],
})

export default function AboutPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: webPageJsonLd(
            '/about',
            `About · ${SITE_NAME}`,
            'What ShareOnWeb is, who builds it, and what it costs (nothing).',
          ),
        }}
      />
      <AppShell initialView={{ name: 'about' }} />
    </>
  )
}
