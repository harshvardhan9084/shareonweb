// /sitemap-images.xml — the image sitemap: one entry per live tool that has a
// generated OG card in public/og/<id>.png (checked at build with node:fs, the
// same pattern the tool pages use via ogImageFor), plus the site card on the
// home URL. Titles name the tool; no click-through counts are invented.

import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { SITE_URL } from '@/lib/site'
import { getLiveApps } from '@/lib/registry'

export const dynamic = 'force-static'

/** True when the generated OG card for this tool exists in public/og. */
function hasOgCard(appId: string): boolean {
  try {
    return existsSync(join(process.cwd(), 'public', 'og', `${appId}.png`))
  } catch {
    return false
  }
}

/** Escape a string for XML text content (tool names carry "&"). */
function esc(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

export function GET() {
  const withCards = getLiveApps().filter((a) => hasOgCard(a.id))

  const toolUrls = withCards.map(
    (a) => `  <url>
    <loc>${SITE_URL}/${a.id}</loc>
    <image:image>
      <image:loc>${SITE_URL}/og/${a.id}.png</image:loc>
      <image:title>${esc(`${a.name} — ShareOnWeb tool card`)}</image:title>
    </image:image>
  </url>`,
  )

  const homeUrl = `  <url>
    <loc>${SITE_URL}/</loc>
    <image:image>
      <image:loc>${SITE_URL}/og.png</image:loc>
      <image:title>ShareOnWeb — instant tools on your device, live sessions between them</image:title>
    </image:image>
  </url>`

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${[homeUrl, ...toolUrls].join('\n')}
</urlset>
`

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
    },
  })
}
