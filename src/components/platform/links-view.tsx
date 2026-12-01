'use client'

// /links — the owner's page, in his own voice. Owner directive (R11): "no
// one knows who is speaking! I/builder is the 1st person and users are
// second — meri kahani, meri apni jubaani." So this page is written as
// Harsh Vardhan talking directly to the visitor: I built this, here is
// everything I have made public, here is what each thing actually is. It is
// deliberately promo-adjacent without lying: every description comes from
// the project's own pages, checked against what shipped. The crawler-facing
// narration (schema.org sameAs) stays in the JSON-LD in code, not here —
// this page is for people first.

import { ContentShell, ProseH2, ProseH3, ProseP, ProseMeta } from '@/components/platform/content-shell'
import { SITE_RELATED } from '@/lib/related-links'
import { OWNER_LINKS } from '@/lib/links'
import { Github, Instagram, Globe, FolderGit2, Send, Bot, MessageCircle } from 'lucide-react'

const KIND_ICON = {
  profile: Github,
  project: FolderGit2,
  site: Globe,
  social: Instagram,
} as const

function LinkCard({ url, label, kind, description }: (typeof OWNER_LINKS)[number]) {
  const Icon = KIND_ICON[kind]
  return (
    <li>
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer me"
        className="flex items-start gap-3.5 rounded-xl border bg-card p-4 transition-colors hover:bg-accent/60 focus-visible:outline-2 focus-visible:outline-ring motion-reduce:transition-none"
      >
        <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10">
          {url.includes('t.me/harshchatbotBot') ? (
            <Bot className="size-4.5 text-primary" aria-hidden="true" />
          ) : url.includes('t.me') ? (
            <Send className="size-4.5 text-primary" aria-hidden="true" />
          ) : url.includes('instagram.com') ? (
            <MessageCircle className="size-4.5 text-primary" aria-hidden="true" />
          ) : (
            <Icon className="size-4.5 text-primary" aria-hidden="true" />
          )}
        </span>
        <span className="min-w-0">
          <span className="flex flex-wrap items-center gap-2 text-sm font-medium">
            {label}
            <span className="rounded-full border bg-background px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
              {kind}
            </span>
          </span>
          <span className="mt-1 block break-all font-mono text-xs text-muted-foreground">
            {url}
          </span>
          <span className="mt-1.5 block max-w-[68ch] text-pretty text-sm leading-relaxed text-muted-foreground">
            {description}
          </span>
        </span>
      </a>
    </li>
  )
}

export function LinksView() {
  const profile = OWNER_LINKS.filter((l) => l.kind === 'profile')
  const thisRepo = OWNER_LINKS.filter(
    (l) => l.kind === 'project' && l.url.endsWith('/shareonweb'),
  )
  const webProjects = OWNER_LINKS.filter(
    (l) =>
      l.kind === 'project' &&
      !l.url.endsWith('/shareonweb') &&
      !l.url.includes('github.com') &&
      !l.url.includes('unaux.com'),
  )
  const githubProjects = OWNER_LINKS.filter(
    (l) => l.kind === 'project' && l.url.includes('github.com') && !l.url.endsWith('/shareonweb'),
  )
  const mySite = OWNER_LINKS.filter((l) => l.kind === 'site')
  const social = OWNER_LINKS.filter((l) => l.kind === 'social')

  return (
    <ContentShell
      related={SITE_RELATED["links"]}
      eyebrow="Links"
      title="Hi — I'm Harsh Vardhan. I built ShareOnWeb, and this is everything else I've made."
      description="One person builds this whole site. Here is my story, my source code, my other products, and every place you can actually reach me — each link described honestly, in my own words."
    >
      <div className="space-y-4">
        <ProseH2>Why this page exists</ProseH2>
        <ProseP>
          Most tools on the web are faceless — you cannot tell who made them, what else
          they have built, or whether a human stands behind the service. I did not want
          ShareOnWeb to feel like that. I am one person: I design it, I code it, I read
          the bug reports, I write the changelog. When you email or message me, it is me
          on the other side, not a support queue.
        </ProseP>
        <ProseP>
          So this page is my hand extended across the table. Everything below goes to
          something real I have made public. If you have ever wondered who is behind the
          site you are on, whether my other work shares the same quality bar, or where a
          problem report actually lands — this list is the answer.
        </ProseP>
      </div>

      <div className="space-y-4">
        <ProseH2>How I got here</ProseH2>
        <ProseP>
          I started building in 2023, in 11th grade. That summer I published my first
          website and put two games on Google Play — a 2D car racer and a 3D ball
          simulator — because I wanted to see things I made running on other people's
          phones. Since then I have shipped more than fourteen projects across Android,
          web and games: a block-based notes workspace with AI chat, a family-tree app
          with real-time chat and health records, a camera app with on-device AI
          detection, a notification saver, a money tracker that never leaves the phone.
          Not every one of them is public yet — some are private installs or still
          shaping up — but every one taught me something the classroom could not.
        </ProseP>
        <ProseP>
          In 2025 I finished Class 12, shipped six Android apps and a Telegram AI
          chatbot, and started my B.Tech in AI &amp; ML. And I made a decision that
          explains the site you are on: I stopped building only what I felt like and
          started building what people actually search for and need. That is the
          principle behind ShareOnWeb — every tool here exists because someone, somewhere,
          was googling exactly that job. "Cover all needy fields. Make products. Provide
          service. Solve problems." That is the whole strategy, written in my own notebook.
        </ProseP>
        <ProseP>
          Everything I ship is built from scratch — raw Kotlin, HTML/CSS/JS, Python, and
          now Next.js and TypeScript for ShareOnWeb. No templates, no no-code builders.
          I believe the best way to learn is to ship, and the best way to be trusted is
          to show the work.
        </ProseP>
      </div>

      <div className="space-y-4">
        <ProseH2>ShareOnWeb itself, and my GitHub</ProseH2>
        <ProseP>
          The source code of the site you are using, and the profile behind every
          commit. Star the repo if the source helps you — it genuinely matters to a
          solo builder.
        </ProseP>
        <ul className="space-y-3">
          {[...thisRepo, ...profile].map((link) => (
            <LinkCard key={link.url} {...link} />
          ))}
        </ul>
      </div>

      <div className="space-y-4">
        <ProseH2>My other web projects — free, like this one</ProseH2>
        <ProseP>
          These are live right now, and they share this site's instincts: nothing to
          sign up for, nothing taken from you. If you like ShareOnWeb, these are the
          same hands.
        </ProseP>
        <ul className="space-y-3">
          {webProjects.map((link) => (
            <LinkCard key={link.url} {...link} />
          ))}
        </ul>
      </div>

      <div className="space-y-4">
        <ProseH2>My open-source repositories</ProseH2>
        <ProseP>
          The code-first corners of my work — small products and datasets I maintain in
          the open, each one solving a problem I personally ran into.
        </ProseP>
        <ul className="space-y-3">
          {githubProjects.map((link) => (
            <LinkCard key={link.url} {...link} />
          ))}
        </ul>
      </div>

      <div className="space-y-4">
        <ProseH2>My homepage — the full shelf</ProseH2>
        <ProseP>
          My personal site is where every product I have built gets a page of its own:
          features, demos, downloads. The Android apps I mentioned above — doNote, Family
          Map, Camera 2, Noti-Saver, Routine Tracker, Track Money — all have their pages
          there, plus the games that started it all.
        </ProseP>
        <ul className="space-y-3">
          {mySite.map((link) => (
            <LinkCard key={link.url} {...link} />
          ))}
        </ul>
      </div>

      <div className="space-y-4">
        <ProseH2>Talk to me</ProseH2>
        <ProseP>
          I am easy to reach and I actually reply. Tell me what you were trying to do
          and what got in your way — the catalog grows around real intentions, and the
          fastest route from "someone needs this" to a shipped tool runs through that
          conversation.
        </ProseP>
        <ul className="space-y-3">
          {social.map((link) => (
            <LinkCard key={link.url} {...link} />
          ))}
        </ul>
      </div>

      <div className="space-y-4">
        <ProseH3>One honest note</ProseH3>
        <ProseP>
          Every description on this page is written from each project's own
          documentation and checked by hand — I would rather under-promise than
          exaggerate, because you can verify all of it with one click anyway. Nothing
          here is sponsored, affiliate, or paid placement. It is just my work, in my own
          words.
        </ProseP>
      </div>

      <ProseMeta>
        This page is maintained by Harsh Vardhan, the sole builder of ShareOnWeb. It was
        last reviewed against each project's live pages before publishing.
      </ProseMeta>
    </ContentShell>
  )
}
