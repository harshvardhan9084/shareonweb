'use client'

// /blog/<slug> — one essay, rendered from src/lib/blog.ts (the same source
// the server page uses for its Article JSON-LD). The reading page is built
// the way personal blogs have always been built: one serif column, a byline,
// prose at a comfortable measure, a pager at the end. R30: paragraphs, list
// items and the intro may carry Markdown-style [label](/path) inline links —
// internal paths navigate in-app through parsePath, https:// links open in a
// new tab; sections may carry a pull quote, code blocks with a copy button,
// and lists in mono (shortcut sheets) or plain (prose bullets) style.

import { useRef, useState, type ReactNode } from 'react'
import { POSTS, getPost } from '@/lib/blog'
import type { BlogPost } from '@/lib/blog'
import { usePlatform, parsePath } from '@/lib/store'
import { getApp } from '@/lib/registry'
import { spaAnchorProps } from '@/components/platform/spa-anchor'
import { GITHUB_PROFILE_URL } from '@/lib/site'
import { Check, Copy } from 'lucide-react'
import { cn } from '@/lib/utils'

// Hand-curated: the tools each post actually talks about, so the "mentioned"
// line is an honest pointer into the text, not keyword soup.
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
  'built-for-exam-week': ['flashcards', 'study-planner', 'quiz-generator', 'math-solver', 'citation-generator'],
  'writing-tools-that-read-your-writing': ['char-counter', 'readability', 'diff', 'markdown', 'unicode-inspector'],
  'paperwork-for-a-one-person-business': ['invoice', 'quotation', 'mini-crm', 'expense-tracker', 'resume'],
  'search-that-matches-what-you-meant': ['qr', 'gif', 'vcard', 'json', 'share'],
  'how-the-catalog-is-organized': ['share', 'image', 'json', 'qr', 'calculator'],
  'web-syntax-cheat-sheet': ['html-css-playground', 'json', 'regex', 'sql-playground', 'css-tools'],
  'repeat-rank-my-second-site': ['flashcards', 'study-planner', 'quiz-generator', 'math-solver', 'doc-summarizer'],
  'what-a-website-can-see-about-you': ['device-test', 'html-css-playground'],
  'your-browser-is-a-real-computer': ['sql-playground', 'video-studio', 'ocr-studio', 'bg-remove'],
  'q7-the-thin-shelves': ['pdf-page-numbers', 'pdf-metadata', 'roman-numerals', 'transfer-time', 'color-blind', 'screen-info'],
  'web-scope-instrument-panel-for-your-device': ['screen-info'],
  'llm-api-playground-test-ai-apis-in-the-browser': ['api-tester'],
  'five-more-tools-on-the-shelves': ['contrast-checker', 'bill-split', 'cgpa-percentage', 'sip-growth', 'url-parser'],
  'the-seed-first-five': ['gst-calculator', 'subtitle-shift', 'transcribe', 'utm-builder', 'sun-times'],
}

const INLINE_LINK_RE = /\[([^\]]+)\]\((https?:\/\/[^\s)]+|\/[^\s)]*)\)/g

// Dates: machines keep the ISO string (the <time dateTime> attribute), people
// read "December 16, 2026". English month names on purpose, so the render
// never depends on the visitor's locale settings.
const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

function formatBlogDate(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso)
  return m
    ? `${MONTH_NAMES[Number(m[2]) - 1]} ${Number(m[3])}, ${m[1]}`
    : iso
}

// The pre-2020 byline showed the size of the thing, not a manufactured
// "minutes" estimate: prose word count, code excluded (code is not prose).
function wordCount(post: BlogPost): number {
  const parts: string[] = [post.intro]
  for (const section of post.sections) {
    if (section.quote) parts.push(section.quote)
    if (section.paragraphs) parts.push(...section.paragraphs)
    if (section.list) parts.push(...section.list)
  }
  return parts.join(' ').split(/\s+/).filter(Boolean).length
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

/* ------------------------------------------------------------------ */
/* Code blocks: highlight + copy + scroll affordance.                  */
/* ------------------------------------------------------------------ */

// One tokenizer pass over the RAW source string, emitting React spans —
// never an HTML string, so nothing is injected and React escapes every text
// node it renders. Comment/string/tag/keyword/property is enough for the
// HTML/CSS/JS cheat-sheet samples. Order matters only at the same scan
// position: comments win, then strings, so keywords inside a string or
// comment are never reached.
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
      {/* 44px target, always visible — hover-only affordances do not exist on
          touch screens. */}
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
      <pre
        ref={preRef}
        className="overflow-x-auto rounded-lg border bg-muted/40 p-4 font-mono text-[13px] leading-relaxed text-foreground/90"
      >
        <code>{highlightCode(code)}</code>
      </pre>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 right-0 w-10 rounded-r-lg bg-gradient-to-r from-transparent to-card"
      />
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* The essay page.                                                     */
/* ------------------------------------------------------------------ */

export function PostView({ slug }: { slug: string }) {
  const navigate = usePlatform((s) => s.navigate)
  const post = getPost(slug)

  if (!post) {
    // Soft-miss branch: a plain list of what exists, same typographic voice
    // as the essay pages themselves.
    return (
      <article className="mx-auto w-full max-w-2xl px-4 py-12 sm:py-16">
        <h1 className="font-serif text-[clamp(1.9rem,4.5vw,2.5rem)] font-bold tracking-tight">
          I could not find that post
        </h1>
        <p className="mt-4 max-w-[62ch] font-serif text-[16.5px] leading-[1.7] text-muted-foreground">
          The address is wrong, or the essay moved. Everything I have published
          is listed on the{' '}
          <a
            {...spaAnchorProps('/blog', () => navigate({ name: 'blog' }))}
            className="text-primary underline decoration-primary/40 underline-offset-2 hover:decoration-primary"
          >
            blog index
          </a>
          , newest first.
        </p>
      </article>
    )
  }

  const idx = POSTS.findIndex((p) => p.slug === post.slug)
  const newer = idx > 0 ? POSTS[idx - 1] : undefined
  const older = idx < POSTS.length - 1 ? POSTS[idx + 1] : undefined

  // The tools this essay actually talks about, as a plain sentence of links.
  // Icons and badges belong on product pages; here the name is the link.
  const mentioned: Array<{ href: string; label: string }> = (
    POST_TOOL_LINKS[post.slug] ?? []
  )
    .map((id) => getApp(id))
    .filter((a): a is NonNullable<typeof a> => a != null && a.status === 'live')
    .slice(0, 6)
    .map((a) => ({ href: `/${a.id}`, label: a.name }))

  const words = wordCount(post)

  return (
    <article className="mx-auto w-full max-w-[42rem] px-4 py-12 sm:py-16">
      <nav aria-label="Back to the blog index">
        <a
          {...spaAnchorProps('/blog', () => navigate({ name: 'blog' }))}
          className="text-sm text-muted-foreground underline-offset-2 transition-colors hover:text-foreground hover:underline"
        >
          ← All essays
        </a>
      </nav>

      {/* Header: title, byline, hairline. Nothing else. */}
      <header className="mt-8 border-b border-foreground/15 pb-8">
        <h1 className="font-serif text-[clamp(1.95rem,4.8vw,2.6rem)] font-bold leading-[1.15] tracking-tight text-pretty">
          {post.title}
        </h1>
        <p className="mt-4 text-[14px] text-muted-foreground">
          <span className="font-medium text-foreground/80">Harsh Vardhan</span>
          <span>, </span>
          <time dateTime={post.date}>{formatBlogDate(post.date)}</time>
          <span>, </span>
          <span className="tabular-nums">{words.toLocaleString('en-US')} words</span>
        </p>
      </header>

      {/* Body: one serif column at a book measure. The lede runs larger, the
          way print essays have always set their first paragraph. */}
      <div className="mt-8 font-serif">
        <p className="text-[19px] leading-[1.6] text-foreground sm:text-[20px]">
          <InlineText text={post.intro} />
        </p>

        {post.sections.map((section, i) => (
          <section key={i}>
            {section.heading && (
              <h2 className="mb-4 mt-12 font-serif text-[1.4rem] font-bold leading-snug tracking-tight">
                {section.heading}
              </h2>
            )}
            {section.quote && (
              <blockquote className="my-7 border-l-2 border-foreground/25 pl-5 text-[19px] italic leading-relaxed text-foreground/80">
                {section.quote}
              </blockquote>
            )}
            <div className={cn('space-y-4', !section.heading && 'mt-8')}>
              {section.paragraphs?.map((p, j) => (
                <p
                  key={j}
                  className="text-pretty text-[16.5px] leading-[1.75] text-foreground sm:text-[17px]"
                >
                  <InlineText text={p} />
                </p>
              ))}
              {section.code?.map((block, k) => (
                <div key={k} className="mt-5">
                  <CodeBlock code={block} />
                </div>
              ))}
              {section.list && (
                <ul className="mt-4 list-disc space-y-2 pl-6">
                  {section.list.map((item, j) => {
                    const inline = <InlineText text={item} />
                    return (section.listStyle ?? 'mono') === 'mono' ? (
                      <li key={j} className="font-mono text-[13.5px] leading-relaxed text-foreground/90">
                        {inline}
                      </li>
                    ) : (
                      <li
                        key={j}
                        className="text-pretty text-[16.5px] leading-[1.75] text-foreground sm:text-[17px]"
                      >
                        {inline}
                      </li>
                    )
                  })}
                </ul>
              )}
            </div>
          </section>
        ))}
      </div>

      {/* End matter: pager, the tools the essay names, the writer. The three
          things a reader at the bottom of a post has always needed. */}
      <footer className="mt-14 space-y-8 border-t border-foreground/15 pt-8">
        {(newer || older) && (
          <nav aria-label="Essay pager" className="grid gap-6 sm:grid-cols-2">
            {newer ? (
              <div>
                <p className="text-[13px] text-muted-foreground">Newer</p>
                <a
                  {...spaAnchorProps(`/blog/${newer.slug}`, () =>
                    navigate({ name: 'post', slug: newer.slug }),
                  )}
                  className="mt-1 block font-serif font-bold leading-snug underline-offset-[3px] decoration-foreground/30 hover:underline"
                >
                  ← {newer.title}
                </a>
              </div>
            ) : (
              <span aria-hidden="true" />
            )}
            {older && (
              <div className="sm:text-right">
                <p className="text-[13px] text-muted-foreground">Older</p>
                <a
                  {...spaAnchorProps(`/blog/${older.slug}`, () =>
                    navigate({ name: 'post', slug: older.slug }),
                  )}
                  className="mt-1 block font-serif font-bold leading-snug underline-offset-[3px] decoration-foreground/30 hover:underline"
                >
                  {older.title}
                </a>
              </div>
            )}
          </nav>
        )}

        {mentioned.length > 0 && (
          <p className="text-[14.5px] leading-relaxed text-muted-foreground">
            <span className="font-medium text-foreground/80">Mentioned in this essay: </span>
            {mentioned.map((tool, i) => (
              <span key={tool.href}>
                {i > 0 && <span aria-hidden="true">, </span>}
                <a
                  {...spaAnchorProps(tool.href, () => {
                    const view = parsePath(tool.href)
                    if (view) navigate(view)
                  })}
                  className="underline decoration-foreground/30 underline-offset-2 transition-colors hover:decoration-foreground hover:text-foreground"
                >
                  {tool.label}
                </a>
              </span>
            ))}
            .
          </p>
        )}

        <p className="max-w-[58ch] font-serif text-[15.5px] italic leading-relaxed text-muted-foreground">
          Harsh Vardhan builds the software described here. The feeds live at{' '}
          <a
            href="/atom.xml"
            target="_blank"
            rel="noopener noreferrer"
            className="underline decoration-foreground/30 underline-offset-2 hover:decoration-foreground"
          >
            RSS
          </a>
          , the longer story at{' '}
          <a
            {...spaAnchorProps('/about', () => navigate({ name: 'about' }))}
            className="underline decoration-foreground/30 underline-offset-2 hover:decoration-foreground"
          >
            about
          </a>
          , and the code at{' '}
          <a
            href={GITHUB_PROFILE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="underline decoration-foreground/30 underline-offset-2 hover:decoration-foreground"
          >
            GitHub
          </a>
          .
        </p>
      </footer>
    </article>
  )
}
