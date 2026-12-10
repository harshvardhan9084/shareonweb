// Generates the Q3 OG cards (1200x630) for the three scanner tools, matching
// the house card style: tint background, brand mark + wordmark, big teal
// title, honest description, footer rule + line. Run: bun scripts/gen-og-q3.mjs
// Output: public/og/<id>.png (idempotent — safe to re-run).
import sharp from 'sharp'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

const CARDS = [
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
