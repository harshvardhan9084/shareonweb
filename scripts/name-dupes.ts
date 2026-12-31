import { APPS } from '../src/lib/registry'
import { APP_FAQS } from '../src/lib/seo'
import { M1_APPS } from '../src/lib/registry-fragments/mercury-m1'

const m1 = new Set(M1_APPS.map(a => a.id))
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
const byName = new Map<string, typeof APPS>()
for (const a of APPS) {
  const k = norm(a.name)
  if (!byName.has(k)) byName.set(k, [])
  byName.get(k)!.push(a)
}
for (const [k, group] of byName) {
  if (group.length < 2) continue
  const tags = group.map(g => `${g.id}(${m1.has(g.id) ? 'M1' : 'pre'})`).join(' vs ')
  console.log(`${k}: ${tags}`)
}
// extra faq keys
const ids = new Set(APPS.map(a => a.id))
const extra = Object.keys(APP_FAQS).filter(k => !ids.has(k))
console.log(`\nextra APP_FAQS keys (${extra.length}):`, extra.join(', '))
