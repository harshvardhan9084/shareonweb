// /sitemap-posts.xml — the urlset for the blog posts, with lastmod taken from
// each post's own date (which matches the commit that shipped it).

import { SITE_URL } from '@/lib/site'
import { POSTS } from '@/lib/blog'

export const dynamic = 'force-static'

export function GET() {
  const rows = POSTS.map(
    (p) => `  <url>
    <loc>${SITE_URL}/blog/${p.slug}</loc>
    <lastmod>${p.date}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.5</priority>
  </url>`,
  ).join('\n')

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
