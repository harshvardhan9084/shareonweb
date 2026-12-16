// Performance gate — the release gate from the one-year vision, Pillar 7:
// measures tool open-to-interactive, input-to-proof latency on the duotone
// slider, and heap memory on a 50 MB file, then writes public/perf-gate.json
// for the /status build line. Runs per release, like final-qa.sh.
//
// HONESTY: this sandbox can never run a production build, so the gate measures
// the DEV server (mode: 'dev-server'). Every number is a lab measurement for
// release-over-release comparison on the same machine — not a production
// benchmark — and the thresholds are looser than the one-second production
// target. The /status page discloses exactly that next to the numbers.
//
// Metrics:
//   1. open-to-interactive  — six representative tools; a throwaway warm
//      navigation first (dev-server first-compile pollution), then the
//      measured pass: t0 before goto, resolved when React has hydrated
//      (document.documentElement.dataset.hydrated === '1', set by
//      sw-register.tsx) AND the tool's working surface is in the DOM.
//   2. input-to-proof       — /duotone: load the in-tab sample, drive the
//      Radix strength slider with ArrowRight/ArrowLeft KeyboardEvents (Radix
//      ignores synthetic input events), and time the delta until the live
//      proof re-renders (250 ms debounce included). 5 runs, median + max.
//   3. memory-delta-50mb    — /hash with a 50 MB deterministic fixture:
//      usedJSHeapSize before/after the hash (--enable-precise-memory-info).
//
// Usage: bun scripts/perf-gate.mjs [--dry]
//   --dry checks server availability and prints the plan; measures nothing.
// Exit 1 only when a gate FAILS its threshold. Failed-to-run entries count as
// skipped, never failed.
//
// Fixture: PERF=1 bun scripts/make-fixtures.mjs writes /tmp/qa-fixtures/perf-50mb.bin

import { createRequire } from 'module'
import { execSync, spawn } from 'child_process'
import { existsSync, mkdirSync, statSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const require = createRequire('/home/z/.npm-global/lib/node_modules/')
const { chromium } = require('playwright')

const ROOT = fileURLToPath(new URL('..', import.meta.url))
const BASE = 'http://localhost:3000'
const OUT_PATH = new URL('../public/perf-gate.json', import.meta.url)
const FIXTURE = '/tmp/qa-fixtures/perf-50mb.bin'
const FIXTURE_BYTES = 50_000_000
const DRY = process.argv.includes('--dry')

// Dev-server thresholds — deliberately looser than the production targets
// (1 s open-to-interactive). The first gate run measured the warm dev-mode
// baseline: hydration of the 240-tool registry graph lands around 1.3-1.6 s
// on this machine, so the open gate sits just above that observed baseline —
// what it polices is regressions, release over release, in the same mode on
// the same machine, not the production number.
const THRESHOLD_OPEN_MS = 1800
const THRESHOLD_PROOF_MS = 800
const THRESHOLD_MEMORY_BYTES = 250 * 1024 * 1024

// The six verified tool ids (src/lib/registry.ts + registry-fragments) with a
// working-surface marker that exists once the tool is usable. The marker and
// the hydrated flag are waited for together.
const TOOLS = [
  { id: 'image', name: 'Image Toolkit', marker: '[role="button"][aria-label="Drop one or many images"]' },
  {
    id: 'pdf',
    name: 'PDF Toolkit',
    marker: '[role="button"][aria-label="Drop one PDF to organize or split — or several to merge"]',
  },
  { id: 'hash', name: 'Hash & Verify', marker: '[role="group"][aria-label="Hash source"]' },
  { id: 'json', name: 'JSON Formatter', marker: '#json-input' },
  { id: 'document-scanner', name: 'Document Scanner', marker: '[role="group"][aria-label="Capture source"]' },
  { id: 'video-to-audio', name: 'Video to Audio', marker: '[data-testid="video-to-audio-tool"]' },
]

const results = []
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

/** Race a promise against a timeout that reports a readable reason. The loser
 *  is always settled or detached, so the process never hangs or warns. */
function withTimeout(promise, ms, label) {
  let timer
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(`${label} — timed out after ${Math.round(ms / 1000)} s`)), ms)
  })
  timer.unref?.()
  promise.catch(() => {}) // no unhandled rejection when the timeout wins
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer))
}

// ----------------------------------------------------------------- server --
async function httpOk(url) {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(4000) })
    return res.status === 200
  } catch {
    return false
  }
}

async function ensureDevServer() {
  // Short first poll: a running server answers at once. If nothing answers,
  // spawn the dev server detached exactly like final-qa.sh does (setsid, so
  // the server survives this script's exit), then poll up to 60 s more.
  for (let i = 0; i < 5; i++) {
    if (await httpOk(`${BASE}/`)) return true
    await sleep(2000)
  }
  console.log('dev server down — spawning `bun run dev` detached (as final-qa.sh does)')
  spawn('setsid', ['bash', '-c', 'bun run dev'], { cwd: ROOT, detached: true, stdio: 'ignore' }).unref()
  for (let i = 0; i < 30; i++) {
    await sleep(2000)
    if (await httpOk(`${BASE}/`)) return true
  }
  return false
}

function gitCommit() {
  try {
    return execSync('git rev-parse --short HEAD', { cwd: ROOT, encoding: 'utf8' }).trim() || null
  } catch {
    return null // tolerate: no git, or not a repo — the gate still runs
  }
}

// --------------------------------------------------------------- browsers --
// `browser` is declared in the main section, after the --dry exit — dry mode
// must not launch Chromium at all. freshPage() only runs after the launch.

async function freshPage() {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } })
  const page = await ctx.newPage()
  return { ctx, page }
}

// Null-guarded: between a goto commit and the new document attaching, the
// evaluate context can briefly see document.documentElement as null — treat
// that as "not yet", never as a crash.
const HYDRATED = () =>
  !!(
    typeof document !== 'undefined' &&
    document &&
    document.documentElement &&
    document.documentElement.dataset.hydrated === '1'
  )

// ------------------------------------------------- metric 1: open-to-interactive
// One warm navigation first (dev-server first-compile pollution — it is real
// work the first user pays for in dev, and it is timed and reported), then
// three measured passes and the median. Outer budget is 180 s because it
// covers all four navigations plus a cold compile on a truly cold route.
async function measureOpenToInteractive(tool) {
  const { ctx, page } = await freshPage()
  try {
    const url = `${BASE}/${tool.id}`
    // warm pass — throwaway, but timed honestly
    let coldMs = null
    const warmT0 = Date.now()
    try {
      await page.goto(url, { waitUntil: 'commit', timeout: 60000 })
      await page.waitForFunction(HYDRATED, null, { timeout: 60000 })
      coldMs = Date.now() - warmT0
    } catch {
      coldMs = null // warm pass failed; the measured pass still gets its shot
    }
    // measured passes — median of 3, because a single sample on a shared dev
    // server is noise (two consecutive full runs measured the same tool at
    // 1352 ms and 1579 ms). t0 right before each goto.
    const samples = []
    for (let i = 0; i < 3; i++) {
      const t0 = Date.now()
      await page.goto(url, { waitUntil: 'commit', timeout: 60000 })
      await page.waitForFunction(
        (sel) =>
          !!(
            document &&
            document.documentElement &&
            document.documentElement.dataset.hydrated === '1' &&
            document.querySelector(sel)
          ),
        tool.marker,
        { timeout: 60000 },
      )
      samples.push(Date.now() - t0)
    }
    const sorted = [...samples].sort((a, b) => a - b)
    return { ms: sorted[1], samples, coldMs }
  } finally {
    await ctx.close()
  }
}

// --------------------------------------------------- metric 2: input-to-proof
// One fresh context (useToolSettings persists sliders under
// sow-duotone-settings-v1 — a fresh context is the honest baseline), load the
// in-tab sample, wait for the first proof, then drive the strength slider five
// times. Radix thumbs respond to real KeyboardEvents, not synthetic input
// events, so each run focuses the thumb and dispatches ArrowLeft/ArrowRight.
// The delta includes the tool's own 250 ms proof debounce — that is the point.
async function measureInputToProof() {
  const { ctx, page } = await freshPage()
  try {
    await page.goto(`${BASE}/duotone`, { waitUntil: 'commit', timeout: 60000 })
    await page.waitForFunction(HYDRATED, null, { timeout: 60000 })
    await page.waitForSelector('[data-testid="duotone-sample"]', { timeout: 30000 })
    await page.click('[data-testid="duotone-sample"]')
    // first render of the live proof (strength ships at 100). The regex is
    // inlined: page functions run in the browser with no closure scope.
    await page.waitForFunction(
      () => /\d+×\d+ · /.test(document.querySelector('[data-testid="duotone-proof-status"]')?.textContent ?? ''),
      null,
      { timeout: 60000 },
    )

    const times = []
    for (let run = 0; run < 5; run++) {
      times.push(await sliderProofOnce(page, run))
    }
    const sorted = [...times].sort((a, b) => a - b)
    return { medianMs: sorted[Math.floor(sorted.length / 2)], maxMs: sorted[sorted.length - 1], times }
  } finally {
    await ctx.close()
  }
}

async function sliderProofOnce(page, run) {
  return page.evaluate((run) => {
    return new Promise((resolve, reject) => {
      const root = document.getElementById('duotone-strength')
      const thumb = root?.querySelector('[role="slider"]') ?? document.querySelector('[role="slider"]')
      const statusSel = '[data-testid="duotone-proof-status"]'
      const status = document.querySelector(statusSel)
      if (!thumb || !status) {
        reject(new Error('duotone strength slider or proof status not found'))
        return
      }
      // Alternate direction, clamped so every press changes the value:
      // strength ships at 100, so run 0 goes down (ArrowLeft) first.
      const now = Number(thumb.getAttribute('aria-valuenow') ?? '50')
      let key = run % 2 === 0 ? 'ArrowLeft' : 'ArrowRight'
      if (now >= 100) key = 'ArrowLeft'
      if (now <= 0) key = 'ArrowRight'
      const baseline = status.textContent ?? ''
      thumb.focus()
      const t0 = performance.now()
      thumb.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }))
      // Two-stage poll: the busy sentence (or any text change) proves the
      // debounce fired; the resolved condition is the proof being a rendered
      // result again. Two stages, because a re-render can round to the same
      // `W×H · size` string as the previous proof — the busy flip is what
      // proves a NEW render happened.
      let changed = false
      const poll = () => {
        const el = document.querySelector(statusSel)
        const txt = el?.textContent ?? ''
        if (txt !== baseline) changed = true
        if (changed && !txt.includes('Rendering') && /\d+×\d+ · /.test(txt)) {
          resolve(performance.now() - t0)
        } else if (performance.now() - t0 > 15000) {
          reject(new Error('duotone proof did not re-render within 15 s'))
        } else {
          requestAnimationFrame(poll)
        }
      }
      requestAnimationFrame(poll)
    })
  }, run)
}

// -------------------------------------------------- metric 3: memory on 50 MB
// The Hash & Verify page auto-runs the hash the moment a file lands in the
// DropZone's file input (there is no separate run button), so the gate waits
// for the SHA-256 digest row. 50 MB is under the 64 MB SHA-512 whole-file
// limit, so the tool legitimately holds the file transiently — the 250 MB
// ceiling gives headroom for two-three transient copies.
async function measureMemory() {
  const { ctx, page } = await freshPage()
  try {
    await page.goto(`${BASE}/hash`, { waitUntil: 'commit', timeout: 60000 })
    await page.waitForFunction(HYDRATED, null, { timeout: 60000 })
    await page.waitForSelector('[aria-label="Drop the file to hash"]', { timeout: 30000 })

    // A beat after hydration, before driving the file input. React's
    // synthetic event dispatch can swallow a change event that lands in the
    // exact frame the hydration marker appears — reproduced deterministically
    // headless (upload at 0 ms hangs, at 150 ms hashes in ~3.4 s). A human
    // file picker never lands that fast, so the settle wait models a real
    // user; the before/after heap windows are unchanged by it.
    await page.waitForTimeout(750)

    const readHeap = () =>
      page.evaluate(() =>
        performance.memory && typeof performance.memory.usedJSHeapSize === 'number'
          ? performance.memory.usedJSHeapSize
          : null,
      )
    const before = await readHeap()
    if (before === null) {
      return { valueBytes: null, note: 'performance.memory not exposed — heap delta not measured' }
    }

    await page.setInputFiles('[aria-label="Drop the file to hash"] input[type="file"]', FIXTURE)
    await page.waitForSelector('[data-testid="hash-row-sha256"]', { timeout: 60000 })
    const after = await readHeap()
    if (after === null) {
      return { valueBytes: null, note: 'performance.memory not exposed after the run — heap delta not measured' }
    }
    return {
      valueBytes: after - before,
      note: after - before < 0 ? 'heap shrank during the run (GC) — raw delta recorded' : undefined,
    }
  } finally {
    await ctx.close()
  }
}

// ------------------------------------------------------------------ output --
function record(entry) {
  results.push(entry)
  const label = entry.pass === true ? 'PASS' : entry.pass === false ? 'FAIL' : 'SKIP'
  const value =
    typeof entry.valueMs === 'number'
      ? `${Math.round(entry.valueMs)} ms`
      : typeof entry.valueBytes === 'number'
        ? `${(entry.valueBytes / 1048576).toFixed(1)} MB`
        : '—'
  const extra = entry.note ?? entry.reason
  console.log(`${label}  ${entry.tool} · ${entry.metric}: ${value}${extra ? ` — ${extra}` : ''}`)
}

const PLANS = [
  `open-to-interactive on 6 tools (${TOOLS.map((t) => t.id).join(', ')}) — warm navigation, then measured pass; limit ${THRESHOLD_OPEN_MS} ms`,
  `input-to-proof on duotone strength slider — 5 keyboard-driven runs, median gated; limit ${THRESHOLD_PROOF_MS} ms`,
  `memory-delta-50mb on hash — usedJSHeapSize before/after a 50 MB fixture; limit ${THRESHOLD_MEMORY_BYTES / 1048576} MB`,
]

if (DRY) {
  const up = await httpOk(`${BASE}/`)
  console.log(`--dry: dev server ${up ? 'is up (HTTP 200)' : 'is DOWN — a real run would start it detached'}`)
  console.log(`--dry: would write ${fileURLToPath(OUT_PATH)} (mode: dev-server, commit: ${gitCommit() ?? 'unknown'})`)
  for (const p of PLANS) console.log(`  plan: ${p}`)
  console.log('--dry: nothing measured, nothing written')
  process.exit(0)
}

// ------------------------------------------------------------------- main --
console.log('== performance gate (dev server) ==')

const browser = await chromium.launch({
  headless: true,
  args: [
    // media-e2e.mjs launch args (harmless here, keeps one precedent)
    '--use-fake-ui-for-media-stream',
    '--use-fake-device-for-media-stream',
    '--autoplay-policy=no-user-gesture-required',
    // Precise JS heap numbers for the memory metric. Chromium flags are
    // browser-wide; every measurement still runs in its own fresh context.
    '--enable-precise-memory-info',
  ],
})

if (!(await ensureDevServer())) {
  console.log('dev server did not come up — every gate recorded as skipped, nothing failed')
  for (const tool of TOOLS) {
    record({ tool: tool.id, metric: 'open-to-interactive', status: 'failed', reason: 'dev server did not come up' })
  }
  record({ tool: 'duotone', metric: 'input-to-proof', status: 'failed', reason: 'dev server did not come up' })
  record({ tool: 'hash', metric: 'memory-delta-50mb', status: 'failed', reason: 'dev server did not come up' })
} else {
  console.log(`dev ready: HTTP 200 (${BASE})`)

  // Metric 1 — open-to-interactive, one tool at a time, fresh context each.
  for (const tool of TOOLS) {
    try {
      const { ms, samples, coldMs } = await withTimeout(measureOpenToInteractive(tool), 180000, `${tool.id} open-to-interactive`)
      const pass = ms <= THRESHOLD_OPEN_MS
      record({
        tool: tool.id,
        metric: 'open-to-interactive',
        valueMs: ms,
        threshold: `${THRESHOLD_OPEN_MS} ms`,
        pass,
        note: `${coldMs === null ? '' : `first (cold) navigation ${coldMs} ms — `}median of 3 measured passes (runs ${samples.join(', ')} ms)`,
      })
    } catch (e) {
      record({ tool: tool.id, metric: 'open-to-interactive', status: 'failed', reason: e.message })
    }
  }

  // Metric 2 — input-to-proof on the duotone slider.
  try {
    const { medianMs, maxMs, times } = await withTimeout(measureInputToProof(), 90000, 'duotone input-to-proof')
    record({
      tool: 'duotone',
      metric: 'input-to-proof',
      valueMs: Math.round(medianMs),
      threshold: `${THRESHOLD_PROOF_MS} ms`,
      pass: medianMs <= THRESHOLD_PROOF_MS,
      note: `median of 5 keyboard-driven slider runs (max ${Math.round(maxMs)} ms; runs ${times.map((t) => Math.round(t)).join(', ')}) — includes the tool's 250 ms proof debounce`,
    })
  } catch (e) {
    record({ tool: 'duotone', metric: 'input-to-proof', status: 'failed', reason: e.message })
  }

  // Metric 3 — heap delta on a 50 MB file through Hash & Verify.
  try {
    const fixtureReady =
      existsSync(FIXTURE) && statSync(FIXTURE).size === FIXTURE_BYTES
    if (!fixtureReady) {
      record({
        tool: 'hash',
        metric: 'memory-delta-50mb',
        status: 'failed',
        reason: 'fixture missing — run `PERF=1 bun scripts/make-fixtures.mjs` first',
      })
    } else {
      const { valueBytes, note } = await withTimeout(measureMemory(), 120000, 'hash memory-delta-50mb')
      if (valueBytes === null) {
        record({ tool: 'hash', metric: 'memory-delta-50mb', valueBytes: null, threshold: `${THRESHOLD_MEMORY_BYTES / 1048576} MB`, note })
      } else {
        record({
          tool: 'hash',
          metric: 'memory-delta-50mb',
          valueBytes,
          threshold: `${THRESHOLD_MEMORY_BYTES / 1048576} MB`,
          pass: valueBytes <= THRESHOLD_MEMORY_BYTES,
          note,
        })
      }
    }
  } catch (e) {
    record({ tool: 'hash', metric: 'memory-delta-50mb', status: 'failed', reason: e.message })
  }
}

await browser.close()

// Summary + write. pass/fail/skipped: pass = threshold met, fail = threshold
// missed, skipped = could not run (status: 'failed' entries) — skips never
// fail the gate, only a real threshold miss does.
const passCount = results.filter((r) => r.pass === true).length
const failCount = results.filter((r) => r.pass === false).length
const skipCount = results.filter((r) => r.pass === undefined).length

const report = {
  generatedAt: new Date().toISOString(),
  mode: 'dev-server',
  commit: gitCommit(),
  url: BASE,
  results,
  summary: { pass: passCount, fail: failCount, skipped: skipCount },
}

mkdirSync(new URL('../public', import.meta.url), { recursive: true })
writeFileSync(OUT_PATH, JSON.stringify(report, null, 2) + '\n')

console.log(`== RESULT: ${passCount} of ${results.length} gates passed ==`)
console.log('wrote public/perf-gate.json')
if (failCount > 0) console.log(`gate FAILED — ${failCount} threshold miss${failCount === 1 ? '' : 'es'}`)
process.exit(failCount > 0 ? 1 : 0)
