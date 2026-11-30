import type { Metadata } from 'next'
import { AppShell } from '@/components/platform/app-shell'
import { SITE_NAME } from '@/lib/site'
import { pageMeta, webPageJsonLd } from '@/lib/seo-pages'

// The human-readable sitemap at its own real path. The view name is
// 'site-map' (the store maps /sitemap to it).

export const metadata: Metadata = pageMeta({
  path: '/sitemap',
  title: `Sitemap · ${SITE_NAME}`,
  description:
    'The human-readable directory of ShareOnWeb: every page with its purpose, the full tool catalog grouped by category, and every blog post — each entry a real link.',
  keywords: ['shareonweb sitemap', 'site directory', 'all tools', 'page index'],
})

export default function SiteMapPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: webPageJsonLd(
            '/sitemap',
            `Sitemap · ${SITE_NAME}`,
            'Every page, tool and post on ShareOnWeb as a real, purpose-labeled list.',
          ),
        }}
      />
      <AppShell initialView={{ name: 'site-map' }} />
    </>
  )
}
