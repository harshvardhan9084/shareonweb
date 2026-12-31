// Post-merge integrity audit for the mercury/m1 landing.
// Imports the real registry through the app's own module graph so the
// numbers are what the site actually ships, not a text-parse guess.
// Run: bun scripts/mercury-inventory.ts
import { APPS } from '../src/lib/registry'
import { APP_FAQS } from '../src/lib/seo'
import { INSTANT_TOOLS } from '../src/components/instant/instant-tool-map'
import { searchSeeds } from '../src/lib/search-seeds'
import {
  M1_APPS,
  M1_SEO_TITLES,
  M1_SEO_DESCRIPTIONS,
  M1_SEO_FAQS,
} from '../src/lib/registry-fragments/mercury-m1'
import { M1_TOOL_MAP } from '../src/components/instant/mercury-m1-map'

type App = { id: string; category: string; name: string }

const ids = APPS.map((a) => (a as App).id)
const seen = new Map<string, number>()
for (const id of ids) seen.set(id, (seen.get(id) ?? 0) + 1)
const dupes = [...seen.entries()].filter(([, n]) => n > 1)

console.log(`total tools:      ${ids.length}`)
console.log(`unique ids:       ${seen.size}`)
console.log(`duplicate ids:    ${dupes.length ? dupes.map(([i, n]) => `${i} x${n}`).join(', ') : 'none'}`)

const byCat = new Map<string, number>()
for (const a of APPS as App[]) byCat.set(a.category, (byCat.get(a.category) ?? 0) + 1)
console.log('\ncategories:')
for (const [c, n] of [...byCat.entries()].sort((a, b) => b[1] - a[1]))
  console.log(`  ${c.padEnd(18)} ${n}`)

const mapIds = new Set(Object.keys(INSTANT_TOOLS))
const noMap = ids.filter((i) => !mapIds.has(i))
console.log(`\ninstant map:      ${mapIds.size} keys; tools missing from map: ${noMap.length ? noMap.join(', ') : 'none'}`)

const faqIds = new Set(Object.keys(APP_FAQS))
const noFaq = ids.filter((i) => !faqIds.has(i))
console.log(`app faqs:         ${faqIds.size} keys; tools without faqs: ${noFaq.length ? noFaq.slice(0, 8).join(', ') + (noFaq.length > 8 ? ` (+${noFaq.length - 8} more)` : '') : 'none'}`)

// The mercury slice, audited on its own
const m1Ids = M1_APPS.map((a) => (a as App).id)
const m1Seen = new Map<string, number>()
for (const id of m1Ids) m1Seen.set(id, (m1Seen.get(id) ?? 0) + 1)
const m1Dupes = [...m1Seen.entries()].filter(([, n]) => n > 1)
console.log(`\n--- mercury slice ---`)
console.log(`M1_APPS:          ${m1Ids.length} (${m1Seen.size} unique; dupes: ${m1Dupes.length ? m1Dupes.map(([i, n]) => `${i} x${n}`).join(', ') : 'none'})`)
console.log(`M1_TOOL_MAP:      ${Object.keys(M1_TOOL_MAP).length} keys`)
console.log(`M1_SEO_TITLES:    ${Object.keys(M1_SEO_TITLES).length} keys`)
console.log(`M1_SEO_DESCRIPTIONS: ${Object.keys(M1_SEO_DESCRIPTIONS).length} keys`)
console.log(`M1_SEO_FAQS:      ${Object.keys(M1_SEO_FAQS).length} keys`)
for (const [label, obj] of [
  ['M1_TOOL_MAP', M1_TOOL_MAP],
  ['M1_SEO_TITLES', M1_SEO_TITLES],
  ['M1_SEO_DESCRIPTIONS', M1_SEO_DESCRIPTIONS],
  ['M1_SEO_FAQS', M1_SEO_FAQS],
] as [string, Record<string, unknown>][]) {
  const keySet = new Set(Object.keys(obj))
  const missing = m1Ids.filter((i) => !keySet.has(i))
  const extra = [...keySet].filter((k) => !m1Seen.has(k))
  console.log(`  ${label}: missing-vs-APPS=${missing.length ? missing.join(', ') : '0'}; extra=${extra.length ? extra.join(', ') : '0'}`)
}
// any M1 id that already existed on the site before (would shadow the original)
const nonMercury = new Set(ids.filter((i) => !m1Seen.has(i)))
const collisions = m1Ids.filter((i) => !nonMercury.has(i) && m1Seen.get(i) === 1 && [...APPS as App[]].filter((a) => a.id === i).length === 1 && seen.get(i)! > 1)
console.log(`  ids shared with the pre-M1 catalog: ${collisions.length ? collisions.join(', ') : 'none'}`)

console.log(`\nsearch seeds:     ${searchSeeds().length}`)

// FAQ quality on the mercury slice: count per tool
const faqCounts = m1Ids.map((i) => (M1_SEO_FAQS[i] as unknown[] | undefined)?.length ?? 0)
const zeroFaq = m1Ids.filter((i) => !(M1_SEO_FAQS[i] as unknown[] | undefined)?.length)
console.log(`M1 faq per tool:  min ${Math.min(...faqCounts)}, max ${Math.max(...faqCounts)}; tools with 0: ${zeroFaq.length ? zeroFaq.join(', ') : '0'}`)
