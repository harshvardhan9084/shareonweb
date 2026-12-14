'use client'

// The landing's install banner (R15 rework). Visible on every device that
// has a real way to install — the native prompt (Chromium), iOS Add-to-
// Home-Screen, or Android's own menu path — instead of vanishing when
// Chrome withholds its one-tap event (the owner's report: "I don't see any
// 'install as an app' anywhere on my mobile"). The button runs the native
// prompt when one exists; otherwise it opens the dialog with the exact
// manual steps. Dismissal keeps its 3-day cooldown.

import { toast } from 'sonner'
import { usePwaInstall } from '@/hooks/use-pwa-install'
import { useInstallDialog } from '@/components/platform/install-dialog'
import { BrandMark } from '@/components/platform/app-icon'
import { Button } from '@/components/ui/button'
import { X, Download, Share, PlusSquare, MoreVertical } from 'lucide-react'

export function InstallBanner() {
  const { bannerVisible, canInstall, dismiss, promptInstall } = usePwaInstall()
  const setInstallOpen = useInstallDialog((s) => s.setOpen)
  if (!bannerVisible) return null

  async function onInstall() {
    if (!canInstall) {
      setInstallOpen(true)
      return
    }
    const outcome = await promptInstall()
    if (outcome === 'accepted') toast.success('ShareOnWeb was installed. Find it on your home screen.')
    else if (outcome === 'unavailable') setInstallOpen(true)
    // 'dismissed' keeps the banner; no nagging either way.
  }

  return (
    <section
      aria-label="Install ShareOnWeb"
      className="sow-rise-in relative mt-8 max-w-3xl"
    >
      {/* Space reservation would need cookies; the transform reveal keeps the
          pop from jumping. (bannerVisible flips once the install probe settles
          client-side, so boot HTML renders nothing here — the banner's first
          appearance animates in, transform + opacity only.) */}
      <div className="flex items-center gap-3 rounded-lg border bg-card p-3.5 sm:gap-4 sm:p-4">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground">
          <BrandMark className="size-5" variant="mono" />
        </span>

        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold">Install ShareOnWeb as an app</p>
          {canInstall ? (
            <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
              Add it to your home screen. One tap to send files, share screens and meet — nothing
              uploaded.
            </p>
          ) : isIosBanner() ? (
            <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs leading-relaxed text-muted-foreground">
              In Safari, tap <Share className="inline size-3.5 shrink-0 text-foreground" aria-label="Share" />{' '}
              Share, then <PlusSquare className="inline size-3.5 shrink-0 text-foreground" aria-label="Add to Home Screen" />{' '}
              <span className="font-medium text-foreground">Add to Home Screen</span>.
            </p>
          ) : (
            <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs leading-relaxed text-muted-foreground">
              In Chrome, tap the menu{' '}
              <MoreVertical className="inline size-3.5 shrink-0 text-foreground" aria-label="Chrome menu, three dots" />{' '}
              at the top right, then{' '}
              <span className="font-medium text-foreground">Install app</span> (or “Add to Home
              screen”).
            </p>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {/* T-2 audit: 44px touch floor on mobile for both controls. */}
          <Button size="sm" className="h-9 max-sm:h-11 gap-1.5" onClick={() => void onInstall()}>
            <Download className="size-4" aria-hidden="true" />
            {canInstall ? 'Install' : 'How'}
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="size-9 max-sm:size-11 text-muted-foreground hover:text-foreground"
            aria-label="Dismiss install suggestion"
            onClick={dismiss}
          >
            <X className="size-4" aria-hidden="true" />
          </Button>
        </div>
      </div>
    </section>
  )
}

// iOS check kept tiny and local: the banner only needs the branch, not the
// whole platform set. (Chrome on iOS shows this Safari path too — it is the
// only one iOS offers.)
function isIosBanner(): boolean {
  if (typeof window === 'undefined') return false
  const ua = window.navigator.userAgent
  return /iPad|iPhone|iPod/.test(ua) || (/Macintosh/.test(ua) && 'ontouchend' in document)
}
