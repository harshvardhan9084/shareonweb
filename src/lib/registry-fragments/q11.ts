import type { AppDef } from '@/lib/registry'

// Q11 — the round that walked the catalog toward 240 and closed the gaps the
// Q10 round left open. The thin shelves were counted again: pdf (9) had
// numbers, metadata, compression and conversions but nothing that stamps a
// watermark onto a PDF (the image and video shelves each carry their own
// watermark studio; the document shelf did not); viewers (9) opened e-books,
// mail, fonts, logs and MIDI but nothing that opens the calendar file a
// meeting invite or a course export arrives as. Both are instant, both are
// pure reading or stamping in the tab, and neither uploads anything.

export const Q11_APPS: AppDef[] = [
  {
    id: 'pdf-watermark',
    name: 'PDF Watermark',
    category: 'pdf',
    status: 'live',
    kind: 'instant',
    tagline:
      'Stamp DRAFT, CONFIDENTIAL or your logo across every page of a PDF: text or PNG/JPEG, one stamp or tiled, opacity and angle chosen on a live preview of your own first page.',
    description:
      'The watermark job always lands on the paper that matters most: the contract going out for signature, the draft nobody should quote yet, the deck that must carry the logo on all forty pages. This tool stamps it without uploading any of that: drop the PDF, watch your own first page render into a preview, and overlay the stamp exactly where pdf-lib will write it, scaled point for point. Text stamps carry Helvetica Bold with a size from 4 to 300 points, four content colors plus the full picker, opacity from 5% up, and an angle where 45 is the classic diagonal; a tiled layout repeats the stamp across a grid that covers the page, with the spacing chosen as a percent of the stamp box. A PNG or JPEG logo stamps the same way, sized as a percent of page width, with the file identified by its magic bytes rather than its extension. Every page or the first N, the cover skippable, and the export lands as a fresh copy named -watermarked, because the original file is never modified. The honest edges are stated where they bite: the standard PDF fonts write Latin text only, so a stamp carrying Devanagari or CJK is refused with the exact character named (stamp a PNG of the wording instead); a logo that is neither PNG nor JPEG is refused by its bytes; encrypted files are refused the way the other PDF tools refuse them.',
    icon: 'stamp',
    accepts: ['.pdf'],
    intents: [
      'pdf watermark',
      'add watermark to pdf',
      'stamp draft on pdf',
      'pdf diagonal watermark online',
      'add logo to every pdf page',
      'watermark pdf without uploading',
      'confidential stamp pdf',
    ],
    features: [
      'Text or PNG/JPEG logo stamps, drawn by pdf-lib with real opacity and rotation',
      'One anchored stamp or a tiled grid, with tile spacing chosen in percent',
      'Live preview of your own first page with the stamp overlaid where pdf-lib writes it',
      'Every page or the first N, with a skip-the-cover switch; output is a fresh -watermarked copy',
      'Latin-only standard fonts enforced with the exact character named; logos identified by magic bytes',
      'Zero upload code on the page; control panel remembers choices, the PDF never persists',
    ],
    howItWorks: [
      'Drop the PDF and pick text or a PNG/JPEG logo, with size, color, opacity and angle',
      'Check the live preview: the overlay sits exactly where the stamp will land, tiled included',
      'Stamp & download saves a fresh copy; the original file is never touched',
    ],
    deviceNote:
      'pdf.js renders the preview and pdf-lib writes the stamp entirely in this tab. The control panel persists (sow-pdf-watermark-settings-v1); the PDF and the logo never leave this state.',
  },
  {
    id: 'ics-view',
    name: 'ICS Calendar Viewer',
    category: 'viewers',
    status: 'live',
    kind: 'instant',
    tagline:
      'Open the .ics file a meeting invite or course export arrives as: every event read in its own zone, recurrence rules read in words, and every line that did not parse named, not dropped.',
    description:
      'A calendar file is text with a small grammar, and every other viewer either refuses it or feeds it to an upload. This one reads the file line by line in this tab: RFC 5545 unfolding (a line starting with a space continues the previous one), the escaped commas, semicolons and newlines unescaped, and every VEVENT laid out with its summary, its real time, its location, its organizer and its notes. Times are the honest part: a value with Z shows as UTC, a TZID shows in that IANA zone with the browser\u2019s own DST math (a July 9:30 in New York really lands on 13:30 UTC), a floating time says it names no zone, and an all-day VALUE=DATE says so. Recurrence rules are read, never expanded: RRULE becomes a sentence (Repeats every 2 weeks, on Monday, 10 times in total) beside the first occurrence, with EXDATE skips and RECURRENCE-ID overrides labeled for what they are. The calendar header names itself: X-WR-CALNAME, METHOD, the producing application, and the counts that are not events, from reminders to VTODO items. Malformed lines land in a warnings block with their line numbers; an unknown TZID is shown as written rather than guessed. Filter by any word on a row, export the whole set as CSV, and the sample button demonstrates on a built-in course schedule.',
    icon: 'calendar-days',
    accepts: ['.ics'],
    intents: [
      'ics viewer',
      'open ics file online',
      'read ics calendar file',
      'view meeting invite without outlook',
      'ics to csv converter',
      'what is in this calendar invite',
      'calendar file viewer no upload',
    ],
    features: [
      'Hand-written RFC 5545 reader: unfolding, TEXT unescaping, VEVENT layout, no library dependency',
      'Times shown in each event\u2019s own zone: UTC, IANA TZID with DST math, floating, or all-day, each labeled',
      'Recurrence rules read in words beside the first occurrence, never expanded into a fake list',
      'EXDATE skips and RECURRENCE-ID overrides named; reminders and VTODO items counted',
      'Warnings block names every malformed line, unknown zone and broken nesting with line numbers',
      'Filter by any word, CSV export of the whole set, and a built-in sample that demonstrates the reader',
    ],
    howItWorks: [
      'Drop the .ics file, or load the sample to see the reader walk a course schedule',
      'Read the events, each in the zone the file named, with the rule and override lines explained',
      'Filter rows by any word, or export the whole set as CSV for a spreadsheet',
    ],
    deviceNote:
      'Runs entirely on this device: the file is read as text and parsed in this tab, nothing uploads, and there is no localStorage key. The sample is built into the page, never fetched.',
  },
]

// The Q11 SEO layer, same fragment discipline as Q8 and the same honesty
// rule: every sentence here mirrors behavior the page actually ships.
export const Q11_SEO_TITLES: Record<string, string> = {
  'pdf-watermark': 'PDF Watermark — stamp text or logo on every page',
  'ics-view': 'ICS Calendar Viewer — open .ics files in your browser',
}

export const Q11_SEO_DESCRIPTIONS: Record<string, string> = {
  'pdf-watermark':
    'Stamp DRAFT, CONFIDENTIAL or a PNG/JPEG logo across every page, one stamp or tiled, with opacity and angle on a live preview of your own first page. Nothing uploads.',
  'ics-view':
    'Open an .ics calendar file in your browser: every event in its own timezone, recurrence rules read in words, malformed lines named, CSV export. Parsed entirely on-device.',
}
