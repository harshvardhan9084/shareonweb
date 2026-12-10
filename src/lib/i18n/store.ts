import { create } from 'zustand'
import { en } from '@/lib/i18n/en'
import { hi } from '@/lib/i18n/hi'
import type { Dict } from '@/lib/i18n/types'

// The interface language (Q4 i18n start — docs/vision-1-year.md: "the
// interface and the privacy sentences — honest translation reviewed, never
// machine-published alone"). v1 scope: English full; Hindi for the chrome
// (header + footer), the home stat band and the privacy short version, with
// the machine-drafted status disclosed in the footer and on the privacy page
// — never silently machine-published.
//
// BOOT STATE IS ALWAYS 'en', AND THAT IS DELIBERATE: every translated surface
// is server-prerendered in English, so the first client render must produce
// the same strings or React hydration mismatches. hydrate() (called from the
// app-shell boot effect) upgrades the language right after mount and the
// components re-render with the persisted language. The inline pre-paint
// script in layout.tsx fixes <html lang> and the .lang-hi font class BEFORE
// first paint, so the screen-reader voice and the Devanagari glyph shaping
// are correct even while the first painted strings are English for one frame.

export type Language = 'en' | 'hi'

// The stored value is the bare string ('en' | 'hi'), not JSON — the pre-paint
// script in layout.tsx compares it directly.
const STORAGE_KEY = 'sow.language.v1'

function readStoredLang(): Language {
  if (typeof window === 'undefined') return 'en'
  try {
    return window.localStorage.getItem(STORAGE_KEY) === 'hi' ? 'hi' : 'en'
  } catch {
    return 'en'
  }
}

// Side effects shared by hydrate() and setLang(): the document element must
// carry the right BCP-47 language (screen readers pick their voice from it)
// and the .lang-hi hook globals.css uses to chain the Devanagari face into
// the font stacks.
function applyLang(lang: Language) {
  if (typeof document === 'undefined') return
  document.documentElement.lang = lang
  document.documentElement.classList.toggle('lang-hi', lang === 'hi')
}

interface LanguageStore {
  /** The interface language. 'en' until hydrate() runs (see the boot note above). */
  lang: Language
  /** True once localStorage has been read on this boot (client-only). */
  hydrated: boolean
  setLang: (lang: Language) => void
  hydrate: () => void
}

export const useLanguage = create<LanguageStore>((set, get) => ({
  lang: 'en',
  hydrated: false,

  hydrate: () => {
    const lang = readStoredLang()
    applyLang(lang)
    set({ lang, hydrated: true })
  },

  setLang: (lang) => {
    // Boot-race guard (the tool-history.ts:86 pattern): a click cannot
    // normally precede the boot hydrate, but the write must never trust
    // un-hydrated state — read storage first whenever hydration has not
    // happened yet.
    if (!get().hydrated) get().hydrate()
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(STORAGE_KEY, lang)
      } catch {
        // ignore quota/private-mode errors — the choice stays in memory only
      }
    }
    applyLang(lang)
    set({ lang })
  },
}))

const DICTIONARIES: Record<Language, Dict> = { en, hi }

/** The dictionary for the current language — the one lookup every surface uses. */
export function useT(): Dict {
  return useLanguage((s) => DICTIONARIES[s.lang])
}

// Cross-tab sync (the tool-history.ts precedent): another tab's setLang
// writes fire the storage event only in the OTHER tabs — re-hydrate here so
// the interface follows. A null key means storage was cleared; re-reading
// yields 'en'. e.storageArea is null in some engines' programmatic events —
// guard anyway.
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.storageArea === null) return
    if (e.key !== null && e.key !== STORAGE_KEY) return
    useLanguage.getState().hydrate()
  })
}
