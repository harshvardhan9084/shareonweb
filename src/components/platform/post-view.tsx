'use client'

// /blog/<slug> — one essay, rendered from src/lib/blog.ts (the same source
// the server page uses for its Article JSON-LD).

import { Button } from '@/components/ui/button'
import { ContentShell, ProseH2, ProseP, ProseUL } from '@/components/platform/content-shell'
import { POSTS, getPost } from '@/lib/blog'
import { RelatedBox, type RelatedEntry } from '@/components/platform/related-box'
import { usePlatform } from '@/lib/store'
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

      <RelatedBox title="Tools this post talks about" links={toolLinks} columns={3} />
      <RelatedBox title="Similar articles" links={otherPosts} columns={3} />
    </ContentShell>
  )
}
