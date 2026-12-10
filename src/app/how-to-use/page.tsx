import type { Metadata } from 'next'
import { AppShell } from '@/components/platform/app-shell'
import { SITE_NAME, SITE_URL } from '@/lib/site'
import { pageMeta } from '@/lib/seo-pages'

// The manual at its own real path — HowTo structured data mirrors the page's
// actual steps (instant tools → sessions → keyboard → install).

export const metadata: Metadata = pageMeta({
  path: '/how-to-use',
  title: `How to use · ${SITE_NAME}`,
  description:
    'The short manual: instant tools that run in your browser, live sessions joined by a six-character code or QR, keyboard-first navigation, and installing ShareOnWeb as an app.',
  keywords: ['how to share files between devices', 'join session code', 'keyboard shortcuts web tools', 'how to use shareonweb'],
})

export default function HowToUsePage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@graph': [
              {
                '@type': 'HowTo',
                name: 'How to use ShareOnWeb',
                step: [
                  { '@type': 'HowToStep', position: 1, name: 'Open an instant tool', text: 'Open any tool at its own address — /zip, /image, /qr, /json — or type what you want into the home-page search and press Enter. Tools run in your browser; the few that touch the network say so on their own pages.' },
                  { '@type': 'HowToStep', position: 2, name: 'Start or join a live session', text: 'For two devices, start a session and share the six-character code, its link, or its QR. The other browser joins and you are connected peer-to-peer.' },
                  { '@type': 'HowToStep', position: 3, name: 'Navigate by keyboard', text: 'Press / to search, t to jump to the catalog, m for the menu, ⌘K for the command palette, and ? for the full shortcuts sheet.' },
                  { '@type': 'HowToStep', position: 4, name: 'Install it like an app', text: 'In Chrome or Edge use the Install button; on iPhone or iPad add it to the Home Screen from Safari. Visited tools open offline.' },
                ],
              },
              {
                '@type': 'WebPage',
                '@id': `${SITE_URL}/how-to-use#page`,
                url: `${SITE_URL}/how-to-use`,
                name: `How to use · ${SITE_NAME}`,
                isPartOf: { '@id': `${SITE_URL}/#website` },
                inLanguage: 'en',
              },
            ],
          }),
        }}
      />
      <AppShell initialView={{ name: 'how-to-use' }} />
    </>
  )
}
