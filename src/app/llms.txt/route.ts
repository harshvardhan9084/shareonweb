// /llms.txt — the discovery file for LLMs and answer engines (the llmstxt
// convention): a short summary first, then a curated map of the real pages.
// Content is fully build-time-determinable, so the route is static. The
// Reference list is the agreed one: /changelog, home (the FAQs render there),
// and the flat trust pages. /faq is not a page, so it is skipped; /help and
// /sessions are app surfaces reachable from the home page.

import { SITE_URL } from '@/lib/site'
import { getLiveApps, APPS } from '@/lib/registry'
import { POSTS } from '@/lib/blog'

export const dynamic = 'force-static'

export function GET() {
  const live = getLiveApps()
  const planned = APPS.filter((a) => a.status !== 'live')

  const tools = live.map((a) => `- [${a.name}](${SITE_URL}/${a.id}): ${a.tagline}`).join('\n')

  const plannedSection =
    planned.length === 0
      ? '## Planned\n\nNone today — every tool in the registry is live. The roadmap page states this honestly instead of inventing a queue.'
      : `## Planned\n\n${planned.map((a) => `- ${a.name}: ${a.tagline}`).join('\n')}`

  const writing = POSTS.map(
    (p) => `- [${p.title}](${SITE_URL}/blog/${p.slug}) (${p.date}): ${p.description}`,
  ).join('\n')

  const body = `# ShareOnWeb

${SITE_URL}

> ShareOnWeb is a free collection of browser tools plus live peer-to-peer sessions between devices, joined with a six-character code. The instant tools compute entirely on the visitor's device — no uploads, no accounts, no ads; live sessions move content directly between the browsers in the room, and the relay keeps room state for at most 24 hours. The full source is public.

## About

- [About ShareOnWeb](${SITE_URL}/about): what the product is and who builds it
- [How to use](${SITE_URL}/how-to-use): first tool, first session, keyboard-first navigation

## Tools

${tools}

${plannedSection}

## Writing

${writing}

## Reference

- [Home](${SITE_URL}/): the catalog, and the frequently asked questions
- [Changelog](${SITE_URL}/changelog): everything that shipped, dated from the git history
- [Roadmap](${SITE_URL}/roadmap): planned is not a promise — real registry data only
- [Contact](${SITE_URL}/contact): GitHub issues are the inbox
- [Security](${SITE_URL}/security): the security model and the disclosure path
- [Accessibility](${SITE_URL}/accessibility): the accessibility statement and keyboard map
- [Press kit](${SITE_URL}/press): palette, mark, name and type
- [Pricing](${SITE_URL}/pricing): the whole price list — everything is free
- [Status](${SITE_URL}/status): a live relay check run from the visitor's browser
- [Sitemap](${SITE_URL}/sitemap): the human-readable directory of every page
- [Links](${SITE_URL}/links): every public URL connected to the builder
`

  return new Response(body, {
    headers: {
      'Content-Type': 'text/markdown; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  })
}
