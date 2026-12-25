import type { AppDef } from '@/lib/registry'

// Q26's tool: the test run log — one of "the settle-up five". The round
// checked the full catalog before anything was written, and the
// keep-the-pass/fail-ledger job came back unclaimed. The neighbors were
// checked and named: API Tester fires one request, Device Test checks one
// device, Release Notes ships the notes — nothing kept the pass/fail ledger
// before the ship, so the job was free and the tool moved in.

export const Q26_TEST_RUNS_APPS: AppDef[] = [
  {
    id: 'test-runs',
    name: 'Test Run Log',
    category: 'developer',
    status: 'live',
    kind: 'instant',
    icon: 'list-checks',
    tagline:
      'Cases defined once, runs marked honestly \u2014 pass, fail, skip \u2014 one stated pass-rate rule, and a watchlist for the latest sweep.',
    description:
      'Test Run Log keeps the pass/fail ledger before the ship. The header names the suite (\u201Ccheckout flow \u2014 v2.4\u201D) and an optional target line, carried onto export and printout. Up to forty cases defined once \u2014 a free-text title, optional steps, an expected result \u2014 manual order, arrows the only mover; up to twelve runs as free-text names, no date picker on purpose, the last column the latest sweep. The marks grid is case \u00D7 run: cells cycle on tap blank, pass, fail, skip \u2014 P green, F red, S gray-amber, the case column stuck on phones. One stated rule: pass rate = passes \u00F7 (passes + fails); skip counts separately; a blank is not a miss \u2014 a case not yet run in that sweep sits out of both sides. The live math counts from the marks on every render, never stored: per-run pass, fail, skip, not-yet and pass rate; a mixed flag where a case holds a pass and a fail \u2014 named arithmetic, never judgment; a watchlist of the latest sweep\u2019s fails, or one honest sentence when the last run has none. Duplicate case titles and run names flag amber and count, never blocked \u2014 blanks are blanks. A deleted case or run takes its marks with it, the toast naming the count; erasing everything is two-step. One renderer feeds them all \u2014 the live preview, the zero-JavaScript HTML export and the A4-landscape print path, the grid needing the width. It persists under kontivo-test-runs-v1 in this browser, no account, no sync; the ledger moves as JSON, a defective file refused by name, never half-applied. It is not a CI runner \u2014 nothing executes here; the ledger remembers what you marked, and the marks are the truth it owns. The neighbors are named: API Tester fires one request, Device Test checks one device, Release Notes ships the notes; nothing kept the pass/fail ledger before the ship \u2014 this one does.',
    intents: [
      'manual test case tracker free',
      'test run log template',
      'qa pass fail tracker printable',
      'smoke test checklist grid no signup',
      'test case pass fail matrix export',
      'regression test results tracker offline',
      'software test run log no account',
    ],
    features: [
      'A header that names the suite (\u201Ccheckout flow \u2014 v2.4\u201D) and an optional target line, both carried onto the export and the printout',
      'Up to 40 cases, each defined once \u2014 a free-text title, optional multi-line steps, an expected result \u2014 kept in manual order and movable only by the arrows; the board never reorders',
      'Up to 12 runs as free-text names \u2014 \u201Crc1\u201D, \u201Crc2\u201D, \u201CDec 24 smoke\u201D \u2014 no date picker on purpose, in manual order, with the last column always the most recent sweep',
      'A case \u00D7 run marks grid cycling blank \u2192 pass \u2192 fail \u2192 skip per cell \u2014 P in green, F in red, S in gray-amber \u2014 scrolling sideways with the case column stuck on phones',
      'One stated rule, printed above the tallies and again in the export: pass rate = passes \u00F7 (passes + fails); skip counts separately; a blank is not a miss and sits out of both sides',
      'Live math, never stored: per-run pass, fail, skip, not-yet and pass rate; a mixed flag where a case holds a pass and a fail across runs; a watchlist of the latest sweep\u2019s fails in manual row order \u2014 or one honest sentence when the last run has no marks',
      'Amber flags counted, never blocked \u2014 duplicate case titles and duplicate run names keep their rows and marks; deleting a case or run takes its marks and the toast names the count; erase-everything is two-step',
      'One renderer feeds the live preview, the zero-JavaScript HTML export and the A4-landscape print path; persists under kontivo-test-runs-v1 with JSON import that refuses a defective file by name, and an eight-case, three-run sample on first visit',
    ],
  },
]

export const Q26_TEST_RUNS_SEO_TITLES: Record<string, string> = {
  'test-runs': 'Test Run Log \u2014 the pass/fail ledger before the ship',
}

export const Q26_TEST_RUNS_SEO_DESCRIPTIONS: Record<string, string> = {
  'test-runs':
    'Mark cases pass, fail or skip across up to 12 runs with one stated pass-rate rule and a watchlist for the latest sweep. Saves in this browser.',
}
