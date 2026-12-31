'use client'

// Discover — the index. The owner's heading and subheading, the search, the
// join-code card (the hero's right column from lg up), the personal strips
// (pinned, recently used) and the catalog — every tool listed by name and
// one line, grouped by the R29
// categories rebuilt from the tools themselves. The hero badge, the demo
// card, the dark stance band, the three-steps section, the one-line privacy
// strip and the closing CTA box were all removed at the owner's direction
// (R29) — nothing replaced them; the page leads with working controls and
// the list. R16's no-logo ruling stands. R15's no-scroll-effects ruling
// stands.
//
// T-2 visual hierarchy pass: the live tool count is now the hero's focal
// point (largest, boldest, tabular figures — heading and subline demoted
// around it); the category rail collapses its long tail behind one "+N
// more" chip (essentials first); spacing follows the proximity law (tight
// inside groups, clear air between them); every rendered count carries
// tabular-nums; the FAQ rows share one rhythm; the join box's code cells
// are visible in dark mode; and the pre-paint memory probe (see
// your-tools-strip.tsx) reserves the personal strips' row so hydration
// never shifts the page. The strips no longer render nothing on a first
// visit — each shows its one-line empty state, SSR'd, so nothing pops in.

import { memo, useCallback, useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { AppIcon } from '@/components/platform/app-icon'
import { InstallBanner } from '@/components/platform/install-banner'
import {
  PinnedToolsStrip,
  RecentToolsStrip,
  STRIP_MEMORY_PROBE,
} from '@/components/platform/your-tools-strip'
import { usePlatform } from '@/lib/store'
import { spaAnchorProps } from '@/components/platform/spa-anchor'
import { scrollToEl } from '@/lib/scroll'
import { popularSeeds as POPULAR_SEEDS } from '@/lib/search-seeds'
import {
  CATEGORIES,
  appsByCategory,
  getLiveApps,
  searchApps,
  getApp,
  type AppDef,
  type CategoryDef,
} from '@/lib/registry'
import { HOME_FAQS } from '@/lib/seo'
import { LIVE_TOOL_COUNT } from '@/lib/site'
import { fetchSession } from '@/lib/api'
import { normalizeCode } from '@/lib/code'
import { Button } from '@/components/ui/button'
import { CodeInput } from '@/components/platform/code-input'
import {
  Search,
  CircleAlert,
  ArrowRight,
  ChevronDown,
  Loader2,
  KeyRound,
  QrCode,
  Sparkles,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { useT } from '@/lib/i18n/store'

// ---------------------------------------------------------------- registry math
// The registry never changes at runtime, so every pure derivation of it is
// computed ONCE at module scope instead of per render — and typing in the
// hero search re-renders this component per keystroke, which used to re-run
// all of these filters every time (R33). getLiveApps() and appsByCategory()
// return fresh filtered arrays on each call; the maps below pin one result.
const LIVE_APPS = getLiveApps()
const LIVE_COUNT = LIVE_APPS.length
const APPS_BY_CATEGORY = new Map(CATEGORIES.map((c) => [c.id, appsByCategory(c.id)]))
const LIVE_APPS_BY_CATEGORY = new Map(
  CATEGORIES.map((c) => [
    c.id,
    (APPS_BY_CATEGORY.get(c.id) ?? []).filter((a) => a.status === 'live'),
  ]),
)
// The mood row (crazygames' mood-collection pattern): one curated shelf that
// answers "I have two minutes" — ids hand-picked from the registry. The
// brief's 'picker-wheel' is not a real id, so 'picker' (Random Picker Studio,
// the wheel-of-names/coin/dice shelf, same quick-gap role) stands in; the
// other five are real live ids. Rendered with the same ToolCard as the
// catalog, laid out with the category rail's horizontal scroller.
const MOOD_ROW_IDS = ['picker', 'qr', 'morse', 'mini-arcade', 'typing-test', 'password']
const MOOD_ROW_APPS = MOOD_ROW_IDS.flatMap((id) => {
  const app = getApp(id)
  return app && app.status === 'live' ? [app] : []
})

// Progressive disclosure (essentials first, T-2): the rail leads with the
// first seven categories of the shelf order; the long tail lives behind one
// "+N more" chip. The catalog grid below caps each shelf in "all" mode (see
// GRID_SHELF_CAP) — this trims the filter row only. A deep link (#cat-<id>)
// to a hidden category keeps its chip rendered (the "stray") until the
// disclosure opens.
const LEADING_CATEGORY_COUNT = 7

// Catalog scale (the landing-page debt): in "all" mode the hub mounts the
// first GRID_SHELF_CAP cards of each shelf instead of the whole 1,534-tool
// catalog, and the see-all link hands the rest to the shelf's theme page.
// A filtered tab still renders the full shelf here.
const GRID_SHELF_CAP = 8

// Visual audit (search panel): the rows highlight the part of the label that
// matched. The engine scores tokens (TF-IDF), so the visual range is computed
// here — the trimmed query inside the name, falling back to the tagline.
function Marked({ text, query }: { text: string; query: string }) {
  const needle = query.trim().toLowerCase()
  const at = needle ? text.toLowerCase().indexOf(needle) : -1
  if (at < 0) return <>{text}</>
  return (
    <>
      {text.slice(0, at)}
      <mark className="bg-transparent font-semibold text-foreground">
        {text.slice(at, at + needle.length)}
      </mark>
      {text.slice(at + needle.length)}
    </>
  )
}

// Visual audit (chip rail): on select, walk the pressed chip to the
// horizontal center of its rail so the active filter never rests clipped at
// the edge on narrow screens. block:'nearest' keeps the page itself from
// jumping; the motion respects the OS reduced-motion setting.
function centerChipInRail(el: HTMLElement) {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  el.scrollIntoView({ block: 'nearest', inline: 'center', behavior: reduced ? 'auto' : 'smooth' })
}

// R21: the tool card, shared by the category grid and the "AI tools" tab —
// one definition so the AI badge lands everywhere the same way. A real anchor
// with the tool's own path: the URL shows in the status bar on hover and the
// browser context menu offers "open in new tab". Modifier clicks keep their
// native behavior; a plain click stays inside the SPA.
// memo (R33): the app object comes from the module-scope registry maps and
// openApp is a zustand store action (stable reference), so a keystroke in
// the hero search re-renders DiscoverView without re-rendering every card.
const ToolCard = memo(function ToolCard({ app, openApp }: { app: AppDef; openApp: (id: string) => void }) {
  // R29 (owner): the catalog is a list, not a card wall — name + one line,
  // the llms.txt shape. Icons and badges stay out of the way; the AI mark
  // is the one exception worth keeping visible.
  // T-3 i18n: the Planned badge comes from the dictionary — the zustand
  // subscription re-renders this memo card when the language changes.
  const t = useT()
  const live = app.status === 'live'
  const body = (
    <>
      {/* Visual audit: titles truncate (no wrapping rows) and the title area
          holds a shared min height so rows in one grid line share it; the
          10px badges read too small — text-xs. */}
      <span className="flex min-h-[2.5rem] items-center gap-2 text-sm font-medium leading-snug">
        <span className="min-w-0 truncate">{app.name}</span>
        {app.ai && (
          <span
            className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-primary/10 px-1 py-0.5 text-xs font-semibold text-primary"
            title="AI-powered"
          >
            <Sparkles className="size-2.5" aria-hidden="true" />
            AI
          </span>
        )}
        {!live && (
          <span className="inline-flex shrink-0 rounded-full bg-muted px-1 py-0.5 text-xs font-medium text-muted-foreground">
            {t.home.plannedBadge}
          </span>
        )}
      </span>
      <span className="mt-1 block truncate text-xs leading-[1.45] text-muted-foreground">{app.tagline}</span>
    </>
  )
  const rowClass =
    'group relative flex h-full w-full flex-col rounded-lg border bg-card px-3.5 py-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-ring motion-reduce:transition-none hover:border-foreground/25 hover:bg-accent/50 active:bg-muted'
  return (
    <li>
      {live ? (
        <a
          {...spaAnchorProps(`/${app.id}`, () => openApp(app.id))}
          aria-label={`Open ${app.name}: ${app.tagline}`}
          className={rowClass}
        >
          {body}
        </a>
      ) : (
        <button
          onClick={() => openApp(app.id)}
          aria-label={`${app.name}: ${app.tagline} (planned)`}
          className={rowClass}
        >
          {body}
        </button>
      )}
    </li>
  )
})

// T-2: one filter chip shared by the leading row, the disclosure tail and
// the deep-link stray — pressed styling, the tabular count and the mobile
// 44px touch floor stay identical everywhere. memo (the ToolCard/R33
// pattern): the onSelect handler is a stable useCallback, so a keystroke
// in the hero search re-renders DiscoverView without re-rendering the
// chips.
const CategoryChip = memo(function CategoryChip({
  cat,
  active,
  count,
  onSelect,
}: {
  cat: CategoryDef
  active: boolean
  count: number
  onSelect: (id: string, el: HTMLElement) => void
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={(e) => onSelect(cat.id, e.currentTarget)}
      className={cn(
        'inline-flex max-sm:min-h-11 shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-ring motion-reduce:transition-none',
        active
          ? 'bg-primary font-medium text-primary-foreground'
          : 'border bg-card text-foreground hover:bg-accent',
      )}
    >
      <AppIcon name={cat.icon} className="size-4" aria-hidden="true" />
      {cat.label}
      <span
        className={cn(
          'text-xs tabular-nums',
          active ? 'text-primary-foreground' : 'text-muted-foreground',
        )}
      >
        {count}
      </span>
    </button>
  )
})

export function DiscoverView() {
  const openApp = usePlatform((s) => s.openApp)
  const setActiveSession = usePlatform((s) => s.setActiveSession)
  const addRecent = usePlatform((s) => s.addRecent)
  const openJoin = usePlatform((s) => s.openJoin)
  const navigate = usePlatform((s) => s.navigate)
  const [query, setQuery] = useState('')
  const [focused, setFocused] = useState(false)
  const searchRef = useRef<HTMLDivElement>(null)
  // APG combobox state for the hero suggestions: -1 means nothing highlighted.
  const [activeIndex, setActiveIndex] = useState(-1)
  const listId = useId()
  const optionId = (index: number) => `${listId}-option-${index}`
  // The catalog filter: 'all' shows every category group; otherwise the one
  // category's cards fill the grid.
  const [activeCat, setActiveCat] = useState<'all' | string>('all')
  // Progressive disclosure: the rail's long tail starts collapsed behind the
  // "+N more" chip (see LEADING_CATEGORY_COUNT).
  const [allCatsOpen, setAllCatsOpen] = useState(false)

  const [joinCode, setJoinCode] = useState('')
  const [joining, setJoining] = useState(false)
  const [joinError, setJoinError] = useState<string | null>(null)
  // Q4 i18n: the listed home strings come from the dictionary; boot state is
  // 'en' so the first render matches the server HTML (see i18n/store.ts).
  // Only text nodes change between languages — no conditional return path
  // changes shape, so the server-prerendered markup stays hydration-safe.
  const t = useT()

  // Async handlers below (joinSession) settle after an await — every setState
  // behind the await is guarded so an unmount (navigation, session handoff)
  // never writes into a dead component.
  const mountedRef = useRef(false)
  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
    }
  }, [])

  const results = useMemo(() => (query.trim() ? searchApps(query) : []), [query])
  // The combobox popup — the same condition that rendered the list before;
  // the ARIA wiring below reuses it for aria-expanded/aria-controls.
  const suggestionsOpen = focused && results.length > 0
  // Registry-derived numbers are module constants (see the top of the file):
  // the registry never changes at runtime, so recomputing them per render —
  // per keystroke, really — was pure waste.
  const liveCount = LIVE_COUNT
  // The rail's essentials and long tail: an active hidden category keeps its
  // chip rendered (the stray) so a pressed state is never unreachable while
  // the disclosure is closed.
  const leadingCats = CATEGORIES.slice(0, LEADING_CATEGORY_COUNT)
  const tailCats = CATEGORIES.slice(LEADING_CATEGORY_COUNT)
  const strayTailCat = allCatsOpen ? undefined : tailCats.find((c) => c.id === activeCat)
  // Close the suggestion dropdown on outside click and on blur (focusout
  // bubbles, so a keyboard user tabbing out of the list closes it too — the
  // related-target check keeps focus *inside* the container from closing).
  function closeSuggestions() {
    setFocused(false)
    setActiveIndex(-1)
  }
  useEffect(() => {
    // closeSuggestions inlined (the same two setters) so this listener can
    // subscribe exactly once with an honest empty dependency list
    // (react-hooks/exhaustive-deps).
    function onDocMousedown(e: MouseEvent) {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setFocused(false)
        setActiveIndex(-1)
      }
    }
    // FIX-2 layering: the popovers hang under the input, and focus survives
    // scrolling — when the page scrolled the input behind the sticky header,
    // the open panel rode up with it. At z-50 it painted over the header
    // band and its buttons were untouchable on mobile. The popovers now sit
    // at z-30, BELOW the header's z-40: the header always paints and
    // hit-tests above them, so a header control is never covered (an
    // outside click on the header still lands on the control AND closes the
    // panel via the mousedown listener above — no swallowed clicks, no
    // focus-state dead zones).
    document.addEventListener('mousedown', onDocMousedown)
    return () => document.removeEventListener('mousedown', onDocMousedown)
  }, [])

  // Keep the highlighted suggestion in view while arrowing (APG combobox).
  useEffect(() => {
    if (!suggestionsOpen || activeIndex < 0) return
    document
      .getElementById(`${listId}-option-${activeIndex}`)
      ?.scrollIntoView({ block: 'nearest' })
  }, [suggestionsOpen, activeIndex, listId])

  // A fresh load of /#cat-<id> — right-click a footer section link, "open in
  // new tab" — should land on that category: its tab activates and the grid
  // scrolls into view. Plain SPA clicks scroll there themselves (footer
  // goCategory); this covers the URL-is-the-truth case.
  useEffect(() => {
    const m = window.location.hash.match(/^#cat-([a-z-]+)$/)
    if (!m || !CATEGORIES.some((c) => c.id === m[1])) return
    setActiveCat(m[1])
    const t = window.setTimeout(() => {
      scrollToEl(document.getElementById(`cat-${m[1]}`))
    }, 120)
    return () => window.clearTimeout(t)
  }, [])

  async function joinSession(raw?: string) {
    const normalized = normalizeCode(raw ?? joinCode)
    if (normalized.length !== 6) {
      setJoinError(t.home.joinErrorFormat)
      return
    }
    setJoining(true)
    setJoinError(null)
    try {
      const session = await fetchSession(normalized)
      if (!mountedRef.current) return
      setActiveSession(session)
      addRecent({
        code: session.code,
        appId: session.appId,
        createdAt: session.createdAt,
        expiresAt: session.expiresAt,
        title: session.title,
      })
      openApp(session.appId)
      navigate({ name: 'session', code: session.code })
    } catch (err) {
      if (!mountedRef.current) return
      setJoinError(err instanceof Error ? err.message : t.home.joinErrorFallback)
    } finally {
      if (mountedRef.current) setJoining(false)
    }
  }

  // The Search button and Enter open the real results page at /?s=<query>
  // (R13, owner directive): the dropdown handles "I already see the tool",
  // the button handles "show me everything you have for this". The results
  // page is a real address — shareable, back/forward-able, and when nothing
  // matches it ends in the request form instead of a dead end.
  function openSearchPage() {
    const q = query.trim()
    if (!q) {
      document.getElementById('tool-search')?.focus()
      return
    }
    navigate({ name: 'search', query: q })
    setQuery('')
    closeSuggestions()
  }

  // The suggestion activation shared by pointer clicks and Enter (APG).
  function activateSuggestion(app: AppDef) {
    openApp(app.id)
    setQuery('')
    closeSuggestions()
  }

  // Stable chip handlers (CategoryChip is memoized): pressing the pressed
  // chip returns to the full catalog (FIX-2's un-press), and the pressed
  // chip walks to the rail center so the selection never stays clipped at
  // the edge (visual audit).
  const handleChipSelect = useCallback((id: string, el: HTMLElement) => {
    setActiveCat((prev) => (prev === id ? 'all' : id))
    centerChipInRail(el)
  }, [])
  const handleAllSelect = useCallback((el: HTMLElement) => {
    setActiveCat('all')
    centerChipInRail(el)
  }, [])

  // APG combobox keyboard support: arrows move the active suggestion (with
  // wrap), Enter activates it or submits the search as before, Escape closes
  // and keeps focus in the input.
  function onSearchKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (!suggestionsOpen) {
      if (e.key === 'Escape') setFocused(false)
      else if (e.key === 'Enter') openSearchPage()
      return
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActiveIndex((i) => (i + 1) % results.length)
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActiveIndex((i) => (i <= 0 ? results.length - 1 : i - 1))
    } else if (e.key === 'Enter' && activeIndex >= 0) {
      e.preventDefault()
      activateSuggestion(results[activeIndex])
    } else if (e.key === 'Enter') {
      openSearchPage()
    } else if (e.key === 'Escape') {
      closeSuggestions()
    }
  }

  return (
    <div>
      {/* Pre-paint memory probe (your-tools-strip.tsx): flags <html> from the
          device's tool memory before first paint, so the personal strips
          below can reserve their first card row during the hydration frame
          instead of shifting the page. Plain inline script (the layout.tsx
          pre-paint pattern) — runs once from the SSR HTML, never re-runs on
          SPA re-entries, and writes nothing. */}
      <script id="sow-strip-memory-probe" dangerouslySetInnerHTML={{ __html: STRIP_MEMORY_PROBE }} />
      {/* ------------------------------------------------------------- hero */}
      {/* From lg up the hero is two columns: the working search on the left,
          the join-code card on the right — the right quarter of the 1280px
          row is no longer dead space. Below lg the blocks stack in the same
          order as before. R29 (owner): the badge, the demo card and every
          explainer band are gone; the catalog and the FAQ carry the story. */}
      <section className="relative isolate overflow-hidden border-b">
        <div className="mx-auto w-full max-w-6xl px-4 pb-12 pt-9 sm:pb-16 sm:pt-12">
          <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start lg:gap-8">
            <div className="min-w-0">
              {/* Visual hierarchy (T-2): the live count is the hero's focal
                  point — the largest, boldest thing on the page — so the
                  heading and subline are demoted around it: the title a step
                  smaller, the sentence un-bumped, everything else quiet. The
                  subline deliberately does not repeat the number; the focal
                  stat below is the one place the hero states it. */}
              <h1 className="max-w-[30ch] font-display text-[clamp(1.9rem,4.2vw,2.75rem)] font-bold leading-[1.08] tracking-[-0.02em]">
                {t.home.heroTitle}
              </h1>
              <p className="mt-4 max-w-[60ch] text-pretty text-base leading-relaxed text-muted-foreground">
                {t.home.subline}
              </p>

              {/* THE FOCAL NUMBER. The one place the hero states the count —
                  tabular figures so the digits never jitter as the registry
                  grows, baseline-aligned caption, no colors the
                  design language doesn't already carry. Mobile: the number
                  is still the biggest, boldest element at 390px. */}
              <p className="mt-6 flex flex-wrap items-baseline gap-x-4 gap-y-1">
                <span className="font-display text-[clamp(3.5rem,8vw,5.25rem)] font-bold leading-[0.9] tracking-[-0.035em] tabular-nums">
                  {LIVE_TOOL_COUNT}
                </span>
                <span className="max-w-[24ch] text-sm font-medium leading-snug text-muted-foreground sm:text-base">
                  {t.home.focalCountLabel}
                </span>
              </p>

              {/* the search: the hero's main object, filled button inside.
                  ARIA combobox per the APG pattern: the input owns the listbox
                  below (expanded/controls/activedescendant), arrows move the
                  highlight, Enter activates it, Escape closes. */}
              <div
                ref={searchRef}
                className="relative mt-7 max-w-xl"
                onBlur={(e) => {
                  if (!e.currentTarget.contains(e.relatedTarget as Node | null)) closeSuggestions()
                }}
              >
                <Search
                  className="pointer-events-none absolute left-4.5 top-1/2 size-5 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <input
                  id="tool-search"
                  type="search"
                  role="combobox"
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value)
                    setActiveIndex(-1)
                  }}
                  onFocus={() => setFocused(true)}
                  onKeyDown={onSearchKeyDown}
                  // FIX-2: expanded and controls track the LISTBOX itself. The
                  // zero-results note is a role=status message, not the owned
                  // popup — an earlier round reported expanded=true with the
                  // listbox gone; now expanded is false whenever the listbox
                  // is not in the DOM.
                  aria-expanded={suggestionsOpen}
                  aria-controls={suggestionsOpen ? listId : undefined}
                  aria-autocomplete="list"
                  aria-activedescendant={
                    suggestionsOpen && activeIndex >= 0 ? optionId(activeIndex) : undefined
                  }
                  placeholder={t.home.searchPlaceholder}
                  aria-label={t.home.searchAria}
                  className="h-13 w-full rounded-full border bg-card py-3.5 pl-12 pr-24 text-base shadow-none transition-colors placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-ring sm:pr-32 sm:text-[15px]"
                />
                <Button
                  size="lg"
                  className="absolute right-1.5 top-1/2 max-sm:h-11 -translate-y-1/2 gap-1.5 rounded-full px-4 sm:px-5"
                  onClick={openSearchPage}
                >
                  {t.home.searchButton}
                  <ArrowRight className="hidden size-4 sm:block" aria-hidden="true" />
                </Button>
                {suggestionsOpen && (
                  <div className="absolute inset-x-0 top-full z-30 mt-2 overflow-hidden rounded-xl border bg-popover text-left shadow-sm">
                    <ul
                      id={listId}
                      className={cn(
                        'max-h-80 overflow-y-auto p-1.5',
                        // Edge fade (T-2 audit): every inner scroll area needs
                        // a visible affordance — this one fades its bottom
                        // edge only when the list actually overflows the
                        // 320px cap (five rows fit; six or more can scroll),
                        // so a short list keeps its crisp edges. The desktop
                        // scrollbar stays native and visible.
                        results.length >= 6 &&
                          '[mask-image:linear-gradient(to_bottom,black_calc(100%-18px),transparent_100%)]',
                      )}
                      role="listbox"
                      aria-label="Matching tools"
                    >
                      {results.map((app, index) => {
                        const inner = (
                          <>
                            <AppIcon
                              name={app.icon}
                              className={cn(
                                'size-4 shrink-0',
                                app.status === 'live' ? 'text-primary' : 'text-muted-foreground',
                              )}
                            />
                            <span className="min-w-0 flex-1">
                              <span className="flex items-center gap-2 text-sm font-medium">
                                <Marked text={app.name} query={query} />
                                {app.status !== 'live' && (
                                  <span className="text-xs font-normal text-muted-foreground">
                                    planned
                                  </span>
                                )}
                              </span>
                              <span className="block truncate text-xs leading-[1.45] text-muted-foreground">
                                <Marked text={app.tagline} query={query} />
                              </span>
                            </span>
                          </>
                        )
                        const itemClass =
                          'flex w-full items-center gap-3 rounded-md px-2.5 py-2.5 text-left transition-colors hover:bg-accent active:bg-muted motion-reduce:transition-none'
                        return (
                          <li
                            key={app.id}
                            id={optionId(index)}
                            role="option"
                            aria-selected={index === activeIndex}
                          >
                            {/* FIX-2: every row is a real link. The old branch
                                rendered non-live tools as bare buttons — dead
                                rows with no href, no hover URL, no context
                                menu. A plain click opens the app view (a
                                'soon' tool shows its honest "where this is
                                headed" state); the href matches what
                                search-view.tsx result cards already use.
                                Modifier clicks keep their native browser
                                behavior. */}
                            <a
                              {...spaAnchorProps(`/${app.id}`, () => activateSuggestion(app))}
                              className={itemClass}
                            >
                              {inner}
                            </a>
                          </li>
                        )
                      })}
                    </ul>
                    <p className="border-t border-border px-3 py-2 text-xs text-muted-foreground">
                      {t.home.suggestionKeysHint}
                    </p>
                  </div>
                )}
                {focused && query.trim() && results.length === 0 && (
                  <div role="status" className="absolute inset-x-0 top-full z-30 mt-2 rounded-xl border bg-popover p-4 text-left text-sm text-muted-foreground shadow-sm">
                    Nothing matches “{query}” yet. I add tools around what people
                    actually search for. Try “send photos”, “draw together” or “poll”.
                  </div>
                )}
              </div>
              <p className="mt-3 text-sm text-muted-foreground">
                Try “send photos”, “compress images” or “poll the room”, or browse the shelf below.
              </p>

              {/* R17 search-SEO mesh: every chip is a real /search/<q> page —
                  server-rendered, crawlable, with genuine matching tools. The
                  strip seeds Google's long-tail (the owner's keyword idea) and
                  doubles as one-tap shortcuts for people. */}
              <nav
                aria-label="Popular searches"
                className={cn(
                  'mt-4 flex items-center gap-x-2 text-sm',
                  // while a suggestion panel (results or the zero-results
                  // note) overlaps this row, hide it — pills painted through
                  // the panel read as a glitch
                  focused && Boolean(query.trim()) && 'invisible',
                )}
              >
                <span className="shrink-0 text-muted-foreground">{t.home.popularLabel}</span>
                {/* one row that scrolls — never a tag cloud on narrow screens;
                    the right-edge fade marks the chip the row cuts off */}
                <div className="relative min-w-0 flex-1 after:pointer-events-none after:absolute after:inset-y-0 after:right-0 after:w-14 after:bg-gradient-to-l after:from-background after:to-transparent after:content-['']">
                  <ul className="flex flex-nowrap items-center gap-x-2 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none]">
                    {POPULAR_SEEDS().map((seed) => (
                      <li key={seed} className="shrink-0">
                        <a
                          href={`/search/${seed}`}
                          className="inline-flex max-sm:min-h-11 items-center whitespace-nowrap rounded-full border bg-card px-3.5 py-1 text-xs font-medium text-foreground hover:border-primary/40 hover:bg-accent"
                        >
                          {seed.replace(/-/g, ' ')}
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              </nav>

            </div>

            {/* join card: the product's second door, compact and
                first-viewport. FIX-1 (audit) moved it into the hero's right
                column from lg up — a card beside the search instead of a row
                below it; below lg it stays the stacked row it always was. One
                label line; the code boxes, status and QR door under it. The
                QR door is the site's own outline Button with an icon — the
                owner ruled it a living button, not a link, after it had
                flip-flopped link, pill and bare text. It stays outline
                because the viewport's one filled control is the Search
                button (DESIGN.md), and the label carries the verb. */}
            <div className="mt-6 lg:mt-0 lg:rounded-xl lg:border lg:bg-card lg:p-4">
              <p className="flex items-center gap-2 text-sm font-medium">
                <KeyRound className="size-4 text-muted-foreground" aria-hidden="true" /> {t.home.haveCode}
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-3 lg:flex-col lg:items-start">
                {/* T-2 audit: the code cells were barely visible in dark mode —
                    the hairline token ring sat at 25% white on dark card. The
                    homepage override raises the ring and lifts the cell
                    surface; the focus ring stays the token's bright green. */}
                <CodeInput
                  value={joinCode}
                  onChange={(raw) => {
                    setJoinCode(raw)
                    setJoinError(null)
                  }}
                  onComplete={(raw) => void joinSession(raw)}
                  invalid={Boolean(joinError)}
                  errorId={joinError ? 'discover-join-error' : undefined}
                  disabled={joining}
                  className="max-w-full lg:gap-1.5 [&_input]:ring-1 [&_input]:ring-inset [&_input]:ring-border dark:[&_input]:ring-white/40 dark:[&_input]:bg-white/[0.06] lg:[&_input]:size-10 [&_span]:h-auto [&_span]:w-auto [&_span]:bg-transparent [&_span]:font-semibold [&_span]:text-lg [&_span]:leading-none [&_span]:text-muted-foreground [&_span]:after:content-['–']"
                />
                {joining && (
                  <p
                    role="status"
                    className="flex items-center gap-2 text-xs text-muted-foreground"
                  >
                    <Loader2 className="size-3.5 animate-spin" aria-hidden="true" /> {t.home.checkingCode}
                  </p>
                )}
                {joinError && (
                  <p
                    id="discover-join-error"
                    role="alert"
                    className="flex items-start gap-2 text-xs text-destructive"
                  >
                    <CircleAlert className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                    {joinError}
                  </p>
                )}
                <Button
                  variant="outline"
                  onClick={() => openJoin('', true)}
                  className="h-12 w-full gap-2 text-sm font-medium lg:h-10"
                >
                  <QrCode className="size-4" aria-hidden="true" />
                  {t.home.scanQrCta}
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------ your tools */}
      {/* R29 (owner): two strips — pinned tools first, hidden until a star
          exists, then the recently opened, renamed from "Your tools".
          Name-only cards in a fixed grid; client memory only, nothing on a
          first visit. */}
      <PinnedToolsStrip />
      <RecentToolsStrip />

      <div className="mx-auto max-w-6xl px-4">
        {/* ------------------------------------------------------- directory */}
        <section className="relative border-t py-10 sm:py-12" aria-labelledby="the-tools">
          {/* a warm halo behind the catalog (R13): the "quiet white" wall
              under the tool boxes gets a token-tinted wash that both themes
              read as depth — the cards stay crisp on top of it. */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-full"
            style={{
              background:
                'radial-gradient(60% 42% at 50% 0%, color-mix(in oklch, var(--primary) 7%, transparent), transparent 75%), radial-gradient(46% 38% at 82% 58%, color-mix(in oklch, var(--positive) 6%, transparent), transparent 72%)',
            }}
          />
          <div className="flex flex-wrap items-end justify-between gap-3">
            {/* scroll-mt-20: a keyboard jump to #the-tools (footer Sections,
                the CTA button below) must land clear of the 56px sticky
                header — WCAG 2.2 2.4.11; scroll-padding-top covers it too. */}
            <h2
              id="the-tools"
              className="scroll-mt-20 font-display text-2xl font-semibold tracking-[-0.02em] sm:text-3xl"
            >
              {t.home.headingTools}
            </h2>
            <p className="text-sm text-muted-foreground">{t.home.toolsNote}</p>
          </div>

          {/* category rail: filter the grid (the reference directory's chip
              row). These are toggle filters, not tabs — no tablist roles, just
              pressed-state buttons (Tab works like on every chip row).
              Progressive disclosure (T-2): the essentials — All, the
              disclosure chip and the first seven categories of the shelf
              order — stay visible; the long tail sits behind the "+N more"
              chip, which wraps the rail open instead of extending the scroll.
              The catalog grid below never collapses. The wrapper keeps the
              right-edge fade that marks the chip the row cuts off while the
              rail scrolls (meaningless on a wrapped row). */}
          <div
            className={cn(
              'relative mt-4',
              !allCatsOpen &&
                "after:pointer-events-none after:absolute after:inset-y-0 after:right-0 after:w-14 after:bg-gradient-to-l after:from-background after:to-transparent after:content-['']",
            )}
          >
            <div
              role="group"
              aria-label="Tool categories"
              className={cn('flex gap-2 pb-1.5', allCatsOpen ? 'flex-wrap' : 'overflow-x-auto')}
            >
              <button
                aria-pressed={activeCat === 'all'}
                onClick={(e) => handleAllSelect(e.currentTarget)}
                className={cn(
                  'inline-flex max-sm:min-h-11 shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-ring motion-reduce:transition-none',
                  activeCat === 'all'
                    ? 'bg-primary font-medium text-primary-foreground'
                    : 'border bg-card text-foreground hover:bg-accent',
                )}
              >
                {t.home.allToolsChip}
                <span
                  className={cn(
                    'text-xs tabular-nums',
                    activeCat === 'all' ? 'text-primary-foreground' : 'text-muted-foreground',
                  )}
                >
                  {liveCount}
                </span>
              </button>
              {/* the rail's one disclosure: opens the long tail in place */}
              <button
                type="button"
                aria-expanded={allCatsOpen}
                onClick={() => setAllCatsOpen((v) => !v)}
                className="inline-flex max-sm:min-h-11 shrink-0 items-center gap-1.5 rounded-full border bg-card px-3.5 py-2 text-sm font-medium text-muted-foreground transition-colors hover:border-foreground/25 hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring motion-reduce:transition-none"
              >
                {allCatsOpen
                  ? t.home.fewerCategories
                  : t.home.moreCategories(CATEGORIES.length - LEADING_CATEGORY_COUNT)}
                <ChevronDown
                  className={cn(
                    'size-4 transition-transform motion-reduce:transition-none',
                    allCatsOpen && 'rotate-180',
                  )}
                  aria-hidden="true"
                />
              </button>
              {/* R23: the AI tab is a real category — the registry's 'ai'
                  theme, first in CATEGORIES — so it renders from the same map
                  as every other theme, same prominence, honest count. */}
              {leadingCats.map((cat) => (
                <CategoryChip
                  key={cat.id}
                  cat={cat}
                  active={activeCat === cat.id}
                  count={LIVE_APPS_BY_CATEGORY.get(cat.id)?.length ?? 0}
                  onSelect={handleChipSelect}
                />
              ))}
              {/* a deep link (or the hash effect) can land on a category the
                  collapsed rail hides — its chip stays rendered, pressed and
                  reachable (the un-press behavior rides through onSelect) */}
              {strayTailCat && (
                <CategoryChip
                  cat={strayTailCat}
                  active
                  count={LIVE_APPS_BY_CATEGORY.get(strayTailCat.id)?.length ?? 0}
                  onSelect={handleChipSelect}
                />
              )}
              {allCatsOpen &&
                tailCats.map((cat) => (
                  <CategoryChip
                    key={cat.id}
                    cat={cat}
                    active={activeCat === cat.id}
                    count={LIVE_APPS_BY_CATEGORY.get(cat.id)?.length ?? 0}
                    onSelect={handleChipSelect}
                  />
                ))}
            </div>
          </div>

          {/* mood row (crazygames-style): one curated quick-gap shelf between
              the filter rail and the catalog — the same ToolCard machinery in
              the rail's horizontal scroller, no new card component. */}
          <section aria-labelledby="got-two-minutes" className="mt-8">
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <h3 id="got-two-minutes" className="font-display text-xl font-semibold tracking-[-0.01em] sm:text-2xl">
                {t.home.headingQuick}
              </h3>
              <p className="text-sm text-muted-foreground">{t.home.quickNote}</p>
            </div>
            {/* The scroller keeps its visible scrollbar (audit: never hide it
                silently) and gains a right-edge fade marking the cut-off
                card; the cards match the catalog grid's 273px column. */}
            <div className="relative mt-3.5 after:pointer-events-none after:absolute after:inset-y-0 after:right-0 after:w-14 after:bg-gradient-to-l after:from-background after:to-transparent after:content-['']">
              <ul className="flex gap-2.5 overflow-x-auto pb-1.5 pr-0.5 [&>li]:w-[273px] [&>li]:shrink-0">
                {MOOD_ROW_APPS.map((app) => (
                  <ToolCard key={app.id} app={app} openApp={openApp} />
                ))}
              </ul>
            </div>
          </section>

          {/* the grid: every tool reachable — icon tile, name, tagline, open.
              In "all", the cards group under their category headers (each
              group keeps its /#cat-<id> deep-link target), but at catalog
              scale the hub no longer mounts all 1,534 cards: each shelf shows
              its first eight and hands the rest to the theme page that lists
              the whole shelf. A filtered tab still shows that category's full
              list here. */}
          <div id="tools-grid" className="mt-10 space-y-9">
            {CATEGORIES.filter((cat) => activeCat === 'all' || activeCat === cat.id).map((cat) => {
              const apps = APPS_BY_CATEGORY.get(cat.id) ?? []
              // The catalog-scale cap: eight cards per shelf in "all" mode,
              // the full shelf when its tab is active.
              const shown = activeCat === 'all' ? apps.slice(0, GRID_SHELF_CAP) : apps
              const overflow = apps.length - shown.length
              return (
                <div
                  key={cat.id}
                  id={`cat-${cat.id}`}
                  className="scroll-mt-24"
                >
                  {/* Visual audit (mobile): the count lives inside the heading
                      row — a stray "11" at the far edge read as an orphan —
                      and the purpose line holds one truncated line on narrow
                      screens instead of wrapping into a two-line header. */}
                  <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                    <h3 className="flex items-baseline gap-2 font-display text-lg font-semibold tracking-[-0.01em]">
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
                    </h3>
                    <p className="min-w-0 flex-1 truncate text-sm text-muted-foreground sm:whitespace-normal">
                      {cat.purpose}
                    </p>
                  </div>
                  {/* Visual audit (mobile): 2-up at 375px left a 12px
                      description with ~15 visible chars — single column until
                      480px. */}
                  <ul className="mt-3.5 grid grid-cols-1 min-[480px]:grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
                    {shown.map((app) => (
                      <ToolCard key={app.id} app={app} openApp={openApp} />
                    ))}
                  </ul>
                  {overflow > 0 && (
                    <a
                      {...spaAnchorProps(`/themes/${cat.id}`, () => navigate({ name: 'category', categoryId: cat.id }))}
                      className="mt-3 inline-flex min-h-11 items-center gap-1.5 rounded-md px-1 text-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                    >
                      {t.home.seeAllTheme(apps.length, cat.label)}
                      <ArrowRight className="size-3.5" aria-hidden="true" />
                    </a>
                  )}
                </div>
              )
            })}
          </div>

          {/* the directory handoff: everything has a real URL, and the full
              A-to-Z lives one click away at /tools — the hub curates, the
              directory lists. */}
          <div className="mt-10 border-t pt-6">
            <a
              {...spaAnchorProps('/tools', () => navigate({ name: 'tools' }))}
              className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              {t.home.directoryCta(LIVE_COUNT)}
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </a>
          </div>
        </section>

        {/* ------------------------------------------------------------ FAQ */}
        <section className="border-t py-10 sm:py-12" aria-labelledby="faq">
          <h2
            id="faq"
            className="font-display text-2xl font-semibold tracking-[-0.02em] sm:text-3xl"
          >
            {t.home.headingFaq}
          </h2>
          {/* FAQ rhythm (T-2 audit): one row shape for every question — the
              same padding, the same question scale, the same answer
              typography — and the list closes with a bottom border so the
              last row doesn't dangle over the install banner. */}
          <ul className="mt-5 max-w-3xl">
            {HOME_FAQS.map((f) => (
              <li key={f.q} className="border-t border-border py-5 last:border-b">
                <h3 className="text-[15px] font-semibold leading-snug sm:text-base">{f.q}</h3>
                <p className="mt-2 max-w-[62ch] text-pretty text-sm leading-relaxed text-muted-foreground">{f.a}</p>
              </li>
            ))}
          </ul>
        </section>
      </div>

      {/* the install banner closes the page — an offer at the end, not an
          interruption floating over the content mid-scroll. The banner sits
          in the same 6xl container as the FAQ above it and no longer centers
          itself (audit: one alignment system — left edge with the FAQ). */}
      <div className="mx-auto w-full max-w-6xl px-4 pb-12">
        <InstallBanner />
      </div>
    </div>
  )
}
