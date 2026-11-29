'use client'

// /privacy — the short, honest policy. Every claim mirrors actual behavior:
// the instant tools compute locally; sessions relay only signaling metadata
// and expire after 24 hours; a handful of localStorage keys hold preferences.
// Where third parties are genuinely involved (model CDN, speed endpoints),
// the page says so.

import { ContentShell, ProseH2, ProseP, ProseUL, ProseMeta } from '@/components/platform/content-shell'
import { usePlatform } from '@/lib/store'
import { spaAnchorProps } from '@/components/platform/spa-anchor'

export function PrivacyView() {
  const navigate = usePlatform((s) => s.navigate)
  return (
    <ContentShell
      eyebrow="Privacy"
      title="What moves, what stays, what never exists"
      description="Last updated 2026-11-30. This policy is short because the architecture makes it short: for the instant tools there is nothing to send and nowhere to send it."
    >
      <div className="space-y-4">
        <ProseH2>The one-line version</ProseH2>
        <ProseP>
          Instant tools never upload your data — the work runs in your browser. Live
          sessions connect browsers to each other, keep only room state (codes, not
          content) on the relay for at most 24 hours, and discard it when the session
          ends. There are no accounts, no analytics, no trackers, no ad networks.
        </ProseP>
      </div>

      <div className="space-y-4">
        <ProseH2>What the instant tools send: nothing</ProseH2>
        <ProseP>
          Zip, image compression, hashing, JSON formatting, QR generation, unit
          conversion, calculators and the rest of the catalog compute on your device.
          Your files and text never leave the tab. Two marked exceptions, disclosed
          in the tools themselves:
        </ProseP>
        <ProseUL
          items={[
            'Background removal fetches an AI model (~80 MB, once) from the vendor CDN. Your image still never uploads — the model travels to you, not the reverse.',
            'Speed test talks to Cloudflare\u2019s public measurement endpoints from your browser, because throughput cannot be measured without moving bytes. The test prints exactly how much data it moved, and no result is stored anywhere.',
          ]}
        />
      </div>

      <div className="space-y-4">
        <ProseH2>What live sessions keep: room state, for 24 hours</ProseH2>
        <ProseP>
          To connect two strangers\u2019 browsers, a relay service handles signaling —
          the session code, which two browsers are meeting, and the technical
          hand-off. That room state expires after 24 hours. File, text, screen and
          call content flows between the browsers (peer-to-peer where the network
          allows; relayed as an encrypted pipe when it does not). The relay does not
          store your content, and a session\u2019s contents exist only while it runs.
        </ProseP>
      </div>

      <div className="space-y-4">
        <ProseH2>What stays in your browser</ProseH2>
        <ProseUL
          items={[
            'Your recent session codes and display name, so "My Sessions" works — stored in localStorage on your device.',
            'The rating you give on the Rate page — localStorage, this browser only.',
            'Theme preference (light/dark) and per-tool drafts or checklists that tools explicitly save locally.',
            'Clearing your browser data removes all of it; there is no server copy to delete.',
          ]}
        />
      </div>

      <div className="space-y-4">
        <ProseH2>What this site does not do</ProseH2>
        <ProseUL
          items={[
            'No cookies for tracking, no fingerprinting, no analytics or telemetry of any kind.',
            'No accounts, so there is no email, phone number or identity to leak — none is ever asked for.',
            'No third-party ad scripts, consent banners, or "legitimate interest" toggles — the page loads what it needs to work and nothing else.',
            'No sale or sharing of data, because for instant tools the site never receives any.',
          ]}
        />
      </div>

      <div className="space-y-4">
        <ProseH2>Contact</ProseH2>
        <ProseP>
          Questions about this policy, or a privacy concern with a specific tool:{' '}
          <button
            onClick={() => navigate({ name: 'feature-request' })}
            className="font-medium text-foreground underline decoration-border underline-offset-4 hover:decoration-foreground"
          >
            open an issue on GitHub
          </button>{' '}
          — it goes straight to the builder, and the source code is public to audit
          every claim here.
        </ProseP>
        <ProseMeta>
          See also{' '}
          <a
            {...spaAnchorProps('/terms', () => navigate({ name: 'terms' }))}
            className="font-medium text-foreground underline decoration-border underline-offset-4 hover:decoration-foreground"
          >
            the Terms of use
          </a>
          .
        </ProseMeta>
      </div>
    </ContentShell>
  )
}
