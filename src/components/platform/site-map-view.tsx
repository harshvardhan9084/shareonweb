'use client'

// /sitemap — the human-readable directory: every page, every tool grouped by
// category with its purpose, every post. Each entry is a real anchor (the
// address bar shows the path on hover, right-click offers open-in-new-tab,
// plain clicks stay in the SPA). Live sessions are deliberately absent — they
// are ephemeral codes, not pages. The path→view mapping is exhaustive over
// CONTENT_PATHS, so the compiler fails if a page is added without an entry.

import { ContentShell, ProseH2, ProseP, ProseMeta } from '@/components/platform/content-shell'
import { CONTENT_PATHS, usePlatform, type View } from '@/lib/store'
import { CATEGORIES, appsByCategory } from '@/lib/registry'
import { POSTS } from '@/lib/blog'
import { spaAnchorProps } from '@/components/platform/spa-anchor'
import { navigateView } from '@/lib/store'

// One explicit map per CONTENT_PATHS entry: label, one-line purpose, and the
// View to navigate to. Record over the literal union forces exhaustiveness.
const PAGE_DIRECTORY: Record<
  (typeof CONTENT_PATHS)[number],
  { label: string; desc: string; view: View }
> = {
  '/themes': { label: 'Themes', desc: 'The catalog sorted by the job: one page per working theme', view: { name: 'themes' } },
  '/tools': { label: 'Tool directory', desc: 'Every tool on one page, grouped by shelf, each at its own URL', view: { name: 'tools' } },
  '/about': { label: 'About', desc: 'What the product is and who builds it', view: { name: 'about' } },
  '/how-to-use': { label: 'How to use', desc: 'First tool, first session, keyboard-first navigation', view: { name: 'how-to-use' } },
  '/help': { label: 'Help', desc: 'Codes, connections, relays and permissions, answered', view: { name: 'help' } },
  '/blog': { label: 'Blog', desc: 'How the product works and why it is built this way', view: { name: 'blog' } },
  '/changelog': { label: 'Changelog', desc: 'Everything that shipped, dated from the git history', view: { name: 'changelog' } },
  '/roadmap': { label: 'Roadmap', desc: 'What is planned and what just shipped', view: { name: 'roadmap' } },
  '/rate': { label: 'Rate', desc: 'Give a rating, kept on your device only', view: { name: 'rate' } },
  '/feature-request': { label: 'Request a tool', desc: 'Ask for any tool or feature. The developer builds it', view: { name: 'feature-request' } },
  '/contact': { label: 'Contact', desc: 'Reach me directly: the issue tracker is the inbox', view: { name: 'contact' } },
  '/security': { label: 'Security', desc: 'The security model and the disclosure path', view: { name: 'security' } },
  '/accessibility': { label: 'Accessibility', desc: 'The accessibility statement and keyboard map', view: { name: 'accessibility' } },
  '/press': { label: 'Press kit', desc: 'Palette, mark, name and type for writing about the product', view: { name: 'press' } },
  '/pricing': { label: 'Pricing', desc: 'The whole price list: everything is free', view: { name: 'pricing' } },
  '/status': { label: 'Status', desc: 'A live relay check run from your browser', view: { name: 'status' } },
  '/sitemap': { label: 'Sitemap', desc: 'This directory', view: { name: 'site-map' } },
  '/privacy': { label: 'Privacy', desc: 'Every byte that moves, listed plainly', view: { name: 'privacy' } },
  '/terms': { label: 'Terms', desc: 'Plain-language terms of use', view: { name: 'terms' } },
  '/links': { label: 'My links elsewhere', desc: 'My story and every project I have made public', view: { name: 'links' } },
  '/search-visibility': { label: 'How this site ranks in search', desc: 'What AEO, GEO, AIO and SXO mean on this site', view: { name: 'search-visibility' } },
}

export function SiteMapView() {
  const navigate = usePlatform((s) => s.navigate)
  const openApp = usePlatform((s) => s.openApp)

  return (
    <ContentShell
      eyebrow="Sitemap"
      title="Every page on ShareOnWeb, in one list"
      description="A directory for people: the flat pages, the full tool catalog grouped by what each section is for, and the writing. Live session rooms are not listed. They are six-character codes that expire, not pages."
    >
      <div className="space-y-4">
        <ProseH2>Pages</ProseH2>
        <ul className="divide-y overflow-hidden rounded-xl border bg-card">
          {CONTENT_PATHS.map((path) => {
            const page = PAGE_DIRECTORY[path]
            return (
              <li key={path}>
                <a
                  {...spaAnchorProps(path, () => navigate(page.view))}
                  className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-4 py-3 transition-colors hover:bg-accent/60 focus-visible:outline-2 focus-visible:outline-ring motion-reduce:transition-none"
                >
                  <span className="text-sm font-medium">{page.label}</span>
                  <span className="min-w-0 flex-1 text-right text-xs text-muted-foreground sm:text-left">
                    {page.desc}
                  </span>
                  <span className="font-mono text-[11px] text-muted-foreground">{path}</span>
                </a>
              </li>
            )
          })}
        </ul>
      </div>

      <div className="space-y-4">
        <ProseH2>Working themes</ProseH2>
        <ProseP>
          Each theme has its own page: intro, every tool in it, and the adjacent themes.
        </ProseP>
        <ul className="grid gap-2 sm:grid-cols-2">
          {CATEGORIES.map((c) => (
            <li key={c.id}>
              <a
                {...spaAnchorProps(`/themes/${c.id}`, () => navigateView(`/themes/${c.id}`))}
                className="flex items-baseline justify-between gap-3 rounded-lg border bg-card px-4 py-2.5 transition-colors hover:bg-accent/60 focus-visible:outline-2 focus-visible:outline-ring motion-reduce:transition-none"
              >
                <span className="text-sm font-medium">{c.label}</span>
                <span className="font-mono text-[11px] text-muted-foreground">/themes/{c.id}</span>
              </a>
            </li>
          ))}
        </ul>
      </div>

      <div className="space-y-4">
        <ProseH2>Tools</ProseH2>
        <ProseP>
          Grouped the way the catalog is grouped: by the job, not the technology.
        </ProseP>
        <div className="space-y-6">
          {CATEGORIES.map((category) => {
            const apps = appsByCategory(category.id)
            if (apps.length === 0) return null
            return (
              <div key={category.id} className="space-y-2.5">
                <div>
                  <p className="text-sm font-semibold">{category.label}</p>
                  <p className="text-xs text-muted-foreground">{category.purpose}</p>
                </div>
                <ul className="grid gap-1.5 sm:grid-cols-2 lg:grid-cols-3">
                  {apps.map((app) =>
                    app.status === 'live' ? (
                      <li key={app.id}>
                        <a
                          {...spaAnchorProps(`/${app.id}`, () => openApp(app.id))}
                          className="flex items-baseline gap-2 rounded-lg border bg-card px-3 py-2 text-sm transition-colors hover:bg-accent/60 focus-visible:outline-2 focus-visible:outline-ring motion-reduce:transition-none"
                        >
                          <span className="font-medium">{app.name}</span>
                          <span className="font-mono text-[10px] text-muted-foreground">/{app.id}</span>
                        </a>
                      </li>
                    ) : (
                      <li
                        key={app.id}
                        className="flex items-baseline gap-2 rounded-lg border border-dashed bg-card px-3 py-2 text-sm"
                      >
                        <span className="text-muted-foreground">{app.name}</span>
                        <span className="text-xs text-muted-foreground">
                          planned
                        </span>
                      </li>
                    ),
                  )}
                </ul>
              </div>
            )
          })}
        </div>
      </div>

      <div className="space-y-4">
        <ProseH2>Writing</ProseH2>
        <ul className="divide-y overflow-hidden rounded-xl border bg-card">
          {POSTS.map((post) => (
            <li key={post.slug}>
              <a
                {...spaAnchorProps(`/blog/${post.slug}`, () =>
                  navigate({ name: 'post', slug: post.slug }),
                )}
                className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-4 py-3 transition-colors hover:bg-accent/60 focus-visible:outline-2 focus-visible:outline-ring motion-reduce:transition-none"
              >
                <span className="text-sm font-medium">{post.title}</span>
                <span className="font-mono text-[11px] text-muted-foreground">
                  <time dateTime={post.date}>{post.date}</time>
                </span>
              </a>
            </li>
          ))}
        </ul>
      </div>

      <ProseMeta>
        {CATEGORIES.length} sections hold the catalog. Machine-readable
        versions: <span className="font-mono">/sitemap.xml</span> (an index over{' '}
        <span className="font-mono">/sitemap-pages.xml</span>,{' '}
        <span className="font-mono">/sitemap-posts.xml</span> and{' '}
        <span className="font-mono">/sitemap-images.xml</span>) and{' '}
        <span className="font-mono">/llms.txt</span> for answer engines.
      </ProseMeta>
    </ContentShell>
  )
}
