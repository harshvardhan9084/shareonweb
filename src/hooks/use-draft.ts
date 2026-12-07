'use client'

// useDraft — the shared localStorage autosave hook for instant tools.
//
// The owner's persistence doctrine: whether work survives a reload depends on
// how much of the user's life is in it. A calculator's numbers can be retyped;
// a resume, an invoice, a timesheet, a deck of flashcards cannot. Tools built
// on this hook keep one JSON draft per tool under a versioned key
// (`sow-<tool-id>-v1`), debounced so typing never blocks, SSR-safe so the
// server render and the first client paint agree, and honest — every tool that
// uses it says so in its PrivacyStrip, and the privacy page's key list carries
// the key.
//
// Deliberately NOT for secrets: the password tools and anything whose input is
// itself the sensitive payload keep zero persistence by design.

import { useCallback, useEffect, useRef, useState } from 'react'

export interface DraftControls {
  /** True once the stored draft (or the default) has been applied on the client. */
  hydrated: boolean
  /** Wipe the stored draft and restore the initial value. */
  reset: () => void
}

export function useDraft<T>(
  key: string,
  initial: T,
  options?: { delay?: number },
): [T, React.Dispatch<React.SetStateAction<T>>, DraftControls] {
  const [value, setValue] = useState<T>(initial)
  const [hydrated, setHydrated] = useState(false)
  const hydratedRef = useRef(false)
  const timerRef = useRef<number | null>(null)
  // Armed by reset(): the value change it triggers must not re-write the
  // defaults the reset just removed from storage. Skips exactly one save.
  const skipNextSaveRef = useRef(false)
  const initialRef = useRef(initial)
  const delay = options?.delay ?? 600

  // Keep the reset target current without writing refs during render.
  useEffect(() => {
    initialRef.current = initial
  })

  // Restore a saved draft once, after mount — never during render. The state
  // updates run inside a task callback (not synchronously in the effect
  // body), so the default paints first and the stored draft lands a tick
  // later — the same pattern the resume builder shipped.
  useEffect(() => {
    let cancelled = false
    const restore = window.setTimeout(() => {
      if (cancelled) return
      try {
        const raw = window.localStorage.getItem(key)
        if (raw) {
          const parsed = JSON.parse(raw) as T
          if (parsed != null) setValue(parsed)
        }
      } catch {
        // A corrupt draft is thrown away silently, never surfaced as an error.
        try {
          window.localStorage.removeItem(key)
        } catch {
          /* storage unavailable — run in-memory */
        }
      }
      hydratedRef.current = true
      setHydrated(true)
    }, 0)
    return () => {
      cancelled = true
      window.clearTimeout(restore)
    }
  }, [key])

  // Debounced autosave: every change lands ~600ms after the last keystroke.
  // The write runs inside the timer callback, never synchronously in the
  // effect body, and skips until hydration has happened once.
  useEffect(() => {
    if (!hydratedRef.current) return
    if (skipNextSaveRef.current) {
      skipNextSaveRef.current = false
      return
    }
    if (timerRef.current != null) window.clearTimeout(timerRef.current)
    timerRef.current = window.setTimeout(() => {
      try {
        window.localStorage.setItem(key, JSON.stringify(value))
      } catch {
        // QuotaExceeded or private mode: the tool keeps working in-memory.
      }
    }, delay)
    return () => {
      if (timerRef.current != null) window.clearTimeout(timerRef.current)
    }
  }, [key, value, delay])

  const reset = useCallback(() => {
    try {
      window.localStorage.removeItem(key)
    } catch {
      /* storage unavailable */
    }
    // A still-pending autosave from earlier typing would re-write the key the
    // removal just wiped out.
    if (timerRef.current != null) {
      window.clearTimeout(timerRef.current)
      timerRef.current = null
    }
    // Restoring the initial value re-runs the autosave effect; arm the skip
    // flag only when the value actually changes, so a no-op reset cannot
    // swallow the next real edit's save.
    setValue((prev) => {
      if (Object.is(prev, initialRef.current)) return prev
      skipNextSaveRef.current = true
      return initialRef.current
    })
  }, [key])

  return [value, setValue, { hydrated, reset }]
}
