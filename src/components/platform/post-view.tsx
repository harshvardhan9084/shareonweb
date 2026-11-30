'use client'

// /blog/<slug> — one essay, rendered from src/lib/blog.ts (the same source
// the server page uses for its Article JSON-LD).

import { Button } from '@/components/ui/button'
import { ContentShell, ProseH2, ProseP, ProseUL } from '@/components/platform/content-shell'
import { POSTS, getPost } from '@/lib/blog'
import { usePlatform } from '@/lib/store'
import { spaAnchorProps } from '@/components/platform/spa-anchor'
import { ArrowLeft, ArrowRight } from 'lucide-react'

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

  return (
    <ContentShell
      eyebrow={
        <time dateTime={post.date} className="contents">
          {post.date} · {post.readingMinutes} min read
        </time>
      }
      title={post.title}
      description={post.intro}
    >
      {post.sections.map((section, i) => (
        <section key={i} className="space-y-4">
          {section.heading && <ProseH2>{section.heading}</ProseH2>}
          {section.paragraphs?.map((p, j) => (
            <ProseP key={j}>{p}</ProseP>
          ))}
          {section.list && (
            <ProseUL
              items={section.list.map((item, j) => (
                <span key={j} className="font-mono text-[0.925em] text-foreground/90">
                  {item}
                </span>
              ))}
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
    </ContentShell>
  )
}
