// /llms-full.txt — the full text dump for LLMs that want everything: every
// tool block (name, URL, tagline, description, feature list), the home FAQs,
// the complete changelog, every blog post in full, and the builder's public
// links with their honest descriptions. Build-time-determinable, so static.

import { SITE_URL } from '@/lib/site'
import { getLiveApps, APPS } from '@/lib/registry'
import { HOME_FAQS } from '@/lib/seo'
import { CHANGELOG } from '@/lib/changelog'
import { POSTS } from '@/lib/blog'
import { OWNER_LINKS } from '@/lib/links'

export const dynamic = 'force-static'

export function GET() {
  const live = getLiveApps()
  const planned = APPS.filter((a) => a.status !== 'live')

  const header = `# ShareOnWeb

${SITE_URL}

> ShareOnWeb is a free collection of browser tools plus live peer-to-peer sessions between devices, joined with a six-character code. Almost every instant tool computes entirely on the visitor's device, and the few server-assisted ones (the AI tools, the link previewer) name that on their pages — no accounts, no ads; live sessions move content directly between the browsers in the room, and the relay keeps room state for at most 24 hours. The full source is public.
`

  // Per-tool blocks from the registry — the same data the catalog renders.
  const toolBlocks = live
    .map((a) => {
      const features = a.features.map((f) => `  - ${f}`).join('\n')
      return `## ${a.name}\n\n- URL: ${SITE_URL}/${a.id}\n- Tagline: ${a.tagline}\n- Category: ${a.category}\n\nDescription: ${a.description}\n\nFeature list:\n${features}`
    })
    .join('\n\n')

  const plannedSection =
    planned.length === 0
      ? '## Planned tools\n\nNone today — every tool in the registry is live. The roadmap page states this honestly instead of inventing a queue.'
      : `## Planned tools\n\n${planned.map((a) => `- ${a.name}: ${a.tagline}`).join('\n')}`

  const faqs = HOME_FAQS.map((f) => `### ${f.q}\n\n${f.a}`).join('\n\n')

  const changelog = CHANGELOG.map(
    (entry) =>
      `### ${entry.date} — ${entry.title}\n\n${entry.items.map((i) => `- ${i}`).join('\n')}`,
  ).join('\n\n')

  const posts = POSTS.map((p) => {
    const sections = p.sections
      .map((s) => {
        const heading = s.heading ? `#### ${s.heading}\n\n` : ''
        const paragraphs = (s.paragraphs ?? []).map((par) => par).join('\n\n')
        const list = s.list ? s.list.map((li) => `- ${li}`).join('\n') : ''
        return `${heading}${paragraphs}${paragraphs && list ? '\n\n' : ''}${list}`
      })
      .join('\n\n')
    return `## ${p.title}\n\n- URL: ${SITE_URL}/blog/${p.slug}\n- Date: ${p.date}\n- Reading time: ${p.readingMinutes} minutes\n\n${p.intro}\n\n${sections}`
  }).join('\n\n')

  const links = OWNER_LINKS.map((l) => `- [${l.label}](${l.url}): ${l.description}`).join('\n')

  const body = `${header}

## Tools

${toolBlocks}

${plannedSection}

## Frequently asked questions

${faqs}

## Changelog

${changelog}

## Writing

${posts}

## The builder's public links

${links}

## Every slug on the site

The complete list — every tool slug, variant sub-slug, theme page, content page, post and system route, one line each — is served at ${SITE_URL}/slugs.txt, generated live from the same registry this document is built from. The themes live at ${SITE_URL}/themes (one page per theme), and the search results page at ${SITE_URL}/?s=<query> matches tools, themes and reads.
`

  return new Response(body, {
    headers: {
      'Content-Type': 'text/markdown; charset=utf-8',
    },
  })
}
