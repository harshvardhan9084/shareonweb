'use client'

// The theme page (/themes/<id>) — the working theme's own page (owner
// directive, R12: "the footer 'sections' clicks should open that category's
// own page"). One page per working theme: the theme's intro in my voice,
// every tool in the theme as a real card, the adjacent themes ("Similar
// themes"), the latest reads, and the request invitation — because a theme
// page is exactly where someone realizes the theme they need is missing.

import { useMemo } from 'react'
import { AppIcon } from '@/components/platform/app-icon'
import { RelatedBox, type RelatedEntry } from '@/components/platform/related-box'
import { spaAnchorProps } from '@/components/platform/spa-anchor'
import { navigateView, usePlatform } from '@/lib/store'
import { CATEGORIES, getCategory, appsByCategory, getLiveApps, type AppDef } from '@/lib/registry'
import { POSTS } from '@/lib/blog'
import { SITE_TAGLINE, SITE_NAME, LIVE_TOOL_COUNT } from '@/lib/site'
import { ArrowRight, ArrowUpRight, Clock, Zap, Users, Server } from 'lucide-react'

function ToolCard({ app }: { app: AppDef }) {
  const navigate = usePlatform((s) => s.navigate)
  const isSession = app.kind !== 'instant'
  return (
    <a
      {...spaAnchorProps(`/${app.id}`, () => navigate({ name: 'app', appId: app.id }))}
      className="group flex h-full flex-col rounded-xl border bg-card p-4 transition-colors hover:bg-accent/50 focus-visible:outline-2 focus-visible:outline-ring motion-reduce:transition-none"
    >
      <div className="flex items-center gap-2.5">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10">
          <AppIcon name={app.icon} className="size-4.5 text-primary" aria-hidden="true" />
        </span>
        <span className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-2">
          <span className="truncate text-sm font-semibold">{app.name}</span>
          <span
            className="flex shrink-0 items-center gap-1 rounded-full bg-muted px-1.5 py-0.5 text-xs font-medium text-muted-foreground"
            title={
              isSession
                ? 'Live session between devices'
                : app.serverAssisted
                  ? 'One step runs on the server — the tool page says what is sent'
                  : 'Runs on this device'
            }
          >
            {isSession ? (
              <>
                <Users className="size-3" aria-hidden="true" /> live
              </>
            ) : app.serverAssisted ? (
              <>
                <Server className="size-3" aria-hidden="true" /> server-assisted
              </>
            ) : (
              <>
                <Zap className="size-3" aria-hidden="true" /> on-device
              </>
            )}
          </span>
        </span>
      </div>
      <span className="mt-2 block text-xs leading-relaxed text-muted-foreground">
        {app.tagline}
      </span>
      <span className="mt-auto flex items-center gap-1 pt-3 text-xs font-medium text-primary">
        Open {app.name}
        <ArrowUpRight className="size-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 motion-reduce:transition-none" aria-hidden="true" />
      </span>
    </a>
  )
}

export function CategoryView({ categoryId }: { categoryId: string }) {
  const navigate = usePlatform((s) => s.navigate)
  const cat = getCategory(categoryId as never)
  const apps = useMemo(
    () => appsByCategory(cat.id).filter((a) => a.status === 'live'),
    [cat.id],
  )
  const sessionCount = apps.filter((a) => a.kind !== 'instant').length
  const instantApps = apps.filter((a) => a.kind === 'instant')
  const serverAssistedCount = instantApps.filter((a) => a.serverAssisted).length
  const onDeviceCount = instantApps.length - serverAssistedCount

  // Similar categories: the hand-curated adjacent categories.
  const similarThemes: RelatedEntry[] = (cat.related ?? [])
    .map((id) => getCategory(id))
    .filter(Boolean)
    .map((c) => ({
      href: `/themes/${c.id}`,
      label: c.label,
      note: c.purpose,
      badge: (() => {
        const n = getLiveApps().filter((a) => a.category === c.id).length
        return `${n} ${n === 1 ? 'tool' : 'tools'}`
      })(),
      icon: <AppIcon name={c.icon} className="size-4" aria-hidden="true" />,
    }))

  // The latest reads — honest labeling (this page does not pretend a curated
  // match; it links the blog, which is where the theme's how-tos live).
  const reads: RelatedEntry[] = POSTS.slice(0, 3).map((p) => ({
    href: `/blog/${p.slug}`,
    label: p.title,
    note: p.description.slice(0, 120),
    icon: <Clock className="size-4" aria-hidden="true" />,
    badge: `${p.readingMinutes} min`,
  }))

  return (
    <article className="mx-auto w-full max-w-6xl px-4 py-12 sm:py-16">
      <a
        {...spaAnchorProps('/themes', () => navigate({ name: 'themes' }))}
        className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
      >
        ← All themes
      </a>
      <p className="mt-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-primary">
        Theme · {cat.label}
      </p>
      <h1 className="mt-2 font-display text-[clamp(1.9rem,4vw,2.6rem)] font-semibold leading-tight tracking-[-0.02em]">
        {cat.label} — {apps.length} {apps.length === 1 ? 'tool' : 'tools'} on ShareOnWeb
      </h1>
      <p className="mt-2 text-sm font-medium text-muted-foreground">{SITE_TAGLINE}</p>
      <p className="mt-3 sm:mt-4 max-w-[70ch] text-pretty leading-relaxed text-muted-foreground">
        {cat.intro ?? cat.purpose}
      </p>
      <p className="mt-2 sm:mt-3 max-w-[70ch] text-sm leading-relaxed text-muted-foreground">
        {cat.purpose}. {sessionCount} of them open live sessions between devices;{' '}
        {onDeviceCount} run entirely on your own device
        {serverAssistedCount > 0
          ? `; ${serverAssistedCount} make one named server stop — their pages say what is sent`
          : ''}
        . Not here? The catalog is{' '}
        {LIVE_TOOL_COUNT} tools and growing —{' '}
        <a
          {...spaAnchorProps('/feature-request', () => navigate({ name: 'feature-request' }))}
          className="font-medium text-foreground underline decoration-primary/50 underline-offset-4 hover:decoration-primary focus-visible:outline-2 focus-visible:outline-ring"
        >
          request the tool you need
        </a>{' '}
        and I will build it.
      </p>

      <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {apps.map((a) => (
          <ToolCard key={a.id} app={a} />
        ))}
      </div>

      <RelatedBox title="Similar categories" links={similarThemes} columns={3} />
      <RelatedBox title="From the blog" links={reads} columns={3} />

      <section className="mt-10 rounded-xl border bg-muted/40 p-6" aria-label="Request a tool">
        <h2 className="font-display text-lg font-semibold tracking-[-0.01em]">
          Missing something in {cat.label}?
        </h2>
        <p className="mt-2 max-w-[65ch] text-sm leading-relaxed text-muted-foreground">
          Tell me the job you are trying to get done. ShareOnWeb is not limited to the{' '}
          {LIVE_TOOL_COUNT} tools it has today — describe what should exist and I will build it
          into the right theme, free, in the open.
        </p>
        <button
          onClick={() => navigate({ name: 'feature-request' })}
          className="mt-4 inline-flex h-10 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-ring"
        >
          Request a tool or feature
          <ArrowRight className="size-4" aria-hidden="true" />
        </button>
      </section>

      <p className="mt-8 text-xs text-muted-foreground">
        {cat.label} is one of {CATEGORIES.length} categories on {SITE_NAME}. See them all
        on{' '}
        <a
          {...spaAnchorProps('/themes', () => navigate({ name: 'themes' }))}
          className="font-medium text-foreground underline decoration-primary/50 underline-offset-4 hover:decoration-primary focus-visible:outline-2 focus-visible:outline-ring"
        >
          the categories page
        </a>{' '}
        — or in the footer under Sections, or the header&apos;s Categories menu.
      </p>
    </article>
  )
}
