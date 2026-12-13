'use client'

// /blog/<slug> — one essay, rendered from src/lib/blog.ts (the same source
// the server page uses for its Article JSON-LD). R30: paragraphs, list items
// and the intro may carry Markdown-style [label](/path) inline links —
// internal paths navigate in-app through parsePath, https:// links (repeatrank.com,
// the GitHub profile) open in a new tab; sections may carry code blocks; lists
// render mono (shortcut sheets) or plain (prose bullets) via listStyle.

import type { ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { ContentShell, ProseH2, ProseP, ProseUL } from '@/components/platform/content-shell'
import { POSTS, getPost } from '@/lib/blog'
import { RelatedBox, type RelatedEntry } from '@/components/platform/related-box'
import { usePlatform, parsePath } from '@/lib/store'
import { getApp } from '@/lib/registry'
import { AppIcon } from '@/components/platform/app-icon'
import { spaAnchorProps } from '@/components/platform/spa-anchor'
import { ArrowLeft, ArrowRight, Clock } from 'lucide-react'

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

export function PostView({ slug }: { slug: string }) {
  const navigate = usePlatform((s) => s.navigate)
  const post = getPost(slug)

  if (!post) {
    return (
      <ContentShell
        eyebrow="Blog"
        title="That post does not exist"
        description="The slug is wrong, or the post was renamed. The index below lists everything that does exist."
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
  // articles. Other posts land here as you read further down the page.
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
  const otherPosts: RelatedEntry[] = POSTS.filter((p) => p.slug !== post.slug)
    .slice(0, 3)
    .map((p) => ({
      href: `/blog/${p.slug}`,
      label: p.title,
      note: p.description,
      icon: <Clock className="size-4" aria-hidden="true" />,
      badge: `${p.readingMinutes} min`,
    }))

  return (
    <ContentShell
      eyebrow={
        <time dateTime={post.date} className="contents">
          {formatBlogDate(post.date)} · {post.readingMinutes} min read
        </time>
      }
      title={post.title}
      description={post.description}
    >
      {/* The intro renders as the lead paragraph — the short description above
          it is the SERP line, and the intro carries the post's own links. */}
      <ProseP className="text-[1.02em] text-foreground/85">
        <InlineText text={post.intro} />
      </ProseP>

      {post.sections.map((section, i) => (
        <section key={i} className="space-y-4">
          {section.heading && <ProseH2>{section.heading}</ProseH2>}
          {section.paragraphs?.map((p, j) => (
            <ProseP key={j}>
              <InlineText text={p} />
            </ProseP>
          ))}
          {section.code?.map((block, k) => (
            <pre
              key={k}
              className="overflow-x-auto rounded-xl border bg-muted/40 p-4 font-mono text-xs leading-relaxed text-foreground/90"
            >
              <code>{block}</code>
            </pre>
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
        </section>
      ))}

      <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-6">
        <Button asChild variant="ghost" className="gap-1.5 px-3">
          <a {...spaAnchorProps('/blog', () => navigate({ name: 'blog' }))}>
            <ArrowLeft className="size-4" aria-hidden="true" /> All posts
          </a>
        </Button>
        <Button asChild variant="outline" className="gap-1.5 bg-transparent">
          <a
            {...spaAnchorProps(`/blog/${next.slug}`, () =>
              navigate({ name: 'post', slug: next.slug }),
            )}
          >
            Next: {next.title.split(':')[0].slice(0, 34)}
            <ArrowRight className="size-4" aria-hidden="true" />
          </a>
        </Button>
      </div>

      <RelatedBox title="Tools this post talks about" links={toolLinks} columns={3} />
      <RelatedBox title="Similar articles" links={otherPosts} columns={3} />
    </ContentShell>
  )
}
