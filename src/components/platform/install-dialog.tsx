'use client'

// The install dialog — the one visible, always-available answer to "install
// as an app" on every device (R15, the owner's report: on an uninstalled
// Android there was NO install affordance anywhere, because everything was
// gated on Chrome's one-tap prompt event). Opened from the header button,
// the hamburger, the footer link and the landing banner.
//
// What it shows, per device:
//  - Chrome/Edge with the native prompt captured: one big Install button —
//    the browser's own dialog does the rest.
//  - Android without the prompt event (Chrome withholds it until its own
//    criteria/engagement checks pass): the exact two taps that always work —
//    menu (⋮) → "Install app" / "Add to Home screen".
//  - iOS Safari: Share → "Add to Home Screen".
//  - Desktop: the install icon in the address bar.

import { create } from 'zustand'
import { toast } from 'sonner'
import { usePwaInstall } from '@/hooks/use-pwa-install'
import { BrandMark } from '@/components/platform/app-icon'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Download, Share, MoreVertical, Monitor, SquareArrowOutUpRight, PlusSquare } from 'lucide-react'

interface InstallDialogStore {
  open: boolean
  setOpen: (open: boolean) => void
}

export const useInstallDialog = create<InstallDialogStore>((set) => ({
  open: false,
  setOpen: (open) => set({ open }),
}))

function StepRow({ n, children }: { n: number; children: React.ReactNode }) {
  return (
    <li className="flex items-start gap-3">
      <span
        aria-hidden="true"
        className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-primary/10 font-mono text-xs font-semibold text-primary"
      >
        {n}
      </span>
      <span className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-sm leading-relaxed">
        {children}
      </span>
    </li>
  )
}

const iconClass = 'inline size-4 shrink-0 text-foreground'

export function InstallDialog() {
  const open = useInstallDialog((s) => s.open)
  const setOpen = useInstallDialog((s) => s.setOpen)
  const { canInstall, installed, isIos, isAndroid, promptInstall } = usePwaInstall()

  async function onInstall() {
    const outcome = await promptInstall()
    if (outcome === 'accepted') {
      toast.success('ShareOnWeb was installed. Find it on your home screen.')
      setOpen(false)
    }
    // 'dismissed' keeps the dialog open — the person changed their mind
    // mid-decision; 'unavailable' leaves the manual steps visible below.
  }

  const manualSteps = installed ? null : isIos ? (
    <ol className="space-y-2.5">
      <StepRow n={1}>
        Open this site in Safari and tap the Share button{' '}
        <Share className={iconClass} aria-label="Share" /> at the bottom of the screen.
      </StepRow>
      <StepRow n={2}>
        Scroll down and tap <PlusSquare className={iconClass} aria-label="Add to Home Screen" />{' '}
        <span className="font-medium text-foreground">Add to Home Screen</span>.
      </StepRow>
      <StepRow n={3}>
        Tap <span className="font-medium text-foreground">Add</span> — ShareOnWeb opens from its
        own icon, like an app.
      </StepRow>
    </ol>
  ) : isAndroid ? (
    <ol className="space-y-2.5">
      <StepRow n={1}>
        Tap Chrome&apos;s menu <MoreVertical className={iconClass} aria-label="Chrome menu, three dots" />{' '}
        at the top right of the screen.
      </StepRow>
      <StepRow n={2}>
        Tap{' '}
        <span className="font-medium text-foreground">
          Install app
        </span>{' '}
        — on older Chrome it is called{' '}
        <span className="font-medium text-foreground">Add to Home screen</span>.
      </StepRow>
      <StepRow n={3}>
        Confirm — ShareOnWeb opens from its own icon, like an app.
      </StepRow>
    </ol>
  ) : (
    <ol className="space-y-2.5">
      <StepRow n={1}>
        Look at the right end of the address bar for the install icon{' '}
        <Monitor className={iconClass} aria-label="Install icon" />.
      </StepRow>
      <StepRow n={2}>
        Click it and choose{' '}
        <span className="font-medium text-foreground">Install</span> — or open the browser menu
        and pick <span className="font-medium text-foreground">Install ShareOnWeb</span>.
      </StepRow>
    </ol>
  )

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2.5">
            <span className="flex size-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <BrandMark className="size-5" variant="mono" />
            </span>
            Install ShareOnWeb
          </DialogTitle>
          <DialogDescription>
            {installed
              ? 'You are already running the installed app — it opens from its own icon.'
              : 'Put ShareOnWeb on your home screen: one tap to send files, share screens and meet, straight from its own icon.'}
          </DialogDescription>
        </DialogHeader>

        {installed ? null : (
          <>
            {canInstall && (
              <Button size="lg" className="w-full gap-2" onClick={() => void onInstall()}>
                <Download className="size-4" aria-hidden="true" />
                Install now — one tap
              </Button>
            )}

            {manualSteps}

            <p className="flex items-start gap-2 rounded-lg bg-muted/60 p-3 text-xs leading-relaxed text-muted-foreground">
              <SquareArrowOutUpRight className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
              The installed app opens standalone — no browser bars — and every on-device tool
              keeps working with no connection. Nothing you do is ever uploaded.
            </p>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}
