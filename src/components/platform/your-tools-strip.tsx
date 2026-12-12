'use client'

// The platform memory, split into the two strips the owner asked for (R29):
// "Pinned tools" above — hidden until one tool is actually starred — and
// "Recently used" below it, renamed from the old "Your tools". Both render
// name-only cards in a fixed grid (no icons, no taglines): the spots stay
// put, the name carries the recognition. Everything is client memory
// (localStorage), so the server renders nothing and there is no hydration
// mismatch to reconcile; a first visit sees the hero untouched.

import { spaAnchorProps } from '@/components/platform/spa-anchor'
import { usePlatform } from '@/lib/store'
import { useToolHistory, unPinnedRecent } from '@/lib/tool-history'
import { getApp } from '@/lib/registry'
import { useT } from '@/lib/i18n/store'
import { History, Star, X } from 'lucide-react'

const MAX_PINNED_CARDS = 12
const MAX_RECENT_CARDS = 12

export function PinnedToolsStrip() {
  const pinned = useToolHistory((s) => s.pinned)
  const togglePin = useToolHistory((s) => s.togglePin)
  const openApp = usePlatform((s) => s.openApp)
  const t = useT()

  // Hidden until one pin exists — the owner's exact rule for this strip.
  if (pinned.length === 0) return null

  return (
    <section className="sow-rise-in border-b" aria-labelledby="pinned-tools-heading">
      <div className="mx-auto w-full max-w-6xl px-4 py-5">
        <h2
          id="pinned-tools-heading"
          className="flex flex-wrap items-baseline gap-x-2 text-sm font-semibold tracking-[-0.01em]"
        >
          <span className="flex items-center gap-1.5">
            <Star className="size-4 fill-current text-primary" aria-hidden="true" />
            {t.home.headingPinned}
          </span>
          <span className="font-normal text-muted-foreground">{t.home.pinnedNote}</span>
        </h2>
        <ul className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-6">
          {pinned.slice(0, MAX_PINNED_CARDS).map((id) => {
            const app = getApp(id)
            if (!app) return null
            return (
              <li key={id} className="relative">
                <a
                  {...spaAnchorProps(`/${app.id}`, () => openApp(app.id))}
                  aria-label={`Open ${app.name} (pinned)`}
                  title={`${app.name} — pinned`}
                  className="flex h-full items-center rounded-lg border bg-card px-3 py-2.5 text-sm font-medium transition-colors hover:border-primary/40 hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring motion-reduce:transition-none"
                >
                  <span className="min-w-0 truncate">{app.name}</span>
                  <Star className="ml-auto size-3 shrink-0 fill-current text-primary" aria-hidden="true" />
                </a>
                <button
                  type="button"
                  onClick={() => togglePin(app.id)}
                  aria-label={`Unpin ${app.name}`}
                  title={`Unpin ${app.name}`}
                  className="absolute -right-1.5 -top-1.5 flex size-6 items-center justify-center rounded-full border bg-background text-muted-foreground shadow-sm transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
                >
                  <X className="size-3" aria-hidden="true" />
                </button>
              </li>
            )
          })}
        </ul>
      </div>
    </section>
  )
}

export function RecentToolsStrip() {
  const recent = useToolHistory((s) => s.recent)
  const pinned = useToolHistory((s) => s.pinned)
  const openApp = usePlatform((s) => s.openApp)
  const t = useT()

  // A recent list that is entirely pinned shows nothing here — the pinned
  // strip above already carries those names, and duplicating them would
  // turn the memory into noise.
  const recentOnly = unPinnedRecent(recent, pinned).slice(0, MAX_RECENT_CARDS)
  if (recentOnly.length === 0) return null

  return (
    <section className="sow-rise-in border-b" aria-labelledby="recent-tools-heading">
      <div className="mx-auto w-full max-w-6xl px-4 py-5">
        <h2
          id="recent-tools-heading"
          className="flex flex-wrap items-baseline gap-x-2 text-sm font-semibold tracking-[-0.01em]"
        >
          <span className="flex items-center gap-1.5">
            <History className="size-4 text-primary" aria-hidden="true" />
            {t.home.headingRecent}
          </span>
          <span className="font-normal text-muted-foreground">{t.home.recentNote}</span>
        </h2>
        <ul className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-6">
          {recentOnly.map((id) => {
            const app = getApp(id)
            if (!app) return null
            return (
              <li key={id}>
                <a
                  {...spaAnchorProps(`/${app.id}`, () => openApp(app.id))}
                  aria-label={`Open ${app.name} (recently used)`}
                  title={`${app.name} — recently used`}
                  className="flex h-full items-center rounded-lg border bg-card px-3 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:border-foreground/25 hover:bg-accent hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring motion-reduce:transition-none"
                >
                  <span className="min-w-0 truncate">{app.name}</span>
                </a>
              </li>
            )
          })}
        </ul>
      </div>
    </section>
  )
}
