import type { Metadata } from 'next'
import { AppShell } from '@/components/platform/app-shell'
import { SITE_NAME } from '@/lib/site'
import { pageMeta, webPageJsonLd } from '@/lib/seo-pages'

// Roadmap at its own real path.

export const metadata: Metadata = pageMeta({
  path: '/roadmap',
  title: `Roadmap · ${SITE_NAME}`,
  description:
    'What is planned and what just shipped on ShareOnWeb, read straight from the registry and the changelog: planned is not a promise, sequencing follows the intention-first rule, and nothing here is invented.',
  keywords: ['shareonweb roadmap', 'upcoming tools', 'changelog', 'feature plans'],
})

export default function RoadmapPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: webPageJsonLd(
            '/roadmap',
            `Roadmap · ${SITE_NAME}`,
            'Planned tools from the registry and the three newest changelog entries — real data only, with an honesty note about how sequencing works.',
          ),
        }}
      />
      <AppShell initialView={{ name: 'roadmap' }} />
    </>
  )
}
