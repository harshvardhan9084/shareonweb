'use client'

// The full tool directory (/tools) — the landing-page debt answer at catalog
// scale. The hub (Discover) curates: search first, shelves capped at eight
// cards each. The directory lists every tool the catalog has, grouped by
// shelf, each at its own real URL, so nothing is more than one page away and
// the "see all" links on the hub always have somewhere honest to land.

import { AppIcon } from '@/components/platform/app-icon'
import { spaAnchorProps } from '@/components/platform/spa-anchor'
import { navigateView, usePlatform } from '@/lib/store'
import { CATEGORIES, appsByCategory, type AppDef } from '@/lib/registry'
import { SITE_TAGLINE } from '@/lib/site'
import { useT } from '@/lib/i18n/store'
import { ArrowRight, Search } from 'lucide-react'

function DirectoryRow({ app }: { app: AppDef }) {
  const navigate = usePlatform((s) => s.navigate)
  return (
    <a
      {...spaAnchorProps(`/${app.id}`, () => navigate({ name: 'app', appId: app.id }))}
      className="flex min-h-11 items-center gap-3 rounded-lg px-2 py-1.5 text-sm transition-colors hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none"
    >
      <AppIcon name={app.icon} className="size-4 shrink-0 text-primary" aria-hidden="true" />
      <span className="shrink-0 font-medium">{app.name}</span>
      <span className="min-w-0 flex-1 truncate text-xs text-muted-foreground">{app.tagline}</span>
      <ArrowRight
        className="size-3.5 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 motion-reduce:transition-none"
        aria-hidden="true"
      />
    </a>
  )
}

export function ToolsView() {
  const t = useT()
  return (
    <article className="mx-auto w-full px-4 py-12 sm:py-16">
      <h1 className="font-display text-[clamp(1.9rem,4vw,2.6rem)] font-semibold leading-tight tracking-[-0.02em]">
        {t.home.toolsTitle}
      </h1>
      <p className="mt-3 flex items-center gap-2 text-xs text-muted-foreground">
        <span className="font-medium text-foreground/85">ShareOnWeb</span>
        <span className="mx-1.5" aria-hidden="true">·</span>
        {SITE_TAGLINE}
      </p>
      <p className="mt-3 max-w-[62ch] text-pretty leading-relaxed text-muted-foreground">
        {t.home.toolsIntro}
      </p>
      <p className="mt-4 max-w-[62ch] text-sm text-muted-foreground">
        <a
          {...spaAnchorProps('/', () => navigateView('/'))}
          className="inline-flex min-h-11 items-center gap-1.5 font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <Search className="size-3.5" aria-hidden="true" />
          {t.home.toolsSearchHint}
        </a>
      </p>

      {/* One section per shelf, every tool a real row. Rows, not cards: the
          directory is for scanning and for crawlers, not for browsing mood. */}
      <div className="mt-10 space-y-10">
        {CATEGORIES.map((cat) => {
          const apps = appsByCategory(cat.id)
          return (
            <section key={cat.id} aria-labelledby={`dir-${cat.id}`}>
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <h2
                  id={`dir-${cat.id}`}
                  className="flex items-baseline gap-2 font-display text-lg font-semibold tracking-[-0.01em]"
                >
                  <AppIcon
                    name={cat.icon}
                    className="size-4.5 self-center text-primary"
                    aria-hidden="true"
                  />
                  {cat.label}
                  <span className="text-xs font-normal text-muted-foreground tabular-nums">
                    {apps.length}
                    <span className="sr-only"> tools</span>
                  </span>
                </h2>
                {/* The shelf intro sits inline on desktop; on a phone the row
                    would squeeze it to a two-letter fragment, so it yields —
                    the theme page itself carries the full intro. */}
                <p className="hidden min-w-0 flex-1 truncate text-sm text-muted-foreground sm:block sm:whitespace-normal">
                  {cat.purpose}
                </p>
                <a
                  {...spaAnchorProps(`/themes/${cat.id}`, () => navigateView(`/themes/${cat.id}`))}
                  className="inline-flex min-h-11 items-center gap-1 text-xs font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  {cat.label} theme
                  <ArrowRight className="size-3" aria-hidden="true" />
                </a>
              </div>
              <ul className="mt-2.5 columns-1 gap-x-6 min-[640px]:columns-2 lg:columns-3">
                {apps.map((app) => (
                  <li key={app.id} className="group break-inside-avoid">
                    <DirectoryRow app={app} />
                  </li>
                ))}
              </ul>
            </section>
          )
        })}
      </div>
    </article>
  )
}
