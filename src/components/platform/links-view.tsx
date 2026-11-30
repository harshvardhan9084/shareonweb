'use client'

// /links — the human page. The owner was explicit about the distinction this
// page once blurred: this copy is written for the people READING the site,
// never for crawlers. The structured-data mirror (schema.org sameAs in the
// root layout JSON-LD) exists in code and stays there — it is not user-facing
// content and must not be narrated here. What visitors get is the story: one
// developer builds this, here is everything he has made public, and here is
// what each thing actually is.

import { ContentShell, ProseH2, ProseP, ProseMeta } from '@/components/platform/content-shell'
import { OWNER_LINKS } from '@/lib/links'
import { Github, Instagram, Globe, FolderGit2 } from 'lucide-react'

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
          <Icon className="size-4.5 text-primary" aria-hidden="true" />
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
  // Grouping is presentational: the source first, then the builder's other
  // work, then the personal corners. Same data, ordered for a reader.
  const profile = OWNER_LINKS.filter((l) => l.kind === 'profile')
  const thisRepo = OWNER_LINKS.filter(
    (l) => l.kind === 'project' && l.url.endsWith('/shareonweb'),
  )
  const otherProjects = OWNER_LINKS.filter(
    (l) => l.kind === 'project' && !l.url.endsWith('/shareonweb'),
  )
  const elsewhere = OWNER_LINKS.filter((l) => l.kind === 'site' || l.kind === 'social')

  return (
    <ContentShell
      eyebrow="Links"
      title="The builder, in public"
      description="ShareOnWeb is built by one developer, Harshvardhan. This page gathers everything he has made public around it — the source code, the other free tools, the personal site, the social profile — each with a short, honest description of what you will actually find there."
    >
      <div className="space-y-4">
        <ProseH2>Why this page exists</ProseH2>
        <ProseP>
          Most tools on the web are faceless: you cannot tell who made them, what else they
          have built, or whether anyone stands behind the service. ShareOnWeb is the opposite
          kind of product. It is a solo project — designed, coded and maintained by one
          person, in the open — and that person has been shipping free, no-signup tools for
          years under the same GitHub name you see in the footer.
        </ProseP>
        <ProseP>
          Every link on this page goes to something real the builder made public. If you have
          ever wondered who is behind the site, whether the other projects share the same
          quality bar, or where to report a problem that reaches an actual human — the list
          below is the answer.
        </ProseP>
      </div>

      <div className="space-y-4">
        <ProseH2>This project, and the person building it</ProseH2>
        <ProseP>
          The source code of ShareOnWeb itself, and the profile behind every commit.
        </ProseP>
        <ul className="space-y-3">
          {[...thisRepo, ...profile].map((link) => (
            <LinkCard key={link.url} {...link} />
          ))}
        </ul>
      </div>

      <div className="space-y-4">
        <ProseH2>More free things from the same builder</ProseH2>
        <ProseP>
          The same person maintains other small, free products. They share this site’s
          instincts: nothing to sign up for, nothing taken from you.
        </ProseP>
        <ul className="space-y-3">
          {otherProjects.map((link) => (
            <LinkCard key={link.url} {...link} />
          ))}
        </ul>
      </div>

      <div className="space-y-4">
        <ProseH2>Elsewhere</ProseH2>
        <ProseP>
          The personal corners — a homepage and a social profile — for anything that does not
          fit a repository.
        </ProseP>
        <ul className="space-y-3">
          {elsewhere.map((link) => (
            <LinkCard key={link.url} {...link} />
          ))}
        </ul>
      </div>

      <ProseMeta>
        Descriptions are written from each project’s own documentation and checked by hand.
        Nothing on this page is sponsored, affiliate, or paid placement.
      </ProseMeta>
    </ContentShell>
  )
}
