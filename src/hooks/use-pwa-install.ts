'use client'

// Tracks the browser's PWA install affordance and whether the app is already
// running as an installed PWA. R15 rules, learned from the owner's Android
// report ("I don't see any 'install as an app' anywhere"):
//
//  1. The `beforeinstallprompt` event is captured BEFORE React hydrates — a
//     plain script in the root layout stashes it on window.__sowInstall and
//     re-broadcasts it (see layout.tsx). Chrome can fire the event while a
//     slow phone is still hydrating; a useEffect-registered listener missed
//     it, and the one-tap install never appeared anywhere. This hook reads
//     the stash first, then subscribes to the re-broadcast.
//  2. Android gets an install surface EVEN when Chrome has not handed us the
//     prompt event (criteria checks and engagement heuristics can delay or
//     withhold it): the banner and the dialog then teach the two-tap path —
//     Chrome's menu (⋮) → "Install app" / "Add to Home screen" — instead of
//     showing nothing.
//  3. Dismissal stores a 3-day cooldown so the banner does not nag, but the
//     header button, the hamburger item and the footer link stay available
//     on every view regardless.
//  4. Honesty: where an install is genuinely impossible the UI says so via
//     the dialog's per-browser steps rather than a fake button.

import { useEffect, useState, useCallback } from 'react'

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

const DISMISS_UNTIL_KEY = 'sow.pwa.dismissedUntil'
const LEGACY_DISMISS_KEY = 'sow.pwa.dismissed'
const DISMISS_COOLDOWN_MS = 3 * 24 * 60 * 60 * 1000 // re-offer after 3 days

function dismissedRecently(): boolean {
  try {
    const until = window.localStorage.getItem(DISMISS_UNTIL_KEY)
    if (until) {
      const expiry = Number(until)
      if (Number.isFinite(expiry) && Date.now() < expiry) return true
      // The cooldown has run out (or the stamp was never a number): clear
      // the stale key here so it does not sit in storage forever.
      window.localStorage.removeItem(DISMISS_UNTIL_KEY)
      return false
    }
    return window.localStorage.getItem(LEGACY_DISMISS_KEY) === '1'
  } catch {
    return false
  }
}

function platformFromUA(): { isIos: boolean; isAndroid: boolean } {
  const ua = window.navigator.userAgent
  const isIos =
    /iPad|iPhone|iPod/.test(ua) || (/Macintosh/.test(ua) && 'ontouchend' in document)
  const isAndroid = /Android/.test(ua)
  return { isIos, isAndroid }
}

export function usePwaInstall() {
  const [installEvent, setInstallEvent] = useState<BeforeInstallPromptEvent | null>(null)
  const [installed, setInstalled] = useState(false)
  const [isIos, setIsIos] = useState(false)
  const [isAndroid, setIsAndroid] = useState(false)
  const [dismissed, setDismissed] = useState(false)

  useEffect(() => {
    // Belt and braces: even if the layout capture script did not run (a
    // cached page from before it shipped), a listener registered here still
    // catches the event — just later than ideal.
    const onPrompt = (e: Event) => {
      e.preventDefault()
      setInstallEvent(e as BeforeInstallPromptEvent)
    }
    const onInstalled = () => {
      setInstalled(true)
      setInstallEvent(null)
    }
    const onRebroadcast = () => {
      const stash = (window as unknown as { __sowInstall?: { event?: BeforeInstallPromptEvent | null } })
        .__sowInstall
      if (stash?.event) setInstallEvent(stash.event)
    }
    window.addEventListener('beforeinstallprompt', onPrompt)
    window.addEventListener('appinstalled', onInstalled)
    window.addEventListener('sow:install-available', onRebroadcast)
    window.addEventListener('sow:installed', onInstalled)

    // Read the environment after the effect settles (avoids cascading renders
    // and keeps the first client render identical to the server output).
    queueMicrotask(() => {
      const standalone =
        window.matchMedia('(display-mode: standalone)').matches ||
        (window.navigator as unknown as { standalone?: boolean }).standalone === true
      setInstalled(standalone)
      setDismissed(dismissedRecently())

      const { isIos: ios, isAndroid: android } = platformFromUA()
      setIsIos(ios)
      setIsAndroid(android)

      // The stash may already hold an event that fired before hydration.
      const stash = (window as unknown as { __sowInstall?: { event?: BeforeInstallPromptEvent | null } })
        .__sowInstall
      if (stash?.event) setInstallEvent(stash.event)
    })

    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt)
      window.removeEventListener('appinstalled', onInstalled)
      window.removeEventListener('sow:install-available', onRebroadcast)
      window.removeEventListener('sow:installed', onInstalled)
    }
  }, [])

  const dismiss = useCallback(() => {
    try {
      window.localStorage.setItem(DISMISS_UNTIL_KEY, String(Date.now() + DISMISS_COOLDOWN_MS))
      window.localStorage.removeItem(LEGACY_DISMISS_KEY)
    } catch {
      // ignore
    }
    setDismissed(true)
  }, [])

  const promptInstall = useCallback(async (): Promise<'accepted' | 'dismissed' | 'unavailable'> => {
    if (!installEvent) return 'unavailable'
    try {
      await installEvent.prompt()
      const { outcome } = await installEvent.userChoice
      if (outcome === 'accepted') setInstallEvent(null)
      return outcome
    } catch {
      // Some browsers reject prompt() — a stale event, a missed gesture
      // requirement. Callers treat 'unavailable' as "show the manual steps".
      return 'unavailable'
    }
  }, [installEvent])

  const canInstall = installEvent != null && !installed

  return {
    canInstall,
    installed,
    isIos,
    isAndroid,
    dismiss,
    promptInstall,
    // Shown when this device has a real way to install: the native prompt,
    // the iOS Add-to-Home-Screen path, or Android's own menu path (taught
    // step by step when the one-tap prompt has not arrived).
    bannerVisible: (canInstall || isIos || isAndroid) && !installed && !dismissed,
  }
}
