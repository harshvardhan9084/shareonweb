'use client'

// /roadmap — real data only. The "planned" list is whatever the registry
// marks as not-yet-live (grouped by category, name + tagline, nothing
// invented); "shipped recently" is the three newest entries from the
// changelog, which is itself derived from the git history. No fake dates, no
// progress bars, no promises — the honesty note says why.

import { Button } from '@/components/ui/button'
import { ContentShell, ProseH2, ProseP, ProseMeta } from '@/components/platform/content-shell'
import { SITE_RELATED } from '@/lib/related-links'
import { usePlatform } from '@/lib/store'
import { spaAnchorProps } from '@/components/platform/spa-anchor'
import { APPS, CATEGORIES, appsByCategory } from '@/lib/registry'
import { CHANGELOG } from '@/lib/changelog'
import { Lightbulb, Sparkles } from 'lucide-react'

export function RoadmapView() {
  const navigate = usePlatform((s) => s.navigate)

  // Real data only: nothing enters this page that is not in the registry or
  // the changelog.
  const planned = APPS.filter((a) => a.status !== 'live')
  const plannedByCategory = CATEGORIES.map((c) => ({
    category: c,
    apps: appsByCategory(c.id).filter((a) => a.status !== 'live'),
  })).filter((g) => g.apps.length > 0)
  const shipped = CHANGELOG.slice(0, 3)

  return (
    <ContentShell
      related={SITE_RELATED["roadmap"]}
      eyebrow="Roadmap"
      title="What is next, and what just shipped"
      description="This page reads straight from the registry and the changelog — the same data the catalog and the release notes use. If it is not listed here, it is not planned on paper either."
    >
      <div className="space-y-4">
        <ProseH2>Planned</ProseH2>
        {planned.length === 0 ? (
          <div className="rounded-xl border bg-card p-5">
            <div className="flex items-start gap-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10">
                <Sparkles className="size-4.5 text-primary" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-medium">Nothing is currently marked planned.</p>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                  The registry counts exactly what is live, and a tool enters the
                  catalog only when it passes the whole shipping checklist — there
                  is no staging drawer, no beta tab, no hidden list. The next thing
                  to ship is whatever clears that bar first.
                </p>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {plannedByCategory.map((group) => (
              <div key={group.category.id} className="space-y-2.5">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-primary">
                  {group.category.label}
                </p>
                <ul className="space-y-2">
                  {group.apps.map((app) => (
                    <li
                      key={app.id}
                      className="rounded-xl border bg-card px-4 py-3"
                    >
                      <p className="text-sm font-medium">{app.name}</p>
                      <p className="mt-0.5 text-sm leading-relaxed text-muted-foreground">
                        {app.tagline}
                      </p>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
        <ProseP>
          Planned is not a promise. Sequencing follows the intention-first rule the
          whole catalog is built on: a tool ships when its real use is clear and it
          can pass every gate, not when a date on a page says so. There are no
          percentages here because progress bars on roadmaps are theater.
        </ProseP>
      </div>

      <div className="space-y-4">
        <ProseH2>Shipped recently</ProseH2>
        <p className="text-sm text-muted-foreground">
          The three newest entries from the{' '}
          <a
            {...spaAnchorProps('/changelog', () => navigate({ name: 'changelog' }))}
            className="font-medium text-foreground underline decoration-border underline-offset-4 hover:decoration-foreground focus-visible:outline-2 focus-visible:outline-ring"
          >
            changelog
          </a>
          , dated from the repository history:
        </p>
        <ol className="space-y-5">
          {shipped.map((entry) => (
            <li key={entry.date + entry.title} className="rounded-xl border bg-card p-4">
              <p className="font-mono text-xs text-muted-foreground">
                <time dateTime={entry.date}>{entry.date}</time>
              </p>
              <h3 className="mt-1 font-display text-base font-semibold tracking-[-0.01em]">
                {entry.title}
              </h3>
              <ul className="mt-2 space-y-1.5">
                {entry.items.map((item, i) => (
                  <li
                    key={i}
                    className="flex gap-2.5 text-sm leading-relaxed text-muted-foreground"
                  >
                    <span
                      className="mt-[0.5rem] size-1 shrink-0 rounded-full bg-primary/60"
                      aria-hidden="true"
                    />
                    <span className="text-pretty">{item}</span>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
      </div>

      <div className="space-y-4">
        <ProseH2>Steer what ships next</ProseH2>
        <ProseP>
          The catalog grows around real intentions — phrases people actually type
          when stuck. The strongest way to get something on this page is to
          describe the job you want done.
        </ProseP>
        <div className="flex flex-wrap gap-2.5">
          <Button asChild>
            <a
              {...spaAnchorProps('/feature-request', () => navigate({ name: 'feature-request' }))}
            >
              <Lightbulb className="size-4" aria-hidden="true" /> Suggest a feature
            </a>
          </Button>
        </div>
      </div>

      <ProseMeta>
        {planned.length === 0
          ? 'Registry snapshot: every tool is live today. Changelog entries are dated from the git history — nothing on this page is invented.'
          : `${planned.length} tool${planned.length === 1 ? '' : 's'} currently marked planned. Changelog entries are dated from the git history — nothing on this page is invented.`}
      </ProseMeta>
    </ContentShell>
  )
}
