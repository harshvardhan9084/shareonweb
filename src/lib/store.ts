'use client'

import { create } from 'zustand'
import type { SessionInfo, DeviceType } from '@/lib/types'
import { getApp, getCategory, resolveAppId, CATEGORIES } from '@/lib/registry'
import { appMeta } from '@/lib/seo'
import { CODE_PATH_RE } from '@/lib/code'
import { unslugifyQuery } from '@/lib/search-seeds'
import { scrollToTop } from '@/lib/scroll'
import { SITE_NAME, SITE_TITLE } from '@/lib/site'
import { getPost } from '@/lib/blog'

export type View =
  | { name: 'home' }
  | { name: 'search'; query: string }
  | { name: 'themes' }
  | { name: 'category'; categoryId: string }
  | { name: 'app'; appId: string }
  | { name: 'session'; code: string }
  | { name: 'sessions' }
  | { name: 'help' }
  | { name: 'about' }
  | { name: 'how-to-use' }
  | { name: 'blog' }
  | { name: 'post'; slug: string }
  | { name: 'changelog' }
  | { name: 'rate' }
  | { name: 'feature-request' }
  | { name: 'privacy' }
  | { name: 'terms' }
  | { name: 'links' }
  | { name: 'contact' }
  | { name: 'security' }
  | { name: 'accessibility' }
  | { name: 'roadmap' }
  | { name: 'press' }
  | { name: 'pricing' }
  | { name: 'status' }
  | { name: 'search-visibility' }
  | { name: 'site-map' }
  | { name: 'tools' }

/** The flat content pages, in menu order — one source for parsePath, the
 * sitemap and the menus. */
export const CONTENT_PATHS = [
  '/themes',
  '/tools',
  '/about',
  '/how-to-use',
  '/help',
  '/blog',
  '/changelog',
  '/roadmap',
  '/rate',
  '/feature-request',
  '/contact',
  '/security',
  '/accessibility',
  '/press',
  '/pricing',
  '/status',
  '/search-visibility',
  '/sitemap',
  '/privacy',
  '/terms',
  '/links',
] as const

/**
 * Parse a location pathname into a view. Session codes and tool slugs share
 * one namespace (/share is a tool, /7K2T29 is a session), resolved here from
 * the registry; anything that is neither returns null so callers decide
 * (the server 404s; the shell falls back to home).
 */
export function parsePath(pathname: string): View | null {
  const path = pathname.replace(/\/+$/, '') || '/'
  if (path === '/') return { name: 'home' }
  if (path === '/themes') return { name: 'themes' }
  if (path === '/sessions') return { name: 'sessions' }
  if (path === '/help') return { name: 'help' }
  // Theme pages (/themes/<id>) — the working-theme catalog, one page per
  // category (R12: the footer's Sections links open the category's own page).
  if (path.startsWith('/themes/')) {
    const id = decodeURIComponent(path.slice('/themes/'.length))
    if (id && !id.includes('/') && CATEGORIES.some((c) => c.id === id)) {
      return { name: 'category', categoryId: id }
    }
    return null
  }
  // Blog post slugs share the /blog prefix — checked before the flat paths.
  if (path.startsWith('/blog/')) {
    const slug = decodeURIComponent(path.slice('/blog/'.length))
    if (slug && !slug.includes('/')) return { name: 'post', slug }
    return null
  }
  // R29: the crawlable search pages (/search/<q>) render the same search
  // view as /?s= — the server page passes initialView, and the boot URL
  // application must agree with it or the shell falls back to home.
  if (path.startsWith('/search/')) {
    const slug = decodeURIComponent(path.slice('/search/'.length))
    if (slug && !slug.includes('/')) {
      return { name: 'search', query: unslugifyQuery(slug) }
    }
    return null
  }
  // The bare search page: the landing state of the same view (empty query).
  if (path === '/search') return { name: 'search', query: '' }
  if (path === '/about') return { name: 'about' }
  if (path === '/how-to-use') return { name: 'how-to-use' }
  if (path === '/blog') return { name: 'blog' }
  if (path === '/changelog') return { name: 'changelog' }
  if (path === '/rate') return { name: 'rate' }
  if (path === '/feature-request') return { name: 'feature-request' }
  if (path === '/privacy') return { name: 'privacy' }
  if (path === '/terms') return { name: 'terms' }
  if (path === '/links') return { name: 'links' }
  if (path === '/contact') return { name: 'contact' }
  if (path === '/security') return { name: 'security' }
  if (path === '/accessibility') return { name: 'accessibility' }
  if (path === '/roadmap') return { name: 'roadmap' }
  if (path === '/press') return { name: 'press' }
  if (path === '/pricing') return { name: 'pricing' }
  if (path === '/status') return { name: 'status' }
  if (path === '/search-visibility') return { name: 'search-visibility' }
  if (path === '/sitemap') return { name: 'site-map' }
  // The full directory: every tool grouped by shelf, the honest "see all"
  // target the capped hub grid links to.
  if (path === '/tools') return { name: 'tools' }
  const slug = decodeURIComponent(path.slice(1))
  if (slug.includes('/')) return null
  const lowerSlug = slug.toLowerCase()
  const resolved = resolveAppId(lowerSlug)
  if (resolved) {
    // Variant deep links (/video-call, /quick-pair): keep the variant id as
    // the view's appId so the tool opens on that mode. Every display surface
    // normalizes through getApp/resolveAppId, and the server page keeps the
    // canonical on the tool URL — the variant id is a UX address, not an SEO
    // one. Plain tool slugs resolve to themselves and are unchanged.
    if (lowerSlug !== resolved) return { name: 'app', appId: lowerSlug }
    return { name: 'app', appId: resolved }
  }
  if (CODE_PATH_RE.test(slug.toUpperCase())) {
    return { name: 'session', code: slug.toUpperCase() }
  }
  return null
}

export interface RecentSession {
  code: string
  appId: string
  createdAt: string
  expiresAt: string
  /** Optional cosmetic label the owner can set from the session view. */
  title?: string | null
}

const RECENT_KEY = 'sow.recent.v1'
const LEGACY_RECENT_KEY = 'relay.recent.v1'
const NAME_KEY = 'sow.profile.name'
const LEGACY_NAME_KEY = 'relay.profile.name'
const MAX_RECENT = 20

/** Real paths: /share for tools, /7K2T29 for sessions, /blog/<slug>, and
 * the flat content pages. */
function urlForView(v: View): string {
  if (v.name === 'home') return '/'
  // The search results page lives at /?s=<query> on the hub (R13): the hero's
  // Search button and every "see all results" jump land here, so the query
  // is a real, shareable, back/forward-able address. An empty query is the
  // bare search page instead — /?s= on the hub would just bounce home.
  if (v.name === 'search') {
    return v.query.trim()
      ? `/?s=${encodeURIComponent(v.query)}`
      : '/search'
  }
  if (v.name === 'themes') return '/themes'
  if (v.name === 'category') return `/themes/${v.categoryId}`
  if (v.name === 'app') return `/${v.appId}`
  if (v.name === 'session') return `/${v.code}`
  if (v.name === 'post') return `/blog/${v.slug}`
  if (v.name === 'site-map') return '/sitemap'
  return `/${v.name}`
}

/** Every view change lands at the top of the page — never mid-scroll.
 * (R15: routed through the native scroll helper; the smooth-scroll layer is
 * gone, so nothing can fight the navigation anymore.) */
function scrollTop() {
  if (typeof window !== 'undefined') scrollToTop()
}

/**
 * Per-view scroll memory: the offset each view was left at, remembered when
 * the person navigates forward. Back/forward (popstate) restores it — someone
 * trying ten tools out of curiosity should not lose their place in the
 * catalog every single time they come back home. The map lives for the
 * lifetime of the tab; a fresh load starts clean at the top.
 */
const scrollMemory = new Map<string, number>()
const SCROLL_MEMORY_MAX = 48

/** Stable key for a view: home, app:<id>, session:<code>, post:<slug>, …. */
export function viewKey(v: View): string {
  if (v.name === 'home') return 'home'
  if (v.name === 'category') return `category:${v.categoryId}`
  if (v.name === 'app') return `app:${v.appId}`
  if (v.name === 'session') return `session:${v.code}`
  if (v.name === 'post') return `post:${v.slug}`
  return v.name
}

function rememberScroll(v: View, y: number) {
  if (typeof window === 'undefined') return
  const key = viewKey(v)
  scrollMemory.delete(key)
  scrollMemory.set(key, Math.max(0, Math.round(y)))
  if (scrollMemory.size > SCROLL_MEMORY_MAX) {
    const oldest = scrollMemory.keys().next().value
    if (oldest !== undefined) scrollMemory.delete(oldest)
  }
}

/** The offset a view should be restored to after back/forward, or null. */
export function recallScroll(v: View): number | null {
  if (typeof window === 'undefined') return null
  const hit = scrollMemory.get(viewKey(v))
  return typeof hit === 'number' ? hit : null
}

/**
 * R29: after an SPA view swap the element the person clicked is gone, and
 * without this the browser drops focus to <body> — keyboard and
 * screen-reader users lose their place and nothing announces the new view.
 * <main> is a permanent tabIndex={-1} landmark on every page; focusing it
 * (without scrolling — the view itself already landed at the top) makes the
 * next Tab land inside the new view and gives assistive tech an anchor.
 * Called only from user-initiated actions (navigate/openApp); URL-driven
 * loads go through setState directly and never steal focus.
 */
function focusMain() {
  if (typeof window === 'undefined') return
  const main = document.getElementById('main')
  if (main) main.focus({ preventScroll: true })
}

/**
 * focusMain plus a short re-assertion ladder. When a view change is opened
 * from inside the command palette, Radix's dialog cleanup hands focus back
 * to its trigger — after this handler's commit, in its own effects — which
 * would silently undo the focus above (observed as focus falling to BODY).
 * The immediate call serves every plain-click path; the double-rAF and the
 * one timeout re-assert win the palette race no matter which side lands
 * last. Re-asserting the same element is a no-op on every other path.
 */
function focusMainSoon() {
  focusMain()
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      focusMain()
      window.setTimeout(focusMain, 50)
    }),
  )
}

/** The tab title always matches what the URL would have served server-side. */
export function syncTitle(v: View) {
  if (typeof document === 'undefined') return
  let title = SITE_TITLE
  if (v.name === 'app') {
    const app = getApp(v.appId)
    if (app) title = appMeta(app).title
  } else if (v.name === 'search') {
    const q = v.query.trim()
    title = q
      ? `Search: ${q.slice(0, 40)} · ${SITE_NAME}`
      : `Search the tools · ${SITE_NAME}`
  } else if (v.name === 'themes') {
    title = `All ${CATEGORIES.length} themes · ${SITE_NAME}`
  } else if (v.name === 'category') {
    const cat = getCategory(v.categoryId as never)
    title = `${cat.label.replace(/\s+tools?\s*$/i, '').trim()} tools · ${SITE_NAME}`
  } else if (v.name === 'session') {
    title = 'Join a ShareOnWeb session'
  } else if (v.name === 'sessions') {
    title = 'My Sessions · ShareOnWeb'
  } else if (v.name === 'help') {
    title = `Help Center · ${SITE_NAME}`
  } else if (v.name === 'post') {
    const post = getPost(v.slug)
    title = post ? `${post.title} · ${SITE_NAME}` : `Blog · ${SITE_NAME}`
  } else if (CONTENT_VIEW_TITLES[v.name]) {
    title = CONTENT_VIEW_TITLES[v.name]
  }
  document.title = title
}

/** Client-side titles for the content pages (SPA nav keeps them in lockstep). */
const CONTENT_VIEW_TITLES: Record<string, string> = {
  about: `About · ${SITE_NAME}`,
  'how-to-use': `How to use · ${SITE_NAME}`,
  blog: `Blog · ${SITE_NAME}`,
  changelog: `Changelog · ${SITE_NAME}`,
  rate: `Rate ShareOnWeb · ${SITE_NAME}`,
  'feature-request': `Request a tool · ${SITE_NAME}`,
  privacy: `Privacy · ${SITE_NAME}`,
  terms: `Terms · ${SITE_NAME}`,
  links: `Links · ${SITE_NAME}`,
  contact: `Contact · ${SITE_NAME}`,
  security: `Security · ${SITE_NAME}`,
  accessibility: `Accessibility · ${SITE_NAME}`,
  roadmap: `Roadmap · ${SITE_NAME}`,
  press: `Press kit · ${SITE_NAME}`,
  pricing: `Pricing · ${SITE_NAME}`,
  status: `Status · ${SITE_NAME}`,
  'search-visibility': `Search visibility: AEO, GEO, AIO, SXO · ${SITE_NAME}`,
  'site-map': `Sitemap · ${SITE_NAME}`,
  tools: `The tool directory · ${SITE_NAME}`,
}

function loadRecent(): RecentSession[] {
  if (typeof window === 'undefined') return []
  try {
    const current = window.localStorage.getItem(RECENT_KEY)
    // Migration fallback: read the pre-rename key only when the current one
    // is empty, then complete the migration — copy the payload under
    // RECENT_KEY and drop the legacy entry. The privacy page promises legacy
    // keys "are removed when found" (same cleanup saveProfileName does for
    // relay.profile.name); if the copy hits a quota error the removal never
    // runs and the legacy key stays readable for the next load.
    const legacy = current === null ? window.localStorage.getItem(LEGACY_RECENT_KEY) : null
    const raw = current ?? legacy
    if (raw === null) return []
    const parsed = JSON.parse(raw) as RecentSession[]
    if (!Array.isArray(parsed)) return []
    if (legacy !== null) {
      window.localStorage.setItem(RECENT_KEY, JSON.stringify(parsed.slice(0, MAX_RECENT)))
      window.localStorage.removeItem(LEGACY_RECENT_KEY)
    }
    return parsed.slice(0, MAX_RECENT)
  } catch {
    return []
  }
}

function saveRecent(list: RecentSession[]) {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(RECENT_KEY, JSON.stringify(list.slice(0, MAX_RECENT)))
    // The list now lives under RECENT_KEY, so the pre-rename copy must not
    // resurface later — drop it (privacy page: legacy keys are removed when
    // found; same cleanup saveProfileName does).
    window.localStorage.removeItem(LEGACY_RECENT_KEY)
  } catch {
    // ignore quota errors — a failed setItem jumps here before the removal
    // runs, so the legacy copy is only dropped after the new-key write worked
  }
}

export function loadProfileName(): string {
  if (typeof window === 'undefined') return ''
  try {
    return window.localStorage.getItem(NAME_KEY) ?? window.localStorage.getItem(LEGACY_NAME_KEY) ?? ''
  } catch {
    return ''
  }
}

export function saveProfileName(name: string) {
  if (typeof window === 'undefined') return
  try {
    if (name) window.localStorage.setItem(NAME_KEY, name)
    else window.localStorage.removeItem(NAME_KEY)
    // Remove the pre-rename key so the value does not resurface later.
    window.localStorage.removeItem(LEGACY_NAME_KEY)
  } catch {
    // ignore
  }
}

export function detectDeviceType(): DeviceType {
  if (typeof window === 'undefined') return 'desktop'
  const ua = window.navigator.userAgent
  if (/iPad|Tablet/i.test(ua) || (/Android/i.test(ua) && !/Mobile/i.test(ua))) return 'tablet'
  if (/Mobi|Android|iPhone/i.test(ua)) return 'phone'
  if (window.innerWidth < 768 && 'ontouchstart' in window) return 'phone'
  return 'desktop'
}

interface PlatformStore {
  view: View
  activeAppId: string | null
  activeSession: SessionInfo | null
  joinOpen: boolean
  joinPrefill: string
  joinScan: boolean
  recent: RecentSession[]

  navigate: (v: View) => void
  openApp: (appId: string) => void
  setActiveSession: (s: SessionInfo | null) => void
  openJoin: (prefill?: string, scan?: boolean) => void
  setJoinOpen: (open: boolean) => void
  loadRecent: () => void
  addRecent: (r: RecentSession) => void
  removeRecent: (code: string) => void
  clearRecent: () => void
}

export const usePlatform = create<PlatformStore>((set, get) => ({
  view: { name: 'home' },
  activeAppId: null,
  activeSession: null,
  joinOpen: false,
  joinPrefill: '',
  joinScan: false,
  recent: [],

  navigate: (v) => {
    // Leaving this view: remember where it was scrolled to, so a later
    // back/forward can put the person exactly where they were. Forward
    // navigation itself still lands at the top.
    if (typeof window !== 'undefined') rememberScroll(get().view, window.scrollY)
    set({ view: v })
    if (typeof window !== 'undefined') {
      window.history.pushState(null, '', urlForView(v))
      syncTitle(v)
      scrollTop()
      focusMainSoon()
    }
  },

  openApp: (appId) => {
    // Variant ids ('drop', 'video-call') land on the merged tool's page.
    const id = resolveAppId(appId) ?? appId
    if (typeof window !== 'undefined') rememberScroll(get().view, window.scrollY)
    set({ activeAppId: id, view: { name: 'app', appId: id } })
    if (typeof window !== 'undefined') {
      window.history.pushState(null, '', `/${id}`)
      syncTitle({ name: 'app', appId: id })
      scrollTop()
      focusMainSoon()
    }
  },

  setActiveSession: (s) => set({ activeSession: s }),

  openJoin: (prefill = '', scan = false) =>
    set({ joinOpen: true, joinPrefill: prefill, joinScan: scan }),
  setJoinOpen: (open) =>
    set({
      joinOpen: open,
      joinPrefill: open ? get().joinPrefill : '',
      joinScan: open ? get().joinScan : false,
    }),

  loadRecent: () => set({ recent: loadRecent() }),

  addRecent: (r) => {
    const list = [r, ...loadRecent().filter((x) => x.code !== r.code)].slice(0, MAX_RECENT)
    saveRecent(list)
    set({ recent: list })
  },

  removeRecent: (code) => {
    const list = loadRecent().filter((x) => x.code !== code)
    saveRecent(list)
    set({ recent: list })
  },

  clearRecent: () => {
    saveRecent([])
    set({ recent: [] })
  },
}))

// Cross-tab sync: recents live in localStorage, and a write in another tab
// fires the storage event only in THIS tab — re-read the list here. A null
// key means storage was cleared; re-read then too (it yields an empty list).
// e.storageArea is null in some engines' programmatic events — guard anyway.
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.storageArea === null) return
    if (e.key !== null && e.key !== RECENT_KEY && e.key !== LEGACY_RECENT_KEY) return
    usePlatform.getState().loadRecent()
  })
}

/** Navigate to any real path from outside the shell's view plumbing: parses
 * the pathname into a view (tool, theme, blog post, session code, flat page)
 * and hands it to the store — used by the RelatedBox links and the header
 * hover panels so every link behaves identically to its server-route twin.
 * Unknown paths fall back to a full load, which 404s honestly. */
export function navigateView(href: string) {
  const v = parsePath(href)
  if (v) {
    usePlatform.getState().navigate(v)
  } else {
    if (typeof window !== 'undefined') window.location.assign(href)
  }
}

/**
 * Replace the URL without adding a history entry (used during hydration and
 * back/forward). The tools carry share state in the URL hash (#r=… regex,
 * #pal=… palette, #p=… playground links) and read it from a mount effect —
 * AFTER this sync has run — so the sync must never destroy the hash. When the
 * view's path+search already match the location (the common tool-page case),
 * nothing is written at all: a same-URL replaceState would only strip the
 * hash. When the URL does change (aliases, legacy params, session codes), the
 * current hash is re-attached, read at call time — if a tool has already
 * stripped its own hash, that read sees the stripped state and nothing is
 * resurrected.
 */
export function replaceUrlForView(v: View) {
  if (typeof window === 'undefined') return
  // The crawlable /search/<q> pages keep their address: the view is the same
  // search surface, but rewriting the URL to /?s= would destroy the exact
  // landing address a visitor (or a crawler) arrived on. The bare /search
  // page keeps its address for the same reason.
  if (
    v.name === 'search' &&
    (window.location.pathname.startsWith('/search/') || window.location.pathname === '/search')
  )
    return
  const next = urlForView(v)
  const current = window.location.pathname + window.location.search
  if (next === current) return
  window.history.replaceState(null, '', next + window.location.hash)
}
