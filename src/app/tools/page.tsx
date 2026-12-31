import type { Metadata } from 'next'
import { AppShell } from '@/components/platform/app-shell'
import { SITE_NAME, LIVE_TOOL_COUNT } from '@/lib/site'
import { pageMeta, webPageJsonLd } from '@/lib/seo-pages'

// /tools — the full directory. The hub curates (search, shelves capped at
// eight cards); this page lists every tool the catalog has, grouped by
// shelf, each at its own real URL. The honest "see all" target for every
// shelf the hub trims, and the crawlable A-to-Z a search engine can walk
// without any client state.

export const metadata: Metadata = pageMeta({
  path: '/tools',
  title: `The tool directory · ${SITE_NAME}`,
  description: `All ${LIVE_TOOL_COUNT} free tools on one page, grouped by shelf: PDF, images, video, audio, money and tax, health, study, build and fix, games and more. Each at its own real URL, no account, most running entirely on your device.`,
  keywords: ['free tools directory', 'all browser tools', 'tool index', 'no signup tools'],
})

export default function ToolsPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: webPageJsonLd(
            '/tools',
            `The tool directory · ${SITE_NAME}`,
            `All ${LIVE_TOOL_COUNT} free tools on one page, grouped by shelf, each at its own real URL.`,
          ),
        }}
      />
      <AppShell initialView={{ name: 'tools' }} />
    </>
  )
}
