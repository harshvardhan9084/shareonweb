'use client'

// /security — what the architecture means for safety, stated only as far as
// the code shows. Instant tools compute on-device (nothing to breach); live
// sessions move content browser-to-browser over WebRTC, with the relay
// holding room state for the session's life (at most 24 hours, per
// src/lib/session-store.ts and the relay service's own store). No accounts
// exist, so there is no credential database to steal. Honest limits are
// stated, not hidden.

import { Button } from '@/components/ui/button'
import { ContentShell, ProseH2, ProseP, ProseUL, ProseMeta } from '@/components/platform/content-shell'
import { SITE_RELATED } from '@/lib/related-links'
import { usePlatform } from '@/lib/store'
import { spaAnchorProps } from '@/components/platform/spa-anchor'
import { GITHUB_REPO_URL } from '@/lib/site'
import { Github, ShieldCheck } from 'lucide-react'

export function SecurityView() {
  const navigate = usePlatform((s) => s.navigate)

  return (
    <ContentShell
      related={SITE_RELATED["security"]}
      eyebrow="Security"
      title="What this architecture means for your data"
      description="Security here is mostly an absence: no accounts to breach, no storage bucket holding your files, no database of your content. This page says exactly what does move, where it lives, and how to report a problem."
    >
      <div className="space-y-4">
        <ProseH2>The model: the instant tools have nothing to breach</ProseH2>
        <ProseP>
          The instant tools — archives, images, PDFs, hash checks, generators — run
          entirely in your browser, on your device. There is no server-side copy of
          your file, because there is no upload at all. A breach of this site would
          not expose your data, because your data never arrives here. The honest
          exceptions are disclosed in each tool’s interface before it runs: the nine
          AI gateway tools send only the locally extracted text to the AI provider once
          (nothing stored, quota counted per IP, no profile), the link previewer has
          the target page’s meta tags fetched once by the server (the URL is stored
          nowhere), the background remover fetches its model once from the vendor CDN
          (your image still does not upload), and the speed test talks to Cloudflare’s
          public measurement endpoints, because measuring throughput without moving
          bytes is not a thing.
        </ProseP>
      </div>

      <div className="space-y-4">
        <ProseH2>Live sessions: browser to browser, rooms that expire</ProseH2>
        <ProseP>
          Live tools connect the devices in a room directly where the network
          allows. Media paths — calls, screens, cameras — are WebRTC peer
          connections, and the browser encrypts that media with DTLS; ShareOnWeb
          adds nothing on top and removes nothing underneath. A six-character code
          is the only thing you hand another person.
        </ProseP>
        <ProseP>
          The relay is the meeting point: it signs devices in, passes room state
          (text, chat, notes, polls, file chunks where a direct path is not
          possible), and keeps each room only for the session’s life — at most 24
          hours, then everything about it is discarded. There is no storage bucket
          of session content to subpoena, lose, or leak, because none exists.
        </ProseP>
      </div>

      <div className="space-y-4">
        <ProseH2>No accounts means no credential database</ProseH2>
        <ProseP>
          There are no sign-ups, so there are no passwords, no email addresses and
          no profile rows to steal. The site does not know who you are; the recent
          sessions list and your rating live in your browser’s local storage and
          nowhere else. The classic breach — a dump of user credentials — has no
          source here.
        </ProseP>
      </div>

      <div className="space-y-4">
        <ProseH2>Report a vulnerability</ProseH2>
        <ProseUL
          items={[
            <>
              Read the disclosure policy at{' '}
              <a
                href="/.well-known/security.txt"
                className="font-mono font-medium text-foreground underline decoration-border underline-offset-4 hover:decoration-foreground focus-visible:outline-2 focus-visible:outline-ring"
              >
                /.well-known/security.txt
              </a>{' '}
              — it is the machine-readable entry point and names the same channels
              as this page.
            </>,
            <>
              Then open a{' '}
              <a
                href={`${GITHUB_REPO_URL}/issues`}
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-foreground underline decoration-border underline-offset-4 hover:decoration-foreground focus-visible:outline-2 focus-visible:outline-ring"
              >
                GitHub issue
              </a>
              , or a private security advisory on the repository if the detail
              should not be public yet. Both reach me directly.
            </>,
          ]}
        />
        <ProseP>
          Describe what you did, what you expected, and what happened — a
          reproduction is worth more than a rating of severity. Scope is this site
          and the relay service; the third-party CDNs named above are not ours to
          test, so please leave them out.
        </ProseP>
      </div>

      <div className="space-y-4">
        <ProseH2>Honest limits</ProseH2>
        <ProseUL
          items={[
            'This is a solo project: there is no SOC 2 report, no ISO 27001 certificate and no bug bounty fund. Do not treat it as enterprise infrastructure.',
            'There is no paid audit. What exists instead is public source — the app, the relay and the QA scripts are all in the repository, so anyone can read what actually runs.',
            'Abuse controls exist (rate limits on session creation) but a small free relay cannot absorb a determined flood; the terms say attacking the infrastructure is not acceptable use.',
          ]}
        />
        <div className="flex flex-wrap gap-2.5 pt-1">
          <Button asChild>
            <a href={GITHUB_REPO_URL} target="_blank" rel="noopener noreferrer">
              <Github className="size-4" aria-hidden="true" /> Read the source
            </a>
          </Button>
          <Button variant="outline" className="bg-transparent" asChild>
            <a {...spaAnchorProps('/privacy', () => navigate({ name: 'privacy' }))}>
              <ShieldCheck className="size-4" aria-hidden="true" /> The privacy page
            </a>
          </Button>
        </div>
        <ProseP>
          The{' '}
          <a
            {...spaAnchorProps('/privacy', () => navigate({ name: 'privacy' }))}
            className="font-medium text-foreground underline decoration-border underline-offset-4 hover:decoration-foreground focus-visible:outline-2 focus-visible:outline-ring"
          >
            privacy policy
          </a>{' '}
          lists every byte that moves; the{' '}
          <a
            {...spaAnchorProps('/status', () => navigate({ name: 'status' }))}
            className="font-medium text-foreground underline decoration-border underline-offset-4 hover:decoration-foreground focus-visible:outline-2 focus-visible:outline-ring"
          >
            status page
          </a>{' '}
          checks the relay’s configuration live from your browser.
        </ProseP>
      </div>

      <ProseMeta>
        Last reviewed 2026-12-10 against the code as it ships. If a claim here and
        the source disagree, trust the source and open an issue.
      </ProseMeta>
    </ContentShell>
  )
}
