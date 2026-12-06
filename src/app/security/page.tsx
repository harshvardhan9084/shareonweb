import type { Metadata } from 'next'
import { AppShell } from '@/components/platform/app-shell'
import { SITE_NAME } from '@/lib/site'
import { pageMeta, webPageJsonLd } from '@/lib/seo-pages'

// Security at its own real path.

export const metadata: Metadata = pageMeta({
  path: '/security',
  title: `Security · ${SITE_NAME}`,
  description:
    'What the ShareOnWeb architecture means for your data: almost all instant tools compute on-device and the exceptions name themselves, session media is browser-encrypted WebRTC, the relay keeps rooms at most 24 hours, and vulnerabilities can be disclosed via security.txt.',
  keywords: ['shareonweb security', 'data protection', 'webrtc encryption', 'security disclosure'],
})

export default function SecurityPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: webPageJsonLd(
            '/security',
            `Security · ${SITE_NAME}`,
            'The security model in plain language: what moves, where it lives, and how to report a vulnerability — with the honest limits stated.',
          ),
        }}
      />
      <AppShell initialView={{ name: 'security' }} />
    </>
  )
}
