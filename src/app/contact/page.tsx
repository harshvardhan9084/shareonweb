import type { Metadata } from 'next'
import { AppShell } from '@/components/platform/app-shell'
import { SITE_NAME } from '@/lib/site'
import { pageMeta, webPageJsonLd } from '@/lib/seo-pages'

// Contact at its own real path.

export const metadata: Metadata = pageMeta({
  path: '/contact',
  title: `Contact · ${SITE_NAME}`,
  description:
    'How to reach me, the person who builds ShareOnWeb: GitHub issues are the inbox, the feature-request page drafts an issue for you, and there is deliberately no form, email or ticket queue to lose a message.',
  keywords: ['contact shareonweb', 'support', 'report a bug', 'github issues'],
})

export default function ContactPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: webPageJsonLd(
            '/contact',
            `Contact · ${SITE_NAME}`,
            'The fastest paths to me: the public issue tracker and the in-app feedback pages, with honest expectations about replies.',
          ),
        }}
      />
      <AppShell initialView={{ name: 'contact' }} />
    </>
  )
}
