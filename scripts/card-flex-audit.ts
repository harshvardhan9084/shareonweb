#!/usr/bin/env bun
// Card flex-direction collision audit.
//
// The Card primitive's base class carries `flex flex-col` (display AND
// direction). tailwind-merge resolves `flex` against other display tokens but
// never against `flex-col` — they live in different property groups — so a
// call site that writes `className="flex items-center justify-between"` onto
// <Card> gets BOTH tokens in the class string, flex-direction: column wins the
// box, and the intended one-row card renders as a tall centered column with
// the base gap-6 between its children. One tool shipped exactly that (the
// contrast-pairs result rows read as stretched empty panels).
//
// The house pattern that renders correctly writes the direction explicitly:
// `flex flex-row items-center justify-between` (or accepts the column and says
// `flex-col`). This scan flags every <Card> whose literal className turns on a
// flex display without naming a direction, so the ambiguity cannot ship again.
//
// Scope notes: only literal className="..." strings are read (a repo sweep
// shows zero <Card className={cn(...)} call sites), and only classes written on
// the <Card> element itself — CardHeader/CardTitle/CardContent are plain divs
// whose bases carry no display class, so flex there is unambiguous.

import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { exit } from 'node:process'

const ROOT = join(import.meta.dir, '..')
const DIRS = ['src/components/instant', 'src/components/platform', 'src/components/session']

const files: string[] = []
for (const dir of DIRS) {
  const walk = (d: string) => {
    for (const f of readdirSync(d)) {
      const full = join(d, f)
      if (statSync(full).isDirectory()) walk(full)
      else if (f.endsWith('.tsx')) files.push(full)
    }
  }
  walk(join(ROOT, dir))
}

// <Card ... className="..."> on one line; className may sit anywhere after the
// tag name (key={...}, data-*, etc. all precede it in the wild).
const RX_CARD = /<Card\b[^>]*?className="([^"]*)"/

type Finding = { file: string; line: number; className: string }
const findings: Finding[] = []

for (const file of files) {
  const lines = readFileSync(file, 'utf8').split('\n')
  for (let i = 0; i < lines.length; i++) {
    const m = lines[i].match(RX_CARD)
    if (!m) continue
    const tokens = m[1].split(/\s+/).filter(Boolean)
    const turnsOnFlex = tokens.includes('flex') || tokens.includes('inline-flex')
    const namesDirection = tokens.some((t) => t.includes('flex-row') || t.includes('flex-col'))
    if (turnsOnFlex && !namesDirection) {
      findings.push({ file: relative(ROOT, file), line: i + 1, className: m[1] })
    }
  }
}

console.log(`scanned ${files.length} component files for ambiguous flex on <Card>`)
if (findings.length === 0) {
  console.log('card flex audit: clean (every flex card names its direction)')
} else {
  console.log(`card flex audit: ${findings.length} ambiguous card(s):`)
  for (const f of findings) {
    console.log(`  ${f.file}:${f.line} — className="${f.className}"`)
  }
  exit(1)
}
