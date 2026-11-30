// /sitemap.xml — a sitemap INDEX over the three real sitemaps: pages, posts
// and images. (The old app/sitemap.ts single-file sitemap was removed in
// favor of this split; robots.ts already points here.) lastmod is the build
// date — the whole site ships as one build, so the index is honest about it.

import { SITE_URL } from '@/lib/site'

export const dynamic = 'force-static'

const SUB_SITEMAPS = ['/sitemap-pages.xml', '/sitemap-posts.xml', '/sitemap-images.xml']

export function GET() {
  const lastmod = new Date().toISOString().slice(0, 10)
  const entries = SUB_SITEMAPS.map(
    (path) => `  <sitemap>
    <loc>${SITE_URL}${path}</loc>
    <lastmod>${lastmod}</lastmod>
  </sitemap>`,
  ).join('\n')

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries}
</sitemapindex>
`

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
    },
  })
}
