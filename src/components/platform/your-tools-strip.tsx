'use client'

// The platform memory, split into the two strips the owner asked for (R29):
// "Pinned tools" above, then "Recently used" below it. Both render
// name-only cards in a fixed grid (no icons, no taglines): the spots stay
// put, the name carries the recognition. Everything is client memory
// (localStorage), nothing leaves the device.
//
// T-2 visual hierarchy pass, two changes:
//
// 1. EMPTY STATES. The strips no longer vanish when the memory is empty —
//    each shows one quiet line in the developer's voice ("what lands here")
//    plus exactly one next step into the catalog. The empty row is part of
//    the SSR HTML, so a first visit reads a labeled row instead of dead
//    space, and the row never pops in.
//
// 2. NO HYDRATION JUMP. The store boots empty on every load, so the empty
//    state is what the server AND the first client render show (no
//    mismatch). For a returning visitor that would flash copy about to be
//    replaced — so discover-view mounts STRIP_MEMORY_PROBE, a plain inline
//    script (the layout.tsx pre-paint pattern) that reads the same
//    localStorage keys before first paint and flags <html>. CSS keyed on
//    that flag hides the copy and shows a one-row skeleton matching the
//    cards' final layout (shadcn Skeleton), and the post-hydrate swap lands
//    inside reserved height instead of shifting the page. A flag the store
//    contradicts (storage cleared between probe and hydrate) is cleared by
//    the effect below, so the honest empty state comes back.

import { useEffect } from 'react'
import { spaAnchorProps } from '@/components/platform/spa-anchor'
import { usePlatform } from '@/lib/store'
import { useToolHistory, unPinnedRecent, PINNED_KEY, RECENT_KEY } from '@/lib/tool-history'
import { getApp } from '@/lib/registry'
import { useT } from '@/lib/i18n/store'
import { scrollToEl } from '@/lib/scroll'
import { cn } from '@/lib/utils'
import { Skeleton } from '@/components/ui/skeleton'
import { ArrowDown, History, Star, X } from 'lucide-react'

const MAX_PINNED_CARDS = 12
const MAX_RECENT_CARDS = 12

// The <html> flag classes the pre-paint probe sets; the empty state's CSS
// arbitrary variants (written out literally in the JSX below — Tailwind
// cannot see interpolated class strings) key off them.
export const HAS_PINNED_CLASS = 'sow-has-pinned'
export const HAS_RECENT_CLASS = 'sow-has-recent'

// The probe discover-view mounts at the very top of the page: parser-blocking
// inline script, so the flags exist before the strips' markup is parsed —
// no copy flash, no reserved-space flash. T-3 extension: it no longer just
// flags <html>, it COUNTS the stored entries and computes how many card rows
// they will occupy (grid-cols-2 / sm:grid-cols-4 / lg:grid-cols-6, the strip
// caps at 12 cards) and writes them as CSS custom properties on <html> —
// --sow-pinned-rows / --sow-recent-rows. The strips size their hydration-frame
// shell from those properties (the calc below), so a returning visitor with
// two or three rows of memory reserves the whole height, not just the first
// row. The count is exact per breakpoint — ceil(min(n,12)/per) is already
// bounded by 12/per (2 rows at 6 columns, 6 at 2 columns), which is precisely
// the most the strip can ever render at that width, so no extra cap is
// applied: clamping at 3 would under-reserve a 2-column phone showing 7+.
// "an array with at least one entry" — '[]' is the empty store's
// serialization, and arr() filters non-strings the same way tool-history's
// registry validation would drop them, so the count matches what the store
// will actually render.
export const STRIP_MEMORY_PROBE =
  `(function(){` +
  `function arr(s){try{var v=JSON.parse(s);return Array.isArray(v)?v.filter(function(x){return typeof x==='string'}):[]}catch(e){return[]}}` +
  `try{` +
  `var d=document.documentElement,p=arr(localStorage.getItem('${PINNED_KEY}')),r=arr(localStorage.getItem('${RECENT_KEY}'));` +
  `var w=d.clientWidth||window.innerWidth,per=w>=1024?6:w>=640?4:2;` +
  `function rows(n){return Math.ceil(Math.min(n,12)/per)}` +
  `if(p.length>0){d.classList.add('${HAS_PINNED_CLASS}');d.style.setProperty('--sow-pinned-rows',String(rows(p.length)));}` +
  `var ro=r.filter(function(id){return p.indexOf(id)===-1});` +
  `if(ro.length>0){d.classList.add('${HAS_RECENT_CLASS}');d.style.setProperty('--sow-recent-rows',String(rows(ro.length)));}` +
  `}catch(e){}` +
  `})();`

// Rows math shared by the shell and the skeleton below: one card row is
// 44px (h-11) plus the 8px grid gap, so r rows measure 52r - 8px
// (3.25rem*r - 0.5rem); the strip's shell adds py-5 (40px) + the 20px
// heading + the 12px list offset = 4rem + 3.25rem*r. r=1 reproduces the
// old fixed 7.25rem (116px) exactly.

// The reserved rows: card-shaped skeleton rows (one per breakpoint column
// count, 2 / 4 / 6, enough cells for the largest reservation the probe can
// write — 6 rows at 2 columns), clipped by the probe's --sow-*-rows custom
// property (3.25rem per row − the last row's gap), so the flag-gated swap
// reserves exactly the height the real cards will occupy at every width —
// one, two, three or more rows. Hidden entirely when no flag is set.
function ReservedCardRow({ showWhenFlagged, rowsVar }: { showWhenFlagged: string; rowsVar: string }) {
  const cell = <Skeleton className="h-11 rounded-lg" />
  return (
    <div aria-hidden="true" className={cn('hidden', showWhenFlagged)}>
      <div
        className="mt-3 overflow-hidden"
        style={{ maxHeight: `calc(3.25rem * var(${rowsVar}, 1) - 0.5rem)` }}
      >
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-6">
          {Array.from({ length: 36 }, (_, i) => {
            const col = i % 6
            return (
              <li
                key={i}
                className={cn(
                  col >= 4 && 'hidden lg:block',
                  col >= 2 && col < 4 && 'hidden sm:block',
                )}
              >
                {cell}
              </li>
            )
          })}
        </ul>
      </div>
    </div>
  )
}

// The empty state: what lands here (the developer's voice), plus exactly
// one next step — a jump to the catalog grid (#the-tools).
function EmptyStripState({
  copy,
  hideWhenFlagged,
  showWhenFlagged,
  rowsVar,
}: {
  copy: string
  hideWhenFlagged: string
  showWhenFlagged: string
  rowsVar: string
}) {
  const t = useT()
  return (
    <>
      <p
        className={cn(
          'mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground',
          hideWhenFlagged,
        )}
      >
        {copy}
        <button
          type="button"
          onClick={() => scrollToEl(document.getElementById('the-tools'))}
          className="inline-flex max-sm:min-h-11 items-center gap-1.5 rounded-md px-1 text-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring"
        >
          {t.home.browseCatalog}
          <ArrowDown className="size-4" aria-hidden="true" />
        </button>
      </p>
      <ReservedCardRow showWhenFlagged={showWhenFlagged} rowsVar={rowsVar} />
    </>
  )
}

export function PinnedToolsStrip() {
  const pinned = useToolHistory((s) => s.pinned)
  const hydrated = useToolHistory((s) => s.hydrated)
  const togglePin = useToolHistory((s) => s.togglePin)
  const openApp = usePlatform((s) => s.openApp)
  const t = useT()

  const showCards = hydrated && pinned.length > 0

  // The probe's flag is a pre-paint guess from raw storage; once hydrate()
  // has actually read it, an empty list must clear the flag or the CSS
  // would keep this copy hidden (and the skeleton up) for a visitor whose
  // memory is really empty.
  useEffect(() => {
    if (hydrated && pinned.length === 0) {
      document.documentElement.classList.remove(HAS_PINNED_CLASS)
    }
  }, [hydrated, pinned.length])

  return (
    <section
      className={cn('border-b', showCards && 'sow-rise-in')}
      aria-labelledby="pinned-tools-heading"
    >
      {/* The reserved height (4rem + 3.25rem per probe-counted row — one row
          reproduces the old 116px) only applies while the probe's flag is
          set — the hydration frame. */}
      <div className="mx-auto w-full max-w-6xl px-4 py-5 [.sow-has-pinned_&]:min-h-[calc(4rem+3.25rem*var(--sow-pinned-rows,1))]">
        {/* items-center, not items-baseline: the icon-flex span's baseline
            hangs below the text line, so the note span (rendered only once
            the cards are) would grow this heading 20px -> 23px mid-page — a
            3px hydration shift. Centered boxes keep the heading one stable
            20px line in both the reservation frame and the final render. */}
        <h2
          id="pinned-tools-heading"
          className="flex flex-wrap items-center gap-x-2 text-sm font-semibold tracking-[-0.01em]"
        >
          <span className="flex items-center gap-2">
            <Star className="size-4 fill-current text-primary" aria-hidden="true" />
            {t.home.headingPinned}
          </span>
          {showCards && (
            <span className="font-normal text-muted-foreground">{t.home.pinnedNote}</span>
          )}
        </h2>
        {showCards ? (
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
                    className="flex max-sm:min-h-11 h-full items-center rounded-lg border bg-card px-3 py-2.5 text-sm font-medium transition-colors hover:border-primary/40 hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring motion-reduce:transition-none"
                  >
                    <span className="min-w-0 truncate">{app.name}</span>
                    <Star className="ml-auto size-3 shrink-0 fill-current text-primary" aria-hidden="true" />
                  </a>
                  <button
                    type="button"
                    onClick={() => togglePin(app.id)}
                    aria-label={`Unpin ${app.name}`}
                    title={`Unpin ${app.name}`}
                    className="absolute -right-1.5 -top-1.5 flex size-6 items-center justify-center rounded-full border bg-background text-muted-foreground shadow-sm transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring after:absolute after:-inset-2.5 after:content-['']"
                  >
                    <X className="size-3" aria-hidden="true" />
                  </button>
                </li>
              )
            })}
          </ul>
        ) : (
          <EmptyStripState
            copy={t.home.pinnedEmpty}
            hideWhenFlagged="[.sow-has-pinned_&]:hidden"
            showWhenFlagged="[.sow-has-pinned_&]:block"
            rowsVar="--sow-pinned-rows"
          />
        )}
      </div>
    </section>
  )
}

export function RecentToolsStrip() {
  const recent = useToolHistory((s) => s.recent)
  const pinned = useToolHistory((s) => s.pinned)
  const hydrated = useToolHistory((s) => s.hydrated)
  const openApp = usePlatform((s) => s.openApp)
  const t = useT()

  // A recent list that is entirely pinned shows nothing here — the pinned
  // strip above already carries those names, and duplicating them would
  // turn the memory into noise.
  const recentOnly = unPinnedRecent(recent, pinned).slice(0, MAX_RECENT_CARDS)
  const showCards = hydrated && recentOnly.length > 0

  // Same flag hygiene as the pinned strip above.
  useEffect(() => {
    if (hydrated && recentOnly.length === 0) {
      document.documentElement.classList.remove(HAS_RECENT_CLASS)
    }
  }, [hydrated, recentOnly.length])

  return (
    <section
      className={cn('border-b', showCards && 'sow-rise-in')}
      aria-labelledby="recent-tools-heading"
    >
      <div className="mx-auto w-full max-w-6xl px-4 py-5 [.sow-has-recent_&]:min-h-[calc(4rem+3.25rem*var(--sow-recent-rows,1))]">
        {/* Same items-center ruling as the pinned strip: a stable 20px
            heading line, no baseline-hang growth when the note appears. */}
        <h2
          id="recent-tools-heading"
          className="flex flex-wrap items-center gap-x-2 text-sm font-semibold tracking-[-0.01em]"
        >
          <span className="flex items-center gap-2">
            <History className="size-4 text-primary" aria-hidden="true" />
            {t.home.headingRecent}
          </span>
          {showCards && (
            <span className="font-normal text-muted-foreground">{t.home.recentNote}</span>
          )}
        </h2>
        {showCards ? (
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
                    className="flex max-sm:min-h-11 h-full items-center rounded-lg border bg-card px-3 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:border-foreground/25 hover:bg-accent hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring motion-reduce:transition-none"
                  >
                    <span className="min-w-0 truncate">{app.name}</span>
                  </a>
                </li>
              )
            })}
          </ul>
        ) : (
          <EmptyStripState
            copy={t.home.recentEmpty}
            hideWhenFlagged="[.sow-has-recent_&]:hidden"
            showWhenFlagged="[.sow-has-recent_&]:block"
            rowsVar="--sow-recent-rows"
          />
        )}
      </div>
    </section>
  )
}
