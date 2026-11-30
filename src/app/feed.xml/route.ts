// /feed.xml — RSS 2.0 feed for the blog. Channel metadata is real (the
// latest post date drives lastBuildDate; the description is a sentence about
// what the blog actually is). Items are the posts, escaped XML.

import { SITE_URL, SITE_NAME } from '@/lib/site'
import { POSTS } from '@/lib/blog'

export const dynamic = 'force-static'

/** Escape a string for XML text and attribute content. */
function esc(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

export function GET() {
  const latest = POSTS.reduce(
    (max, p) => (Date.parse(p.date) > Date.parse(max) ? p.date : max),
    POSTS[0]?.date ?? new Date().toISOString().slice(0, 10),
  )

  const items = POSTS.map((p) => {
    const link = `${SITE_URL}/blog/${p.slug}`
    return `    <item>
      <title>${esc(p.title)}</title>
      <link>${esc(link)}</link>
      <guid isPermaLink="true">${esc(link)}</guid>
      <pubDate>${new Date(p.date).toUTCString()}</pubDate>
      <description>${esc(p.description)}</description>
    </item>`
  }).join('\n')

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>${esc(`${SITE_NAME} Blog`)}</title>
    <link>${esc(`${SITE_URL}/blog`)}</link>
    <description>${esc(
      'Short, honest essays about how ShareOnWeb works and why it is built the way it is — dates match the commits, claims mirror the behavior.',
    )}</description>
    <language>en</language>
    <lastBuildDate>${new Date(latest).toUTCString()}</lastBuildDate>
${items}
  </channel>
</rss>
`

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/rss+xml; charset=utf-8',
    },
  })
}
