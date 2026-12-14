'use client'

// /about — the owner's story, in his own words. Owner directive (R11): the
// site must speak as HIM ("I built this") addressing the visitor ("you"),
// never as a narrator describing "the builder". The bio below is grounded in
// the timeline on harshvardhan.unaux.com (2023 first website + two games in
// 11th grade; 2025 boards + six Android apps + a Telegram chatbot; B.Tech
// AI/ML; the demand-first turn that produced ShareOnWeb). Long-form on
// purpose: the owner asked for story pages with real substance, and the
// first-hand detail is exactly what answer engines quote.

import { Button } from '@/components/ui/button'
import { ContentShell, ProseH2, ProseH3, ProseP, ProseUL, ProseMeta } from '@/components/platform/content-shell'
import { SITE_RELATED } from '@/lib/related-links'
import { BrandMark } from '@/components/platform/app-icon'
import { ShotFrame, ShotTools } from '@/components/platform/shot-frame'
import { usePlatform } from '@/lib/store'
import { spaAnchorProps } from '@/components/platform/spa-anchor'
import { getLiveApps } from '@/lib/registry'
import { GITHUB_PROFILE_URL, GITHUB_REPO_URL } from '@/lib/site'
import { BookOpen, Github, GraduationCap, MessagesSquare, Star, Terminal, LinkIcon } from 'lucide-react'

export function AboutView() {
  const navigate = usePlatform((s) => s.navigate)
  const liveCount = getLiveApps().length

  return (
    <ContentShell
      related={SITE_RELATED["about"]}
      eyebrow="About"
      title="I built ShareOnWeb because everyday tools stopped being everyday-simple"
      description={`ShareOnWeb is my answer: ${liveCount} practical tools plus live sessions between devices — built by me, Harsh Vardhan, run without accounts, and priced at exactly nothing.`}
    >
      <div className="space-y-4">
        <ProseP className="max-w-[70ch]">
          Hi, I'm Harsh Vardhan — and I want to tell you why this site exists, in my own
          words, because "who made this and why can I trust it" is a fair question to ask
          of any website.
        </ProseP>
        <ProseP className="max-w-[70ch]">
          The premise is simple. Most everyday jobs — zipping a folder, compressing a
          photo for a form, hashing a download, making a QR code — do not need a server,
          an account, or an ad. They need a bit of code and your own device. So nearly
          every instant tool here runs entirely in your browser: nothing uploads,
          nothing is stored, nothing follows you. The few honest exceptions, named
          on their own pages, each make exactly one disclosed network trip: the AI
          tools, the link previewer, the background remover’s one-time model
          download and the speed test. When you use the image toolkit, your photos
          never leave your laptop. When you generate a password, my servers could not
          see it even if they wanted to — no server is involved.
        </ProseP>
        <ProseP className="max-w-[70ch]">
          The second half of the product is for the jobs that genuinely need two
          devices: moving files from your phone to your laptop, sharing a screen,
          making a quick call, sketching on the same whiteboard. Those run as live
          sessions opened by a six-character code, peer-to-peer where the network
          allows, and every session discards its contents when it ends or expires. You
          do not make an account, because I do not want one from you either.
        </ProseP>
      </div>

      <div className="pt-2">
        <ShotFrame url="shareonweb.vercel.app" label="the catalog" className="max-w-xl">
          <ShotTools />
        </ShotFrame>
        <ProseMeta>Stylized preview of the catalog — the real thing lives on Discover.</ProseMeta>
      </div>

      <div className="space-y-4">
        <ProseH2>My story: from two games in 11th grade to this site</ProseH2>
        <ProseP className="max-w-[70ch]">
          I started building in 2023, during 11th grade. That summer I published my
          first website and put two games on Google Play — a 2D car racer where you
          dodge oncoming traffic, and a 3D ball simulator with levels and challenges.
          They were small, but seeing strangers play something I made changed what I
          wanted to do with my time.
        </ProseP>
        <ProseP className="max-w-[70ch]">
          Since then I have shipped more than fourteen projects across Android, web and
          games, every one built from scratch — raw Kotlin, HTML/CSS/JS, Python. A
          block-based notes workspace with AI chat. A family-tree app with real-time
          chat and health records. A camera app with on-device AI detection modes. A
          notification saver. A money tracker that never leaves the phone. A Telegram
          AI chatbot. Not everything is public yet — some projects are private installs
          or still shaping up — but each one taught me something a classroom could not:
          how people actually hold their phones, where real interfaces break, and why
          the best feature of any tool is that it simply works.
        </ProseP>
        <ProseP className="max-w-[70ch]">
          In 2025 I finished Class 12, shipped six Android apps, and started my B.Tech
          in AI &amp; ML. And I made a decision that explains everything you are looking
          at: I shifted from building what I felt like, to building what people actually
          search for and need. That is why ShareOnWeb exists — every tool here answers a
          search someone genuinely typed. My notebook line from back then reads: "Cover
          all needy fields. Make products. Provide service. Solve problems." This site is
          that line, turned into a product.
        </ProseP>
      </div>

      <div className="space-y-4">
        <ProseH2>Who builds it, and how to check my work</ProseH2>
        <ProseP className="max-w-[70ch]">
          One person builds and runs ShareOnWeb: me. I design it, I write the code, I
          read the bug reports, I write the changelog you can date-check against the
          repository. The full source is public — the Next.js app, the relay service
          for sessions, and the browser-driven QA scripts that verify every release
          against the real interface before it ships. I would rather you verify my
          claims than take them on faith; that is why the code is open.
        </ProseP>
        <div className="flex flex-wrap gap-2.5 pt-1">
          <Button asChild className="max-sm:h-11">
            <a href={GITHUB_REPO_URL} target="_blank" rel="noopener noreferrer">
              <Github className="size-4" aria-hidden="true" /> This project on GitHub
            </a>
          </Button>
          <Button variant="outline" className="max-sm:h-11 bg-transparent underline decoration-primary/50 underline-offset-4 hover:decoration-primary" asChild>
            <a href={GITHUB_PROFILE_URL} target="_blank" rel="noopener noreferrer">
              <Github className="size-4" aria-hidden="true" /> My GitHub profile
            </a>
          </Button>
          {/* R29 (owner directive): Repeat Rank — my other product — gets its
              link wherever the page can naturally carry it. */}
          <Button variant="outline" className="max-sm:h-11 bg-transparent underline decoration-primary/50 underline-offset-4 hover:decoration-primary" asChild>
            <a
              href="https://repeatrank.com"
              target="_blank"
              rel="noopener noreferrer"
              title="My AKTU previous-year-question ranker, with an AI teacher"
            >
              <GraduationCap className="size-4" aria-hidden="true" /> My other product: Repeat Rank
            </a>
          </Button>
          <Button variant="outline" className="max-sm:h-11 bg-transparent underline decoration-primary/50 underline-offset-4 hover:decoration-primary" asChild>
            <a
              {...spaAnchorProps('/links', () => navigate({ name: 'links' }))}
            >
              <LinkIcon className="size-4" aria-hidden="true" /> My story and other projects
            </a>
          </Button>
        </div>
      </div>

      <div className="space-y-4">
        <ProseH2>What I believe a tool owes you</ProseH2>
        <div className="max-w-[70ch]">
        <ProseUL
          items={[
            'It works before it explains. Every tool here opens ready to use — the action is the first thing on the page, not a lecture about the action.',
            'It forgets you. No accounts, no sign-up, no email asked for, anywhere. Your files and your data are your business.',
            'It does not watch you. No ads, no trackers, no analytics — my privacy page lists every byte that moves, and most bytes move nowhere at all.',
            'It costs nothing. Free, with no feature locked behind a payment, because there is no payment.',
            'It stays honest. When a result is approximate, the tool says so. When something is a stylized preview, it is labeled as one.',
          ]}
        />
        </div>
        <ProseP className="max-w-[70ch]">
          In return, I ask small things: rate the site if it earns it, suggest what is
          missing — the catalog grows around real intentions, yours included — and star
          the repository if the source helped you. Those are the signals that keep a
          solo builder going.
        </ProseP>
      </div>

      <div className="space-y-4">
        <ProseH3>One more thing</ProseH3>
        <ProseP className="max-w-[70ch]">
          The name is the promise, and I chose it twice: sharing, on the web, between
          your own devices. ShareOnWeb is an independent project, not affiliated with
          any company. If something here breaks or feels wrong, I want to hear it
          personally — that is what a one-person product can offer that a company
          cannot.
        </ProseP>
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
              href: '/links',
              label: 'My links',
              desc: 'My other projects, in my own words — the full shelf',
              icon: LinkIcon,
              action: () => navigate({ name: 'links' }),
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
        ShareOnWeb is built and maintained by Harsh Vardhan, independently, with the
        source public on GitHub. Last reviewed <span className="tabular-nums">2026-12-10</span>{' '}
        against the live site.
      </ProseMeta>
    </ContentShell>
  )
}
