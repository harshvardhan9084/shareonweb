'use client'

// /contact — how to reach ME (the owner speaks in first person per the R11
// voice directive). There is no support desk, no contact form and no email
// queue (no backend exists to receive one): the GitHub issue tracker is the
// inbox, and the in-app pages turn a vague wish into a ready-to-file issue.
// Nothing here is invented — every anchor points at a path that actually
// exists.

import { Button } from '@/components/ui/button'
import { ContentShell, ProseH2, ProseP, ProseUL, ProseMeta } from '@/components/platform/content-shell'
import { SITE_RELATED } from '@/lib/related-links'
import { usePlatform } from '@/lib/store'
import { spaAnchorProps } from '@/components/platform/spa-anchor'
import { GITHUB_REPO_URL } from '@/lib/site'
import { Github, Lightbulb, Link2, ShieldCheck } from 'lucide-react'

// The tracker is the real inbox — derived from the repo URL so the two never drift.
const GITHUB_ISSUES_URL = `${GITHUB_REPO_URL}/issues`

export function ContactView() {
  const navigate = usePlatform((s) => s.navigate)

  // The fastest paths, in the order most people need them. Internal ones stay
  // in the SPA via spaAnchorProps; the external tracker opens in a new tab.
  const paths = [
    {
      href: GITHUB_ISSUES_URL,
      label: 'GitHub Issues on the repository',
      desc: 'Bugs, broken behavior, anything that does not work as described. Public, permanent, and read by me first.',
      icon: Github,
      external: true,
      action: undefined,
    },
    {
      href: '/feature-request',
      label: 'Suggest a feature',
      desc: 'Describe the job you want done — the page drafts a ready-to-file issue for you.',
      icon: Lightbulb,
      external: false,
      action: () => navigate({ name: 'feature-request' }),
    },
    {
      href: '/security',
      label: 'Security',
      desc: 'How the product handles data, and the disclosure path for a vulnerability.',
      icon: ShieldCheck,
      external: false,
      action: () => navigate({ name: 'security' }),
    },
    {
      href: '/links',
      label: 'The links page',
      desc: 'Everything else I maintain — my profile, my other projects, my personal site.',
      icon: Link2,
      external: false,
      action: () => navigate({ name: 'links' }),
    },
  ]

  return (
    <ContentShell
      related={SITE_RELATED["contact"]}
      eyebrow="Contact"
      title="Reach me directly"
      description="ShareOnWeb has no support desk because it has no staff — I build and run it alone. The paths below all reach me personally; the issue tracker is the inbox everything else funnels into."
    >
      <div className="space-y-4">
        <ProseH2>The fastest paths</ProseH2>
        <nav aria-label="Contact — fastest paths" className="grid gap-2.5 sm:grid-cols-2">
          {paths.map((item) => (
            <a
              key={item.href}
              {...(item.external
                ? { href: item.href, target: '_blank', rel: 'noopener noreferrer' }
                : spaAnchorProps(item.href, item.action as () => void))}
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
                <span className="mt-0.5 block text-xs leading-relaxed text-muted-foreground">
                  {item.desc}
                </span>
              </span>
            </a>
          ))}
        </nav>
        <div className="flex flex-wrap gap-2.5 pt-1">
          <Button asChild>
            <a href={GITHUB_ISSUES_URL} target="_blank" rel="noopener noreferrer">
              <Github className="size-4" aria-hidden="true" /> Open the issue tracker
            </a>
          </Button>
        </div>
      </div>

      <div className="space-y-4">
        <ProseH2>What to expect</ProseH2>
        <ProseUL
          items={[
            'I read everything personally — replies are best-effort, not a service level.',
            'No support hours are promised, and none should be assumed; time zones and day jobs apply.',
            'Issues are the inbox: a public issue stays searchable and helps the next person with the same problem, which is why it beats any private channel.',
            'There is deliberately no contact form and no email address — nothing here wants your name, and nothing here can lose your message in a mailbox.',
          ]}
        />
        <ProseP>
          Reporting a security problem? Use the disclosure path on the{' '}
          <a
            {...spaAnchorProps('/security', () => navigate({ name: 'security' }))}
            className="font-medium text-foreground underline decoration-border underline-offset-4 hover:decoration-foreground focus-visible:outline-2 focus-visible:outline-ring"
          >
            security page
          </a>{' '}
          so it gets handled before it gets published.
        </ProseP>
      </div>

      <ProseMeta>
        No phone number, no mailing address, no ticket numbers — just a public
        repository and one person who answers it. See also{' '}
        <a
          {...spaAnchorProps('/links', () => navigate({ name: 'links' }))}
          className="font-medium text-foreground underline decoration-border underline-offset-4 hover:decoration-foreground focus-visible:outline-2 focus-visible:outline-ring"
        >
          my other projects and my story
        </a>
        .
      </ProseMeta>
    </ContentShell>
  )
}
