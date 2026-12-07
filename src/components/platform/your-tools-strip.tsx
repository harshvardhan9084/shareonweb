'use client'

// YourToolsStrip — the platform memory, surfaced where returning visitors
// land (R28). Pinned tools first (with their unpin at hand), then the
// recently opened ones. Renders nothing for a first visit — the hero and
// catalog own that first impression — and only exists once there is
// something personal to say. Everything is a real SPA link, identical to
// the catalog cards.

import { AppIcon } from '@/components/platform/app-icon'
import { spaAnchorProps } from '@/components/platform/spa-anchor'
import { usePlatform } from '@/lib/store'
import { useToolHistory, unPinnedRecent } from '@/lib/tool-history'
import { getApp } from '@/lib/registry'
import { History, Star, X } from 'lucide-react'

const MAX_RECENT_CHIPS = 10

export function YourToolsStrip() {
  const recent = useToolHistory((s) => s.recent)
  const pinned = useToolHistory((s) => s.pinned)
  const togglePin = useToolHistory((s) => s.togglePin)
  const openApp = usePlatform((s) => s.openApp)

  if (!hydratedLists(pinned, recent)) return null

  const recentOnly = unPinnedRecent(recent, pinned).slice(0, MAX_RECENT_CHIPS)
  if (!pinned.length && !recentOnly.length) return null

  // Space reservation would need cookies; the transform reveal keeps the pop
  // from jumping. (The server cannot know localStorage memory, so the strip
  // renders nothing in boot HTML and its first appearance animates in —
  // transform + opacity only, honoring the global reduced-motion clamp.)
  return (
    <section className="sow-rise-in border-b" aria-labelledby="your-tools-heading">
      <div className="mx-auto w-full max-w-6xl px-4 py-6">
        <h2
          id="your-tools-heading"
          className="flex flex-wrap items-baseline gap-x-2 text-sm font-semibold tracking-[-0.01em]"
        >
          <span className="flex items-center gap-1.5">
            <History className="size-4 text-primary" aria-hidden="true" />
            Your tools
          </span>
          <span className="font-normal text-muted-foreground">
            pinned first, then what you opened last — kept on this device only
          </span>
        </h2>

        <ul className="mt-3 flex flex-wrap items-center gap-2">
          {pinned.map((id) => {
            const app = getApp(id)
            if (!app) return null
            return (
              <li key={`pin-${id}`} className="relative inline-flex items-center">
                <a
                  {...spaAnchorProps(`/${app.id}`, () => openApp(app.id))}
                  aria-label={`Open ${app.name} (pinned)`}
                  title={`${app.name} — pinned`}
                  className="flex items-center gap-1.5 rounded-full border bg-card py-1.5 pl-2.5 pr-9 text-xs font-medium transition-colors hover:border-primary/40 hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring"
                >
                  <AppIcon name={app.icon} className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
                  {app.name}
                  <Star
                    className="size-3 shrink-0 fill-current text-primary"
                    aria-hidden="true"
                  />
                </a>
                <button
                  type="button"
                  onClick={() => togglePin(app.id)}
                  aria-label={`Unpin ${app.name}`}
                  title={`Unpin ${app.name}`}
                  className="-mr-1 absolute right-1 top-1/2 flex size-7 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
                >
                  <X className="size-3" aria-hidden="true" />
                </button>
              </li>
            )
          })}

          {recentOnly.map((id) => {
            const app = getApp(id)
            if (!app) return null
            return (
              <li key={`recent-${id}`}>
                <a
                  {...spaAnchorProps(`/${app.id}`, () => openApp(app.id))}
                  aria-label={`Open ${app.name} (recently used)`}
                  title={`${app.name} — recently used`}
                  className="flex items-center gap-1.5 rounded-full border bg-card px-2.5 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:border-foreground/25 hover:bg-accent hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
                >
                  <AppIcon name={app.icon} className="size-3.5 shrink-0" aria-hidden="true" />
                  {app.name}
                </a>
              </li>
            )
          })}
        </ul>
      </div>
    </section>
  )
}

// The strip is purely client memory: before hydration both lists are empty,
// so the server renders nothing and there is no mismatch to reconcile. This
// guard also keeps an all-pinned-but-unknown-ids storage from rendering an
// empty shell.
function hydratedLists(pinned: string[], recent: string[]): boolean {
  return pinned.length > 0 || recent.length > 0
}
