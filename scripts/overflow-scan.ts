#!/usr/bin/env bun
// Static 375px overflow scan — the approximation for the owed visual sweep.
// It cannot render, so it flags the patterns that force horizontal overflow
// on a 375px viewport (the debt the changelog names for the January batch):
//   1. arbitrary fixed widths wider than the viewport: w-[Npx] / min-w-[Npx]
//      with N > 375 (max-w never forces overflow, it only caps);
//   2. inline fixed widths wider than the viewport;
//   3. a <table> in a file with no overflow-x wrapper anywhere (tables are
//      the batch's most common overflow source; every one needs a scroll
//      container or a card layout on phones).
// Real confirmation still needs the rendered sweep (a headless browser pass
// against the built site) — this scan is the cheap gate that runs anywhere.

import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'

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

const offenders = new Map<string, string[]>()
const add = (file: string, msg: string) => {
  const key = relative(ROOT, file)
  if (!offenders.has(key)) offenders.set(key, [])
  offenders.get(key)!.push(msg)
}

for (const file of files) {
  const src = readFileSync(file, 'utf8')
  // 1. arbitrary fixed widths beyond the viewport
  for (const m of src.matchAll(/\b(?:w|min-w)-\[(\d+)px\]/g)) {
    if (Number(m[1]) > 375) add(file, `arbitrary width ${m[0]} exceeds a 375px viewport`)
  }
  // 2. inline fixed widths beyond the viewport
  for (const m of src.matchAll(/width:\s*[>'"]?(\d{3,})px/g)) {
    if (Number(m[1]) > 375) add(file, `inline width ${m[1]}px exceeds a 375px viewport`)
  }
  // 3. a table with no horizontal scroll container in the same file
  if (src.includes('<table') && !/overflow(-x)?-(auto|scroll|x-auto)/.test(src)) {
    add(file, '<table> with no overflow-x scroll container in the file')
  }
}

let hits = 0
for (const [, msgs] of offenders) hits += msgs.length
console.log(`scanned ${files.length} component files at 375px heuristics`)
if (hits === 0) {
  console.log('overflow scan: clean (no forced-width or unscrolled-table patterns)')
} else {
  console.log(`overflow scan: ${hits} finding(s) in ${offenders.size} file(s):`)
  for (const [file, msgs] of [...offenders.entries()].slice(0, 40)) {
    for (const msg of msgs) console.log(`  ${file}: ${msg}`)
  }
  if (offenders.size > 40) console.log(`  … and ${offenders.size - 40} more files`)
}
