// /sitemap-pages.xml — the urlset for every real page: home, every live tool,
// the two app surfaces, and each flat content page with its agreed cadence.
// The content-page list mirrors CONTENT_PATHS in src/lib/store.ts; priorities
// are hand-assigned (real pages, real weights — nothing auto-generated).

import { SITE_URL } from '@/lib/site'
import { getLiveApps, CATEGORIES } from '@/lib/registry'
import { searchSeeds } from '@/lib/search-seeds'

export const dynamic = 'force-static'

interface Entry {
  path: string
  priority: string
  freq: 'daily' | 'weekly' | 'monthly' | 'yearly'
}

const CONTENT_PAGES: Entry[] = [
  { path: '/about', priority: '0.7', freq: 'monthly' },
  { path: '/how-to-use', priority: '0.7', freq: 'monthly' },
  { path: '/blog', priority: '0.6', freq: 'weekly' },
  { path: '/changelog', priority: '0.5', freq: 'weekly' },
  { path: '/roadmap', priority: '0.5', freq: 'weekly' },
  { path: '/rate', priority: '0.3', freq: 'monthly' },
  { path: '/feature-request', priority: '0.7', freq: 'weekly' },
  { path: '/contact', priority: '0.4', freq: 'monthly' },
  { path: '/security', priority: '0.3', freq: 'monthly' },
  { path: '/accessibility', priority: '0.3', freq: 'monthly' },
  { path: '/press', priority: '0.3', freq: 'monthly' },
  { path: '/pricing', priority: '0.4', freq: 'monthly' },
  { path: '/status', priority: '0.3', freq: 'daily' },
  { path: '/sitemap', priority: '0.2', freq: 'monthly' },
  { path: '/privacy', priority: '0.3', freq: 'yearly' },
  { path: '/terms', priority: '0.3', freq: 'yearly' },
  { path: '/links', priority: '0.4', freq: 'monthly' },
  { path: '/search-visibility', priority: '0.4', freq: 'monthly' },
]

export function GET() {
  const url = (path: string, priority: string, freq: Entry['freq']) =>
    `  <url>
    <loc>${SITE_URL}${path}</loc>
    <changefreq>${freq}</changefreq>
    <priority>${priority}</priority>
  </url>`

  const rows = [
    url('/', '1.0', 'daily'),
    ...getLiveApps().map((a) => url(`/${a.id}`, '0.8', 'weekly')),
    url('/sessions', '0.6', 'weekly'),
    url('/help', '0.7', 'weekly'),
    ...CONTENT_PAGES.map((e) => url(e.path, e.priority, e.freq)),
    // R13: the dedicated shelf above the sixteen theme pages.
    url('/themes', '0.8', 'weekly'),
    // R12: one real page per working theme — the mesh hubs.
    ...CATEGORIES.map((c) => url(`/themes/${c.id}`, '0.8', 'weekly')),
    // R17: the crawlable query pages — every seed is a real server-rendered
    // page with genuine matching tools (the search-keyword long tail).
    ...searchSeeds().map((s) => url(`/search/${s}`, '0.5', 'weekly')),
  ].join('\n')

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${rows}
</urlset>
`

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
    },
  })
}
