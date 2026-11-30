import type { Metadata } from 'next'
import { AppShell } from '@/components/platform/app-shell'
import { SITE_NAME } from '@/lib/site'
import { pageMeta, webPageJsonLd } from '@/lib/seo-pages'

// Accessibility at its own real path.

export const metadata: Metadata = pageMeta({
  path: '/accessibility',
  title: `Accessibility · ${SITE_NAME}`,
  description:
    'The ShareOnWeb accessibility statement: the site aims for WCAG 2.2 AA, navigation is keyboard-first (skip link, visible focus, command palette), known limitations are listed, and barriers can be reported in one click.',
  keywords: ['shareonweb accessibility', 'keyboard navigation', 'wcag 2.2 aa', 'accessibility statement'],
})

export default function AccessibilityPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: webPageJsonLd(
            '/accessibility',
            `Accessibility · ${SITE_NAME}`,
            'A dated accessibility statement: what works from the keyboard today, the honest known limitations, and how to report a barrier.',
          ),
        }}
      />
      <AppShell initialView={{ name: 'accessibility' }} />
    </>
  )
}
