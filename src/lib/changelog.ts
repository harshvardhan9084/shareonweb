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
