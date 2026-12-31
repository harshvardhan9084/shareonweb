import type { Metadata } from 'next'
import { AppShell } from '@/components/platform/app-shell'
import { SITE_NAME } from '@/lib/site'
import { pageMeta, webPageJsonLd } from '@/lib/seo-pages'

// /search — the bare search page (the search-availability fix). The
// /search/<q> pages have been crawlable for a while; this is the page a
// "Search" link lands on: the same SearchView the query pages use, in its
// empty-query landing state, with the refine form, popular searches and the
// theme shortcuts. One more real, crawlable door into the catalog, and the
// keyboard palette (Cmd+K) stays the power user's shortcut.

export const metadata: Metadata = pageMeta({
  path: '/search',
  title: `Search the tools · ${SITE_NAME}`,
  description: 'Search every tool by what you want to do: compress a PDF, split a bill, fix a bike, plan a garden. Describe the job and the matching tools come back, ranked.',
  keywords: ['search tools', 'find a tool', 'free tool finder'],
})

export default function SearchLandingPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: webPageJsonLd(
            '/search',
            `Search the tools · ${SITE_NAME}`,
            'Search every ShareOnWeb tool by describing what you want to do.',
          ),
        }}
      />
      <AppShell initialView={{ name: 'search', query: '' }} />
    </>
  )
}
