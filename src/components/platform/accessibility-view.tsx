'use client'

// /accessibility — the accessibility statement. Every keyboard fact below is
// real in this codebase and verifiable in src/hooks/use-keyboard-nav.ts,
// src/components/platform/command-palette.tsx and src/app/globals.css (the
// skip link and the :focus-visible ring), not aspirational copy. Known
// limitations are stated honestly, with a working path to report barriers.

import { Button } from '@/components/ui/button'
import { ContentShell, ProseH2, ProseP, ProseUL, ProseMeta } from '@/components/platform/content-shell'
import { SITE_RELATED } from '@/lib/related-links'
import { usePlatform } from '@/lib/store'
import { spaAnchorProps } from '@/components/platform/spa-anchor'
import { GITHUB_REPO_URL } from '@/lib/site'
import { Github, Lightbulb } from 'lucide-react'

// Rendered as <kbd> rows: consistent with the shortcuts sheet in the app.
const KEYS: { keys: string; does: string }[] = [
  { keys: '/', does: 'focuses the search box on Discover (“what do you want to do?”)' },
  { keys: 'm', does: 'opens the menu — a real panel that traps focus and returns it when closed' },
  { keys: 'Ctrl K or ⌘K', does: 'opens the command palette: start any tool, join a code, jump to any page' },
  { keys: 'g then h / s / c', does: 'jumps to Discover, My Sessions, or the Help Center' },
  { keys: '?', does: 'opens the keyboard shortcuts sheet with the full map' },
  { keys: 'Tab', does: 'walks every control in order; Shift+Tab walks back' },
  { keys: 'Escape', does: 'closes whatever you opened — menu, palette, dialog — in order' },
]

export function AccessibilityView() {
  const navigate = usePlatform((s) => s.navigate)

  return (
    <ContentShell
      related={SITE_RELATED["accessibility"]}
      eyebrow="Accessibility"
      title="Accessibility statement"
      description="ShareOnWeb aims to meet WCAG 2.2 level AA, is built keyboard-first, and keeps its navigation boring on purpose: standard links, standard focus, standard semantics. This statement is dated and honest — including about what is not done yet."
    >
      <div className="space-y-4">
        <ProseH2>What works today, from the keyboard</ProseH2>
        <ProseP>
          The whole chrome answers to standard keys — no custom hardware, no
          browser extension. These behaviors are implemented in the keyboard layer
          and the command palette of this site, not planned:
        </ProseP>
        <ul className="divide-y overflow-hidden rounded-xl border bg-card">
          {KEYS.map((k) => (
            <li key={k.keys} className="flex flex-wrap items-baseline gap-x-3 gap-y-1 px-4 py-3">
              <kbd className="rounded-md border bg-muted px-2 py-1 font-mono text-xs font-medium">
                {k.keys}
              </kbd>
              <span className="min-w-0 flex-1 text-sm leading-relaxed text-muted-foreground">
                {k.does}
              </span>
            </li>
          ))}
        </ul>
        <ProseUL
          items={[
            'A skip link is the first Tab stop on every page — “Skip to content” — so the header is stepped past, not waded through.',
            'Focus is always visible: every interactive element shows an outline when focused (:focus-visible), and the ring is never suppressed by resets.',
            'Single keys and two-letter sequences never fire while you are typing in an input, so they never swallow a character you meant to type.',
            'Live regions carry the moving news without stealing focus: the session chat feed, the captions feed, the presenting stage chip, QR scan results and search result counts all announce their changes politely.',
            'Motion respects the system setting: animations and smooth scrolling turn off under prefers-reduced-motion.',
            'Text uses a body face chosen for 16px readability, and pages reflow to small screens without horizontal scrolling.',
          ]}
        />
      </div>

      <div className="space-y-4">
        <ProseH2>How the AA claim is checked</ProseH2>
        <ProseP>
          The claim is checkable, not asserted. Every tool is measured against
          a ten-point gate — name, role and value on every control; announced
          results; focus order; visible focus; 24px targets; contrast against
          the real composited background; reduced motion; errors not in color
          alone; keyboard-complete (drags included, with the arrow-key and
          numeric alternatives named in the checklist); zoom 200% — and the
          full checklist with the evidence it cites lives in the repo:
        </ProseP>
        <ProseUL
          items={[
            <>
              <Github className="mr-1 inline size-3.5 shrink-0 align-[-2px]" aria-hidden="true" />
              The ten-point per-tool gate:{' '}
              <a
                href={`${GITHUB_REPO_URL}/blob/main/docs/a11y-checklist.md`}
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-foreground underline decoration-border underline-offset-4 hover:decoration-foreground focus-visible:outline-2 focus-visible:outline-ring"
              >
                docs/a11y-checklist.md
              </a>{' '}
              — the same checklist this statement’s keyboard list is drawn
              from, with the reference implementations named.
            </>,
            'The Q4 2026 audit pass, fixed in the same round: the whole new-tool surface audited against the gate, every hardcoded text/background pair contrast-computed (the failures — old amber/emerald literals, the session-stage chips — darkened), slider thumbs given back their spoken names, three drag-only interactions given keyboard alternatives, and the newest async flows made to announce. What a software pass cannot cover is named in the checklist too: the VoiceOver/NVDA hardware passes.',
          ]}
        />
      </div>

      <div className="space-y-4">
        <ProseH2>Known limitations</ProseH2>
        <ProseUL
          items={[
            'Inside a live room the text side now speaks: chat and captions are live regions, and the room announces participants joining and leaving, new polls, files received, webhook arrivals, waiting-room requests and the session ending. What remains thinner is the visual half — the video stage, the shared canvas and pointer-drawn boards evolve fastest and are still the least polished accessibility surface.',
            'Some instant tools are inherently visual (image workbench, color studio); their output cannot be fully described in text, though their controls are labeled and reachable.',
            'Color contrast is audited by computation: every hardcoded text/background pair in the components was scanned and the failures fixed in the Q4 2026 pass. What stays open is the dynamic tail — chart and preview colors that depend on user-drawn data are generated at run time and are not all pre-verified against AA ratios.',
            'The site ships in English, with a machine-drafted Hindi translation of the interface chrome and the privacy page’s opening sections. Where the translation is shown, the page says in place that it is pending human review and the English text is authoritative — accessibility includes not pretending a translation has been reviewed when it has not.',
          ]}
        />
        <ProseP>
          If something blocks you, that is a bug by this statement’s definition:
          report it and it goes in the same queue as everything else.
        </ProseP>
      </div>

      <div className="space-y-4">
        <ProseH2>Report a barrier</ProseH2>
        <div className="flex flex-wrap gap-2.5">
          <Button asChild>
            <a
              {...spaAnchorProps('/feature-request', () => navigate({ name: 'feature-request' }))}
            >
              <Lightbulb className="size-4" aria-hidden="true" /> Report a barrier
            </a>
          </Button>
          <Button variant="outline" className="bg-transparent" asChild>
            <a href={`${GITHUB_REPO_URL}/issues`} target="_blank" rel="noopener noreferrer">
              <Github className="size-4" aria-hidden="true" /> Or open a GitHub issue
            </a>
          </Button>
        </div>
        <ProseP>
          Say which page, which tool, and what you were trying to do — the
          feature-request page turns that into a ready-to-file issue with no
          account required. Keyboard and screen-reader reports are treated as
          product bugs, not suggestions.
        </ProseP>
      </div>

      <ProseMeta>Statement date: 2026-12-10 (Q4 audit pass landed the same day). Reviewed as the product ships; the date changes when the statement does.</ProseMeta>
    </ContentShell>
  )
}
