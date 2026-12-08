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
  { keys: '/', does: 'focuses the search box on the home page (“what do you want to do?”)' },
  { keys: 'm', does: 'opens the menu — a real panel that traps focus and returns it when closed' },
  { keys: 'Ctrl K or ⌘K', does: 'opens the command palette: start any tool, join a code, jump to any page' },
  { keys: 'g then h / s / c', does: 'jumps to the home page, My Sessions, or the Help Center' },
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
        <ProseH2>Known limitations</ProseH2>
        <ProseUL
          items={[
            'Inside a live room the text side now speaks: chat and captions are live regions, and the room announces participants joining and leaving, new polls, files received, webhook arrivals and the session ending. What remains thinner is the visual half — the video stage, the shared canvas and pointer-drawn boards evolve fastest and are still the least polished accessibility surface.',
            'Some instant tools are inherently visual (image workbench, color studio); their output cannot be fully described in text, though their controls are labeled and reachable.',
            'Color contrast is designed against the tinted paper palette, but combinations in charts and tool previews have not all been audited against AA ratios.',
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

      <ProseMeta>Statement date: 2026-12-08. Reviewed as the product ships; the date changes when the statement does.</ProseMeta>
    </ContentShell>
  )
}
