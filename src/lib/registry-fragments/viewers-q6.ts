import type { AppDef } from '@/lib/registry'

// Q6 viewer-category growth — six on-device file viewers. Every one parses or
// renders its file inside the tab with hand-written code where the format
// demands it: a windowed hex dump with a magic-byte signature table, a
// FontFace-based font preview with a measure-based coverage probe, a log
// explorer with a real level-pattern list, an SVG viewer that leans on the
// img sandbox and says so, an .eml reader with hand-written MIME/quoted-
// printable/RFC-2047 decoders, and a running-status MIDI parser. Files are
// capped per tool (the honest caps live in each deviceNote), nothing uploads,
// and every control setting persists in this browser only — file contents
// never do.

export const VIEWERS_Q6_APPS: AppDef[] = [
  {
    id: 'hex-view',
    name: 'Hex Viewer',
    category: 'viewers',
    status: 'live',
    kind: 'instant',
    tagline: 'Read any file\u2019s raw bytes as a classic hex dump \u2014 signatures, structure walks and entropy, all in this tab.',
    description:
      'Hex Viewer opens any file and lays its bytes bare: offset column, 16 hex bytes per row grouped 8+8, ASCII column with dots for the unprintables. The dump renders a moving window around your scroll position \u2014 a 50 MB file is never mounted as DOM. A magic-byte table names 23 file formats and says how strongly the bytes matched, the PNG and JPEG container formats get real structure walks (chunks with CRC verification, marker segments), and search runs on the byte array itself \u2014 hex pattern or ASCII text, with a 200-match list cap that announces itself. Per-64-KB-block entropy (minus sign Sigma p log2 p, formula shown) paints the compressed and padded regions. Parsed entirely in this tab; nothing is uploaded.',
    icon: 'binary',
    intents: [
      'hex viewer online',
      'view file bytes in browser',
      'hex dump of a file',
      'check file magic bytes',
      'what type is this file',
      'png chunk inspector',
      'shannon entropy of a file',
      'find hex pattern in a file',
    ],
    features: [
      'Classic hex dump: offsets, 16 bytes per row grouped 8+8, ASCII column with dot padding',
      'Windowed rendering \u2014 512 rows around the viewport with load-more in both directions, so a 50 MB file never becomes 50 MB of DOM',
      'Magic-byte signature table for 23 formats with confidence worded from the evidence',
      'PNG chunk walk (first 64 chunks, IHDR dimensions decoded, text-chunk keys, CRC verified) and JPEG marker walk (APPn, DQT count, SOF dimensions, SOS)',
      'Forward search on the byte array \u2014 hex pattern or ASCII text \u2014 with jump links and an honest 200-match cap',
      'Per-64-KB-block entropy strip with the formula shown, plus distinct-value and zero-byte counts',
      'The sample is a tiny valid PNG built byte-by-byte in the tab, CRC and Adler-32 included',
    ],
    howItWorks: [
      'Drop any file \u2014 the dump, signature and stats fill in immediately, no run click',
      'Jump to an offset (hex or decimal), scroll to load more rows, or search forward',
      'Click any walker row or search match to land on those exact bytes',
    ],
    deviceNote:
      'Runs entirely on this device. Files are capped at 50 MB \u2014 the whole file is held in a typed array and the dump renders a moving window, never the whole file as DOM. Search lists at most 200 matches and says when it stopped. Structure walks exist only for PNG and JPEG; every other format\u2019s panel stands alone without invented structure claims.',
    accepts: ['.png', '.jpg', '.jpeg', '.gif', '.pdf', '.zip', '.wav', '.mp4', '.bin', '.dat'],
  },
  {
    id: 'font-view',
    name: 'Font Preview',
    category: 'viewers',
    status: 'live',
    kind: 'instant',
    tagline: 'Load a font with the FontFace API and look at it \u2014 waterfall, weights, colors and a glyph coverage probe.',
    description:
      'Font Preview loads one .ttf, .otf, .woff or .woff2 file through the browser\u2019s own FontFace API and shows it at eight sizes, with weight, italic, color and light/dark stage controls. Magic bytes sniff the real container and an extension/bytes mismatch is reported honestly (the bytes win). Static fonts get a plain sentence about it when the browser synthesizes a weight or slant. A measure-based coverage probe estimates which scripts the font carries \u2014 Basic Latin through CJK \u2014 and labels its method honestly, because measureText probing can misreport complex scripts. Load failures surface the real browser error message. This tool deliberately ships without a sample button: a font cannot be meaningfully synthesized in a tab. Nothing uploads.',
    icon: 'type',
    intents: [
      'font preview online',
      'test ttf file in browser',
      'view font glyphs',
      'check font coverage',
      'preview woff2 file',
      'font waterfall preview',
      'what characters does this font have',
      'try a font without installing',
    ],
    features: [
      'FontFace API load \u2014 the browser\u2019s own font engine renders the file, and failures show the real DOMException message',
      'Magic-byte sniff (00 01 00 00, OTTO, wOFF, wOF2, ttcf) with honest extension/bytes mismatch reporting',
      'Waterfall at 12/14/16/20/24/32/48/64 px plus a digits row, with your own preview text',
      'Weight and italic controls that say \u201csynthesized\u201d out loud when a static font is being faked',
      'Text, stage and accent color pickers plus light/dark stage presets \u2014 all remembered',
      'Coverage probe over nine script sets with X-of-Y counts and the first missing code points named',
      'Strong empty state instead of a fake sample \u2014 a font cannot be honestly synthesized',
    ],
    howItWorks: [
      'Drop a font file \u2014 the descriptor row shows the sniff, size and load verdict',
      'Type preview text, pick a weight and colors, read the waterfall',
      'Scroll the coverage probe to see which scripts this font actually covers',
    ],
    deviceNote:
      'Runs entirely on this device through the FontFace API; files up to 50 MB. The coverage probe is measure-based (canvas measureText against monospace and serif references) and can misreport some complex scripts \u2014 treat counts as estimates. This is the one tool in the family without a sample button, on purpose: a font file cannot be meaningfully synthesized.',
    accepts: ['.ttf', '.otf', '.woff', '.woff2'],
  },
  {
    id: 'log-view',
    name: 'Log Viewer',
    category: 'viewers',
    status: 'live',
    kind: 'instant',
    tagline: 'Explore a log file on-device \u2014 level detection, timestamps, filters, stats and exports.',
    description:
      'Log Viewer decodes one .log, .txt, .jsonl or .csv file (strict UTF-8 first, with the Latin-1 fallback named when it wins) and parses it in this tab. Levels come from a real pattern list checked in severity order \u2014 JSON \u201clevel\u201d fields first, then ERROR/FATAL, WARN, DEBUG, INFO with word boundaries; unmatched lines stay UNLEVELLED, never guessed. Stack-trace continuations (lines starting with whitespace, \u201cat \u201d or \u201cCaused by\u201d) attach to the entry above, and the page says how many were merged. ISO 8601, bracketed dd/mm/yyyy, syslog and epoch timestamps become real Dates. Level checkboxes, plain/regex text filters (invalid regexes name their error), case and invert toggles run on up to 200,000 lines \u2014 truncation is announced, not silent. Filtered views export as .txt or JSON. Nothing uploads.',
    icon: 'file-text',
    intents: [
      'log file viewer online',
      'read log file in browser',
      'filter log by level',
      'search log file online',
      'log level counter',
      'view jsonl logs',
      'extract errors from a log',
      'log analyzer no upload',
    ],
    features: [
      'Level detection in severity order: JSON level fields, then ERROR/FATAL/CRITICAL, WARN, DEBUG/TRACE, INFO \u2014 with UNLEVELLED shown honestly',
      'Multiline stack traces handled: continuation lines merge into the entry above, and the merge count is reported',
      'Timestamp extraction from ISO 8601, bracketed dd/mm/yyyy, syslog and epoch formats \u2014 first match wins, assumptions named',
      'Stats table with tinted per-level counts, first/last timestamps and the span between them',
      'Level checkboxes, plain or regex text filter with real pattern errors, case-sensitive and invert toggles',
      '200,000-line filter cap with an explicit truncation note; rows render in chunks of 1,000',
      'Export the filtered view as .txt or JSON, straight from memory',
    ],
    howItWorks: [
      'Drop a log file or paste text \u2014 parsing starts immediately',
      'Toggle levels and filters until the noise is gone, mind the truncation notes',
      'Read the stats, then export exactly what the filters selected',
    ],
    deviceNote:
      'Runs entirely on this device. Files up to 50 MB; filtering covers the first 200,000 lines and says when it truncates. Syslog timestamps have no year in the format \u2014 the current year is assumed and stated. Pasted drafts persist under sow-log-view-text-v1; dropped file contents never persist.',
    accepts: ['.log', '.txt', '.jsonl', '.csv'],
  },
  {
    id: 'svg-view',
    name: 'SVG Viewer',
    category: 'viewers',
    status: 'live',
    kind: 'instant',
    tagline: 'Preview an SVG safely, read its structure, and export a checked PNG \u2014 in one local pass.',
    description:
      'SVG Viewer renders markup inside an <img> element \u2014 the browser\u2019s own sandbox, where scripts never run and external references do not execute \u2014 and says exactly that in one honest sentence. A detached DOMParser walk (never injected into the page) feeds the info panel: width/height/viewBox with a missing-viewBox note, an element census, embedded image hrefs with external references named, a has-script flag for content that renders inert, and the top fill/stroke colors as chips. Zoom steps 0.25\u00d7\u20138\u00d7 with a fit button over a checkerboard stage. The PNG export draws to a canvas at 1\u00d7/2\u00d7/4\u00d7 with transparent or white background, and a raster proof pair (live render vs exported PNG at 1\u00d7) lets you check the export before trusting it. Parsed entirely in this tab; nothing uploads.',
    icon: 'shapes',
    intents: [
      'svg viewer online',
      'open svg in browser',
      'svg to png converter',
      'check svg file safety',
      'view svg source preview',
      'svg element inspector',
      'export svg to png 2x',
      'preview svg markup',
    ],
    features: [
      'Rendered inside the img sandbox \u2014 scripts never run, external references never fetch, and the page says so',
      'DOMParser info walk: dimensions, viewBox honesty note, element census, embedded image hrefs, script flag, top-8 color chips',
      'Zoom ladder from 0.25\u00d7 to 8\u00d7 with fit-to-stage and a checkerboard toggle for transparent pixels',
      'PNG export at 1\u00d7, 2\u00d7 or 4\u00d7 with transparent or white background',
      'Raster proof pair \u2014 live render against the exported PNG at 1\u00d7 \u2014 so the export can be verified',
      'Pasted markup draft-persists; dropped files stay in memory only',
      'Sample badge built by hand in the tab \u2014 rect, path, circle and text',
    ],
    howItWorks: [
      'Drop an SVG or paste markup \u2014 the stage renders as soon as it parses',
      'Zoom, toggle the checkerboard, read the census and the honesty notes',
      'Export a PNG at your chosen scale and check it against the 1\u00d7 proof pair',
    ],
    deviceNote:
      'Runs entirely on this device. Markup capped at 5 MB. The security model is the browser\u2019s img sandbox plus a detached parse \u2014 no sanitizer is reimplemented here and none is claimed. SVGs without width/height have no intrinsic size; the browser reports what it can and the export waits for it.',
    accepts: ['.svg'],
  },
  {
    id: 'eml-view',
    name: 'Email Viewer',
    category: 'viewers',
    status: 'live',
    kind: 'instant',
    tagline: 'Read an .eml message \u2014 headers, bodies and attachments \u2014 with a hand-written MIME walk.',
    description:
      'Email Viewer parses one .eml file byte by byte in this tab: headers unfold and decode RFC 2047 encoded-words by hand, the MIME tree recurses through multipart boundaries and one level of message/rfc822, quoted-printable and base64 payloads are decoded with hand-written decoders, and declared charsets go to TextDecoder with a named Latin-1 fallback when the strict decode fails. The body prefers text/plain; when text/html exists a toggle renders it in a sandboxed iframe where scripts and remote images do not run. Every attachment lists its media type, size and disposition with a download straight from decoded memory; inline parts with Content-IDs are marked. Encrypted and signed parts are listed but never decrypted, Outlook .msg is refused by name, TNEF winmail.dat is listed as opaque, and mbox mailboxes are out of scope \u2014 one message per file.',
    icon: 'mail',
    intents: [
      'open eml file online',
      'email viewer browser',
      'read email headers online',
      'view eml attachments',
      'extract attachment from eml',
      'decode quoted-printable email',
      'eml viewer no upload',
      'check suspicious email source',
    ],
    features: [
      'Hand-written MIME walk \u2014 multipart recursion, message/rfc822 nesting, honest depth and boundary-closure warnings',
      'Quoted-printable and base64 decoders written here; charset fallbacks named when they happen',
      'RFC 2047 encoded-words decoded in subjects, address names and filenames',
      'Address-list parsing with quoted display names and group syntax handled',
      'HTML body in a sandboxed iframe with no scripts and a CSP that blocks remote images \u2014 stated in the page',
      'Attachment table with media type, decoded size, disposition and Content-ID, each downloadable',
      'Honest limits panel: no decryption, .msg refused, TNEF opaque, mbox out of scope',
    ],
    howItWorks: [
      'Drop an .eml \u2014 headers, body and attachments fill in as the walk lands',
      'Toggle plain/HTML body views and the full header table',
      'Download the attachments you need, straight from decoded memory',
    ],
    deviceNote:
      'Runs entirely on this device. Messages capped at 25 MB. Encrypted/signed parts (PGP, S/MIME) are listed but never decrypted \u2014 that needs keys this page does not have. Outlook .msg (OLE compound) files are refused by name; TNEF winmail.dat is named and listed as opaque; .mbox mailboxes hold many messages per file and are out of scope.',
    accepts: ['.eml'],
  },
  {
    id: 'midi-view',
    name: 'MIDI Inspector',
    category: 'viewers',
    status: 'live',
    kind: 'instant',
    tagline: 'Inspect a MIDI file \u2014 running-status parser, tempo map, piano roll and a note table with CSV export.',
    description:
      'MIDI Inspector walks Standard MIDI Files by hand: MThd headers (format, tracks, PPQ or SMPTE division \u2014 both decoded and named), MTrk events with delta-times, running status, velocity-zero note-offs, meta events (tempo to BPM, time signatures, track names), program changes named from the General MIDI list, drums on channel 10 named from the percussion map, and length-prefixed sysex skipped. Malformed chunks report their byte offset and what was expected; parsing continues where safe and says where it stopped. The summary counts notes, pitch range, and duration in beats and tempo-map-aware seconds. A canvas piano roll tints notes by velocity, marks tempo changes, and reads out note/start/duration on hover \u2014 capped at 20,000 rendered notes, stated. The note table starts at 500 rows with load-more and a CSV export. Nothing uploads.',
    icon: 'audiolines',
    intents: [
      'midi file viewer online',
      'inspect midi file',
      'midi piano roll viewer',
      'check midi tempo map',
      'view midi notes in browser',
      'midi file analyzer no upload',
      'read mid file events',
      'export midi notes to csv',
    ],
    features: [
      'Hand-written SMF parser \u2014 running status, VLQ delta-times, velocity-zero note-offs, sysex skipping',
      'PPQ and SMPTE divisions both decoded and named; durations in beats and tempo-map-aware seconds',
      'General MIDI program names and the channel-10 percussion map, per-track channel and CC summaries',
      'Malformed chunks report byte offsets and what was expected; partial parses say where they stopped',
      'Canvas piano roll with velocity tinting, tempo markers and a hover readout \u2014 capped at 20,000 notes, honestly',
      'Note table with 500-row chunks, load-more and CSV export',
      'Sample file synthesized in the tab: format 1, two tracks, channels 1 and 10, VLQ encoder included',
    ],
    howItWorks: [
      'Drop a .mid or .midi \u2014 the summary, roll and note table fill in from the chunk walk',
      'Zoom the roll, hover notes, scan the tempo map and per-track table',
      'Load more table rows or export the notes as CSV',
    ],
    deviceNote:
      'Runs entirely on this device. Files capped at 10 MB. The roll renders at most 20,000 notes and the table starts at 500 \u2014 both say when they truncate. Files with no tempo event measure at the 120 BPM default, and the page says so rather than guessing silently.',
    accepts: ['.mid', '.midi'],
  },
]

/** Intent-first page titles, each kept at 55 characters or fewer. */
export const VIEWERS_Q6_SEO_TITLES: Record<string, string> = {
  'hex-view': 'Hex Viewer — Read A File\u2019s Bytes In Your Browser',
  'font-view': 'Font Preview — Test Any Font File In The Browser',
  'log-view': 'Log Viewer — Explore Log Files On-Device',
  'svg-view': 'SVG Viewer — Safe Preview, Info & PNG Export',
  'eml-view': 'Email Viewer — Read .eml Files With Attachments',
  'midi-view': 'MIDI Inspector — Piano Roll, Notes & Tempo Map',
}

/** Honest 140–160 character page descriptions: what the tool does and where
 *  it runs. No invented capabilities. */
export const VIEWERS_Q6_SEO_DESCRIPTIONS: Record<string, string> = {
  'hex-view':
    'Read any file as a hex dump with magic-byte signature detection, PNG/JPEG structure walks and entropy stats — parsed entirely on your device, nothing uploads.',
  'font-view':
    'Load a font with the FontFace API and preview it at 8 sizes, with honest weight notes and a measure-based glyph coverage probe. Runs entirely on your device.',
  'log-view':
    'Explore log files on-device: level detection, timestamps, stack-trace merging, level filters and regex search capped at 200,000 lines. Nothing ever uploads.',
  'svg-view':
    'Preview SVG safely in an img sandbox where scripts never run, read its structure with a DOMParser walk, and export a PNG with a 1x proof pair. On-device.',
  'eml-view':
    'Read .eml messages with a hand-written MIME walk — quoted-printable, base64, RFC 2047 headers, sandboxed HTML and attachment downloads. Nothing uploads.',
  'midi-view':
    'Inspect MIDI files with a hand-written running-status parser: tempo map, per-track summary, a hoverable piano roll and CSV note export. Runs on your device.',
}
