'use client'

// ConnectionPill — the honest offline moment (R28). The entire brand is
// "runs on your device", yet until now a dropped connection looked exactly
// like any broken site: silent. This pill appears only when the browser
// reports offline, says what still works (every on-device tool) and what
// does not (live rooms, the AI answers), and disappears when the
// connection returns. A dismissal lasts for the tab session.

import { useState, useSyncExternalStore } from 'react'
import { X, WifiOff } from 'lucide-react'

// Connectivity is an external system — subscribe, don't mirror it into
// state. Server snapshot claims online so the pill never renders in boot
// HTML; the browser snapshot flips it the moment it is wrong.
function subscribeConnectivity(callback: () => void) {
  window.addEventListener('online', callback)
  window.addEventListener('offline', callback)
  return () => {
    window.removeEventListener('online', callback)
    window.removeEventListener('offline', callback)
  }
}

export function ConnectionPill() {
  const offline = useSyncExternalStore(
    subscribeConnectivity,
    () => !navigator.onLine,
    () => false,
  )
  const [dismissed, setDismissed] = useState(false)

  // A dismiss lasts for this tab session: the person has read what the pill
  // says, and a fresh page load re-arms it. (Re-arming per episode would
  // need an effect-driven reset — the same cascading-render pattern the
  // hooks rules exist to avoid.)

  if (!offline || dismissed) return null

  return (
    <div
      role="status"
      data-connection-pill
      className="fixed inset-x-0 bottom-0 z-50 border-t bg-background/95 backdrop-blur"
    >
      {/* pb clears the iOS home indicator (viewportFit: cover) and falls back
          to the same 0.625rem the py-2.5 gave on notched-less browsers. */}
      <div className="mx-auto flex w-full max-w-6xl items-center gap-2.5 px-4 py-2.5 pb-[max(env(safe-area-inset-bottom),0.625rem)] text-sm">
        <WifiOff className="size-4 shrink-0 text-primary" aria-hidden="true" />
        <p className="min-w-0 flex-1 truncate leading-snug text-muted-foreground">
          <span className="font-medium text-foreground">You are offline.</span> On-device
          tools keep working — live rooms and the AI answers need a connection.
        </p>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label="Dismiss the offline notice"
          className="-m-1 flex size-9 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
        >
          <X className="size-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  )
}
