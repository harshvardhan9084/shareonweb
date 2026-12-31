# The UI, UX and accessibility debt register, and how it gets paid

Written 2027-01-01, the round the catalog hit 1,534 tools across 24 themes.
The owner asked plainly: we are in UI/UX/accessibility debt now, so name it
and say how it gets paid. This page is the register. It follows the repo's
honesty rule for debt: named, owned, dated, with the check that proves it
paid — never quietly absorbed into "polish".

## The debts, named

**1. The owed 375px visual sweep (the January batch's 1,220 pages).**
The Q21 to Q27 batches got a 375-pixel overflow sweep; the January batch was
too big to sweep before landing, and the changelog names the debt. The
cheap, renderless gate now exists: `bun scripts/overflow-scan.ts` scans all
component files for the three patterns that force horizontal overflow on a
375px viewport — arbitrary `w-[Npx]` / `min-w-[Npx]` wider than the screen,
inline fixed widths, and a `<table>` with no overflow-x scroll container in
its file. Current finding: **102 flags in 89 files**, dominated by tables
without scroll wrappers and a dozen hard widths (`min-w-[760px]` in the hex
viewer, `w-[560px]` in the resistor painter, 640px inline widths in the
form builders). Each flag is a suspect, not a proof — the fix is the same
one the Q21 to Q27 batches used: wrap the table in an `overflow-x-auto`
container or convert to the card layout, then confirm at 375px and 320px.
The full payment is the rendered sweep (headless browser against the built
site, both widths, every tool page), which needs a machine that can run the
production build; the static scan runs anywhere and stops the debt from
growing — any commit that adds a new forced width or a bare table now
shows up in one command.

**2. The hub and the palette at catalog scale (paid this round).**
The landing page mounted all 1,534 tool cards; the command palette mounted
all 1,534 tools as items. Both were the R33 lag pattern back at the new
scale. Paid: the hub caps each shelf at eight cards with see-all links into
the theme pages and the new /tools directory; the palette's catalog group
is now eight quick tools empty, TF-IDF top matches on query, with the
directory one row away. Evidence: the hub renders at most 192 cards in
"all" mode; the palette mounts at most ~75 items.

**3. The accessibility statement's per-tool gate is unenforced at batch
scale.** docs/a11y-checklist.md defines a ten-point WCAG 2.2 AA gate per
tool, and the January batch shipped 1,220 tools in one day — the gate was
spot-checked on samples, not enforced per tool. The honest recovery is
automation, not promises (see the plan below).

**4. Backlinks, the one diagnostic the repo cannot self-serve.** The SEO
diagnostic's moderate finding: no external links from high-quality domains.
This is off-site and cannot be fixed from the code. The honest paths: the
GitHub repository and profile (link the site from the profile README and
the repo description), submission to the free-tool and productivity
directories that accept submissions, one or two genuinely linkable assets
(the /tools directory and the changelog are the natural candidates), and
the llms.txt plus feeds that make the site easy for aggregators to cite.
Everything on-site that makes links earn their value (FAQ schema, OG cards,
the sitemap mesh, IndexNow) shipped this round.

## The recovery plan

1. **Make the static gates part of the commit habit (done this round).**
   `scripts/seo-audit.ts` proves the h1 and the sitemap coverage on every
   catalog-touching commit; `scripts/overflow-scan.ts` proves no new forced
   width or bare table lands. Both are renderless and run anywhere.

2. **Pay the 375px sweep in batches of 30 files.** The scan's output is the
   worklist. Priority order: the hard-width files first (they overflow
   certainly, not just probably), then the bare tables. Each batch ends
   with the scan re-run clean for those files; the rendered sweep confirms.

3. **Automate the ten-point gate for the batch.** One headless-browser
   script against the built site: axe-core for the WCAG rules a machine can
   judge (names, roles, contrast, focus), plus the deterministic checks the
   checklist names (skip link present, one h1, results announced with
   role=status). Run per tool page, produce one report, fix by class.
   Then the a11y statement can say "every tool passes the automated gate"
   with the report as evidence.

4. **The rendering sweep needs the built site.** The production build OOMs
   in this sandbox (3,500+ pages). Two honest options: run the sweep where
   the deploy runs (a Vercel preview URL is a real site — point the sweep
   at it), or build in chunks locally with NODE_OPTIONS headroom. Either
   way the sweep is a script, not a memory exercise.

5. **Keep the named-debts habit.** Every round that uncovers debt it does
   not pay, the changelog's "Named debts, stated plainly" item names it.
   This page is the standing register those items link to.

## What this round paid

- SEO diagnostic, all four findings addressed: sitemap completeness now
  proven by a gate (and /tools plus /search added to it); IndexNow key
  shipped with a post-deploy submit script (`scripts/indexnow-submit.ts`);
  the missing-h1 finding proven stale in the current tree by the new audit
  (every indexed page ships exactly one h1; the flag was against the
  unpushed, older deploy); backlinks named as off-site work above.
- 24 true themes: 248 tools re-shelved into six new shelves (Money & Tax,
  Health & Fitness, Study & Teaching, Build Fix & Maintain, Garden Farm &
  Pets, Games & Collections), the junk drawers honest at 41 / 82 / 76.
- The hub stops showing everything: capped shelves, see-all links, the
  /tools directory as the full A-to-Z.
- Search availability and visibility: a bare /search landing page, a
  visible Search pill in the header, search in the mobile menu and the
  footer, the palette search reworked onto the TF-IDF engine.
