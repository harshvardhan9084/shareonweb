// Builds the social/GEO sharing cards (1200x630):
//   public/og.png          — the site card
//   public/og/<appId>.png  — one branded card per live tool
// Run: bun brand/build-og.mjs   (requires the Bricolage Grotesque variable
// font in ~/.fonts — see brand/README.md)
import { mkdir } from 'node:fs/promises'
import sharp from 'sharp'
import { APPS } from '../src/lib/registry.ts'
import { SITE_NAME } from '../src/lib/site.ts'

const NODE = '#079fc2'
const EDGE = '#00866d'
const TINT = '#f2f9fb'
const INK = '#0e3a30'
const MUTED = '#55746a'

// The v9 glyph drawn inline so every card matches the favicon exactly:
// the S+W share network — seven nodes joined by double parallel lines, two
// diamonds sharing the hub, the globe at the very center (brandmark.svg is
// the source of truth; geometry mirrored here — keep in sync).
function glyph(x, y, scale) {
  return `
  <g transform="translate(${x} ${y}) scale(${scale})">
    <g fill="none">
      <ellipse cx="256" cy="256" rx="26" ry="66" stroke="${NODE}" stroke-width="10"/>
      <path d="M190 256 H322" stroke="${NODE}" stroke-width="10"/>
      <circle cx="256" cy="256" r="66" stroke="${EDGE}" stroke-width="13"/>
    </g>
    <g stroke="${EDGE}" stroke-width="13" stroke-linecap="round" fill="none">
      <path d="M250.7 71.5 L98.7 167.5"/>
      <path d="M261.3 88.5 L109.3 184.5"/>
      <path d="M250.7 88.5 L402.7 184.5"/>
      <path d="M261.3 71.5 L413.3 167.5"/>
      <path d="M99.3 184.8 L251.3 264.8"/>
      <path d="M108.7 167.2 L260.7 247.2"/>
      <path d="M403.3 167.2 L251.3 247.2"/>
      <path d="M412.7 184.8 L260.7 264.8"/>
      <path d="M251.3 247.2 L99.3 327.2"/>
      <path d="M260.7 264.8 L108.7 344.8"/>
      <path d="M251.3 264.8 L403.3 344.8"/>
      <path d="M260.7 247.2 L412.7 327.2"/>
      <path d="M98.7 344.5 L250.7 440.5"/>
      <path d="M109.3 327.5 L261.3 423.5"/>
      <path d="M402.7 327.5 L250.7 423.5"/>
      <path d="M413.3 344.5 L261.3 440.5"/>
    </g>
    <circle cx="256" cy="80" r="28" fill="${NODE}"/>
    <circle cx="104" cy="176" r="28" fill="${NODE}"/>
    <circle cx="408" cy="176" r="28" fill="${NODE}"/>
    <circle cx="256" cy="256" r="40" fill="${EDGE}"/>
    <circle cx="104" cy="336" r="28" fill="${NODE}"/>
    <circle cx="408" cy="336" r="28" fill="${NODE}"/>
    <circle cx="256" cy="432" r="28" fill="${NODE}"/>
  </g>`
}

function esc(s) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

// Greedy word-wrap tuned for Bricolage Grotesque 500 (~0.54em average advance).
function wrap(text, size, maxWidth) {
  const charW = size * 0.54
  const maxChars = Math.floor(maxWidth / charW)
  const words = text.split(/\s+/)
  const lines = []
  let line = ''
  for (const w of words) {
    const next = line ? `${line} ${w}` : w
    if (next.length <= maxChars) line = next
    else {
      if (line) lines.push(line)
      line = w
    }
  }
  if (line) lines.push(line)
  return lines.slice(0, 3)
}

const svgFor = ({ name, tagline }) => {
  const nameSize = name.length <= 14 ? 108 : name.length <= 22 ? 88 : 72
  const nameW = 1200 - 160
  const tagLines = wrap(tagline, 34, nameW)
  const nameY = 300
  const tagStartY = nameY + 66
  const tagSvg = tagLines
    .map((l, i) => {
      const isLast = i === tagLines.length - 1
      const suffix = isLast ? '' : ''
      return `<text x="80" y="${tagStartY + i * 46}" font-family="Bricolage Grotesque" font-weight="500"
        font-size="34" fill="${INK}">${esc(l)}${suffix}</text>`
    })
    .join('\n')
  return `
<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <rect width="1200" height="630" fill="${TINT}"/>
  ${glyph(76, 62, 0.17)}
  <text x="172" y="136" font-family="Bricolage Grotesque" font-weight="800" font-size="34"
        letter-spacing="-0.8" fill="${EDGE}">${esc(SITE_NAME)}</text>
  <text x="80" y="${nameY}" font-family="Bricolage Grotesque" font-weight="800" font-size="${nameSize}"
        letter-spacing="-2" fill="${EDGE}">${esc(name)}</text>
  ${tagSvg}
  <line x1="80" y1="556" x2="1120" y2="556" stroke="${EDGE}" stroke-opacity="0.25" stroke-width="2"/>
  <text x="80" y="596" font-family="Bricolage Grotesque" font-weight="500" font-size="24"
        fill="${MUTED}">Free · No accounts · Nothing stored · Runs straight between browsers</text>
</svg>`
}

await mkdir('public/og', { recursive: true })

// Site card — brand name and tool count are read from the source of truth,
// so the card can never drift from the product again.
const LIVE_COUNT = APPS.filter((a) => a.status === 'live').length
const siteSvg = `
<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <rect width="1200" height="630" fill="${TINT}"/>
  ${glyph(229.6, 153, 0.34)}
  <text x="415" y="276" font-family="Bricolage Grotesque" font-weight="800" font-size="96"
        letter-spacing="-2.5" fill="${EDGE}">${esc(SITE_NAME)}</text>
  <text x="600" y="430" text-anchor="middle" font-family="Bricolage Grotesque" font-weight="500"
        font-size="34" fill="${INK}">Practical tools that run straight between browsers.</text>
  <text x="600" y="492" text-anchor="middle" font-family="Bricolage Grotesque" font-weight="500"
        font-size="24" fill="${MUTED}">${LIVE_COUNT} tools · No accounts · Nothing stored · Sessions expire</text>
</svg>`
await sharp(Buffer.from(siteSvg), { density: 96 }).resize(1200, 630).png().toFile('public/og.png')
console.log('wrote public/og.png')

// One branded card per live tool.
let n = 0
for (const app of APPS) {
  if (app.status !== 'live') continue
  await sharp(Buffer.from(svgFor(app)), { density: 96 })
    .resize(1200, 630)
    .png()
    .toFile(`public/og/${app.id}.png`)
  n++
}
console.log(`wrote public/og/*.png for ${n} live tools`)
