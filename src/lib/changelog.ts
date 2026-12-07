// The public changelog — product-level history with real dates taken from
// the git log (the commit lines are the source; nothing invented). Rendered
// at /changelog.

export interface ChangelogEntry {
  /** ISO date of the batch that shipped (git log date). */
  date: string
  title: string
  items: string[]
}

export const CHANGELOG: ChangelogEntry[] = [
  {
    date: '2026-12-07',
    title: 'The third audit — trust lives in the details',
    items: [
      'A crashed tool no longer blanks the whole site: an honest error screen with Try again and a way back to all tools, plus quiet loading states on every content page while it arrives.',
      'Dark mode is finally whole — Chart Maker, Background Remover, Video Studio and the QR payload panel follow the dark theme completely (chart titles and labels included), and people who prefer reduced motion now get it honored everywhere.',
      'Long output can no longer stretch a page into a mile: JSON, Base64, morse, JWT payloads, transcripts, quiz material and a dozen more panes scroll inside their own box, and the tools built around pasted text gained a one-tap Paste button plus character counters where size matters.',
      'Deleting got kinder: removed expenses, deals, bookings and services offer a one-shot Undo, discarding a recording or wiping ten saved API requests asks first, and every copy button admits it when the clipboard says no.',
      'Small screens stay whole: the header and every tool header reflow at 375px with no sideways scrolling, hash digests can wrap so a SHA-512 can actually be read, and live-session tools refuse to embed with an honest answer and a link to the full page instead of a bare 404.',
      'The connective tissue tightened: instant tool pages carry the same breadcrumb back to Discover as everything else, Keyboard shortcuts are linked in the footer, a failed join says "Couldn\'t reach ShareOnWeb" instead of raw jargon, and share links on the playground and palette extractor say plainly that the link carries your data.',
    ],
  },
  {
    date: '2026-12-07',
    title: 'The site remembers you now',
    items: [
      'Your tools: pinned and recently opened tools wait for you on the home page and lead the command palette (⌘K) — kept on this device only, never synced, never stored anywhere else.',
      'Every tool page grows Pin and Share: star a tool into Your tools, hand it to the native share sheet on phones or a copied link everywhere else (links that carry a shared state — a regex, a palette, a playground sketch — pass the state along too).',
      'Going offline now says so: an honest banner appears while the connection is down — on-device tools keep working, live rooms and AI answers wait — and disappears the moment you are back.',
    ],
  },
  {
    date: '2026-12-07',
    title: 'Faster to report, easier to trust',
    items: [
      'Report a problem from inside any tool page: the request form opens with the tool, its address and the kind of ask already filled in — one-shot, on this device.',
      'Keyboard and screen-reader users no longer lose their place when moving between pages: focus now moves with the view.',
      'The home page carries a one-line Latest update row straight from this diary, so momentum is visible without hunting.',
    ],
  },
  {
    date: '2026-12-07',
    title: 'The polish wave, finished',
    items: [
      'Rooms: per-file progress rows while dropping, a green all-delivered summary, screen annotation with pen and highlighter, canvas template galleries (grid, swimlane, retro) with PNG/SVG export, and a captions toggle that dims interim text.',
      'Instant tools: resume templates with per-section reorder, audio selection audition at 0.5×–2×, a 20-segment recorder level meter, PDF page selection with honest counters, playground add-library menu, API-tester history, doc-summarizer length pills, flashcard 3D flip with a Known/Again study mode, due-date week milestones, a two-city timezone compare line, settle-up arithmetic in the expense tracker, drag-between-stages in the mini CRM, currency pickers for invoices, chart templates, QR presets with contrast checks and SVG export, speed-test history, social-frame OG previews, a discriminant explainer, typing-test instant restart.',
      'Every theme count on the home page now sums to the real total by construction — the AI theme is a first-class shelf.',
    ],
  },
  {
    date: '2026-12-06',
    title: 'Deeper controls across the shelf',
    items: [
      'Security: hash several algorithms at once, an encrypt details panel with masked salt/IV, and a password-strength advisory that never pretends to check breach databases.',
      'Files and documents: drop-anywhere parity on the archive and file tools, PDF→image page ranges, a thumbnail rail in the PDF viewer, a review-and-keep checklist in the duplicate finder, preprocessing toggles in OCR, and a favicon pack whose zip finally contains the manifest it references.',
      'Media: a compare divider on edited images, grid presets for watermarks, solid-background swatches for cutouts, quality and speed presets for GIFs.',
      'Text and web: share-permalink states for the regex tester (#r=) and palette extractor (#pal=), a 172-word stopword list with CSV export in word frequency, a paste-anywhere font preview strip, and bit-grouping in the binary tool.',
    ],
  },
  {
    date: '2026-12-06',
    title: 'The benchmark sweep',
    items: [
      'Round after round compared each tool family against the tools people already love, then closed every gap found: zip contents with per-entry extract, PDF search and page jumps, before/after size panels, compare sliders, pause/resume and voice switching in text-to-speech, live per-keystroke hashing, color-coded JWT claims, true-pixel favicon previews, diff ignore options, citation export, WHO bands on BMI, pomodoro and tabata phases, raise-hand in calls, a real mic level meter.',
      'Bookings learned buffer minutes so shorter slots can no longer be double-booked under longer events; webhook rooms answer senders with a configurable response; QR codes gained email and phone kinds; todos gained priority and sort; CSV delimiter detection grew RFC-4180-aware; fractions became pie pictures.',
    ],
  },
  {
    date: '2026-11-30',
    title: 'Keyboard first, and the product gets its pages',
    items: [
      'Full keyboard navigation: / focuses search, t jumps to the catalog, m opens the menu, ? opens a shortcuts sheet, g+h / g+s / g+c jump between pages — plus a skip link and always-visible focus rings.',
      'The header menu becomes a real hamburger panel with every page in it, instead of a floating dropdown.',
      'New pages: About, How to use, Blog, Changelog, Rate, Suggest a feature, Privacy, Terms, and a links page listing the builder\u2019s other public projects.',
      'Screenshot-style product previews on the home page — browser-window frames showing the catalog, a live transfer and a join QR.',
      'The mark is redrawn (v7): mirrored share-node glyphs forming an S, converging into a browser window — from the builder\u2019s own sketch. Permanent palette locked in the design tokens.',
    ],
  },
  {
    date: '2026-11-26',
    title: 'The 100-tool mark: Speed Test and real links',
    items: [
      'Speed Test ships as the 100th tool — parallel-stream throughput, latency, jitter and bufferbloat grades via Cloudflare\u2019s public endpoints, with the transfer volumes printed in the result.',
      'Catalog cards, search suggestions and every chrome link become real anchors: hover shows the URL, right-click offers open-in-new-tab, plain clicks stay in the app.',
      'Back/forward restores each view\u2019s scroll position — leaving and returning to the catalog no longer dumps you at the top.',
    ],
  },
  {
    date: '2026-11-26',
    title: 'AI background removal',
    items: [
      '/bg-remove: AI cutouts with an ISNet model fetched once from the vendor CDN (your image never uploads), plus a solid-color key with corner auto-sampling and a compare slider.',
    ],
  },
  {
    date: '2026-11-26',
    title: 'Office-grade studios',
    items: [
      'Spreadsheet studio (formulas, pivot, sort), chart maker (six chart types, PNG/SVG export), resume builder (live A4 preview, print-perfect PDF), and video studio (compress + trim in the browser).',
      '/qr rebuilt as QR Studio: UPI payments, logos with contrast checks, quiet zones and batch ZIP export.',
    ],
  },
  {
    date: '2026-11-25',
    title: 'Nine practical tools, three batches deep',
    items: [
      'Sound tools (dB meter, tone, tuner, metronome), text-to-speech reader, fuel cost splitter, salary calculator, sleep planner, running pace, one-rep max, fraction tool and quadratic solver.',
      'Meme maker, SVG converter, cipher studio, due-date calculator, word frequency, vCard unpacker, calendar link generator, px\u2194rem, binary converter — plus crop/rotate/flip in the image workbench.',
      'Statistics, number to words, Morse, font changer, emoji search, JSON\u2194TS, PDF compressor, time card, grade calculator, to-do list.',
    ],
  },
  {
    date: '2026-11-24',
    title: 'The calculators wave and the dev wave',
    items: [
      'Calculator, percentage, date math, BMI, loan/interest, timer, random picker, regex tester, CSV\u2194JSON, color studio.',
      'Signature, invoice, time zones, PDF\u2192image, device check, code formatter, favicon maker, watermark, typing test, markdown preview.',
      'Lorem ipsum studio, fake data studio, CSS generators, meta tag studio, barcode studio, QR scan tab — and offline shells for visited tools.',
    ],
  },
  {
    date: '2026-11-22',
    title: 'Launch: peer-to-peer utilities between browsers',
    items: [
      'Live sessions with a six-character code: file and text transfer, video and voice calls, screen sharing, shared notepad, canvas, polls and roundtable chat.',
      'The first instant tools — zip, image toolkit, hash and verify, Base64, JSON formatter, text kit, password generator, QR studio — everything on-device.',
      'No accounts anywhere: a session exists when you open it and is discarded when it ends.',
    ],
  },
]
