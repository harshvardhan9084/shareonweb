// Generates every per-tool OG card (1200x630) in one pass, matching the
// house card style: tint background, brand mark + wordmark, big teal title,
// honest description, footer rule. Consolidates the former gen-og-q3 / q5 /
// q6 round scripts — the draw code was identical, only the card lists
// differed. Run: bun scripts/gen-og.mjs
// Output: public/og/<id>.png (idempotent — safe to re-run).
import sharp from 'sharp'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

const CARDS = [
  // ---- the scanner trio (Q3) ----
  {
    id: 'document-scanner',
    title: 'Document Scanner',
    desc: 'Capture pages with your camera, straighten the corners and build a multi-page PDF — entirely on your device.',
  },
  {
    id: 'business-card',
    title: 'Business Card Scanner',
    desc: 'Photograph a card and read it on this device — parsed fields land editable and export as vCard 3.0.',
  },
  {
    id: 'whiteboard-capture',
    title: 'Whiteboard Capture',
    desc: 'Turn a gray board photo into a clean white one with flat-field white balance and an optional ink boost.',
  },

  // ---- sound and the words (Q5) ----
  {
    id: 'ringtone-trimmer',
    title: 'Ringtone Trimmer',
    desc: 'Cut a ringtone from any song on the real waveform, with edge fades. M4A, MP3 or WAV — entirely on your device.',
  },
  {
    id: 'audio-normalizer',
    title: 'Audio Normalizer',
    desc: 'Even out loudness to −16, −14 or −23 LUFS with ffmpeg, and see the before/after RMS table. Nothing uploads.',
  },
  {
    id: 'audio-fade',
    title: 'Fade In/Out',
    desc: 'Draw fade-in and fade-out curves over the real waveform — linear, log, exponential or quarter-sine.',
  },
  {
    id: 'voice-changer',
    title: 'Voice Changer',
    desc: 'Shift a voice −12 to +12 semitones with tempo compensation and an in-tab preview. On-device.',
  },
  {
    id: 'spectrogram',
    title: 'Spectrogram Viewer',
    desc: 'See sound as a picture: a real FFT spectrogram with hover readouts and PNG export, computed in this tab.',
  },
  {
    id: 'audio-visualizer',
    title: 'Audio Visualizer Export',
    desc: 'Record your audio as an animated video — bars, wave or ripple — captured in real time in this tab.',
  },
  {
    id: 'voice-notes',
    title: 'Voice Notes',
    desc: 'Dictate notes with your browser’s own speech engine and keep the transcript as a text file.',
  },
  {
    id: 'tts-export',
    title: 'TTS File Export',
    desc: 'Turn text into a spoken WAV with the AI gateway’s voice packs. Nothing stored — audio assembles in your tab.',
  },
  {
    id: 'readability',
    title: 'Readability Panel',
    desc: 'Six readability scores with every formula shown, plus a what-to-tighten panel. Live, in this tab.',
  },
  {
    id: 'overlap-check',
    title: 'Overlap Checker',
    desc: 'Compare two texts for shared phrases — Jaccard, containment and the top matches. A heuristic, not a verdict.',
  },
  {
    id: 'accent-remover',
    title: 'Accent Remover',
    desc: 'Strip accents and straighten smart punctuation, with a change list. The text never leaves the page.',
  },
  {
    id: 'char-counter',
    title: 'Char Counter',
    desc: 'Fit any post to ten platform limits, with real SMS segmentation and live gauges.',
  },
  {
    id: 'hashtag-generator',
    title: 'Hashtag Generator',
    desc: 'Hashtag suggestions ranked from your own words — no trending data, no network call.',
  },
  {
    id: 'hashtag-remover',
    title: 'Hashtag Remover',
    desc: 'Remove hashtags three ways without touching URL fragments. Live in your browser tab.',
  },
  {
    id: 'emoji-translator',
    title: 'Emoji Translator',
    desc: 'Add emoji to everyday words from an honest 150-entry dictionary, with a live coverage line.',
  },
  {
    id: 'unicode-inspector',
    title: 'Unicode Inspector',
    desc: 'Every character on a row — and the invisible passengers named and flagged. Runs in this tab.',
  },
  {
    id: 'review-check',
    title: 'Review Authenticity Check',
    desc: 'Nine transparent signal meters for the textual signs of an inauthentic review. A heuristic, not a verdict.',
  },
  {
    id: 'batch-resize',
    title: 'Batch Resize',
    desc: 'Resize many photos to one size in one local pass — fit or exact — with per-file byte deltas and a ZIP.',
  },
  {
    id: 'batch-convert',
    title: 'Batch Convert',
    desc: 'Convert a batch of images to PNG, JPEG or WebP with per-file byte deltas. Nothing uploads.',
  },
  {
    id: 'exif-studio',
    title: 'EXIF Studio',
    desc: 'Read a photo’s EXIF — camera, exposure, GPS — then export a clean copy that drops every metadata block.',
  },

  // ---- codes, conversions, keys and viewers (Q6) ----
  {
    id: 'barcode-reader',
    title: 'Barcode Reader',
    desc: 'Decode barcodes from images in this tab — QR everywhere via jsQR, the rest where your browser ships BarcodeDetector.',
  },
  {
    id: 'gtin-check',
    title: 'GTIN Check',
    desc: 'Verify check digits step by step and decode GS1 element strings — EAN, UPC, ISBN-13 and carton codes.',
  },
  {
    id: 'datamatrix',
    title: 'DataMatrix Studio',
    desc: 'Generate Data Matrix codes with scale, color and shape control — the bwip-js engine, rendered in this tab.',
  },
  {
    id: 'aztec',
    title: 'Aztec Studio',
    desc: 'Generate Aztec codes with error correction from 10% to 90% — boarding-pass codes, drawn in your browser.',
  },
  {
    id: 'url-encode',
    title: 'URL Encode & Parse',
    desc: 'Three percent-encoding modes, broken escapes named at their exact index, and a full URL teardown.',
  },
  {
    id: 'html-entities',
    title: 'HTML Entities',
    desc: 'Escape and unescape HTML entities live, with real HTML5 names, numeric fallbacks and a per-entity breakdown.',
  },
  {
    id: 'epoch',
    title: 'Epoch Converter',
    desc: 'Unix seconds and milliseconds to dates and back — ISO week math, batch tables, and the honest 2038 note.',
  },
  {
    id: 'recipe-units',
    title: 'Recipe Converter',
    desc: 'Cups to grams with the averages labeled as estimates, exact US and UK volumes, and a recipe scaler.',
  },
  {
    id: 'case-convert',
    title: 'Case Converter',
    desc: 'Twelve cases from camelCase to CONSTANT_CASE, with the token split shown so you can check the parse.',
  },
  {
    id: 'coords',
    title: 'Coordinate Converter',
    desc: 'Decimal, DMS and DM both ways — range errors refused by name, map links built locally, batch table.',
  },
  {
    id: 'totp',
    title: '2FA Code Generator',
    desc: 'RFC 6238 codes from your own secret, computed with WebCrypto in this tab — written nowhere, wiped on reload.',
  },
  {
    id: 'hmac-signer',
    title: 'HMAC Signer',
    desc: 'HMAC digests in hex, Base64 and Base64url for API debugging — the key never leaves this tab.',
  },
  {
    id: 'shamir',
    title: 'Secret Split',
    desc: 'Split a secret into K-of-N Shamir shares over GF(256) — real math, CRC-checked shares, recombined in-tab.',
  },
  {
    id: 'steganography',
    title: 'Steganography',
    desc: 'Hide a message in the low bits of a PNG and read it back — capacity checked first, PNG only, on-device.',
  },
  {
    id: 'hex-view',
    title: 'Hex Viewer',
    desc: 'Read any file as a hex dump — signature detection, PNG and JPEG structure walks, an entropy strip.',
  },
  {
    id: 'font-view',
    title: 'Font Preview',
    desc: 'Test any font file at eight sizes with a glyph coverage probe — sniffed by magic bytes, loaded via FontFace.',
  },
  {
    id: 'log-view',
    title: 'Log Viewer',
    desc: 'Explore logs with level detection, timestamp parsing, stack-trace merging and filtered export — on-device.',
  },
  {
    id: 'svg-view',
    title: 'SVG Viewer',
    desc: 'Preview SVG in the img sandbox where scripts never run, read its structure, and export a PNG with a proof pair.',
  },
  {
    id: 'eml-view',
    title: 'Email Viewer',
    desc: 'Read .eml mail with headers, plain and sandboxed HTML views, and attachments decoded for download.',
  },
  {
    id: 'midi-view',
    title: 'MIDI Inspector',
    desc: 'Tempo maps, per-track summaries and a hoverable piano roll for any .mid file — parsed in this tab.',
  },
  // ---- the label codes and the paperwork chain (Q8) ----
  {
    id: 'code39',
    title: 'Code 39 Studio',
    desc: 'The classic asset-tag and library barcode in the 43-character alphabet — SVG and PNG, drawn in your browser.',
  },
  {
    id: 'itf14',
    title: 'ITF-14 Carton Code',
    desc: 'The shipping-carton barcode: 13 digits in, the check digit computed or verified, bearer bars always drawn.',
  },
  {
    id: 'upc',
    title: 'UPC-A Studio',
    desc: 'The 12-digit North American retail code with the check digit computed or verified and the number system explained.',
  },
  {
    id: 'receipt',
    title: 'Receipt Generator',
    desc: 'A printable proof of payment — amount, method, receipt number — with a rent-receipt template one click away.',
  },
  {
    id: 'purchase-order',
    title: 'Purchase Order Generator',
    desc: 'The paper your vendor works from: line items with units, a deliver-to address, terms and the math shown.',
  },
  {
    id: 'break-even',
    title: 'Break-even Calculator',
    desc: 'The units where losses stop — contribution margin, the break-even point, margin of safety and the crossover chart.',
  },

  // ---- the thin shelves, third count (Q10 cards, missed by the lean round) ----
  {
    id: 'base-converter',
    title: 'Base Converter',
    desc: 'Any base 2-36 in, exact BigInt integers out, fractions that admit when they repeat, and an opt-in two\u2019s complement view.',
  },
  {
    id: 'html-to-markdown',
    title: 'HTML to Markdown',
    desc: 'Paste or drop HTML and get Markdown live: headings, lists, tables and fenced code, parsed by the browser\u2019s own DOM parser.',
  },
  {
    id: 'file-type',
    title: 'File Type Identifier',
    desc: 'What is this file, really? Magic bytes answer: 40-plus signatures, ZIP containers sub-identified, and a verdict on the extension.',
  },

  // ---- the PDF watermark and the calendar reader (Q11) ----
  {
    id: 'pdf-watermark',
    title: 'PDF Watermark',
    desc: 'Stamp DRAFT, CONFIDENTIAL or your logo across every page: text or PNG/JPEG, one stamp or tiled, on a live preview of your own first page.',
  },
  {
    id: 'ics-view',
    title: 'ICS Calendar Viewer',
    desc: 'Open the .ics file an invite arrives as: every event in its own zone, recurrence rules read in words, malformed lines named.',
  },

  // ---- the broader-thinking five, second count (Q14) ----
  {
    id: 'teleprompter',
    title: 'Teleprompter',
    desc: 'Scroll your script at your own words-per-minute, mirrored or fullscreen, with a countdown and live progress — in this tab.',
  },
  {
    id: 'heart-rate-zones',
    title: 'Heart Rate Zones',
    desc: 'Five training zones from the Tanaka or classic max-HR estimate, by percent-of-max or Karvonen — every formula printed.',
  },
  {
    id: 'cash-denominations',
    title: 'Cash Denominations',
    desc: 'Tally a drawer by counting pieces or split an amount into the fewest — editable rows fit any currency, in this tab.',
  },
  {
    id: 'chmod-calculator',
    title: 'Chmod Calculator',
    desc: 'Checkboxes and octal that never disagree: symbolic string, 4+2+1 breakdown, special bits and the ready command.',
  },
  {
    id: 'moon-phase',
    title: 'Moon Phase',
    desc: 'Phase, illumination and moon age for any moment, plus the next four major phases — honest arithmetic, in this tab.',
  },

  // ---- the broader-thinking five, third count (Q15) ----
  {
    id: 'curl-to-fetch',
    title: 'Curl to Fetch',
    desc: 'Paste a curl command and read the fetch call it becomes — headers, body and auth translated, never sent.',
  },
  {
    id: 'depreciation',
    title: 'Depreciation Calculator',
    desc: 'Straight-line, declining balance and double-declining, year by year — the arithmetic printed, salvage never crossed.',
  },
  {
    id: 'breathing-guide',
    title: 'Breathing Guide',
    desc: 'Box, 4-7-8 and resonant breathing with a phase clock and cycle count — timed on timestamps, in this tab.',
  },
  {
    id: 'noise-generator',
    title: 'Noise Generator',
    desc: 'White, pink and brown noise synthesized sample by sample and looped live — a volume dial, a sleep timer, no files.',
  },
  {
    id: 'shoe-size',
    title: 'Shoe Size Converter',
    desc: 'US, UK, EU and foot length side by side, men and women — one chart printed openly, the round-up rule stated.',
  },

  // ---- Q16 — the broader-thinking five, fourth count ----
  {
    id: 'nato-alphabet',
    title: 'NATO Phonetic Speller',
    desc: 'Spell text the way radio operators do — Alfa, Bravo, Charlie — and read code words back. The official ICAO spellings, in this tab.',
  },
  {
    id: 'user-agent-reader',
    title: 'User Agent Reader',
    desc: 'Paste a user-agent string and read what it claims — browser, engine, OS, device — with the caveats stated on the page.',
  },
  {
    id: 'chargeable-weight',
    title: 'Chargeable Weight Calculator',
    desc: 'Volumetric beside actual, the divisor named in the formula, the half-kilo round-up shown as the convention it is.',
  },
  {
    id: 'paint-coverage',
    title: 'Paint Coverage Calculator',
    desc: 'Walls minus openings, times coats, over coverage — litres and a can mix printed with every step of the arithmetic.',
  },
  {
    id: 'tire-size',
    title: 'Tire Size Calculator',
    desc: 'Decode 205/55R16 into sidewall, diameter and revs per km, then read the speedometer error as a number.',
  },

  // ---- Q17 — the broader-thinking five, fifth count ----
  {
    id: 'care-label',
    title: 'Laundry Symbols Decoder',
    desc: 'Tap the pictograms off the garment tag and read them in plain language — wash, bleach, dry, iron and the circle.',
  },
  {
    id: 'pet-age',
    title: 'Pet Age Calculator',
    desc: 'Dog and cat years by the published convention charts — four size classes for dogs, the chart printed openly.',
  },
  {
    id: 'http-status',
    title: 'HTTP Status Code Explorer',
    desc: 'Forty-two status codes in plain language — what each says, when real traffic hands it to you, what to check first.',
  },
  {
    id: 'coffee-ratio',
    title: 'Coffee Brew Ratio Calculator',
    desc: 'Dose, water and the 1:R ratio linked three ways — six method presets named as the conventions they are.',
  },
  {
    id: 'paper-sizes',
    title: 'Paper Size Studio',
    desc: 'A-series to Letter in millimetres, inches and pixels at your DPI, drawn to scale beside A4.',
  },

  // ---- Q18 — the builder five ----
  {
    id: 'bio-page',
    title: 'Bio Page Builder',
    desc: 'Avatar, bio and your links as one standalone HTML file — previewed in a phone frame, dropped on any static host.',
  },
  {
    id: 'project-planner',
    title: 'Project Planner',
    desc: 'Tasks with dates and progress on a self-positioning Gantt timeline — day, week or month cells by the span.',
  },
  {
    id: 'collage',
    title: 'Collage Studio',
    desc: 'Drop a handful of photos, pick a layout and render a clean collage to PNG or JPG — cover-cropped, nothing uploads.',
  },
  {
    id: 'event-planner',
    title: 'Event Planner',
    desc: 'Countdown, RSVPs, budget with paid and owed, a run-of-show agenda and the checklist — the whole event on one page.',
  },
  {
    id: 'form-builder',
    title: 'Form Builder',
    desc: 'Build a form, export one HTML file — answers save as JSON or hand off to mail, and the file itself says no server.',
  },

  // ---- Q26 — the settle-up five ----
  {
    id: 'gradebook',
    title: 'Gradebook',
    desc: 'Students down the side, assignments across the top — weighted averages computed only over what is written; blanks never zero.',
  },
  {
    id: 'rent-ledger',
    title: 'Rent Ledger',
    desc: 'The landlord’s rent book: months marked paid, partial or unpaid for up to twelve tenants — balances are arithmetic, the book prints on A4.',
  },
  {
    id: 'lend-borrow',
    title: 'Lend & Borrow',
    desc: 'Who has whose things, one honest register — lent out and borrowed in, days-out counted only where dates parse, a still-out watchlist.',
  },
  {
    id: 'debt-payoff',
    title: 'Debt Payoff Planner',
    desc: 'List every balance, set a monthly pace, and floor the way out honestly — snowball and avalanche lenses that point, never reorder.',
  },
  {
    id: 'test-runs',
    title: 'Test Run Log',
    desc: 'Cases defined once, runs marked honestly — pass, fail, skip — one stated pass-rate rule, and a watchlist for the latest sweep.',
  },
]

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;')

function cardSvg({ title, desc }) {
  const words = desc.split(' ')
  const lines = []
  let line = ''
  for (const w of words) {
    if ((line + ' ' + w).trim().length > 52) {
      lines.push(line.trim())
      line = w
    } else {
      line = (line + ' ' + w).trim()
    }
  }
  if (line) lines.push(line.trim())
  const titleSize = title.length > 18 ? 78 : 96
  const descSvg = lines
    .slice(0, 3)
    .map(
      (l, i) =>
        `<text x="84" y="${418 + i * 50}" font-family="system-ui, -apple-system, Segoe UI, sans-serif" font-size="36" font-weight="500" fill="#17332e">${esc(l)}</text>`,
    )
    .join('\n    ')

  return `<svg width="1200" height="630" viewBox="0 0 1200 630" xmlns="http://www.w3.org/2000/svg">
  <rect width="1200" height="630" fill="#f2f9fb"/>
  <image href="/tmp/og-logo-72.png" x="84" y="56" width="72" height="72"/>
  <text x="172" y="104" font-family="system-ui, -apple-system, Segoe UI, sans-serif" font-size="42" font-weight="700" fill="#00866d">ShareOnWeb</text>
  <text x="84" y="330" font-family="system-ui, -apple-system, Segoe UI, sans-serif" font-size="${titleSize}" font-weight="800" fill="#00866d">${esc(title)}</text>
    ${descSvg}
  <line x1="84" y1="566" x2="1116" y2="566" stroke="#9fc7bd" stroke-width="2"/>
  <text x="84" y="604" font-family="system-ui, -apple-system, Segoe UI, sans-serif" font-size="26" font-weight="600" fill="#5b7a73">Free · No accounts · Nothing stored · Runs straight between browsers</text>
</svg>`
}

// The logo is rasterized first at exactly 72px so the card's <image> is a
// flat, correctly sized layer (nested SVG transforms are unreliable in the
// compositor).
const logoSvg = readFileSync(join(process.cwd(), 'public/logo.svg'))
const logoPng = await sharp(logoSvg, { density: 72 }).resize(72, 72).png().toBuffer()
await sharp(logoPng).toFile('/tmp/og-logo-72.png')

// An optional id filter: `node scripts/gen-og.mjs curl-to-fetch shoe-size`
// renders only the named cards, so a batch ships its own five without
// re-rendering the whole catalog.
const ONLY = process.argv.slice(2)
const cards = ONLY.length > 0 ? CARDS.filter((c) => ONLY.includes(c.id)) : CARDS
if (ONLY.length > 0 && cards.length !== ONLY.length) {
  const known = new Set(CARDS.map((c) => c.id))
  const missing = ONLY.filter((id) => !known.has(id))
  console.error('unknown card id(s):', missing.join(', '))
  process.exit(1)
}

for (const card of cards) {
  const svg = Buffer.from(cardSvg(card))
  const out = join(process.cwd(), 'public/og', `${card.id}.png`)
  const logo = await sharp('/tmp/og-logo-72.png').png().toBuffer()
  await sharp(svg)
    .composite([{ input: logo, left: 84, top: 56 }])
    .png({ quality: 90 })
    .toFile(out)
  console.log('wrote', out)
}
