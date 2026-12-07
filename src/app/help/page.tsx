import type { Metadata } from 'next'
import { AppShell } from '@/components/platform/app-shell'
import { SITE_NAME } from '@/lib/site'
import { pageMeta } from '@/lib/seo-pages'

// Help Center at its own real path.

export const metadata: Metadata = pageMeta({
  path: '/help',
  title: `Help Center · ${SITE_NAME}`,
  description:
    'How joining works, how sessions expire, and answers to common questions about every ShareOnWeb tool.',
})

export default function HelpPage() {
  return <AppShell initialView={{ name: 'help' }} />
}
