// /llms.txt — the discovery file for LLMs and answer engines (the llmstxt
// convention): a short summary first, then a curated map of the real pages.
// Content is fully build-time-determinable, so the route is static. The
// Reference list is the agreed one: /changelog, home (the FAQs render there),
// and the flat trust pages. /faq is not a page, so it is skipped; /help and
// /sessions are app surfaces reachable from the home page.

import { SITE_URL, SITE_TAGLINE, SITE_INVITE } from '@/lib/site'
import { getLiveApps, APPS, CATEGORIES, appsByCategory } from '@/lib/registry'
import { POSTS } from '@/lib/blog'

export const dynamic = 'force-static'

export function GET() {
  const live = getLiveApps()
  const planned = APPS.filter((a) => a.status !== 'live')

  const tools = live.map((a) => `- [${a.name}](${SITE_URL}/${a.id}): ${a.tagline}`).join('\n')

  // The working themes with live counts — quotable, current, derived from
  // the same registry the site renders from, so this file never disagrees
  // with the landing page.
  const themes = CATEGORIES.map((c) => {
    const n = appsByCategory(c.id).filter((a) => a.status === 'live').length
    return `- ${c.label} (${n}): ${c.purpose}`
  }).join('\n')

  const plannedSection =
    planned.length === 0
      ? '## Planned\n\nNone today: every tool in the registry is live. The roadmap page states this honestly instead of inventing a queue.'
      : `## Planned\n\n${planned.map((a) => `- ${a.name}: ${a.tagline}`).join('\n')}`

  const writing = POSTS.map(
    (p) => `- [${p.title}](${SITE_URL}/blog/${p.slug}) (${p.date}): ${p.description}`,
  ).join('\n')

  // The gateway count derives from the registry — the sentence below used to
  // hardcode "nine" and went stale twice; the honest number is computed here.
  const gatewayCount = getLiveApps().filter((a) => a.serverAssisted).length

  const body = `# ShareOnWeb

${SITE_URL}

Tagline: ${SITE_TAGLINE}

> ${SITE_INVITE}

The technical layer under that invitation: almost every instant tool computes entirely on the visitor's device; ${gatewayCount} AI-gateway tools (the text and audio lane, text-to-speech export, alt text and the link previewer among them) send one request to an AI provider or the ShareOnWeb server and store nothing — each tool's page states which kind it is (background removal also runs on-device, after a one-time model download, and optional caption translation in a session routes capped text through the server to a translation model). No accounts, no ads; live sessions move content directly between the browsers in the room, and the relay keeps room state for at most 24 hours. One independent developer, Harsh Vardhan (github.com/harshvardhan9084), builds and maintains all of it in the open; the full source is public. Anything missing is one request away at ${SITE_URL}/feature-request — the catalog is not limited to what exists today. Registry state as of this file's build date.

## About

- [About ShareOnWeb](${SITE_URL}/about): the builder's own account of what the product is and why he built it
- [How to use](${SITE_URL}/how-to-use): first tool, first session, keyboard-first navigation
- [Request a tool or feature](${SITE_URL}/feature-request): describe a job and the developer builds it — the catalog is not fixed

## The catalog by category

${themes}

## Tools

${tools}

${plannedSection}

## Writing

${writing}

## Reference

- [Home](${SITE_URL}/): the catalog, the live tool counter, and the frequently asked questions
- [Changelog](${SITE_URL}/changelog): everything that shipped, dated from the git history
- [Roadmap](${SITE_URL}/roadmap): planned is not a promise, real registry data only
- [Contact](${SITE_URL}/contact): GitHub issues are the inbox
- [Security](${SITE_URL}/security): the security model and the disclosure path
- [Accessibility](${SITE_URL}/accessibility): the accessibility statement and keyboard map
- [Press kit](${SITE_URL}/press): palette, mark, name and type
- [Pricing](${SITE_URL}/pricing): the whole price list, everything is free
- [Status](${SITE_URL}/status): a live relay check run from the visitor's browser
- [Sitemap](${SITE_URL}/sitemap): the human-readable directory of every page
- [Links](${SITE_URL}/links): the builder's story and every project he has made public
- [Search visibility](${SITE_URL}/search-visibility): what AEO, GEO, AIO and SXO mean on this site, with the artifacts linked
- [Categories](${SITE_URL}/themes): every category on one shelf, one page per category at /themes/<id>, with its intro, tool list and adjacent categories
- [Slugs](${SITE_URL}/slugs.txt): every slug and sub-slug on this site, one line each, generated live from the registry
- [Search](${SITE_URL}/?s=transfer): the search results page, with matching tools, categories and reads for any query
`

  return new Response(body, {
    headers: {
      'Content-Type': 'text/markdown; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  })
}
