'use client'

// /search-visibility — the owner asked (R12): "i didn't get it that what does
// [AEO, GEO, AIO, SXO] covered in our site! and what those meant to be!" So
// this page answers that question in my own voice: what each acronym means,
// exactly what this site ships for it, and where to verify each claim — with
// links to the real files. It is itself part of the layer it describes: a
// page that answers a real question, written to stand alone.

import { ContentShell, ProseH2, ProseH3, ProseP, ProseUL, ProseMeta } from '@/components/platform/content-shell'
import { SITE_RELATED } from '@/lib/related-links'
import { RelatedBox, type RelatedEntry } from '@/components/platform/related-box'
import { spaAnchorProps } from '@/components/platform/spa-anchor'
import { usePlatform } from '@/lib/store'
import { LIVE_TOOL_COUNT, LIVE_CATEGORY_COUNT } from '@/lib/site'
import { ExternalLink } from 'lucide-react'

function FileLink({ href, children }: { href: string; children: string }) {
  const navigate = usePlatform((s) => s.navigate)
  return (
    <a
      {...spaAnchorProps(href, () => window.location.assign(href))}
      className="inline-flex items-center gap-1 font-mono text-xs text-primary underline decoration-primary/40 underline-offset-4 hover:decoration-primary focus-visible:outline-2 focus-visible:outline-ring"
    >
      {children}
      <ExternalLink className="size-3" aria-hidden="true" />
    </a>
  )
}

const related: RelatedEntry[] = [
  {
    href: '/llms.txt',
    label: 'llms.txt: the site for AI readers',
    note: 'A plain-text map of ShareOnWeb written for language models: what the site is, every tool with its description, the honest constraints.',
  },
  {
    href: '/sitemap',
    label: 'Sitemap: every page, one tree',
    note: `All ${LIVE_TOOL_COUNT} tool pages, ${LIVE_CATEGORY_COUNT} theme pages, every flat page and blog post, browsable as a normal page.`,
  },
  {
    href: '/how-to-use',
    label: 'How to use ShareOnWeb',
    note: 'The practical guide the SXO layer points new visitors at: pick a tool, use it, leave nothing behind.',
  },
]

export function SearchVisibilityView() {
  return (
    <ContentShell
      related={SITE_RELATED["search-visibility"]}
      eyebrow="Search visibility"
      title="AEO, GEO, AIO, SXO: what they mean here, in plain words"
      description="You asked what these cover on ShareOnWeb. Four acronyms, one goal: whoever searches (a person typing into Google, an assistant composing an answer, a model reading the page) should find this site, understand it instantly, and land on a page that feels good to use."
    >
      <ProseP>
        I am Harsh Vardhan, and I built every layer below myself. None of it is a dark-art
        trick: it is the boring, honest work of making a site legible to machines without
        making it worse for humans. Here is the full map, term by term, with the actual
        artifacts you can open and check.
      </ProseP>

      <div>
        <ProseH2 id="aeo">AEO: Answer Engine Optimization</ProseH2>
        <ProseP>
          AEO is for the engines that answer instead of list: Google&apos;s featured snippets,
          the &quot;People also ask&quot; boxes, and voice assistants that read one answer
          aloud. They reward pages that ask and answer real questions in a form that can be
          lifted out and quoted.
        </ProseP>
        <ProseP>What ShareOnWeb ships for it:</ProseP>
        <ProseUL
          items={[
            `FAQPage structured data on every one of the ${LIVE_TOOL_COUNT} tool pages and the homepage: the same questions and answers you can read on the page, marked up for answer engines and AI comprehension (Google has retired FAQ rich results for most sites, so the markup is not a SERP feature; it helps engines and models parse and quote the answers)`,
            'speakable markup on tool, theme and content pages: the headings and prose are written so a voice assistant can read them as a complete thought',
            'question-shaped section headings with answers that stand alone. No answer starts with "as mentioned above"',
            'each tool page names the tool, the job, and the constraint (free, no account, and where the work runs) in its first paragraph',
          ]}
        />
        <ProseMeta>Verify: open any tool page, view source, find the FAQPage JSON-LD.</ProseMeta>
      </div>

      <div>
        <ProseH2 id="geo">GEO: Generative Engine Optimization</ProseH2>
        <ProseP>
          GEO is for the systems that generate answers: ChatGPT, Gemini, Perplexity, Google&apos;s
          AI Overviews. They do not rank ten blue links; they synthesize, and they cite. To be
          cited, a site has to be readable by models and quotable with attribution.
        </ProseP>
        <ProseP>What ShareOnWeb ships for it:</ProseP>
        <ProseUL
          items={[
            <>
              <FileLink href="/llms.txt">/llms.txt</FileLink> and{' '}
              <FileLink href="/llms-full.txt">/llms-full.txt</FileLink>, a curated, plain-text
              map of the whole site written for language models: what ShareOnWeb is, every tool
              with an honest description, and the real constraints
            </>,
            'a Person entity in the site-wide structured data (my name, my other projects, what I know about) so an answer can attribute the site to a real builder',
            <>
              an <FileLink href="/feed.xml">RSS feed</FileLink> and{' '}
              <FileLink href="/atom.xml">Atom feed</FileLink> for the blog:
              fresh content that generative engines can subscribe to
            </>,
            'self-contained descriptions everywhere: every page, card and FAQ answer assumes the reader arrived with zero context, because a model retrieving one paragraph is exactly that reader',
          ]}
        />
        <ProseMeta>
          Verify: paste any ShareOnWeb URL into a chat assistant and ask what the page says.
          The llms.txt layer is there so the answer is right.
        </ProseMeta>
      </div>

      <div>
        <ProseH2 id="aio">AIO: AI Optimization</ProseH2>
        <ProseP>
          AIO is the umbrella: making the site as a whole legible to AI systems. The crawlers
          that feed them, the HTML they parse, the structure they infer. This is less about
          individual answers and more about the site being a well-formed thing: real semantic
          HTML, stable addresses, one clear topic per page.
        </ProseP>
        <ProseP>What ShareOnWeb ships for it:</ProseP>
        <ProseUL
          items={[
            <>
              a <FileLink href="/robots.txt">robots.txt</FileLink> that allows all
              crawlers and blocks only the API paths (/api and /api/). Live rooms
              are kept out of the index by noindex metadata rather than robots
              rules, because a live room is private and must stay so
            </>,
            <>
              one XML sitemap index: <FileLink href="/sitemap.xml">/sitemap.xml</FileLink>{' '}
              pointing at pages, posts and images sitemaps, regenerated from the live registry
            </>,
            <>
              IndexNow support: the key file ships at the site root, and a
              post-deploy ping script tells the participating engines (Bing, Seznam,
              Yandex and the rest) when pages changed, instead of waiting for the
              next organic crawl
            </>,
            'a full-directory page (/tools) every engine can walk without client state: every tool grouped by theme, one real URL each, no JS required',
            `${LIVE_CATEGORY_COUNT} theme pages (` + <FileLink href="/themes/calculators">/themes/calculators</FileLink> + ' and siblings): one stable, topical hub per working theme, every tool listed as structured ItemList data',
            'semantic HTML throughout: one h1 per page, real nav/header/footer/article landmarks, tables for tabular data, because models parse structure the same way screen readers do',
          ]}
        />
        <ProseMeta>Verify: open the files. They are plain text, no login, no JS needed.</ProseMeta>
      </div>

      <div>
        <ProseH2 id="sxo">SXO: Search Experience Optimization</ProseH2>
        <ProseP>
          SXO is everything that happens after the click. A result that gets clicked and then
          bounced teaches the engine the page was wrong; a page that answers and delights
          teaches it the opposite. So SXO is UX with search in mind, and it is the layer I
          care most about, because it is the one you feel.
        </ProseP>
        <ProseP>What ShareOnWeb ships for it:</ProseP>
        <ProseUL
          items={[
            'titles capped at 70 characters on every page. Nothing gets truncated or ignored by search engines (this page exists because Bing flagged 89 of ours, and now every title fits)',
            `the "similar" boxes: every tool page links similar tools and similar reads, every theme page links adjacent themes. No visitor ever lands on a dead end`,
            'zero-friction pages: no cookie wall, no signup wall, no interstitial. The tool is the page, and it works in the first second',
            'keyboard navigation, full keyboard shortcuts, dark mode, reduced-motion support and an honest accessibility statement',
            'lightning-fast instant tools: the work happens on your device, so the page does not wait on a server to be useful',
          ]}
        />
        <ProseMeta>Verify: open any tool page on a phone, with a keyboard, with dark mode on.</ProseMeta>
      </div>

      <div>
        <ProseH3>Why I bothered writing this page</ProseH3>
        <ProseP>
          Because you asked, and because the same question is what a curious person (or an AI
          answering for one) needs answered. If you want the site to be found for something it
          does not cover yet, the same rule applies: ask, and I will build it.
        </ProseP>
      </div>

      <RelatedBox title="Related on this site" links={related} columns={3} />
    </ContentShell>
  )
}
