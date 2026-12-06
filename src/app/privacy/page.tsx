import type { Metadata } from 'next'
import { AppShell } from '@/components/platform/app-shell'
import { SITE_NAME } from '@/lib/site'
import { pageMeta, webPageJsonLd } from '@/lib/seo-pages'

// Privacy at its own real path.

export const metadata: Metadata = pageMeta({
  path: '/privacy',
  title: `Privacy · ${SITE_NAME}`,
  description:
    'What moves, what stays, what never exists: almost all instant tools keep your data on your device (the few server-assisted ones say so on their pages), live sessions keep only room state for 24 hours, no accounts, no analytics, no trackers.',
  keywords: ['shareonweb privacy', 'no uploads', 'local first privacy', 'no analytics'],
})

export default function PrivacyPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: webPageJsonLd(
            '/privacy',
            `Privacy · ${SITE_NAME}`,
            'The short, honest privacy policy: what the instant tools send (almost nothing, and the exceptions are named), what sessions keep (room state, 24 hours), and what stays in your browser.',
          ),
        }}
      />
      <AppShell initialView={{ name: 'privacy' }} />
    </>
  )
}
