'use client'

// /themes — the shelf of every working theme (R13, owner directive: "create
// a dedicated '/themes' page too"). Seventeen pages exist at /themes/<id>
// since R23 added the AI theme; this is the page that names them all in one
// breath: one card per theme with its count, its purpose and its neighbors,
// so a visitor can sweep the whole catalog from altitude — and so engines
// see the theme mesh as one document.

import { AppIcon } from '@/components/platform/app-icon'
import { RelatedBox, type RelatedEntry } from '@/components/platform/related-box'
import { spaAnchorProps } from '@/components/platform/spa-anchor'
import { navigateView, usePlatform } from '@/lib/store'
import { APPS, CATEGORIES } from '@/lib/registry'
import { SITE_NAME, SITE_TAGLINE, LIVE_TOOL_COUNT } from '@/lib/site'
import { ArrowRight, ArrowUpRight, Clock, Users, Zap } from 'lucide-react'

export function ThemesIndexView() {
  const navigate = usePlatform((s) => s.navigate)

  // The latest reads — the blog explains the jobs the themes serve.
  const reads: RelatedEntry[] = [
    {
      href: '/feature-request',
      label: 'Request a tool',
      note: `Missing a theme or a tool inside one? Describe the job — the catalog grows around what you need, and every request gets read by me personally.`,
    },
    {
      href: '/how-to-use',
      label: 'How the whole thing works',
      note: 'Three steps, every live session: open, share the code, end it. The two-minute tour of the session layer.',
    },
    {
      href: '/sitemap',
      label: 'Every page on the site',
      note: 'The complete map — themes, tools, reads and the trust pages — if you would rather walk the full index.',
    },
  ]

  return (
    <article className="mx-auto w-full max-w-6xl px-4 py-12 sm:py-16">
      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-primary">
        The catalog at altitude
      </p>
      {/* Visual hierarchy (owner law #1): the counts serve the title, they
          do not compete with it — the heading is the largest thing on the
          page and the numbers sit under it as a quiet tabular caption; each
          theme card carries its own numbers anyway. */}
      <h1 className="mt-2 font-display text-[clamp(1.9rem,4vw,2.6rem)] font-semibold leading-tight tracking-[-0.02em]">
        All themes — sorted by the job
      </h1>
      <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm font-medium tabular-nums text-muted-foreground">
        <span>{CATEGORIES.length} themes</span>
        <span aria-hidden="true">·</span>
        <span>{LIVE_TOOL_COUNT} live tools</span>
      </p>
      <p className="mt-4 text-sm font-medium text-muted-foreground">{SITE_TAGLINE}</p>
      <p className="mt-4 max-w-[70ch] text-pretty leading-relaxed text-muted-foreground">
        Every tool on {SITE_NAME} belongs to one working theme — not a marketing bucket, a
        real job: moving files, meeting someone, making something, checking a number. Each
        theme opens its own page with the tools, the neighbors and the reads. Start with the
        job you have; the theme finds the tool.
      </p>

      <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {CATEGORIES.map((c) => {
          const apps = APPS.filter((a) => a.category === c.id)
          const live = apps.filter((a) => a.status === 'live')
          const liveSessions = live.filter((a) => a.kind !== 'instant').length
          // R19: server-assisted instant tools (the AI tools, og-preview) are
          // not on-device — the shelf label must stay honest.
          const liveInstant = live.filter((a) => a.kind === 'instant' && !a.serverAssisted).length
          return (
            <li key={c.id}>
              <a
                {...spaAnchorProps(`/themes/${c.id}`, () =>
                  navigate({ name: 'category', categoryId: c.id }),
                )}
                className="group flex h-full flex-col rounded-xl border bg-card p-4 transition-colors hover:bg-accent/50 focus-visible:outline-2 focus-visible:outline-ring motion-reduce:transition-none"
                aria-label={`${c.label} theme: ${live.length} live tools`}
              >
                <span className="flex items-center gap-2.5">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10">
                    <AppIcon name={c.icon} className="size-4.5 text-primary" aria-hidden="true" />
                  </span>
                  <span className="min-w-0 flex-1 truncate text-sm font-semibold">{c.label}</span>
                  <span className="shrink-0 rounded-full bg-muted px-2 py-0.5 text-[10px] font-semibold tabular-nums text-muted-foreground">
                    {live.length} live
                  </span>
                </span>
                <span className="mt-2.5 block text-xs leading-relaxed text-muted-foreground">
                  {c.purpose}.
                </span>
                <span className="mt-2.5 flex flex-wrap items-center gap-3 text-[11px] tabular-nums text-muted-foreground">
                  {liveInstant > 0 && (
                    <span className="flex items-center gap-1">
                      <Zap className="size-3" aria-hidden="true" /> {liveInstant} on-device
                    </span>
                  )}
                  {liveSessions > 0 && (
                    <span className="flex items-center gap-1">
                      <Users className="size-3" aria-hidden="true" /> {liveSessions} live-room
                    </span>
                  )}
                  {live.length < apps.length && (
                    <span className="flex items-center gap-1">
                      <Clock className="size-3" aria-hidden="true" /> {apps.length - live.length}{' '}
                      on the way
                    </span>
                  )}
                </span>
                <span className="mt-auto flex items-center gap-1 pt-3 text-xs font-medium text-primary">
                  Open {c.label}
                  <ArrowUpRight className="size-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 motion-reduce:transition-none" aria-hidden="true" />
                </span>
              </a>
            </li>
          )
        })}
      </ul>

      <RelatedBox title="Where to go next" links={reads} columns={3} />

      <section className="mt-10 rounded-xl border bg-muted/40 p-6" aria-label="Request a theme">
        <h2 className="font-display text-lg font-semibold tracking-[-0.01em]">
          None of these is the job you have?
        </h2>
        <p className="mt-2 max-w-[65ch] text-sm leading-relaxed text-muted-foreground">
          Then the next theme might start with you. Describe what you are trying to get done
          — I read every request myself, and the tool that answers it lands here, in its own
          theme, free.
        </p>
        <button
          onClick={() => navigate({ name: 'feature-request' })}
          className="mt-4 inline-flex h-11 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-ring sm:h-10"
        >
          Request a tool or feature
          <ArrowRight className="size-4" aria-hidden="true" />
        </button>
      </section>
    </article>
  )
}
