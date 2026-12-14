'use client'

// /how-to-use — the honest manual: first tool, first session, keyboard-first
// navigation, installing the app. Illustrated with the same ShotFrame
// previews used on the home page.

import { Button } from '@/components/ui/button'
import { ContentShell, ProseH2, ProseP, ProseUL, ProseMeta } from '@/components/platform/content-shell'
import { SITE_RELATED } from '@/lib/related-links'
import { ShotFrame, ShotShare, ShotQR, ShotSpeed } from '@/components/platform/shot-frame'
import { usePlatform } from '@/lib/store'
import { spaAnchorProps } from '@/components/platform/spa-anchor'
import { quickStart } from '@/lib/quick-start'
import { useCommandPalette } from '@/components/platform/command-palette'
import { useShortcuts } from '@/hooks/use-keyboard-nav'
import { ArrowRight, Command, Keyboard, Share2 } from 'lucide-react'

export function HowToUseView() {
  const navigate = usePlatform((s) => s.navigate)
  const openJoin = usePlatform((s) => s.openJoin)
  const openPalette = useCommandPalette((s) => s.setOpen)
  const openShortcuts = useShortcuts((s) => s.setOpen)

  return (
    <ContentShell
      related={SITE_RELATED["how-to-use"]}
      eyebrow="How to use"
      title="From “I need this right now” to done, in about three clicks"
      description="There is no setup and nothing to learn up front. This page is the short manual: the two kinds of tools, the code-based sessions, and the keyboard that skips the mouse entirely."
    >
      <div className="space-y-4">
        <ProseH2 id="instant-tools">1. Instant tools: open, use, done</ProseH2>
        <ProseP className="max-w-[70ch]">
          Nearly every tool in the catalog runs at its own address — /zip, /image,
          /qr, /json and so on. Open one and it is live: pick a file or paste text,
          get the result. The work happens in your browser, so the network is not
          in the way — and the few tools that do touch the network say so on their
          own pages before you run anything.
        </ProseP>
        <div className="max-w-[70ch]">
        <ProseUL
          items={[
            'Type what you want into the home-page search — “compress images for a form”, “make a qr for my wifi” — and press Enter to search; arrow down to a suggestion and Enter opens that tool.',
            'Each tool page has its own notes: what it does, what it deliberately will not do, and answers to common questions at the bottom.',
            'Nothing to clean up afterwards: close the tab and there is nothing left, because the tools that send nothing anywhere sent nothing.',
          ]}
        />
        </div>
        <div className="flex flex-wrap gap-2.5 pt-1">
          <Button className="min-h-[44px] md:min-h-0" onClick={() => void quickStart('share')}>
            <Share2 className="size-4" aria-hidden="true" /> Send files between devices now
          </Button>
          <Button asChild variant="outline" className="min-h-[44px] md:min-h-0 bg-transparent">
            <a {...spaAnchorProps('/', () => navigate({ name: 'home' }))}>
              Browse the catalog <ArrowRight className="size-4" aria-hidden="true" />
            </a>
          </Button>
        </div>
      </div>

      <div className="space-y-4">
        <ProseH2 id="live-sessions">2. Live sessions: two devices, one code</ProseH2>
        <ProseP className="max-w-[70ch]">
          When the job needs two devices, start a session: you get a six-character
          code like 7K2-T29. Open the same address on the other device (type the
          code, scan the QR, or just open the link) and the two browsers connect
          straight to each other.
        </ProseP>
        <div className="grid gap-4 sm:grid-cols-2">
          <ShotFrame url="shareonweb.vercel.app/share" label="moving a file">
            <ShotShare />
          </ShotFrame>
          <ShotFrame url="shareonweb.vercel.app/share" label="joining by camera">
            <ShotQR />
          </ShotFrame>
        </div>
        <div className="max-w-[70ch]">
        <ProseUL
          items={[
            'Join by typing the code on Discover, scanning a QR, or opening the session link the host shares.',
            'Sessions live for 24 hours and then are gone — including everything that passed through them.',
            'If the connection dips mid-transfer, the session reconnects and unsent files stay queued on your side.',
          ]}
        />
        </div>
        <div className="flex flex-wrap gap-2.5 pt-1">
          <Button onClick={() => openJoin()} variant="outline" className="min-h-[44px] md:min-h-0 bg-transparent">
            <ArrowRight className="size-4" aria-hidden="true" /> I have a code
          </Button>
        </div>
      </div>

      <div className="space-y-4">
        <ProseH2 id="keyboard">3. Without the mouse</ProseH2>
        <ProseP className="max-w-[70ch]">
          Standard buttons cover almost everything: Tab to move, Enter to activate,
          Esc to close. On top of that, a handful of single keys and the command
          palette make the whole site keyboard-first.
        </ProseP>
        {/* Key/description pairs as a dl (dt = the key, dd = what it does) —
            the association screen readers can actually follow. Rows share the
            list rhythm of the ProseUL bullets in this view: mb-2.5 spacing,
            the same 6px dot at the same offset. */}
        <div className="max-w-[70ch]">
        <dl className="space-y-2.5">
          {[
            ['/ or s', 'Focus the search box on Discover'],
            ['t', 'Scroll to the tool catalog (on Discover)'],
            ['g then h / s / c', 'Discover / My Sessions / Help Center'],
            ['m', 'Open the menu (every page is in it)'],
            ['⌘K or Ctrl K', 'Command palette: start any tool, join a code'],
            ['?', 'The full shortcuts sheet'],
          ].map(([keys, what]) => (
            <div key={keys} className="flex items-start gap-2.5">
              <dt className="flex shrink-0 items-center gap-2.5 font-mono text-sm font-medium leading-relaxed text-foreground">
                <span
                  className="size-1.5 shrink-0 rounded-full bg-primary/70"
                  aria-hidden="true"
                />
                {keys}
              </dt>
              <dd className="min-w-0 flex-1 leading-relaxed text-muted-foreground">{what}</dd>
            </div>
          ))}
        </dl>
        </div>
        <div className="flex flex-wrap gap-2.5 pt-1">
          <Button variant="outline" className="min-h-[44px] md:min-h-0 bg-transparent" onClick={() => openShortcuts(true)}>
            <Keyboard className="size-4" aria-hidden="true" /> Open the shortcuts sheet
          </Button>
          <Button variant="outline" className="min-h-[44px] md:min-h-0 bg-transparent" onClick={() => openPalette(true)}>
            <Command className="size-4" aria-hidden="true" /> Open the command palette
          </Button>
        </div>
        <ProseMeta>
          Single keys never fire while you are typing in a field, so they cannot eat a
          character you meant for a tool.
        </ProseMeta>
      </div>

      <div className="space-y-4">
        <ProseH2 id="measure">4. Check your connection, then trust it</ProseH2>
        <ProseP className="max-w-[70ch]">
          /speed-test measures real throughput from this tab — parallel streams,
          latency, jitter and bufferbloat — and turns the numbers into answers: will
          4K streaming, cloud gaming or HD calls fit on this line? Nothing is
          stored on any server; the test rides public endpoints, prints exactly
          how much data it moved, and keeps your run history on this device only.
        </ProseP>
        <ShotFrame url="shareonweb.vercel.app/speed-test" label="measured here" className="max-w-xl">
          <ShotSpeed />
        </ShotFrame>
        <ProseMeta>Stylized preview — the real gauge runs live at /speed-test.</ProseMeta>
      </div>

      <div className="space-y-4">
        <ProseH2 id="install">5. Install it like an app</ProseH2>
        <ProseP className="max-w-[70ch]">
          In Chrome or Edge, use the Install button in the header (or browser menu →
          Install app). On iPhone or iPad, open ShareOnWeb in Safari and choose Add
          to Home Screen. Installed, the tools open instantly and the shell works
          offline for tools you have already visited — each one caches its own
          interface, not your data.
        </ProseP>
      </div>
    </ContentShell>
  )
}
