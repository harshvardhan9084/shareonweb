'use client'

// /terms — plain-language terms for a free, account-free utility site. No
// dark patterns: the service is as-is, your content stays yours, acceptable
// use is common sense, and the governing fact (a solo builder, India) is
// stated instead of buried.

import { ContentShell, ProseH2, ProseP, ProseUL, ProseMeta } from '@/components/platform/content-shell'
import { usePlatform } from '@/lib/store'
import { spaAnchorProps } from '@/components/platform/spa-anchor'
import { GITHUB_REPO_URL } from '@/lib/site'

export function TermsView() {
  const navigate = usePlatform((s) => s.navigate)
  return (
    <ContentShell
      eyebrow="Terms"
      title="Terms of use"
      description="Last updated 2026-11-30. Plain language, because a terms page you cannot read is a terms page you cannot agree to. Using ShareOnWeb means accepting these terms."
    >
      <div className="space-y-4">
        <ProseH2>What the service is</ProseH2>
        <ProseP>
          ShareOnWeb is a free collection of browser tools and device-to-device live
          sessions, provided by the builder as-is. It is offered without any charge,
          without accounts, and without any promise of availability, fitness for a
          particular purpose, or freedom from bugs. Features can change or end; when
          they do, the{' '}
          <a
            {...spaAnchorProps('/changelog', () => navigate({ name: 'changelog' }))}
            className="font-medium text-foreground underline decoration-border underline-offset-4 hover:decoration-foreground"
          >
            changelog
          </a>{' '}
          records what shipped and when.
        </ProseP>
      </div>

      <div className="space-y-4">
        <ProseH2>Your content stays yours</ProseH2>
        <ProseP>
          Files, text, codes, notes and anything else you run through the tools
          remain your property. Nothing is uploaded for the instant tools, and live
          session content is not stored beyond the session’s life (at most 24
          hours of room state on the relay). You keep full responsibility for what
          you share with other people, including links and codes you hand out.
        </ProseP>
      </div>

      <div className="space-y-4">
        <ProseH2>Acceptable use</ProseH2>
        <ProseUL
          items={[
            'Do not use the service to break the law, infringe others’ rights, or distribute malware.',
            'Do not attack the infrastructure: no flooding the relay, no automated abuse, no attempts to disrupt other people\u2019s sessions.',
            'Do not use live sessions to harass people or to share content they do not consent to.',
            'Rate limits exist on session creation; working around them is not acceptable use.',
          ]}
        />
      </div>

      <div className="space-y-4">
        <ProseH2>Software and third parties</ProseH2>
        <ProseP>
          The source code is open under the repository’s license — audit it, fork
          it, learn from it ({GITHUB_REPO_URL.replace('https://github.com/', 'github.com/')}). Two
          third-party touchpoints are disclosed in the interface itself: the
          background-removal model, fetched once from the vendor CDN, and the speed
          test’s use of Cloudflare’s public measurement endpoints. Your use
          of those services is additionally governed by their own terms.
        </ProseP>
      </div>

      <div className="space-y-4">
        <ProseH2>Liability and warranty</ProseH2>
        <ProseP>
          To the maximum extent the law allows, the service is provided without
          warranties of any kind, express or implied. The builder is not liable for
          lost data (keep your own backups), lost time, or indirect damages arising
          from use of the site. Nothing here is legal, medical or financial advice —
          the calculators compute what you enter; decisions are yours.
        </ProseP>
      </div>

      <div className="space-y-4">
        <ProseH2>Changes and contact</ProseH2>
        <ProseP>
          These terms may be updated as the product grows; the date above changes
          with them, and material changes get an entry in the changelog. Questions or
          a term that needs explaining?{' '}
          <button
            onClick={() => navigate({ name: 'feature-request' })}
            className="font-medium text-foreground underline decoration-border underline-offset-4 hover:decoration-foreground"
          >
            Open an issue on GitHub
          </button>{' '}
          — it reaches the builder directly.
        </ProseP>
        <ProseMeta>
          Built in India. See also the{' '}
          <a
            {...spaAnchorProps('/privacy', () => navigate({ name: 'privacy' }))}
            className="font-medium text-foreground underline decoration-border underline-offset-4 hover:decoration-foreground"
          >
            Privacy policy
          </a>
          .
        </ProseMeta>
      </div>
    </ContentShell>
  )
}
