// Generates the Q6 OG cards (1200x630) for the twenty "codes, conversions,
// keys and viewers" tools, matching the house card style: tint background,
// brand mark + wordmark, big teal title, honest description, footer rule.
// Run: bun scripts/gen-og-q6.mjs
// Output: public/og/<id>.png (idempotent — safe to re-run).
import sharp from 'sharp'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

const CARDS = [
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

for (const card of CARDS) {
  const svg = Buffer.from(cardSvg(card))
  const out = join(process.cwd(), 'public/og', `${card.id}.png`)
  const logo = await sharp('/tmp/og-logo-72.png').png().toBuffer()
  await sharp(svg)
    .composite([{ input: logo, left: 84, top: 56 }])
    .png({ quality: 90 })
    .toFile(out)
  console.log('wrote', out)
}
