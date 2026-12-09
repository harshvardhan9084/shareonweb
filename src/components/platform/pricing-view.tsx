'use client'

// /pricing — one honest page about money. Every tool is free; this page says
// what free means, why it can be true (instant tools run on the visitor's
// device; the only server cost is the small session relay), and what keeps
// the claim honest (open source, no venture funding). No tiers, no "premium
// coming", no invented anything.

import { Button } from '@/components/ui/button'
import { ContentShell, ProseH2, ProseP, ProseUL, ProseMeta } from '@/components/platform/content-shell'
import { SITE_RELATED } from '@/lib/related-links'
import { usePlatform } from '@/lib/store'
import { spaAnchorProps } from '@/components/platform/spa-anchor'
import { GITHUB_REPO_URL, SITE_URL } from '@/lib/site'
import { toast } from 'sonner'
import { BadgeDollarSign, Github, Share2 } from 'lucide-react'

export function PricingView() {
  const navigate = usePlatform((s) => s.navigate)

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(SITE_URL)
      toast.success('Link copied — that is the whole growth plan.')
    } catch {
      toast.error('The clipboard refused. The address is ' + SITE_URL)
    }
  }

  return (
    <ContentShell
      related={SITE_RELATED["pricing"]}
      eyebrow="Pricing"
      title="Everything here is free. That is the whole price list."
      description="There is one plan, it costs nothing, and every tool is on it. This page explains what free means here, why it can stay true, and how the project stays honest about it."
    >
      <div className="rounded-xl border bg-card p-6 text-center">
        <div className="flex items-center justify-center gap-2">
          <span className="font-display text-4xl font-semibold tracking-[-0.02em] text-foreground">$0</span>
          <BadgeDollarSign className="size-6 text-primary" aria-hidden="true" />
        </div>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          No card, no email, no trial countdown. A live session starts with one
          click and the hundredth instant tool costs exactly what the first one
          did.
        </p>
      </div>

      <div className="space-y-4">
        <ProseH2>What free means here</ProseH2>
        <ProseUL
          items={[
            'No plans and no tiers — there is nothing to upgrade to, because there is nothing locked.',
            'No trials and no timers — a tool does not get worse after seven days, because there is no seven days.',
            'No feature paywalls — every mode of every tool is open, including the ones other sites put behind "pro".',
            'No ads — the site does not carry ad scripts, ad slots, or "sponsored" anything.',
            'No sold data — there is no analytics pipeline and no account database, so there is nothing to sell.',
          ]}
        />
      </div>

      <div className="space-y-4">
        <ProseH2>Why it can be free</ProseH2>
        <ProseP>
          Because the architecture removes the costs that usually demand payment.
          Instant tools run on your device, in your browser — a thousand people
          using the image toolkit costs the same as ten. What runs on a server is
          small on purpose: the relay that lets two browsers find each other
          (rooms expire after at most 24 hours) and a quota-capped AI allowance
          with a hard daily ceiling, so a busy day costs the same as a quiet one.
          No storage bills, no bandwidth spikes from hosting your files, no
          support payroll.
        </ProseP>
      </div>

      <div className="space-y-4">
        <ProseH2>What keeps it honest</ProseH2>
        <ProseUL
          items={[
            <>
              The full source is public —{' '}
              <a
                href={GITHUB_REPO_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-foreground underline decoration-border underline-offset-4 hover:decoration-foreground focus-visible:outline-2 focus-visible:outline-ring"
              >
                github.com/harshvardhan9084/shareonweb
              </a>
              . If the business model ever changes, the change is visible in the
              open before it reaches the interface.
            </>,
            'No venture funding: there are no investors who need a monetization story, so there is no story to invent.',
            'The privacy page lists what actually moves, and the changelog records what actually ships — claims stay checkable against both.',
          ]}
        />
        <ProseP>
          That is also why there is no “premium coming soon” banner on this page:
          the builder would rather say plainly that the price is zero than hint at
          a tier that does not exist.
        </ProseP>
      </div>

      <div className="space-y-4">
        <ProseH2>If it earned something</ProseH2>
        <ProseP>
          The project does not take money, and it does not ask for any. The two
          things that actually help are free too:
        </ProseP>
        <div className="flex flex-wrap gap-2.5">
          <Button asChild>
            <a href={GITHUB_REPO_URL} target="_blank" rel="noopener noreferrer">
              <Github className="size-4" aria-hidden="true" /> Star the repository
            </a>
          </Button>
          <Button variant="outline" className="bg-transparent" onClick={() => void copyLink()}>
            <Share2 className="size-4" aria-hidden="true" /> Share the site
          </Button>
        </div>
        <ProseP>
          A star makes the repository easier to find for the next person; a shared
          link is how these tools have already reached their users. If you
          want to give feedback instead,{' '}
          <a
            {...spaAnchorProps('/rate', () => navigate({ name: 'rate' }))}
            className="font-medium text-foreground underline decoration-border underline-offset-4 hover:decoration-foreground focus-visible:outline-2 focus-visible:outline-ring"
          >
            rate it
          </a>{' '}
          — the rating stays on your device.
        </ProseP>
      </div>

      <ProseMeta>
        One price, one page. If this ever changes, the change lands in the
        changelog first — not in a modal you have to dismiss.
      </ProseMeta>
    </ContentShell>
  )
}
