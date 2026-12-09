'use client'

// /terms — long-form terms of use in numbered legal sections, with an
// in-page table of contents (plain same-page anchors, keyboard reachable).
// Style follows the house rules: plain sentences, sentence case, typographic
// apostrophes, no staged constructions. Every factual claim mirrors code that
// was read before it was written: the solo builder, the tool catalog, the
// 24 hour session lifetime, the disclosed third-party touchpoints and the
// public repository.

import { ContentShell, ProseH2, ProseP, ProseUL, ProseMeta } from '@/components/platform/content-shell'
import { SITE_RELATED } from '@/lib/related-links'
import { usePlatform } from '@/lib/store'
import { spaAnchorProps } from '@/components/platform/spa-anchor'
import { GITHUB_PROFILE_URL, GITHUB_REPO_URL } from '@/lib/site'
import { getLiveApps } from '@/lib/registry'

const LINK = 'font-medium text-foreground underline decoration-border underline-offset-4 hover:decoration-foreground'

const SECTIONS: { id: string; label: string }[] = [
  { id: 't-1', label: 'Acceptance of terms' },
  { id: 't-2', label: 'Who provides the service' },
  { id: 't-3', label: 'What the service is' },
  { id: 't-4', label: 'Eligibility and accounts' },
  { id: 't-5', label: 'Your content and ownership' },
  { id: 't-6', label: 'Acceptable use' },
  { id: 't-7', label: 'Third-party services' },
  { id: 't-8', label: 'Availability and changes' },
  { id: 't-9', label: 'Open-source license' },
  { id: 't-10', label: 'Intellectual property' },
  { id: 't-11', label: 'Disclaimers' },
  { id: 't-12', label: 'Limitation of liability' },
  { id: 't-13', label: 'Termination' },
  { id: 't-14', label: 'Governing law and jurisdiction' },
  { id: 't-15', label: 'Changes and contact' },
]

export function TermsView() {
  const navigate = usePlatform((s) => s.navigate)
  const liveCount = getLiveApps().length

  return (
    <ContentShell
      related={SITE_RELATED["terms"]}
      eyebrow="Terms"
      title="Terms of use"
      description="Last updated 2026-12-09. These terms are written the way the product is built: plainly, with nothing buried. Using ShareOnWeb means you accept them."
    >
      <nav aria-label="On this page" className="rounded-xl border bg-card p-4">
        <p className="text-sm font-semibold text-foreground">On this page</p>
        <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5">
          {SECTIONS.map((s, i) => (
            <li key={s.id} className="text-sm">
              <a href={`#${s.id}`} className={LINK}>
                {i + 1}. {s.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <div className="space-y-4">
        <ProseH2 id="t-1">1. Acceptance of terms</ProseH2>
        <ProseP>
          These terms are an agreement between you and me, Harsh Vardhan, the person
          who builds ShareOnWeb. They
          govern the website, every tool in the catalog, and every live session opened
          with a six-character code. Together with the{' '}
          <a
            {...spaAnchorProps('/privacy', () => navigate({ name: 'privacy' }))}
            className={LINK}
          >
            privacy policy
          </a>
          , they are the complete rules of the service.
        </ProseP>
        <ProseP>
          By opening the site, running a tool, or joining a session, you accept these
          terms. If you do not accept them, please do not use the service. The terms
          can change as the product changes; section 15 explains how that works.
        </ProseP>
      </div>

      <div className="space-y-4">
        <ProseH2 id="t-2">2. Who provides the service</ProseH2>
        <ProseP>
          ShareOnWeb is built and operated by Harsh Vardhan, an independent engineer,
          as a solo project built in India. It is not a company. There are no
          employees, no support desk and no legal department; there is one person who
          writes the code, ships it and answers the messages.
        </ProseP>
        <ProseP>
          Contact runs through GitHub issues, reached from the{' '}
          <a
            {...spaAnchorProps('/contact', () => navigate({ name: 'contact' }))}
            className={LINK}
          >
            contact page
          </a>
          . That channel goes straight to me and is the intended way to
          report a bug, a broken tool, an abusive session or a question about these
          terms. The full source code is public at{' '}
          <a href={GITHUB_REPO_URL} target="_blank" rel="noopener noreferrer" className={LINK}>
            github.com/harshvardhan9084/shareonweb
          </a>
          , and my public profile is{' '}
          <a href={GITHUB_PROFILE_URL} target="_blank" rel="noopener noreferrer" className={LINK}>
            github.com/harshvardhan9084
          </a>
          .
        </ProseP>
        <ProseP>
          Because one person runs the service, it has honest limits: replies are
          best-effort, rate limits exist on session creation, and the availability
          terms in section 8 apply in full.
        </ProseP>
      </div>

      <div className="space-y-4">
        <ProseH2 id="t-3">3. What the service is</ProseH2>
        <ProseP>
          ShareOnWeb has two halves. The instant tools are utilities that open right
          in your browser: zip and unzip, image compression and conversion, file
          hashing, JSON formatting, QR codes, unit conversion, calculators, the resume
          builder and the rest of the catalog, currently {liveCount} tools. Your files
          and text are processed on your device, and the handful of server-assisted
          tools say so on their own pages; the privacy policy states exactly
          what moves and what never does.
        </ProseP>
        <ProseP>
          The second half is live sessions: two or more devices connected by a
          six-character code, used for moving files, sharing text, screens, camera and
          microphone calls, shared whiteboards and notes. A session lives for 24 hours
          at most and then its code and room state are deleted.
        </ProseP>
        <ProseP>
          Each tool page describes what the tool does and what it deliberately will
          not do, and those statements are part of the service description. Features
          can change or end; the{' '}
          <a
            {...spaAnchorProps('/changelog', () => navigate({ name: 'changelog' }))}
            className={LINK}
          >
            changelog
          </a>{' '}
          records what shipped and when. Nothing is promised beyond what the pages of
          the site actually state.
        </ProseP>
      </div>

      <div className="space-y-4">
        <ProseH2 id="t-4">4. Eligibility and accounts</ProseH2>
        <ProseP>
          There are no accounts, no sign-up and no login anywhere in the product. No
          age gate exists and none is needed for data purposes, because the service
          does not collect identity data; the privacy policy explains this in full.
          You may use the service if the law where you live allows you to.
        </ProseP>
        <ProseP>
          You are responsible for using the service lawfully, including the content
          you process with the tools and the content you share in sessions. If you are
          young, ask a parent or guardian before using live sessions, since a session
          can connect you to people you do not know.
        </ProseP>
      </div>

      <div className="space-y-4">
        <ProseH2 id="t-5">5. Your content and ownership</ProseH2>
        <ProseP>
          Your files, text, images, notes and anything else you run through the tools
          remain your property. Using the service does not transfer ownership of
          anything. By using a feature, you give the service only the technical
          permission it needs to perform that feature, for example relaying session
          content between the devices in a session. Nothing grants any right to sell
          your content, train anything on it, or keep it beyond what section 8 of the
          privacy policy describes.
        </ProseP>
        <ProseP>
          For almost every instant tool, your content never uploads; the work happens
          in your browser. The exceptions — the AI tools and the link previewer — send
          only what their own pages name, once, and store nothing. In live sessions,
          your content moves between the devices in the
          session. To make that work, the relay temporarily holds session state,
          including shared content in file, text and collaboration sessions, for the
          life of the session and at most 24 hours, after which it is deleted. The{' '}
          <a
            {...spaAnchorProps('/privacy', () => navigate({ name: 'privacy' }))}
            className={LINK}
          >
            privacy policy
          </a>{' '}
          gives the exact details of what the relay holds.
        </ProseP>
        <ProseP>
          You keep full responsibility for what you share and with whom. Anyone who
          has a live session code can join that session while it exists, so hand out
          codes, QR codes and session links only to people you intend to include.
        </ProseP>
      </div>

      <div className="space-y-4">
        <ProseH2 id="t-6">6. Acceptable use</ProseH2>
        <ProseP>
          The service is small, free and open, and it stays that way only if use
          remains reasonable. These rules are common sense, stated so that nobody has
          to guess:
        </ProseP>
        <ProseUL
          items={[
            'Do not use the service to break the law, to infringe anyone’s rights, or to handle content you have no right to handle.',
            'Do not upload, transfer or distribute malware, phishing pages or other harmful code.',
            'Do not attack the infrastructure: no flooding the relay, no scripted bulk session creation, no automated scraping that degrades the service, and no attempts to disrupt other people’s sessions. Rate limits exist on session creation; working around them is not acceptable use.',
            'Do not use live sessions to harass people, and do not send intimate, violent or shocking content to people who did not ask for it.',
            'Do not try to reach data that is not part of your own session, and do not try to identify or track other users beyond what a session already shows you.',
            'Respect the people you meet in shared sessions: participants see the display name you choose, so pick one that is honest and inoffensive.',
          ]}
        />
        <ProseP>
          I may rate-limit, suspend or block use that breaks these rules or
          the law, as described in section 13.
        </ProseP>
      </div>

      <div className="space-y-4">
        <ProseH2 id="t-7">7. Third-party services</ProseH2>
        <ProseP>
          The service leans on a small number of third-party providers, disclosed here
          and in the interface rather than buried. Their services are governed by
          their own terms, which apply to your use of them. Section 8 of the privacy
          policy covers what each one receives.
        </ProseP>
        <ProseUL
          items={[
            'Background removal: the AI model (about 80 MB, fetched once) comes from the vendor’s CDN. Your image is processed in your browser and never uploads; the model travels to you, not the reverse.',
            'Speed test: talks to Cloudflare’s public measurement endpoints at speed.cloudflare.com, because throughput cannot be measured without moving bytes. The test prints exactly how much data it moved, and no result is stored anywhere.',
            'Calls and screen sharing: browsers connect over WebRTC and use Google’s public STUN servers to discover a network path. The media itself is encrypted by the browser.',
            'Live caption translation inside a session: caption text, in capped batches, is sent through the ShareOnWeb server to an AI translation model and returned to the session.',
            'The AI tools: the text you provide, or the text extracted locally from your file, is sent once to the AI provider behind the gateway — Inception Labs and Google’s Gemini API. Nothing is stored, and the free quota is counted per IP, not per profile.',
            'Hosting: the website runs on Vercel and the session relay runs on its own hosted infrastructure.',
          ]}
        />
      </div>

      <div className="space-y-4">
        <ProseH2 id="t-8">8. Availability and changes</ProseH2>
        <ProseP>
          The service is free and is provided as-is, with no uptime commitment and no
          service-level agreement. Hosting incidents, maintenance, platform limits and
          the realities of a solo project can all interrupt it. Sessions are
          deliberately short-lived: a session code stops working 24 hours after
          creation.
        </ProseP>
        <ProseP>
          Features can change or end. When they do, the{' '}
          <a
            {...spaAnchorProps('/changelog', () => navigate({ name: 'changelog' }))}
            className={LINK}
          >
            changelog
          </a>{' '}
          records what shipped and when, so the history of the product is public.
          Nothing on the site creates an obligation to maintain any particular tool
          forever.
        </ProseP>
      </div>

      <div className="space-y-4">
        <ProseH2 id="t-9">9. Open-source license</ProseH2>
        <ProseP>
          The source code of ShareOnWeb, including the web app and the session relay,
          is public at{' '}
          <a href={GITHUB_REPO_URL} target="_blank" rel="noopener noreferrer" className={LINK}>
            github.com/harshvardhan9084/shareonweb
          </a>{' '}
          under the license stated in that repository. You may read it, audit it, fork
          it and learn from it, within the conditions that license sets.
        </ProseP>
        <ProseP>
          That license covers the code. It does not grant the ShareOnWeb name, the
          wordmark, the logo or other brand assets; section 10 covers those.
        </ProseP>
      </div>

      <div className="space-y-4">
        <ProseH2 id="t-10">10. Intellectual property</ProseH2>
        <ProseP>
          The design, text, interface and branding of the site, and the ShareOnWeb
          name and marks, belong to me. The open-source license grants rights
          to the source code only, not to the brand. You may not present a modified
          fork as an official ShareOnWeb release or use the name and marks in a way
          that suggests endorsement.
        </ProseP>
        <ProseP>
          Third-party names and marks mentioned on the site, such as Cloudflare,
          Vercel or Google, belong to their respective owners. Naming them describes
          how the service works and implies no partnership or endorsement.
        </ProseP>
      </div>

      <div className="space-y-4">
        <ProseH2 id="t-11">11. Disclaimers</ProseH2>
        <ProseP>
          To the maximum extent the law allows, the service is provided without
          warranties of any kind, express or implied, including warranties of
          merchantability, fitness for a particular purpose, accuracy and
          non-infringement. The tools do what their pages say they do, and no more.
        </ProseP>
        <ProseP>
          Nothing on this site is legal, medical, financial or tax advice. The
          calculators compute what you enter; the converters convert it; the decisions
          are yours. Verify any result that matters before you rely on it, and keep
          your own backups of anything you care about, since no service, and
          especially not a free one, is a backup plan.
        </ProseP>
      </div>

      <div className="space-y-4">
        <ProseH2 id="t-12">12. Limitation of liability</ProseH2>
        <ProseP>
          To the maximum extent the law allows, I am not liable for any
          indirect, incidental, special or consequential damages, or for lost data,
          lost profits or lost time, arising from your use of or inability to use the
          service. If the law still permits a monetary cap, my total
          liability for any claim is limited to the maximum the law allows.
        </ProseP>
        <ProseP>
          Some jurisdictions do not allow certain exclusions or limitations. In those
          places, the exclusions above apply only to the extent permitted, and the
          rest of the terms continue to bind both sides.
        </ProseP>
      </div>

      <div className="space-y-4">
        <ProseH2 id="t-13">13. Termination</ProseH2>
        <ProseP>
          You can stop using the service at any time, and stopping is complete:
          close a session or let it expire within 24 hours, clear your browser
          storage, and stop visiting. There is no account to delete, because none
          exists. The privacy policy lists exactly what is stored where, so you know
          what clearing removes.
        </ProseP>
        <ProseP>
          I may rate-limit, end a session, or block access that breaks these
          terms or the law. Any such measure stays at the minimum interference that
          does the job: a single abusive session can be closed without touching
          anything else, and there are no accounts to suspend because there are no
          accounts at all.
        </ProseP>
      </div>

      <div className="space-y-4">
        <ProseH2 id="t-14">14. Governing law and jurisdiction</ProseH2>
        <ProseP>
          ShareOnWeb is built in India, and these terms are governed by the laws of
          India. Any dispute about them is subject to the courts of India.
        </ProseP>
        <ProseP>
          Where your local consumer law gives you rights that these terms cannot take
          away, those rights still apply in full.
        </ProseP>
      </div>

      <div className="space-y-4">
        <ProseH2 id="t-15">15. Changes and contact</ProseH2>
        <ProseP>
          These terms change as the product changes. The date at the top of the page
          moves with every material edit, and material changes also get an entry in
          the{' '}
          <a
            {...spaAnchorProps('/changelog', () => navigate({ name: 'changelog' }))}
            className={LINK}
          >
            changelog
          </a>
          . Continuing to use the service after a change means you accept the changed
          terms; if you disagree with a change, the honest option is to stop using the
          service.
        </ProseP>
        <ProseP>
          Questions, or a term that needs explaining? The{' '}
          <a
            {...spaAnchorProps('/contact', () => navigate({ name: 'contact' }))}
            className={LINK}
          >
            contact page
          </a>{' '}
          routes to GitHub issues, which reach me directly. Bug reports,
          feature ideas and legal questions all use the same door.
        </ProseP>
        <ProseMeta>
          Built in India. Read also the{' '}
          <a
            {...spaAnchorProps('/privacy', () => navigate({ name: 'privacy' }))}
            className={LINK}
          >
            privacy policy
          </a>{' '}
          or{' '}
          <a
            {...spaAnchorProps('/contact', () => navigate({ name: 'contact' }))}
            className={LINK}
          >
            contact me
          </a>
          .
        </ProseMeta>
      </div>
    </ContentShell>
  )
}
