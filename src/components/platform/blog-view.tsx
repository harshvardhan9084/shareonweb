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

function formatBlogDate(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso)
  return m ? `${Number(m[3])} ${MONTHS[Number(m[2]) - 1]} ${m[1]}` : iso
}

export function BlogView() {
  const navigate = usePlatform((s) => s.navigate)

  return (
    <ContentShell
      related={SITE_RELATED["blog"]}
      eyebrow="Blog"
      title="How this thing is built, and why"
      description="Short, honest essays about the decisions behind the product — architecture, navigation, and the way tools ship. No growth hacks, no filler."
    >
      <div className="space-y-4">
        {POSTS.map((post) => (
          <a
            key={post.slug}
            {...spaAnchorProps(`/blog/${post.slug}`, () =>
              navigate({ name: 'post', slug: post.slug }),
            )}
            className="group flex flex-col rounded-xl border bg-card p-5 transition-colors hover:bg-accent/60 focus-visible:outline-2 focus-visible:outline-ring motion-reduce:transition-none"
          >
            {/* Meta on its own line under the title (audit #3): inline after
                the title it dangled ragged on long titles; stacked it reads
                the same on every viewport. */}
            <h2 className="font-display text-lg font-semibold tracking-[-0.01em]">
              {post.title}
            </h2>
            <span className="mt-1.5 block text-xs text-muted-foreground">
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
      </div>
      <ProseMeta>
        Each post also lives at its own address (/blog/&lt;slug&gt;) with its own
        structured data — same doctrine as the tools.
      </ProseMeta>
    </ContentShell>
  )
}
