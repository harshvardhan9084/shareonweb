import { create } from 'zustand'
import { resolveAppId } from '@/lib/registry'

// The platform's memory of the tools a person actually uses (R28). Until now
// every returning visit started from zero — no recents, no pins across the
// catalog — the one experience layer every loved tool hub ships (Raycast, VS Code,
// Notion all remember what you reach for). Two lists, localStorage only:
//
// - recent: the tools opened, most-recent-first (deduped, capped). Written
//   by the app shell whenever a tool view is shown — every navigation path
//   funnels through that one place.
// - pinned: the tools the person starred from a tool page, in pin order
//   (newest pin first, capped). Unpinned from the home strip or the page
//   itself.
//
// Both validate against the registry on load, so ids of renamed, merged or
// retired tools cannot survive in storage as dead links. Nothing leaves the
// device — same doctrine as sow.recent.v1 (sessions).

// Exported so the homepage's pre-paint probe (your-tools-strip.tsx →
// discover-view.tsx) reads the exact same keys the store writes — no
// duplicated literals to drift apart.
export const RECENT_KEY = 'sow.tools.recent.v1'
export const PINNED_KEY = 'sow.tools.pinned.v1'
const MAX_RECENT = 12
const MAX_PINNED = 12

function readIds(key: string): string[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(key)
    if (!raw) return []
    const parsed = JSON.parse(raw) as unknown
    if (!Array.isArray(parsed)) return []
    // Canonicalize through the registry: aliases collapse to their tool and
    // unknown ids (renamed, merged or retired tools) are dropped.
    const out: string[] = []
    for (const item of parsed) {
      if (typeof item !== 'string') continue
      const canonical = resolveAppId(item)
      if (canonical && !out.includes(canonical)) out.push(canonical)
    }
    return out
  } catch {
    return []
  }
}

function writeIds(key: string, ids: string[]) {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(key, JSON.stringify(ids))
  } catch {
    // ignore quota errors — the memory is a convenience, never a store of truth
  }
}

function canonicalId(appId: string): string {
  return resolveAppId(appId) ?? appId
}

interface ToolMemoryStore {
  /** Most-recently-opened tools, MRU first. Empty until hydrate() runs. */
  recent: string[]
  /** Starred tools, newest pin first. Empty until hydrate() runs. */
  pinned: string[]
  /** True once localStorage has been read on this boot (client-only). */
  hydrated: boolean
  hydrate: () => void
  record: (appId: string) => void
  togglePin: (appId: string) => void
}

export const useToolHistory = create<ToolMemoryStore>((set, get) => ({
  recent: [],
  pinned: [],
  hydrated: false,

  hydrate: () => {
    set({ recent: readIds(RECENT_KEY), pinned: readIds(PINNED_KEY), hydrated: true })
  },

  record: (appId) => {
    // Boot-race guard: on a full page load of a tool page the shell's
    // record effect can fire before its hydrate() (declaration order in
    // the component). Recording from the un-hydrated empty list would
    // write back just this tool and clobber the stored memory — so read
    // storage first whenever hydration has not happened yet.
    if (!get().hydrated) get().hydrate()
    const id = canonicalId(appId)
    const list = [id, ...get().recent.filter((x) => x !== id)].slice(0, MAX_RECENT)
    writeIds(RECENT_KEY, list)
    set({ recent: list })
  },

  togglePin: (appId) => {
    // Same guard as record: a pin click cannot normally precede the boot
    // hydrate, but the write must never trust an un-hydrated list.
    if (!get().hydrated) get().hydrate()
    const id = canonicalId(appId)
    const current = get().pinned
    const isPinned = current.includes(id)
    // Newest pin lands first so the home strip and the palette both read
    // "most recently pinned" before older stars. Unpinned when already there.
    const list = isPinned
      ? current.filter((x) => x !== id)
      : [id, ...current].slice(0, MAX_PINNED)
    writeIds(PINNED_KEY, list)
    set({ pinned: list })
  },
}))

/** Recent tools that are not pinned — the strip's "jump back in" tail. */
export function unPinnedRecent(recent: string[], pinned: string[]): string[] {
  return recent.filter((id) => !pinned.includes(id))
}

// Cross-tab sync: another tab's record/togglePin writes fire the storage
// event only in the OTHER tabs — re-hydrate both lists here when one of the
// store's keys changed (a null key means storage was cleared; re-reading
// yields empty lists). e.storageArea is null in some engines' programmatic
// events — guard anyway.
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.storageArea === null) return
    if (e.key !== null && e.key !== RECENT_KEY && e.key !== PINNED_KEY) return
    useToolHistory.getState().hydrate()
  })
}
