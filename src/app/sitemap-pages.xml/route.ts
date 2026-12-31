// /sitemap-pages.xml — the urlset for every real page: home, every live tool,
// the two app surfaces, and each flat content page with its agreed cadence.
// The content-page list mirrors CONTENT_PATHS in src/lib/store.ts; priorities
// are hand-assigned (real pages, real weights — nothing auto-generated).

import { SITE_URL } from '@/lib/site'
import { getLiveApps, CATEGORIES } from '@/lib/registry'
import { matchTools, searchSeeds, unslugifyQuery } from '@/lib/search-seeds'

export const dynamic = 'force-static'

interface Entry {
  path: string
  priority: string
  freq: 'daily' | 'weekly' | 'monthly' | 'yearly'
}

const CONTENT_PAGES: Entry[] = [
  { path: '/tools', priority: '0.9', freq: 'daily' },
  { path: '/search', priority: '0.6', freq: 'weekly' },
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
  // The whole site ships as one build, so every page entry carries the build
  // date as lastmod — the same constant pattern the sitemap index uses for
  // the sub-sitemap entries.
  const lastmod = new Date().toISOString().slice(0, 10)
  const url = (path: string, priority: string, freq: Entry['freq']) =>
    `  <url>
    <loc>${SITE_URL}${path}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>${freq}</changefreq>
    <priority>${priority}</priority>
  </url>`

  const rows = [
    url('/', '1.0', 'daily'),
    ...getLiveApps().map((a) => url(`/${a.id}`, '0.8', 'weekly')),
    // /sessions is deliberately absent: the page itself is noindex,follow
    // (private tool list), so sitemapping it would contradict the page.
    url('/help', '0.7', 'weekly'),
    ...CONTENT_PAGES.map((e) => url(e.path, e.priority, e.freq)),
    // R13: the dedicated shelf above the 17 theme pages (count: CATEGORIES.length).
    url('/themes', '0.8', 'weekly'),
    // R12: one real page per working theme — the mesh hubs.
    ...CATEGORIES.map((c) => url(`/themes/${c.id}`, '0.8', 'weekly')),
    // R17: the crawlable query pages — a seed only ships here if its page
    // will actually index. search/[q] noindexes zero-match queries, so the
    // sitemap runs the exact same unslugify + matchTools pair the page's
    // generateMetadata runs; zero-match seeds (currency, xml, yaml, ...) are
    // real pages but stay out of the sitemap.
    ...searchSeeds()
      .filter((s) => matchTools(unslugifyQuery(s)).length > 0)
      .map((s) => url(`/search/${s}`, '0.5', 'weekly')),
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
