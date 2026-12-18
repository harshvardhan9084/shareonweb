# ShareOnWeb DESIGN.md

The locked design system. Every new page or component inherits this instead of
re-arguing taste. Derived from the installed skills: hallmark (floor + craft),
impeccable (craft floor + refuse list), humanizer (copy tells), and the
owner's 2026-11-30 visual direction (fileplume.com, ybtshop.com,
ryzenstudy.com, usehallmark.com, impeccable.style, procsctools.in/tools —
studied under the design-thinking rule: start from the user, borrow from what
already works, keep everything honest).

## Voice

Genre: modern-minimal utility. Posture: **Committed** (the tinted paper family
carries the surface; the emerald accent stays a signal under 5% of any
viewport: one filled control, focus rings, the live dot, link underlines).

The product's one real artifact is the **six-character session code**. Copy and
composition return to it. Copy passes the swap test: a line that could sit on a
competitor's page gets rewritten with a noun only ShareOnWeb has. No staging
("not just X, it's Y"), no triads, no dashes, no chatbot residue, no
"Features / Why us" category heads. Section heads say what the visitor will
see. Buttons carry the verb of the action.

## Type

| Role | Face | Usage |
| --- | --- | --- |
| Display | Bricolage Grotesque | h1, h2, wordmark. One weight per head, tracking -0.02em, line-height 1.05 to 1.15 |
| Body | Hanken Grotesk | everything else. 400 body, 500/600 emphasis. Body 16px, measure 45-75ch |
| Mono (outlier) | Geist Mono | session codes, figures, keyboard keys. Never for labels |

Headlines: seven words or fewer. h1 targets 44 to 60px; hierarchy past that
comes from weight and colour, not new sizes. Labels, captions, tags and nav
links: the body face, sentence case, untracked. No tracked caps anywhere.

## Colour

Six named swatches, one hue per family — THE PERMANENT PALETTE, deduplicated
on the owner's order (five look-alike greens used to coexist; they do not
anymore). Source of truth: `src/app/tokens.css`. No component code carries
colour literals; charts and status tokens are references into these families.

| Swatch | Value | Role |
| --- | --- | --- |
| Signal Green | `#00866d` · `oklch(0.553 0.106 173.5)` | THE green: filled controls, links, focus, positive status, mark connectors, wordmark, browser theme color |
| Pool Cyan | `#079fc2` · `oklch(0.651 0.118 221.1)` | The mark's share nodes, cyan data accents. Text step `--pool` (light `oklch(0.496 0.103 221.1)`, dark `oklch(0.723 0.115 221.1)`) exists for 13px cyan text (formula cells) — the brand hex fails 4.5:1 at body sizes |
| Mist Tint | `#f2f9fb` | Icon tiles, OG sheet background |
| Paper & Ink | hue-173 tinted ramp, chroma 0.004–0.02 | Every surface and text step; never pure white/black/grey |
| Caution Amber | `oklch(0.769 0.188 70.08)` | Warnings |
| Alert Red | `oklch(0.577 0.245 27.325)` | Destructive, alerts |

Dark mode brightens within the same hue (green → `#1cab8d`/`#3cc9a9`, cyan →
`#2ab3d6`); it never introduces a new hue. Adding a colour means adding a
swatch to this table and to tokens.css in the same change — or it does not
ship. Body contrast target 7:1, floor 4.5:1. Grey text never sits on a
coloured surface.

Never: gradient text, purple-blue or cyan-on-dark UI chrome, glow shadows,
blurred orbs, grid backdrops, alpha as a colour definition, and (the reason
this table exists) a second look-alike of any swatch.

## Surfaces

The surface ladder, in order: whitespace, hairline (`border`), tinted well
(`bg-muted`), card. Cards are for independently interactive content only.
Never a card in a card, never white cards on the tinted page, never a side
stripe, never border plus wide shadow (ghost card). One shadow at most on the
page. Radii: `--radius` 12px, concentric; pills only for small controls.

Primary axis is left-biased on marketing surfaces; centre only when the task
is a single field. Grids hold hairline-separated rows before tiled cards. No
empty cells, no orphan rows.

## Motion

Transform and opacity only. Durations: micro 120ms, short 220ms, long 420ms.
One settle per page (0.5s fade with an 8px rise, ease-out), never per-element
stagger. Hover is one signal: a colour step or a 1px lift, never a shadow
bloom plus a translate. Focus rings never animate. Every animation keeps a
`prefers-reduced-motion` fallback showing the end state.

## Structure

- "Do it first": the page's action is in the first viewport. On the home page
  the hero carries the working search and quick starts; the join-by-code
  control stays reachable there too.
- The marketing surface (owner directive, 2026-11-30 — supersedes the earlier
  refusal of hero scaffolds): the hero may open with one small truth badge
  (a quiet pill with the live tool count), the display headline runs larger
  and warmer, the subtitle may bold its key clauses, and the search field is
  the hero's main object with its filled button inside. A stylized product
  mockup ("screen-shot like" object) may sit beside it — always honestly
  labeled as a preview, never as a live screenshot of a fake session.
- The catalog is a filter rail and a grid (the owner's R29 ruling, shipped):
  a row of category chips with counts (toggle filters, not tabs; the first
  seven visible, the long tail behind one "+N more" chip), then a
  name-and-tagline card grid grouped under its category headers. No icon
  tiles in the grid; the AI mark is the one badge. Live versus planned is
  text, never a pill. Category deep links (/#cat-<id>) keep working: a fresh
  load with a hash activates that category's chip.
- The hero mockup and the card grid are the two places cards are allowed to
  tile; everywhere else the surface ladder holds: whitespace, hairline,
  tinted well, card. Never a card in a card, never white cards on the tinted
  page, never a side stripe, never border plus wide shadow. One shadow at
  most on the page. Radii: `--radius` 12px, concentric; pills only for small
  controls.
- The footer is a mast: wordmark, one honest sentence, links at body weight.
