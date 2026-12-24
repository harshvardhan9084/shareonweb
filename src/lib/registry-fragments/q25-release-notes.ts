import type { AppDef } from '@/lib/registry'

// Q25's third tool: the release notes builder. The round checked the full
// catalog before anything was written, and the ship-the-notes job came back
// unclaimed. The neighbors were checked and named: Markdown Studio owns one
// free-form document, OG Preview shows how one link unfurls, HTML CSS JS
// Playground runs code — nothing held the versions and their entries as a
// document that ships with the product, so the job was free and the tool
// moved in.

export const Q25_RELEASE_NOTES_APPS: AppDef[] = [
  {
    id: 'release-notes',
    name: 'Release Notes Builder',
    category: 'developer',
    status: 'live',
    kind: 'instant',
    icon: 'rocket',
    tagline:
      'Versions as sections, entries in five fixed kinds \u2014 added, fixed, changed, removed, known \u2014 manual order kept, and exports that ship: Markdown and a script-free HTML page.',
    description:
      'Release Notes Builder writes the notes that ship with a version, in one tab. The header carries the product name (\u201CFieldnote\u201D), an audience line (\u201Cfor the 3,000 beta users\u201D), and an optional footer contact carried onto both exports. Up to twenty releases, each a free-text version (\u201C1.4.0\u201D) and a free-text date (\u201CDec 24\u201D) \u2014 dates are never parsed into numbers; a date that reads like a date still prints verbatim, and a release with no version prints as \u201CUntitled release\u201D flagged amber, counted, never blocked. Up to forty entries per release, each one of five fixed kinds \u2014 added, fixed, changed, removed, known (known issues) \u2014 each with a constant dot color across the editor, the preview, the export and the printout, plus free text. Manual order rules everywhere: releases and entries reorder only by the arrows, the page never reorders by date, and the export\u2019s category grouping keeps the entry order inside each group. The live math counts from the data on every render: per-release counts by category in each section header, and a document band \u2014 releases, entries, entries per category. Two exports come from the same store: the standalone HTML file with zero JavaScript (product header, audience line, one section per release with category-grouped entries, a footer saying the file carries no script) and the Markdown export \u2014 copy to clipboard or download \u2014 with # product, ## version \u2014 date, ### Added through ### Known issues, empty categories skipped, bullets in manual order. A print path on A4 portrait keeps one release per page. The whole document exports as JSON and imports back through a validator that refuses a defective file by name (\u201Cimport refused: release 1 has no version\u201D) and enforces the caps, never applied half-way. Everything persists under kontivo-release-notes-v1 in this browser: no account, no sync. Deleting a release takes its entries and the toast says how many went (\u201C\u201C1.4.0\u201D deleted \u2014 7 entries went with it\u201D), two-step when entries exist. A sample \u2014 two releases, eleven entries across four categories so the counts visibly differ and the Markdown hierarchy demonstrates itself \u2014 loads on first visit. The page says plainly what it is not: the notes are exactly the entries you wrote \u2014 nothing here generates release copy for you. The neighbors are named: Markdown Studio owns one free-form document, OG Preview shows how one link unfurls, HTML CSS JS Playground runs code; nothing shipped the notes that accompany a ship \u2014 this one does.',
    intents: [
      'release notes template free no signup',
      'changelog builder markdown export',
      'software release notes html export',
      'version changelog added fixed changed removed',
      'release notes generator offline private',
      'app update notes template printable',
      'release notes builder no account',
    ],
    features: [
      'A header with the product name, an audience line and an optional footer contact \u2014 printed as typed and carried onto both exports',
      'Up to 20 releases, each a free-text version and a free-text date printed verbatim \u2014 dates are never parsed into numbers, and a versionless release prints as \u201CUntitled release\u201D flagged amber, never blocked',
      'Up to 40 entries per release in five fixed kinds \u2014 added, fixed, changed, removed, known \u2014 each with a constant dot color across editor, preview, export and print',
      'Manual order everywhere: reorder only by the arrows, the page never reorders by date, and category grouping in the exports keeps entry order inside each group',
      'Live math counted from the data on every render: per-release counts by category in the section headers and a document band \u2014 releases, entries, entries per category',
      'Two exports from one store: the standalone HTML file with zero JavaScript and the Markdown export \u2014 # product, ## version \u2014 date, ### kinds, bullets in manual order \u2014 via copy or download',
      'The whole document moves as JSON with a validator that refuses a defective file by name and enforces the 20/40 caps, never applied half-way; deleting a release takes its entries and the toast says how many went',
      'Persists under kontivo-release-notes-v1 in this browser only, with a print path on A4 portrait \u2014 one release per page \u2014 and a two-release sample loading on first visit; the page states plainly: the notes are exactly what you wrote, nothing generates release copy',
    ],
  },
]

export const Q25_RELEASE_NOTES_SEO_TITLES: Record<string, string> = {
  'release-notes': 'Release Notes Builder \u2014 versions in five fixed kinds',
}

export const Q25_RELEASE_NOTES_SEO_DESCRIPTIONS: Record<string, string> = {
  'release-notes':
    'Versions as sections, entries in five fixed kinds, manual order kept \u2014 Markdown plus a script-free HTML export. Saves in this browser, no account.',
}
