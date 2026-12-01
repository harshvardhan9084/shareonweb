// Bing webmaster rule: every rendered <title> must stay ≤70 characters, or
// search engines may truncate or ignore it (owner directive, 2026-11-30 —
// "89 pages" flagged). This check walks every title the site can emit:
// the site title, all flat-page metadata, every live tool's composed title
// and every blog post title. Run: bun scripts/title-check.ts — exits 1 when
// anything would render over the limit.
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'

const LIMIT = 70
const failures: string[] = []

// 1) The composed site title (template arithmetic kept honest).
const siteSrc = readFileSync('src/lib/site.ts', 'utf8')
const siteTitleMatch = siteSrc.match(/export const SITE_TITLE = (`[^`]+`|'[^']+')/)!
const siteTitle = siteTitleMatch[1]
  .replace(/\$\{LIVE_TOOL_COUNT\}/g, String(1000))
  .replace(/[`']/g, '')
if (siteTitle.length > LIMIT) failures.push(`SITE_TITLE: ${siteTitle.length} — "${siteTitle}"`)

// 2) Tool titles: SEO_TITLES value + the ' · ShareOnWeb' suffix. Parsed
// LINE-BASED from the declaration to the closing brace — a lazy regex
// stopped early once and silently audited only 37 of 100 entries, letting
// 55 long titles through. This parser reads the whole map and asserts it.
const seoLines = readFileSync('src/lib/seo.ts', 'utf8').split('\n')
const mapStart = seoLines.findIndex((l) => l.startsWith('const SEO_TITLES'))
let mapEnd = mapStart
for (let i = mapStart + 1; i < seoLines.length; i++) {
  if (seoLines[i] === '}') {
    mapEnd = i
    break
  }
}
const entryRe = /^(?:\s*)'?([a-z0-9-]+)'?:\s*'(.*)',?$/
const seen = new Map<string, string>()
for (const l of seoLines.slice(mapStart + 1, mapEnd)) {
  const em = l.match(entryRe)
  if (!em) continue
  const full = `${em[2]} · ShareOnWeb`
  if (full.length > LIMIT) failures.push(`seo[${em[1]}]: ${full.length} — "${full}"`)
  if (seen.has(em[2])) failures.push(`seo[${em[1]}]: duplicates "${em[2]}"`)
  seen.set(em[2], em[1])
}
if (seen.size < 90)
  failures.push(`seo map: only ${seen.size} entries parsed — parser drifted`)
let m: RegExpExecArray | null

// 3) Flat pages: every page.tsx that passes a title through pageMeta or
//    metadata.title — bracketed template literals evaluated at 4 digits.
function walk(dir: string, cb: (f: string) => void) {
  for (const e of readdirSync(dir)) {
    const p = join(dir, e)
    const s = statSync(p)
    if (s.isDirectory()) walk(p, cb)
    else if (e === 'page.tsx') cb(p)
  }
}
walk('src/app', (f) => {
  const src = readFileSync(f, 'utf8')
  const re = /title:\s*[`'"]([^`'"]+)[`'"]/g
  let mm: RegExpExecArray | null
  while ((mm = re.exec(src))) {
    const t = mm[1]
      .replace(/\$\{[^}]+\}/g, '1000')
      .replace(/\s*·\s*\$\{SITE_NAME\}/, ' · ShareOnWeb')
    const full = t.includes('ShareOnWeb') ? t : `${t} · ShareOnWeb`
    if (full.length > LIMIT) failures.push(`${f.replace('src/app', '')}: ${full.length} — "${full}"`)
  }
})

// 4) Blog post titles + the ' · ShareOnWeb' suffix.
const blogSrc = readFileSync('src/lib/blog.ts', 'utf8')
const bre = /title:\s*'([^']{10,})'/g
while ((m = bre.exec(blogSrc))) {
  const full = `${m[1]} · ShareOnWeb`
  if (full.length > LIMIT) failures.push(`blog: ${full.length} — "${full}"`)
}

if (failures.length) {
  console.error(`TITLE CHECK — ${failures.length} over ${LIMIT} chars:`)
  for (const f of failures) console.error('  ' + f)
  process.exit(1)
}
console.log(`title-check: every title ≤ ${LIMIT} chars (site, tools, flat pages, blog)`)
