import type { Metadata } from 'next'
import { AppShell } from '@/components/platform/app-shell'

// My Sessions at its own real path. The list lives on this device only, so
// the page is never indexed.

export const metadata: Metadata = {
  title: 'My Sessions · ShareOnWeb',
  robots: { index: false, follow: false },
  // Noindex page: canonical:null so the layout's "/" canonical never leaks
  // onto a page that asserts it is not the homepage (R33 pattern).
  alternates: { canonical: null },
}

export default function SessionsPage() {
  return <AppShell initialView={{ name: 'sessions' }} />
}
