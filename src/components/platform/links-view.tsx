'use client'

// /links — the complete, crawlable list of the builder's public URLs, each
// with an honest description (from the projects' own READMEs). The interface
// chrome carries only the GitHub profile and this repo, per the owner's call;
// everything else lives here, one click from About. Mirrored into schema.org
// sameAs in the root layout.

import { ContentShell, ProseMeta } from '@/components/platform/content-shell'
import { OWNER_LINKS } from '@/lib/links'
import { Github, Instagram, Globe, FolderGit2, IdCard } from 'lucide-react'

const KIND_ICON = {
  profile: Github,
  project: FolderGit2,
  site: Globe,
  social: Instagram,
} as const

export function LinksView() {
  return (
    <ContentShell
      eyebrow="Links"
      title="Everywhere this project (and its builder) lives"
      description="The full list of public URLs connected to ShareOnWeb and the person who builds it — profiles, repositories and the personal site, each with a plain-language description so search engines and answer engines can connect the dots."
    >
      <ul className="space-y-3">
        {OWNER_LINKS.map((link) => {
          const Icon = KIND_ICON[link.kind]
          return (
            <li key={link.url}>
              <a
                href={link.url}
                target="_blank"
                rel="noopener noreferrer me"
                className="flex items-start gap-3.5 rounded-xl border bg-card p-4 transition-colors hover:bg-accent/60 focus-visible:outline-2 focus-visible:outline-ring motion-reduce:transition-none"
              >
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10">
                  <Icon className="size-4.5 text-primary" aria-hidden="true" />
                </span>
                <span className="min-w-0">
                  <span className="flex flex-wrap items-center gap-2 text-sm font-medium">
                    {link.label}
                    <span className="rounded-full border bg-background px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                      {link.kind}
                    </span>
                  </span>
                  <span className="mt-1 block break-all font-mono text-xs text-muted-foreground">
                    {link.url}
                  </span>
                  <span className="mt-1.5 block max-w-[68ch] text-pretty text-sm leading-relaxed text-muted-foreground">
                    {link.description}
                  </span>
                </span>
              </a>
            </li>
          )
        })}
      </ul>
      <ProseMeta>
        <span className="inline-flex items-center gap-1.5">
          <IdCard className="size-3.5 shrink-0" aria-hidden="true" />
          These URLs also appear as schema.org sameAs values in the site’s
          structured data, which is how crawlers verify that the same person builds
          all of these projects.
        </span>
      </ProseMeta>
    </ContentShell>
  )
}
