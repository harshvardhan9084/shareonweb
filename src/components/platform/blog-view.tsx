'use client'

// /blog — the index of the essays. Cards are real anchors (/blog/<slug>).

import { ContentShell, ProseMeta } from '@/components/platform/content-shell'
import { SITE_RELATED } from '@/lib/related-links'
import { POSTS } from '@/lib/blog'
import { usePlatform } from '@/lib/store'
import { spaAnchorProps } from '@/components/platform/spa-anchor'
import { ArrowRight } from 'lucide-react'

// Dates: machines keep the ISO string (the <time dateTime> attribute), people
// read "13 Dec 2026". English month names on purpose, so the render never
// depends on the visitor's locale settings.
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
// Group headers spell the month out ("December 2026") — a chapter heading,
// not another timestamp.
const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

function formatBlogDate(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso)
  return m ? `${Number(m[3])} ${MONTHS[Number(m[2]) - 1]} ${m[1]}` : iso
}

// Progressive disclosure (22 essays and counting): every anchor stays
// server-rendered in the DOM — nothing is collapsed, hidden, or lazy — but
// the flat run of cards is grouped under quiet month headers, so a long
// chronological list scans instead of blurring. POSTS is newest-first, so
// grouping walks it in order and never re-sorts.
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
    <ContentShell
      related={SITE_RELATED["blog"]}
      eyebrow="Blog"
      title="How this thing is built, and why"
      description="Short, honest essays about the decisions behind the product — architecture, navigation, and the way tools ship. No growth hacks, no filler."
    >
      {/* The index header carries no total — titles lead. Group headers stay
          one quiet meta line so they never compete with the essays. */}
      {MONTH_GROUPS.map((group) => (
        <section key={group.label} aria-label={group.label} className="space-y-4">
          <h2 className="flex items-baseline gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            {group.label}
            {/* Full month name reads as a chapter, not a timestamp. */}
            <span className="font-normal normal-case tracking-normal tabular-nums text-muted-foreground">
              {group.posts.length} {group.posts.length === 1 ? 'essay' : 'essays'}
            </span>
          </h2>
          {group.posts.map((post) => (
            <a
              key={post.slug}
              {...spaAnchorProps(`/blog/${post.slug}`, () =>
                navigate({ name: 'post', slug: post.slug }),
              )}
              className="group flex flex-col rounded-xl border bg-card p-5 transition-colors hover:bg-accent/60 focus-visible:outline-2 focus-visible:outline-ring motion-reduce:transition-none"
            >
              {/* Meta on its own line under the title (audit #3): inline after
                  the title it dangled ragged on long titles; stacked it reads
                  the same on every viewport. Grouped under month headers, the
                  title is an h3 — the month header owns h2 in the outline. */}
              <h3 className="font-display text-lg font-semibold tracking-[-0.01em]">
                {post.title}
              </h3>
              {/* tabular-nums: dates and reading minutes render equal-width
                  digits, so the stacked meta lines align down the column. */}
              <span className="mt-1.5 block text-xs tabular-nums text-muted-foreground">
                <time dateTime={post.date}>{formatBlogDate(post.date)}</time> · {post.readingMinutes} min
              </span>
              {/* Excerpt clamped to two lines (audit #7) so card heights — and
                  the CTA row below, pinned with mt-auto — stop alternating. */}
              <p className="mt-2 line-clamp-2 max-w-[68ch] text-pretty text-sm leading-relaxed text-muted-foreground">
                {post.description}
              </p>
              <span className="mt-auto inline-flex items-center gap-1 pt-3 text-sm font-medium text-foreground decoration-foreground/40 underline-offset-4 group-hover:underline">
                Read the essay
                <ArrowRight
                  className="size-3.5 text-muted-foreground transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none"
                  aria-hidden="true"
                />
              </span>
            </a>
          ))}
        </section>
      ))}
      <ProseMeta>
        Each post also lives at its own address (/blog/&lt;slug&gt;) with its own
        structured data — same doctrine as the tools.
      </ProseMeta>
    </ContentShell>
  )
}
