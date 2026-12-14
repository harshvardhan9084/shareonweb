'use client'

// /blog/<slug> — one essay, rendered from src/lib/blog.ts (the same source
// the server page uses for its Article JSON-LD). R30: paragraphs, list items
// and the intro may carry Markdown-style [label](/path) inline links —
// internal paths navigate in-app through parsePath, https:// links (repeatrank.com,
// the GitHub profile) open in a new tab; sections may carry code blocks —
// highlighted with a small regex tokenizer and copied with one button — and
// lists render mono (shortcut sheets) or plain (prose bullets) via listStyle.
//
// FIX-V2: the post page renders its own shell header instead of the shared
// ContentShell, because the audit's header fixes (lead hierarchy #2, byline
// row #9, eyebrow size #11) are post-specific typography the shared shell
// cannot express without touching the pages other agents own. The visual
// contract (container, eyebrow, H1, type scale) mirrors ContentShell exactly.

import { useRef, useState, type ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { ContentShell, ProseP, ProseUL } from '@/components/platform/content-shell'
import { POSTS, getPost } from '@/lib/blog'
import type { RelatedEntry } from '@/components/platform/related-box'
import { SITE_RELATED } from '@/lib/related-links'
import { SITE_TAGLINE } from '@/lib/site'
import { usePlatform, parsePath, navigateView } from '@/lib/store'
import { getApp } from '@/lib/registry'
import { AppIcon, BrandMark } from '@/components/platform/app-icon'
import { spaAnchorProps } from '@/components/platform/spa-anchor'
import { ArrowLeft, ArrowRight, Check, Clock, Copy } from 'lucide-react'
import { cn } from '@/lib/utils'

// Hand-curated: the tools each post actually talks about, so the "related
// tools" box is an honest pointer into the text, not keyword soup.
const POST_TOOL_LINKS: Record<string, string[]> = {
  'why-every-tool-runs-on-your-device': ['zip', 'image', 'pdf', 'encrypt', 'share'],
  'use-shareonweb-without-a-mouse': ['share', 'notepad', 'calculator', 'qr', 'password'],
  'how-a-tool-ships': ['share', 'call', 'screen'],
  'move-files-phone-to-laptop': ['share', 'call', 'screen', 'notepad', 'present'],
  'every-pdf-job-in-one-tab': ['pdf', 'compress-pdf', 'pdf-to-image', 'images-to-pdf', 'document-scanner'],
  'the-image-pile-problem': ['image', 'batch-resize', 'batch-convert', 'watermark', 'exif-studio'],
  'video-editing-without-the-upload': ['video-studio', 'video-mute', 'gif', 'gif-loop', 'frame-grab'],
  'audio-work-in-a-tab': ['audio', 'ringtone-trimmer', 'audio-normalizer', 'recorder', 'spectrogram'],
  'the-security-shelf': ['encrypt', 'password', 'hash', 'totp', 'meta-scrub'],
  'qr-codes-that-earn-their-ink': ['qr', 'barcode', 'barcode-reader', 'vcard', 'calendar-link'],
  'the-developer-bench': ['json', 'regex', 'sql-playground', 'api-tester', 'jwt'],
  'where-your-content-goes': ['doc-summarizer', 'chat-with-pdf', 'speed-test', 'og-preview', 'device-test'],
  'install-it-keep-it-offline': ['image', 'json', 'password', 'convert-units', 'timer'],
  'built-for-exam-week': ['flashcards', 'quiz-generator', 'citation-generator', 'math-solver', 'study-planner'],
  'writing-tools-that-read-your-writing': ['char-counter', 'readability', 'diff', 'markdown', 'unicode-inspector'],
  'paperwork-for-a-one-person-business': ['invoice', 'quotation', 'mini-crm', 'expense-tracker', 'resume'],
  'search-that-matches-what-you-meant': ['qr', 'gif', 'vcard', 'json', 'share'],
  'how-the-catalog-is-organized': ['share', 'image', 'json', 'qr', 'calculator'],
  'web-syntax-cheat-sheet': ['html-css-playground', 'json', 'regex', 'sql-playground', 'css-tools'],
  'repeat-rank-my-second-site': ['flashcards', 'study-planner', 'quiz-generator', 'math-solver', 'doc-summarizer'],
  'what-a-website-can-see-about-you': ['device-test', 'html-css-playground'],
  'your-browser-is-a-real-computer': ['sql-playground', 'video-studio', 'ocr-studio', 'bg-remove'],
}

const INLINE_LINK_RE = /\[([^\]]+)\]\((https?:\/\/[^\s)]+|\/[^\s)]*)\)/g

// Dates: machines keep the ISO string (the <time dateTime> attribute), people
// read "13 Dec 2026". English month names on purpose, so the render never
// depends on the visitor's locale settings.
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

function formatBlogDate(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso)
  return m ? `${Number(m[3])} ${MONTHS[Number(m[2]) - 1]} ${m[1]}` : iso
}

const proseLinkClass =
  'font-medium text-primary underline decoration-primary/40 underline-offset-2 transition-colors hover:decoration-primary'

// Renders one paragraph, list item or intro string with its [label](href)
// inline links. Internal hrefs keep the SPA click — the browser sees the real
// path on hover and modifier-clicks open a tab like any anchor; external
// https links open in a new tab.
function InlineText({ text }: { text: string }) {
  const navigate = usePlatform((s) => s.navigate)
  const nodes: ReactNode[] = []
  let last = 0
  for (const match of text.matchAll(INLINE_LINK_RE)) {
    const start = match.index ?? 0
    if (start > last) nodes.push(text.slice(last, start))
    const [, label, href] = match
    if (href.startsWith('http')) {
      nodes.push(
        <a
          key={nodes.length}
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className={proseLinkClass}
        >
          {label}
        </a>,
      )
    } else {
      const view = parsePath(href)
      nodes.push(
        <a
          key={nodes.length}
          {...spaAnchorProps(href, () => {
            if (view) navigate(view)
          })}
          className={proseLinkClass}
        >
          {label}
        </a>,
      )
    }
    last = start + match[0].length
  }
  if (last < text.length) nodes.push(text.slice(last))
  return <>{nodes}</>
}

// Post body rhythm (audit #10): the heading owns its spacing — 40px above,
// 20px below — so section breaks read as section breaks instead of the
// heading leaning on whatever flow spacing the container happens to add.
// Same type scale as the shared ProseH2, so the posts match the flat pages.
function PostH2({ children }: { children: ReactNode }) {
  return (
    <h2
      className="mb-5 mt-10 scroll-mt-20 font-display text-xl font-semibold tracking-[-0.01em] sm:text-2xl"
    >
      {children}
    </h2>
  )
}

/* ------------------------------------------------------------------ */
/* Code blocks (audit #15, #16): highlight + copy + scroll affordance. */
/* ------------------------------------------------------------------ */

// One tokenizer pass over the RAW source string, emitting React spans —
// never an HTML string, so nothing is injected and React escapes every text
// node it renders (the "already-escaped" rule). Comment/string/tag/keyword/
// property is enough for the HTML/CSS/JS cheat-sheet samples. Order matters
// only at the same scan position: comments win, then strings, so keywords
// inside a string or comment are never reached.
const CODE_TOKEN_RE = new RegExp(
  [
    String.raw`(?<comment>\/\/[^\n]*|\/\*[\s\S]*?\*\/|<!--[\s\S]*?-->)`,
    String.raw`(?<string>'[^'\n]*'|"[^"\n]*"|` + '`[^`]*`' + String.raw`)`,
    String.raw`(?<tag><\/?[a-zA-Z][a-zA-Z0-9-]*|<!DOCTYPE|<!doctype)`,
    String.raw`(?<keyword>\b(?:const|let|var|function|return|async|await|class|new|this|extends|super|if|else|for|of|in|while|do|switch|case|default|break|continue|try|catch|finally|throw|typeof|instanceof|null|undefined|true|false)\b)`,
    String.raw`(?<prop>[a-zA-Z-]+(?=\s*:))`,
  ].join('|'),
  'g',
)

// Muted token colors that survive both color schemes: the 700 steps carry
// light mode, the 300 steps dark mode. No raw hex, no injected classes.
const CODE_TOKEN_CLASS: Record<string, string> = {
  comment: 'italic text-muted-foreground',
  string: 'text-emerald-700 dark:text-emerald-300',
  tag: 'text-sky-700 dark:text-sky-300',
  keyword: 'text-violet-700 dark:text-violet-300',
  prop: 'text-amber-700 dark:text-amber-300',
}

function highlightCode(code: string): ReactNode[] {
  const nodes: ReactNode[] = []
  let last = 0
  for (const match of code.matchAll(CODE_TOKEN_RE)) {
    const start = match.index ?? 0
    if (start > last) nodes.push(code.slice(last, start))
    const groups = match.groups ?? {}
    const kind = Object.keys(CODE_TOKEN_CLASS).find((k) => groups[k] !== undefined)
    nodes.push(
      <span key={nodes.length} className={kind ? CODE_TOKEN_CLASS[kind] : undefined}>
        {match[0]}
      </span>,
    )
    last = start + match[0].length
  }
  if (last < code.length) nodes.push(code.slice(last))
  return nodes
}

function CodeBlock({ code }: { code: string }) {
  const preRef = useRef<HTMLPreElement>(null)
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'selected'>('idle')

  const copy = () => {
    const done = (state: 'copied' | 'selected') => {
      setCopyState(state)
      window.setTimeout(() => setCopyState('idle'), 2400)
    }
    // Primary path: the async Clipboard API. Fallback (permissions denied,
    // non-secure context): select the block so Ctrl/Cmd+C copies exactly the
    // highlighted text — the state label says which happened, no fake "copied".
    const selectFallback = () => {
      const pre = preRef.current
      if (!pre) return
      const range = document.createRange()
      range.selectNodeContents(pre)
      const sel = window.getSelection()
      sel?.removeAllRanges()
      sel?.addRange(range)
    }
    if (navigator.clipboard?.writeText) {
      navigator.clipboard
        .writeText(code)
        .then(() => done('copied'))
        .catch(() => {
          selectFallback()
          done('selected')
        })
    } else {
      selectFallback()
      done('selected')
    }
  }

  const label =
    copyState === 'copied'
      ? 'Copied to clipboard'
      : copyState === 'selected'
        ? 'Code selected — press Ctrl+C to copy'
        : 'Copy code to clipboard'

  return (
    <div className="relative">
      {/* 44px target, always visible (audit #15a) — hover-only affordances
          do not exist on touch screens. */}
      <button
        type="button"
        onClick={copy}
        title={label}
        aria-label={label}
        className={cn(
          'absolute right-2 top-2 z-10 inline-flex h-11 w-11 items-center justify-center rounded-lg border bg-card text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring motion-reduce:transition-none',
          copyState !== 'idle' && 'text-foreground',
        )}
      >
        {copyState === 'copied' ? (
          <Check className="size-4" aria-hidden="true" />
        ) : (
          <Copy className="size-4" aria-hidden="true" />
        )}
      </button>
      {/* 13px mono, 1.6 line height (audit #16); bg-muted/40 keeps the fill
          consistent with the card system (audit #15d). */}
      <pre
        ref={preRef}
        className="overflow-x-auto rounded-xl border bg-muted/40 p-4 font-mono text-[13px] leading-relaxed text-foreground/90"
      >
        <code>{highlightCode(code)}</code>
      </pre>
      {/* Right-edge fade says "this scrolls" (audit #15c) without a scrollbar
          hint on systems that hide them; it never eats clicks. */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 right-0 w-10 rounded-r-xl bg-gradient-to-r from-transparent to-card"
      />
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Related sections (audit #8): eyebrow heading, deduped links.        */
/* ------------------------------------------------------------------ */

// Same card shape as the shared RelatedBox, but the heading is a quiet 13px
// uppercase eyebrow — a real <h2> for the outline, styled so it stops
// competing with the 14px card titles it introduces.
function RelatedSection({
  title,
  links,
  className,
}: {
  title: string
  links: RelatedEntry[]
  className?: string
}) {
  if (links.length === 0) return null
  return (
    <section className={cn('mt-10 scroll-mt-20', className)} aria-label={title}>
      <h2 className="text-[13px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
        {title}
      </h2>
      <ul className="mt-3 grid gap-3 sm:grid-cols-3">
        {links.map((l) => (
          <li key={l.href}>
            <a
              {...spaAnchorProps(l.href, () => navigateView(l.href))}
              className="group flex h-full flex-col rounded-xl border bg-card p-4 transition-colors hover:bg-accent/50 focus-visible:outline-2 focus-visible:outline-ring motion-reduce:transition-none"
            >
              {l.icon && (
                <span className="mb-2 flex size-8 items-center justify-center rounded-md bg-primary/10 text-primary">
                  {l.icon}
                </span>
              )}
              <span className="flex items-center gap-2 text-sm font-medium leading-snug">
                {l.label}
                {l.badge && (
                  <span className="shrink-0 rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-normal tabular-nums text-muted-foreground">
                    {l.badge}
                  </span>
                )}
              </span>
              <span className="mt-1 block text-xs leading-relaxed text-muted-foreground">
                {l.note}
              </span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  )
}

export function PostView({ slug }: { slug: string }) {
  const navigate = usePlatform((s) => s.navigate)
  const post = getPost(slug)

  if (!post) {
    return (
      <ContentShell
        eyebrow="Blog"
        title="I could not find that post"
        description="The address is wrong, or the essay moved. Everything I have published is listed right here, newest first — the one next step is to pick from this index."
      >
        <nav aria-label="Existing posts" className="space-y-2.5">
          {POSTS.map((p) => (
            <a
              key={p.slug}
              {...spaAnchorProps(`/blog/${p.slug}`, () =>
                navigate({ name: 'post', slug: p.slug }),
              )}
              className="block rounded-xl border bg-card p-4 transition-colors hover:bg-accent/60 focus-visible:outline-2 focus-visible:outline-ring motion-reduce:transition-none"
            >
              <span className="text-sm font-medium">{p.title}</span>
              <span className="mt-1 block text-xs text-muted-foreground">{p.description}</span>
            </a>
          ))}
        </nav>
      </ContentShell>
    )
  }

  const idx = POSTS.findIndex((p) => p.slug === post.slug)
  const next = POSTS[idx + 1] ?? POSTS[0]

  // The similar boxes (R12): the tools this post discusses + the sibling
  // articles. Audit #8 honesty: the articles box dedupes against every post
  // already rendered on this page by slug — the essay itself (the H1) and
  // the neighbor shown in the "Next" end action — so nothing repeats.
  const toolLinks: RelatedEntry[] = (POST_TOOL_LINKS[post.slug] ?? [])
    .map((id) => getApp(id))
    .filter((a): a is NonNullable<typeof a> => a != null && a.status === 'live')
    .slice(0, 3)
    .map((a) => ({
      href: `/${a.id}`,
      label: a.name,
      note: a.tagline,
      icon: <AppIcon name={a.icon} className="size-4" aria-hidden="true" />,
      badge:
        a.kind === 'instant' ? (a.serverAssisted ? 'server-assisted' : 'on-device') : 'live',
    }))
  const shownSlugs = new Set([post.slug, next.slug])
  const otherPosts: RelatedEntry[] = POSTS.filter((p) => !shownSlugs.has(p.slug))
    .slice(0, 3)
    .map((p) => ({
      href: `/blog/${p.slug}`,
      label: p.title,
      note: p.description,
      icon: <Clock className="size-4" aria-hidden="true" />,
      badge: `${p.readingMinutes} min`,
    }))

  return (
    <article className="mx-auto w-full max-w-3xl px-4 py-12 sm:py-16">
      {/* Eyebrow date at 13px (audit #11) — 11px/600 was below comfortable
          reading size for the one piece of metadata every reader checks. */}
      <p className="text-[13px] font-semibold uppercase tracking-[0.14em] text-primary">
        <time dateTime={post.date}>{formatBlogDate(post.date)}</time>
        <span aria-hidden="true"> · </span>
        {post.readingMinutes} min read
      </p>
      <h1 className="mt-2 font-display text-[clamp(1.9rem,4vw,2.6rem)] font-semibold leading-tight tracking-[-0.02em] text-pretty">
        {post.title}
      </h1>
      {/* Byline row (audit #9): real air below the H1 (was ~12px), and the
          brand + tagline stack on narrow screens instead of wrapping into a
          ragged two-line inline run. */}
      <p className="mt-5 flex flex-col gap-1 text-xs text-muted-foreground sm:flex-row sm:items-center sm:gap-2">
        <span className="flex items-center gap-2">
          <BrandMark className="size-3.5" aria-hidden="true" />
          {/* /85 over the page paper (was /75): the byline is 12px, and 75%
              ink measured 3.38:1 in light mode — under the 4.5:1 small text
              needs. One alpha step up clears AA in both modes. */}
          <span className="font-medium text-foreground/85">ShareOnWeb</span>
        </span>
        <span className="hidden sm:inline" aria-hidden="true">
          ·
        </span>
        <span>{SITE_TAGLINE}</span>
      </p>
      {/* The SERP excerpt folded into the meta block (audit #2): one quiet
          15px line, clearly a caption — the lede below carries the essay's
          own 19px voice, so the two intro blocks stop reading as duplicates. */}
      <p className="mt-3 max-w-[62ch] text-pretty text-[15px] leading-relaxed text-muted-foreground">
        {post.description}
      </p>

      {/* Body capped at a ~70ch measure (audit #1): full-width paragraphs
          ran 736px ≈ 92ch, past every comfortable reading range. */}
      <div className="mt-10 max-w-[70ch]">
        {/* The lede (audit #2): 19–20px at 1.5 — unmistakably the first
            paragraph of the essay, not a second excerpt. */}
        <ProseP className="text-[19px] leading-[1.5] text-foreground/85 sm:text-[20px]">
          <InlineText text={post.intro} />
        </ProseP>

        {post.sections.map((section, i) => (
          <section key={i}>
            {section.heading && <PostH2>{section.heading}</PostH2>}
            <div className={cn('space-y-4', !section.heading && 'mt-10')}>
              {section.paragraphs?.map((p, j) => (
                <ProseP key={j}>
                  <InlineText text={p} />
                </ProseP>
              ))}
              {section.code?.map((block, k) => (
                <CodeBlock key={k} code={block} />
              ))}
              {section.list && (
                <ProseUL
                  items={section.list.map((item, j) => {
                    const inline = <InlineText text={item} />
                    return (section.listStyle ?? 'mono') === 'mono' ? (
                      <span key={j} className="font-mono text-[0.925em] text-foreground/90">
                        {inline}
                      </span>
                    ) : (
                      <span key={j}>{inline}</span>
                    )
                  })}
                />
              )}
            </div>
          </section>
        ))}
      </div>

      {/* End actions (audit #4, #5): a matched pair of bordered chips at the
          same 44px target. The Next label wraps to two lines with a real
          ellipsis instead of slicing mid-word in a fixed span. */}
      <div className="mt-12 flex flex-wrap items-center justify-between gap-3 border-t pt-6">
        <Button
          asChild
          variant="outline"
          className="min-h-[44px] gap-1.5 bg-transparent px-3"
        >
          <a {...spaAnchorProps('/blog', () => navigate({ name: 'blog' }))}>
            <ArrowLeft className="size-4" aria-hidden="true" /> All posts
          </a>
        </Button>
        <Button
          asChild
          variant="outline"
          className="h-auto min-h-[44px] gap-1.5 bg-transparent px-4 py-2"
        >
          <a
            {...spaAnchorProps(`/blog/${next.slug}`, () =>
              navigate({ name: 'post', slug: next.slug }),
            )}
            className="max-w-[24rem]"
          >
            <span className="line-clamp-2 min-w-0 whitespace-normal text-left">
              Next: {next.title}
            </span>
            <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
          </a>
        </Button>
      </div>

      <RelatedSection title="Tools this post talks about" links={toolLinks} />
      <RelatedSection title="Similar articles" links={otherPosts} />
      <RelatedSection
        title="Related on this site"
        links={SITE_RELATED['blog'] ?? []}
        className="mt-12"
      />
    </article>
  )
}
