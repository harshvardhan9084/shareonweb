// /atom.xml — Atom 1.0 feed for the blog. The feed id is the RSS feed URL
// (stable even if this file's path changes), the self link is this file, and
// the alternate link is the blog. Entries mirror the posts: one id (the post
// URL), published/updated from the post date, and the description as an HTML
// summary.

import { SITE_URL, SITE_NAME, GITHUB_PROFILE_URL } from '@/lib/site'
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

  const entries = POSTS.map((p) => {
    const link = `${SITE_URL}/blog/${p.slug}`
    const iso = new Date(p.date).toISOString()
    return `  <entry>
    <id>${esc(link)}</id>
    <title>${esc(p.title)}</title>
    <link href="${esc(link)}" />
    <published>${iso}</published>
    <updated>${iso}</updated>
    <summary type="html">${esc(p.description)}</summary>
  </entry>`
  }).join('\n')

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <id>${esc(`${SITE_URL}/feed.xml`)}</id>
  <title>${esc(`${SITE_NAME} Blog`)}</title>
  <link href="${esc(`${SITE_URL}/atom.xml`)}" rel="self" />
  <link href="${esc(`${SITE_URL}/blog`)}" rel="alternate" />
  <updated>${new Date(latest).toISOString()}</updated>
  <author>
    <name>Harsh Vardhan</name>
    <uri>${esc(GITHUB_PROFILE_URL)}</uri>
  </author>
${entries}
</feed>
`

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/atom+xml; charset=utf-8',
    },
  })
}
