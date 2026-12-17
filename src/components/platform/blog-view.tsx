'use client'

// /blog — the index of the essays, built like the front page of a personal
// blog: a serif masthead, a chronological stream, hairlines between entries.
// Titles are the links. There are no cards, no arrows, no chips.

import { SITE_NAME } from '@/lib/site'
import { POSTS } from '@/lib/blog'
import { usePlatform } from '@/lib/store'
import { spaAnchorProps } from '@/components/platform/spa-anchor'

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

// Group headers spell the month out ("December 2026") — a chapter heading,
// not another timestamp. POSTS is newest-first, so grouping walks it in
// order and never re-sorts.
const MONTH_GROUPS: Array<{ label: string; posts: typeof POSTS }> = (() => {
  const groups: Array<{ label: string; posts: typeof POSTS }> = []
  for (const post of POSTS) {
    const m = /^(\d{4})-(\d{2})/.exec(post.date)
    const label = m ? `${MONTH_NAMES[Number(m[2]) - 1]} ${m[1]}` : 'Earlier'
    const last = groups[groups.length - 1]
    if (last && last.label === label) last.posts.push(post)
    else groups.push({ label, posts: [post] })
  }
  return groups
})()

export function BlogView() {
  const navigate = usePlatform((s) => s.navigate)

  return (
    <article className="mx-auto w-full max-w-2xl px-4 py-12 sm:py-16">
      {/* Masthead: a name, a line from the writer, and the feed. The three
          things every personal blog front page has always carried. */}
      <header className="border-b border-foreground/15 pb-8">
        <h1 className="font-serif text-[clamp(2.1rem,5vw,2.9rem)] font-bold leading-tight tracking-tight">
          Blog
        </h1>
        <p className="mt-3 font-serif text-[17px] italic leading-relaxed text-muted-foreground">
          Essays by Harsh Vardhan, who builds {SITE_NAME}: privacy, the
          browser, small software, and the sibling projects.
        </p>
        <p className="mt-4 text-sm text-muted-foreground">
          <a
            href="/atom.xml"
            target="_blank"
            rel="noopener noreferrer"
            className="underline decoration-foreground/30 underline-offset-2 transition-colors hover:decoration-foreground"
          >
            RSS
          </a>
          <span aria-hidden="true"> · </span>
          <span className="tabular-nums">{POSTS.length} essays, newest first</span>
        </p>
      </header>

      {/* The stream: date, title, excerpt, hairline. The title is the link;
          nothing else needs to be. */}
      {MONTH_GROUPS.map((group) => (
        <section key={group.label} aria-label={group.label} className="mt-10">
          <h2 className="font-serif text-[13px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
            {group.label}
          </h2>
          <div className="mt-2 divide-y divide-foreground/10">
            {group.posts.map((post) => (
              <article key={post.slug} className="py-7">
                <p className="text-[13px] text-muted-foreground">
                  <time dateTime={post.date}>{formatBlogDate(post.date)}</time>
                </p>
                <h3 className="mt-1.5 font-serif text-[1.5rem] font-bold leading-snug tracking-tight">
                  <a
                    {...spaAnchorProps(`/blog/${post.slug}`, () =>
                      navigate({ name: 'post', slug: post.slug }),
                    )}
                    className="text-foreground underline-offset-[3px] decoration-foreground/30 hover:underline focus-visible:underline"
                  >
                    {post.title}
                  </a>
                </h3>
                <p className="mt-2 font-serif text-[15.5px] leading-[1.65] text-muted-foreground line-clamp-3">
                  {post.description}
                </p>
              </article>
            ))}
          </div>
        </section>
      ))}

      {/* The sign-off: who writes this, where to find the person. */}
      <footer className="mt-14 border-t border-foreground/15 pt-7">
        <p className="max-w-[62ch] font-serif text-[15.5px] italic leading-relaxed text-muted-foreground">
          I am Harsh Vardhan. Everything here is written by me about software I
          build and use, including the tools on{' '}
          <a
            {...spaAnchorProps('/', () => navigate({ name: 'home' }))}
            className="underline decoration-foreground/30 underline-offset-2 hover:decoration-foreground"
          >
            this site
          </a>{' '}
          and a few sibling projects. You can find me on{' '}
          <a
            href="https://github.com/harshvardhan9084"
            target="_blank"
            rel="noopener noreferrer"
            className="underline decoration-foreground/30 underline-offset-2 hover:decoration-foreground"
          >
            GitHub
          </a>{' '}
          or read the{' '}
          <a
            {...spaAnchorProps('/about', () => navigate({ name: 'about' }))}
            className="underline decoration-foreground/30 underline-offset-2 hover:decoration-foreground"
          >
            longer about page
          </a>
          .
        </p>
      </footer>
    </article>
  )
}
