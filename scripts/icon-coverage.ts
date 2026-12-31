// Icon-key coverage audit: every distinct icon string the M1 AppDefs use,
// checked against the keys app-icon.tsx actually maps.
// Run: bun scripts/icon-coverage.ts
import { readFileSync } from 'node:fs'
import { M1_APPS } from '../src/lib/registry-fragments/mercury-m1'
import { APPS } from '../src/lib/registry'

const iconSrc = readFileSync('src/components/platform/app-icon.tsx', 'utf8')
// Parse only inside the ICON_MAP block; keys may be bare (video: Video) or
// quoted ('layout-template': LayoutTemplate).
const mapStart = iconSrc.indexOf('const ICON_MAP')
const mapBody = iconSrc.slice(mapStart, iconSrc.indexOf('}', mapStart))
const mapped = new Set<string>()
const entryRe = /^\s{2}'?([a-z0-9-]+)'?:\s*[A-Z][A-Za-z0-9]*,?\s*$/gm
let m: RegExpExecArray | null
while ((m = entryRe.exec(mapBody))) mapped.add(m[1])

type App = { id: string; icon: string }
const m1Icons = new Map<string, number>()
for (const a of M1_APPS as App[]) m1Icons.set(a.icon, (m1Icons.get(a.icon) ?? 0) + 1)
const oldIcons = new Map<string, number>()
for (const a of APPS.filter((x) => !(M1_APPS as App[]).some((mm) => mm.id === (x as App).id)) as App[])
  oldIcons.set(a.icon, (oldIcons.get(a.icon) ?? 0) + 1)

const m1Unmapped = [...m1Icons.keys()].filter((k) => !mapped.has(k))
const oldUnmapped = [...oldIcons.keys()].filter((k) => !mapped.has(k))
console.log(`mapped keys in app-icon.tsx: ${mapped.size}`)
console.log(`M1 distinct icon keys: ${m1Icons.size}; unmapped: ${m1Unmapped.length}`)
if (m1Unmapped.length) {
  const affected = (M1_APPS as App[]).filter((a) => m1Unmapped.includes(a.icon))
  const tools = affected.length
  console.log(`  -> ${tools} M1 tools fall back for: ${m1Unmapped.join(', ')}`)
  const top = m1Unmapped
    .map((k) => [k, m1Icons.get(k) ?? 0] as [string, number])
    .sort((a, b) => b[1] - a[1])
    .slice(0, 15)
  console.log(`  top unmapped: ${top.map(([k, n]) => `${k}(${n})`).join(', ')}`)
}
console.log(`pre-M1 distinct icon keys: ${oldIcons.size}; unmapped: ${oldUnmapped.length}${oldUnmapped.length ? ' — ' + oldUnmapped.join(', ') : ''}`)
