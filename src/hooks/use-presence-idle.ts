'use client'

// Hidden-tab presence: while a participant's tab has been asleep (hidden) for
// more than 20 seconds they count as "away" — the room can mark them so
// rosters show an honest "tab asleep" instead of a presence that quietly
// stopped existing. Visible again means active again immediately.
//
// Only meaningful while the room link is up: pass enabled=false while the
// client is disconnected/reconnecting so the flag reads false and no stale
// "away" state is pushed on the next connect.
//
// The flag only ever flips inside callbacks (the visibilitychange listener
// and the arming timer) — never synchronously inside the effect body — so a
// reconnect cannot cascade renders. The returned value is additionally gated
// on "enabled and hidden right now", which makes a stale true impossible even
// when the effect re-subscribes mid-hide.

import { useEffect, useState } from 'react'

/** How long a hidden tab counts as asleep. */
export const PRESENCE_IDLE_AFTER_MS = 20_000

export function usePresenceIdle(enabled: boolean): boolean {
  const [hiddenLong, setHiddenLong] = useState(false)

  useEffect(() => {
    if (typeof document === 'undefined' || !enabled) return
    let timer: ReturnType<typeof setTimeout> | null = null
    const arm = () => {
      // Arm once per hide; the timeout only flips the flag if the tab stays
      // hidden past the threshold (flipping back cancels it).
      if (timer === null) {
        timer = setTimeout(() => {
          timer = null
          setHiddenLong(true)
        }, PRESENCE_IDLE_AFTER_MS)
      }
    }
    const sync = () => {
      if (document.visibilityState === 'hidden') {
        arm()
      } else {
        if (timer !== null) {
          clearTimeout(timer)
          timer = null
        }
        setHiddenLong(false)
      }
    }
    // If the tab is already hidden when this connects, just arm the timer —
    // the flag itself flips via the callback, never synchronously here.
    if (document.visibilityState === 'hidden') arm()
    document.addEventListener('visibilitychange', sync)
    return () => {
      document.removeEventListener('visibilitychange', sync)
      if (timer !== null) clearTimeout(timer)
    }
  }, [enabled])

  return enabled && hiddenLong && (typeof document === 'undefined' || document.visibilityState === 'hidden')
}
