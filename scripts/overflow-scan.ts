#!/usr/bin/env bun
// Static 375px overflow scan.
// Flags only the patterns that can actually force horizontal overflow on a
// 375px viewport, and skips the three innocent look-alikes that the first
// version of this scan miscounted:
//   1. widths that only cap (max-w-[Npx], max-width: Npx) — they shrink, they
//      never force anything;
//   2. widths and tables inside export strings — generated HTML documents live
//      in template literals and quote-led lines and never render on the page;
//   3. widths and tables already inside a scroll container (overflow-auto,
//      overflow-x-auto, overflow-x-scroll, overflow-y-auto — the last one
//      computes its other axis to auto, so it scrolls sideways too).
// What remains and gets flagged: a rendered <table> with no scroll container
// in reach, and a hard w-[]/min-w-[] or inline width wider than the viewport
// with no scroll container in reach. Those are the patterns worth fixing.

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

const SCROLL = /overflow(?:-x|-y)?-(?:auto|scroll)/
const RX_TW_WIDTH = /(?<![\w-])(?:min-)?w-\[(\d{3,})px\]/g
const RX_CSS_WIDTH = /(?<![\w-])width:\s*[>'"]?(\d{3,})px/g
const RX_TABLE = /<table\b/g
const STRING_START = /^\s*['"`]/
const BACKTICKS = /`/g

// Blank out comments (// to end of line, /* ... */ across lines) while keeping
// every character position and newline, so comments like "a real <table>
// preview" stop matching and line numbers stay stable.
function stripComments(src: string): string {
  const out: string[] = []
  let inBlock = false
  for (let i = 0; i < src.length; i++) {
    const c = src[i]
    const next = src[i + 1]
    if (inBlock) {
      if (c === '*' && next === '/') {
        inBlock = false
        out.push('  ')
        i++
      } else out.push(c === '\n' ? '\n' : ' ')
      continue
    }
    if (c === '/' && next === '/') {
      while (i < src.length && src[i] !== '\n') {
        out.push(' ')
        i++
      }
      out.push('\n')
      continue
    }
    if (c === '/' && next === '*') {
      inBlock = true
      out.push('  ')
      i++
      continue
    }
    if (c === "'" || c === '"' || c === '`') {
      // copy the string literal untouched
      const quote = c
      out.push(c)
      i++
      while (i < src.length) {
        out.push(src[i])
        if (src[i] === '\\') {
          i++
          if (i < src.length) out.push(src[i])
        } else if (src[i] === quote || src[i] === '\n') {
          break
        }
        i++
      }
      continue
    }
    out.push(c)
  }
  return out.join('')
}

// True when a scroll container opens within 15 lines above the match and no
// `</div>` between them closes that container before the match.
function scrolledAbove(lines: string[], idx: number): boolean {
  for (let j = idx - 1; j >= 0 && idx - j <= 15; j--) {
    if (SCROLL.test(lines[j])) {
      let closed = false
      for (let k = j + 1; k < idx; k++) if (lines[k].includes('</div>')) closed = true
      if (!closed) return true
    }
  }
  return false
}

// True when the code at (line, col) sits inside string content: a template
// literal open before this point (counting backticks on this line too), a
// quote-led array-element line, or a quote right before the match.
function inString(lines: string[], templateParityBefore: number, idx: number, col: number): boolean {
  const line = lines[idx]
  if (STRING_START.test(line)) return true
  const backticksBefore = (line.slice(0, col).match(BACKTICKS) || []).length
  if ((templateParityBefore + backticksBefore) % 2 === 1) return true
  const before = line.slice(0, col).trimEnd()
  return before.endsWith("'") || before.endsWith('"') || before.endsWith('`')
}

for (const file of files) {
  const src = stripComments(readFileSync(file, 'utf8'))
  const lines = src.split('\n')
  let parity = 0
  const parityBefore: number[] = lines.map((line) => {
    const p = parity
    parity += (line.match(BACKTICKS) || []).length
    return p
  })

  for (let i = 0; i < lines.length; i++) {
    for (const m of lines[i].matchAll(RX_TW_WIDTH)) {
      const n = Number(m[1])
      if (n <= 375) continue
      const col = m.index ?? 0
      if (inString(lines, parityBefore[i], i, col)) continue
      if (scrolledAbove(lines, i)) continue
      add(file, `${m[0]} (${n}px) forces overflow with no scroll container in reach, line ${i + 1}`)
    }
    for (const m of lines[i].matchAll(RX_CSS_WIDTH)) {
      const n = Number(m[1])
      if (n <= 375) continue
      const col = m.index ?? 0
      if (inString(lines, parityBefore[i], i, col)) continue
      if (scrolledAbove(lines, i)) continue
      add(file, `inline width ${n}px forces overflow with no scroll container in reach, line ${i + 1}`)
    }
    for (const m of lines[i].matchAll(RX_TABLE)) {
      const col = m.index ?? 0
      if (inString(lines, parityBefore[i], i, col)) continue
      if (scrolledAbove(lines, i)) continue
      add(file, `rendered <table> with no scroll container in reach, line ${i + 1}`)
    }
  }
}

let hits = 0
for (const [, msgs] of offenders) hits += msgs.length
console.log(`scanned ${files.length} component files at 375px heuristics`)
if (hits === 0) {
  console.log('overflow scan: clean (no forced-width or unscrolled-table patterns)')
} else {
  console.log(`overflow scan: ${hits} finding(s) in ${offenders.size} file(s):`)
  for (const [file, msgs] of [...offenders.entries()].slice(0, 60)) {
    for (const msg of msgs) console.log(`  ${file}: ${msg}`)
  }
  if (offenders.size > 60) console.log(`  … and ${offenders.size - 60} more files`)
}
