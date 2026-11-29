'use client'

// /about — what the product is, who builds it, and the visible pointers to
// the GitHub profile and this repo (the owner's call on what shows in the
// interface; the rest of the public links live on /links).

import { Button } from '@/components/ui/button'
import { ContentShell, ProseH2, ProseP, ProseUL, ProseMeta } from '@/components/platform/content-shell'
import { BrandMark } from '@/components/platform/app-icon'
import { ShotFrame, ShotTools } from '@/components/platform/shot-frame'
import { usePlatform } from '@/lib/store'
import { spaAnchorProps } from '@/components/platform/spa-anchor'
import { getLiveApps } from '@/lib/registry'
import { GITHUB_PROFILE_URL, GITHUB_REPO_URL } from '@/lib/site'
import { BookOpen, Github, MessagesSquare, Star, Terminal } from 'lucide-react'

export function AboutView() {
  const navigate = usePlatform((s) => s.navigate)
  const liveCount = getLiveApps().length

  return (
    <ContentShell
      eyebrow="About"
      title="A toolbox that lives in the browser, not in somebody's database"
      description={`ShareOnWeb is ${liveCount} practical tools plus live sessions between devices — built by one engineer, run without accounts, and priced at exactly nothing.`}
    >
      <div className="space-y-4">
        <ProseP>
          The premise is simple: most everyday jobs — zipping a folder, compressing a
          photo for a form, hashing a download, making a QR code — do not need a
          server, an account, or an ad. They need a bit of code and your own device.
          So every instant tool here runs entirely in your browser: nothing uploads,
          nothing is stored, nothing follows you.
        </ProseP>
        <ProseP>
          The second half of the product is for the jobs that genuinely need two
          devices: moving files from your phone to your laptop, sharing a screen,
          making a quick call, sketching on the same whiteboard. Those run as live
          sessions opened by a six-character code, peer-to-peer where the network
          allows, and every session discards its contents when it ends or expires.
        </ProseP>
      </div>

      <div className="pt-2">
        <ShotFrame url="shareonweb.vercel.app" label="the catalog" className="max-w-xl">
          <ShotTools />
        </ShotFrame>
        <ProseMeta>Stylized preview of the catalog — the real thing lives at the home page.</ProseMeta>
      </div>

      <div className="space-y-4">
        <ProseH2>Who builds it</ProseH2>
        <ProseP>
          ShareOnWeb is built and run by Harshvardhan, an engineer who ships it as a
          solo project — the same person who answers the bug reports and writes the
          changelog. The full source is public: the Next.js app, the relay service
          for sessions, and the browser-driven QA scripts that verify every release
          against the real interface.
        </ProseP>
        <div className="flex flex-wrap gap-2.5 pt-1">
          <Button asChild>
            <a href={GITHUB_REPO_URL} target="_blank" rel="noopener noreferrer">
              <Github className="size-4" aria-hidden="true" /> This project on GitHub
            </a>
          </Button>
          <Button variant="outline" className="bg-transparent" asChild>
            <a href={GITHUB_PROFILE_URL} target="_blank" rel="noopener noreferrer">
              <Github className="size-4" aria-hidden="true" /> The builder’s profile
            </a>
          </Button>
        </div>
      </div>

      <div className="space-y-4">
        <ProseH2>What it costs, and what it asks of you</ProseH2>
        <ProseUL
          items={[
            'No accounts, no sign-up, no email asked for, anywhere.',
            'No ads, no trackers, no analytics — the privacy page lists every byte that moves.',
            'Free, with no feature locked behind a payment because there is no payment.',
            <>
              In return, the honest asks:{' '}
              <button
                onClick={() => navigate({ name: 'rate' })}
                className="font-medium text-foreground underline decoration-border underline-offset-4 hover:decoration-foreground"
              >
                rate it
              </button>{' '}
              if it earns it,{' '}
              <button
                onClick={() => navigate({ name: 'feature-request' })}
                className="font-medium text-foreground underline decoration-border underline-offset-4 hover:decoration-foreground"
              >
                suggest what is missing
              </button>
              , and star the repo if the source helped you.
            </>,
          ]}
        />
      </div>

      <div className="space-y-4">
        <ProseH2>Keep exploring</ProseH2>
        <nav aria-label="About — next pages" className="grid gap-2.5 sm:grid-cols-2">
          {[
            {
              href: '/how-to-use',
              label: 'How to use it',
              desc: 'First session, first tool, keyboard-first navigation',
              icon: BookOpen,
              action: () => navigate({ name: 'how-to-use' }),
            },
            {
              href: '/blog',
              label: 'The blog',
              desc: 'Why it is built this way, and how a tool ships',
              icon: Terminal,
              action: () => navigate({ name: 'blog' }),
            },
            {
              href: '/changelog',
              label: 'Changelog',
              desc: 'Everything shipped, dated from the git history',
              icon: Star,
              action: () => navigate({ name: 'changelog' }),
            },
            {
              href: '/feature-request',
              label: 'Suggest a feature',
              desc: 'The catalog grows around real intentions — yours included',
              icon: MessagesSquare,
              action: () => navigate({ name: 'feature-request' }),
            },
          ].map((item) => (
            <a
              key={item.href}
              {...spaAnchorProps(item.href, item.action)}
              className="group flex items-start gap-3 rounded-xl border bg-card p-4 transition-colors hover:bg-accent/60 focus-visible:outline-2 focus-visible:outline-ring motion-reduce:transition-none"
            >
              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10">
                <item.icon className="size-4.5 text-primary" aria-hidden="true" />
              </span>
              <span className="min-w-0">
                <span className="flex items-center gap-1 text-sm font-medium">
                  {item.label}
                  <span
                    className="text-muted-foreground transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none"
                    aria-hidden="true"
                  >
                    →
                  </span>
                </span>
                <span className="mt-0.5 block text-xs text-muted-foreground">{item.desc}</span>
              </span>
            </a>
          ))}
        </nav>
      </div>

      <ProseMeta>
        ShareOnWeb is an independent project, not affiliated with any company. The
        name is the promise: sharing, on the web, between your own devices.
      </ProseMeta>
    </ContentShell>
  )
}
