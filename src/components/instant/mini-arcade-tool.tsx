'use client'

// Mini Arcade — Snake and Flappy as one small, honest arcade. Both games run
// on a single canvas whose backing store is sized with devicePixelRatio (crisp
// on retina) while drawing happens in a fixed 480×360 virtual space, so the
// physics feel identical from phone to desktop. The loop mutates refs and only
// syncs score / game-over to React state — never per frame. Best scores live
// in localStorage and are read in a deferred probe after mount so the first
// render shows 0 and hydration never mismatches. There is no server: no
// accounts, no leaderboard, nothing uploaded. While the board idles, an
// attract mode silently self-plays the picked game behind the overlay, and
// ?game= / ?speed= deep links preselect the pickers without starting a run.

import { useCallback, useEffect, useRef, useState } from 'react'

import {
  Bird,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Pause,
  Play,
  RotateCcw,
  Trophy,
  Worm,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardDescription, CardTitle } from '@/components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { cn } from '@/lib/utils'

// ---------------------------------------------------------------------------
// constants — snake grid is 24×18, the shared canvas is a 480×360 virtual
// space (cell = 20px) mapped onto whatever CSS size the canvas ends up at
// ---------------------------------------------------------------------------

const COLS = 24
const ROWS = 18
const VW = 480
const VH = 360
const CELL = VW / COLS // 20 — matches VH / ROWS exactly (4:3 board)

const SPEEDS = { slow: 160, normal: 110, fast: 75 } as const
type SpeedKey = keyof typeof SPEEDS

const BEST_KEYS = {
  snake: 'sow-arcade-snake-best',
  flappy: 'sow-arcade-flappy-best',
} as const

// What a death actually was, straight from the collision checks in the step
// functions — one honest tip per cause on the game-over card. The ceiling
// death gets its own line because "dropped below" would be a lie for it.
type DeathCause = 'wall' | 'tail' | 'pipe-top' | 'pipe-bottom' | 'ground' | 'ceiling'

const DEATH_TIPS: Record<DeathCause, string> = {
  wall: 'Caught the wall. Straighten out earlier',
  tail: 'Caught your own tail. Steer wider',
  'pipe-top': 'Hit the pipe. Small taps stay level',
  'pipe-bottom': 'Hit the pipe. Small taps stay level',
  ground: 'Dropped below. Tap to lift',
  ceiling: 'Flew off the top. Ease off the taps',
}

// flappy tuning — gravity/flap per the spec, dt clamped at 32ms in the loop
const GRAVITY = 1500
const FLAP_IMPULSE = -450
const PIPE_SPEED = 140
const PIPE_EVERY = 1.5
const PIPE_W = 52
const BIRD_X = 120
const BIRD_R = 10
const GROUND_H = 28
const BASE_GAP = VH * 0.3 // 108px — starts at ~30% of height
const MIN_GAP = VH * 0.18 // 64.8px — never tighter than ~18%
const GAP_SHRINK_PER_POINT = 2.2
const SWIPE_THRESHOLD = 24

type Mode = 'snake' | 'flappy'

// Game preferences persist under sow-arcade-settings-v1: the last game and
// speed chosen in the PICKERS, used as the default only when the URL carries
// no deep link. The addressable hash state (#game=…&speed=…) always wins —
// share links behave exactly as before and are never written from the
// settings. Best scores keep their own long-standing keys (sow-arcade-*-best).
// No sound toggle exists in this tool — the games are silent by design.
const DEFAULTS = {
  mode: 'snake' as Mode,
  speed: 'normal' as SpeedKey,
}
type Phase = 'idle' | 'running' | 'paused' | 'over' | 'won'
type Vec = { x: number; y: number }

const UP: Vec = { x: 0, y: -1 }
const DOWN: Vec = { x: 0, y: 1 }
const LEFT: Vec = { x: -1, y: 0 }
const RIGHT: Vec = { x: 1, y: 0 }

const DIR_KEYS: Record<string, Vec> = {
  ArrowUp: UP,
  ArrowDown: DOWN,
  ArrowLeft: LEFT,
  ArrowRight: RIGHT,
  w: UP,
  W: UP,
  a: LEFT,
  A: LEFT,
  s: DOWN,
  S: DOWN,
  d: RIGHT,
  D: RIGHT,
}

interface Pipe {
  x: number
  gapTop: number
  gapH: number
  passed: boolean
}

interface SnakeRun {
  snake: Vec[]
  dir: Vec
  queue: Vec[]
  food: Vec
  acc: number
  interval: number
}

interface FlappyRun {
  y: number
  vy: number
  wing: number
  pipes: Pipe[]
  spawnAcc: number
  groundX: number
}

// ---------------------------------------------------------------------------
// storage — try/catch everywhere, positive integers only
// ---------------------------------------------------------------------------

function readBest(key: string): number {
  try {
    const raw = window.localStorage.getItem(key)
    if (!raw) return 0
    const n = Number(raw)
    return Number.isInteger(n) && n > 0 ? n : 0
  } catch {
    return 0
  }
}

function writeBest(key: string, score: number): void {
  try {
    window.localStorage.setItem(key, String(score))
  } catch {
    // private mode / blocked storage — the best simply lives for the session
  }
}

function clearBestKey(key: string): void {
  try {
    window.localStorage.removeItem(key)
  } catch {
    // nothing to clean up
  }
}

// ---------------------------------------------------------------------------
// run factories + geometry helpers
// ---------------------------------------------------------------------------

function spawnFood(snake: Vec[]): Vec | null {
  const taken = new Set(snake.map((s) => s.x + ',' + s.y))
  const free: Vec[] = []
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      if (!taken.has(x + ',' + y)) free.push({ x, y })
    }
  }
  if (free.length === 0) return null // board is full — a won game
  return free[Math.floor(Math.random() * free.length)]
}

function makeSnakeRun(interval: number): SnakeRun {
  const snake: Vec[] = [
    { x: 8, y: 9 },
    { x: 7, y: 9 },
    { x: 6, y: 9 },
    { x: 5, y: 9 },
  ]
  return { snake, dir: RIGHT, queue: [], food: spawnFood(snake) ?? { x: 18, y: 9 }, acc: 0, interval }
}

function makeFlappyRun(): FlappyRun {
  // first pipe arrives ~0.9s in — a beat to find the rhythm
  return { y: VH * 0.45, vy: 0, wing: 0, pipes: [], spawnAcc: 0.6, groundX: 0 }
}

function makePipe(score: number): Pipe {
  const gapH = Math.max(MIN_GAP, BASE_GAP - score * GAP_SHRINK_PER_POINT)
  const maxTop = VH - GROUND_H - gapH - 30
  const gapTop = 30 + Math.random() * Math.max(0, maxTop - 30)
  return { x: VW + 10, gapTop, gapH, passed: false }
}

function circleHitsRect(cx: number, cy: number, r: number, rx: number, ry: number, rw: number, rh: number): boolean {
  const nx = Math.max(rx, Math.min(cx, rx + rw))
  const ny = Math.max(ry, Math.min(cy, ry + rh))
  const dx = cx - nx
  const dy = cy - ny
  return dx * dx + dy * dy < r * r
}

/** Rounded-rect path without relying on ctx.roundRect (Safari <16). */
function rr(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  const rad = Math.min(r, w / 2, h / 2)
  ctx.beginPath()
  ctx.moveTo(x + rad, y)
  ctx.arcTo(x + w, y, x + w, y + h, rad)
  ctx.arcTo(x + w, y + h, x, y + h, rad)
  ctx.arcTo(x, y + h, x, y, rad)
  ctx.arcTo(x, y, x + w, y, rad)
  ctx.closePath()
}

// ---------------------------------------------------------------------------
// shared simulation — one copy of the physics, stepped by both the real game
// loop and the attract-mode demo, so the demo shows exactly how the game
// plays. Each helper mutates its run and reports what happened; the caller
// decides what a death or a point means (score, overlay, silent restart).
// ---------------------------------------------------------------------------

type SnakeCause = Extract<DeathCause, 'wall' | 'tail'>
type FlappyCause = Extract<DeathCause, 'pipe-top' | 'pipe-bottom' | 'ground' | 'ceiling'>

interface SnakeStep {
  ate: boolean
  won: boolean
  cause: SnakeCause | null
}

/** One snake grid step: shift the queued turn, advance, eat. Returns the
 * collision cause when the move kills the run. */
function advanceSnake(run: SnakeRun): SnakeStep {
  const next = run.queue.shift()
  if (next) run.dir = next
  const head = run.snake[0]
  const nx = head.x + run.dir.x
  const ny = head.y + run.dir.y
  if (nx < 0 || nx >= COLS || ny < 0 || ny >= ROWS) return { ate: false, won: false, cause: 'wall' }
  const eating = nx === run.food.x && ny === run.food.y
  // the tail tip vacates this step unless we grow — stepping into it is fair
  const body = eating ? run.snake : run.snake.slice(0, -1)
  if (body.some((seg) => seg.x === nx && seg.y === ny)) return { ate: false, won: false, cause: 'tail' }
  run.snake.unshift({ x: nx, y: ny })
  if (!eating) {
    run.snake.pop()
    return { ate: false, won: false, cause: null }
  }
  const food = spawnFood(run.snake)
  if (!food) return { ate: true, won: true, cause: null }
  run.food = food
  return { ate: true, won: false, cause: null }
}

interface FlappyStep {
  gained: number
  cause: FlappyCause | null
}

/** One flappy physics frame: gravity, pipes, scoring, collisions. `score`
 * feeds the gap-shrink curve exactly like the real run's score does. */
function advanceFlappy(run: FlappyRun, dt: number, score: number): FlappyStep {
  run.vy += GRAVITY * dt
  run.y += run.vy * dt
  run.wing += dt * 16
  run.groundX = (run.groundX - PIPE_SPEED * dt) % 26

  run.spawnAcc += dt
  if (run.spawnAcc >= PIPE_EVERY) {
    run.spawnAcc -= PIPE_EVERY
    run.pipes.push(makePipe(score))
  }
  // react-hooks/immutability: pipes are replaced with fresh objects each
  // step instead of mutated in place
  run.pipes = run.pipes
    .map((p) => ({ ...p, x: p.x - PIPE_SPEED * dt }))
    .filter((p) => p.x + PIPE_W >= -8)

  let gained = 0
  run.pipes = run.pipes.map((p) => {
    if (!p.passed && p.x + PIPE_W < BIRD_X - BIRD_R) {
      gained += 1
      return { ...p, passed: true }
    }
    return p
  })

  if (run.y + BIRD_R >= VH - GROUND_H) return { gained, cause: 'ground' }
  if (run.y - BIRD_R <= 0) return { gained, cause: 'ceiling' }
  const bottomH = (p: Pipe) => VH - GROUND_H - p.gapTop - p.gapH
  for (const p of run.pipes) {
    if (circleHitsRect(BIRD_X, run.y, BIRD_R, p.x, 0, PIPE_W, p.gapTop)) return { gained, cause: 'pipe-top' }
    if (circleHitsRect(BIRD_X, run.y, BIRD_R, p.x, p.gapTop + p.gapH, PIPE_W, bottomH(p))) {
      return { gained, cause: 'pipe-bottom' }
    }
  }
  return { gained, cause: null }
}

// attract-mode steering — a tiny brain, just good enough to look alive

const DIRS: Vec[] = [UP, DOWN, LEFT, RIGHT]

/** Whether the head moving one cell in `d` stays inside the grid and off the
 * body (tail tip excluded — it vacates, same grace the real game gives). */
function demoCellSafe(run: SnakeRun, d: Vec): boolean {
  const head = run.snake[0]
  const nx = head.x + d.x
  const ny = head.y + d.y
  if (nx < 0 || nx >= COLS || ny < 0 || ny >= ROWS) return false
  const body = run.snake.slice(0, -1)
  return !body.some((seg) => seg.x === nx && seg.y === ny)
}

/** The whole board scene in virtual 480×360 space — the real loop, the idle
 * repaint and the attract-mode demo all render through this one function, so
 * the demo is pixel-identical to real play. Callers guard for a sized canvas. */
function drawScene(ctx: CanvasRenderingContext2D, mode: Mode, snakeRun: SnakeRun, flappyRun: FlappyRun): void {
  const canvas = ctx.canvas
  ctx.setTransform(canvas.width / VW, 0, 0, canvas.height / VH, 0, 0)

  ctx.fillStyle = '#0b1220'
  ctx.fillRect(0, 0, VW, VH)

  if (mode === 'snake') {
    const run = snakeRun
    // faint checkerboard
    ctx.fillStyle = 'rgba(148, 163, 184, 0.055)'
    for (let y = 0; y < ROWS; y++) {
      for (let x = y % 2; x < COLS; x += 2) ctx.fillRect(x * CELL, y * CELL, CELL, CELL)
    }
    // food
    const fx = (run.food.x + 0.5) * CELL
    const fy = (run.food.y + 0.5) * CELL
    ctx.fillStyle = '#ef4444'
    ctx.beginPath()
    ctx.arc(fx, fy, CELL * 0.32, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = 'rgba(255, 255, 255, 0.35)'
    ctx.beginPath()
    ctx.arc(fx - 2, fy - 2.5, CELL * 0.1, 0, Math.PI * 2)
    ctx.fill()
    // body (tail first) then head
    for (let i = run.snake.length - 1; i >= 1; i--) {
      const seg = run.snake[i]
      ctx.fillStyle = i % 2 === 0 ? '#16a34a' : '#15803d'
      rr(ctx, seg.x * CELL + 2, seg.y * CELL + 2, CELL - 4, CELL - 4, 5)
      ctx.fill()
    }
    const head = run.snake[0]
    const hx = (head.x + 0.5) * CELL
    const hy = (head.y + 0.5) * CELL
    ctx.fillStyle = '#4ade80'
    rr(ctx, head.x * CELL + 1, head.y * CELL + 1, CELL - 2, CELL - 2, 6)
    ctx.fill()
    // eyes look where the snake is going
    const perpX = -run.dir.y
    const perpY = run.dir.x
    ctx.fillStyle = '#f8fafc'
    for (const sign of [1, -1]) {
      ctx.beginPath()
      ctx.arc(hx + run.dir.x * 3 + perpX * 3.5 * sign, hy + run.dir.y * 3 + perpY * 3.5 * sign, 1.9, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)'
    ctx.strokeRect(0.5, 0.5, VW - 1, VH - 1)
  } else {
    const run = flappyRun
    // pipes (body + lip + shaded edge)
    for (const p of run.pipes) {
      const bottomY = p.gapTop + p.gapH
      const bottomH = VH - GROUND_H - bottomY
      ctx.fillStyle = '#16a34a'
      ctx.fillRect(p.x, 0, PIPE_W, p.gapTop)
      ctx.fillRect(p.x, bottomY, PIPE_W, bottomH)
      ctx.fillStyle = '#22c55e'
      ctx.fillRect(p.x - 2.5, p.gapTop - 12, PIPE_W + 5, 12)
      ctx.fillRect(p.x - 2.5, bottomY, PIPE_W + 5, 12)
      ctx.fillStyle = 'rgba(0, 0, 0, 0.25)'
      ctx.fillRect(p.x + PIPE_W - 4, 0, 4, p.gapTop)
      ctx.fillRect(p.x + PIPE_W - 4, bottomY, 4, bottomH)
    }
    // ground strip — grass on dirt, notches scroll with the pipes
    const gy = VH - GROUND_H
    ctx.fillStyle = '#3f2d20'
    ctx.fillRect(0, gy, VW, GROUND_H)
    ctx.fillStyle = '#15803d'
    ctx.fillRect(0, gy, VW, 6)
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)'
    ctx.lineWidth = 3
    const off = ((run.groundX % 26) + 26) % 26
    for (let x = -26 + off; x < VW + 26; x += 26) {
      ctx.beginPath()
      ctx.moveTo(x, gy + 9)
      ctx.lineTo(x - 9, VH - 3)
      ctx.stroke()
    }
    ctx.lineWidth = 1
    // bird — circle body, oscillating wing, tilt follows velocity
    const tilt = Math.max(-0.4, Math.min(0.9, run.vy / 700))
    const wingAngle = Math.sin(run.wing) * 0.85
    ctx.save()
    ctx.translate(BIRD_X, run.y)
    ctx.rotate(tilt)
    ctx.fillStyle = '#fbbf24'
    ctx.beginPath()
    ctx.arc(0, 0, BIRD_R, 0, Math.PI * 2)
    ctx.fill()
    ctx.save()
    ctx.translate(-2, 1)
    ctx.rotate(wingAngle)
    ctx.fillStyle = '#f59e0b'
    ctx.beginPath()
    ctx.ellipse(0, 0, 6, 3.5, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
    ctx.fillStyle = '#f8fafc'
    ctx.beginPath()
    ctx.arc(4.5, -3.5, 2.6, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#1f2937'
    ctx.beginPath()
    ctx.arc(5.5, -3.5, 1.2, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#fb923c'
    ctx.beginPath()
    ctx.moveTo(9, -1)
    ctx.lineTo(15, 1)
    ctx.lineTo(9, 3)
    ctx.closePath()
    ctx.fill()
    ctx.restore()
  }
}

// ---------------------------------------------------------------------------

export function MiniArcadeTool() {
  const [mode, setMode] = useState<Mode>('snake')
  const [phase, setPhase] = useState<Phase>('idle')
  const [speed, setSpeed] = useState<SpeedKey>('normal')
  const [score, setScore] = useState(0)
  const [newBest, setNewBest] = useState(false)
  // cause-of-death line for the game-over card — matched to what the step
  // functions actually detect; null on a win and before any run
  const [deathTip, setDeathTip] = useState<string | null>(null)
  // both start at 0 so server and client render identically; the real values
  // land in a deferred probe after mount (no hydration mismatch)
  const [bests, setBests] = useState<{ snake: number; flappy: number }>({ snake: 0, flappy: 0 })
  // d-pad visibility comes from a (pointer: coarse) probe, also deferred
  const [showDpad, setShowDpad] = useState(false)
  // picker preferences (persisted) — the hash deep link, when present, wins
  const [settings, set, { hydrated }] = useToolSettings('arcade', DEFAULTS)

  const rootRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  // refs are the single source of truth while a run is live; React state only
  // mirrors score / phase / best for the HUD and overlays
  const phaseRef = useRef<Phase>('idle')
  const modeRef = useRef<Mode>('snake')
  const speedKeyRef = useRef<SpeedKey>('normal')
  const autoPausedRef = useRef(false)
  const scoreRef = useRef(0)
  const bestsRef = useRef(bests)
  // useRef initializers run per render but are discarded after mount — the
  // allocation is trivial and the runs are reset on every start anyway
  const snakeRef = useRef<SnakeRun>(makeSnakeRun(SPEEDS[speed]))
  const flappyRef = useRef<FlappyRun>(makeFlappyRun())

  // phaseRef first: every other effect reads it and must see the fresh value
  useEffect(() => {
    phaseRef.current = phase
  }, [phase])

  useEffect(() => {
    modeRef.current = mode
  }, [mode])

  useEffect(() => {
    bestsRef.current = bests
  }, [bests])

  // speed applies live — the stepper reads the interval out of the run ref
  useEffect(() => {
    snakeRef.current.interval = SPEEDS[speed]
    speedKeyRef.current = speed
  }, [speed])

  /** phaseRef and React state move together, everywhere. */
  const setPhaseSafe = useCallback((p: Phase) => {
    phaseRef.current = p
    setPhase(p)
  }, [])

  // The board is addressable: the share-state layer (store.ts
  // replaceUrlForView) rewrites query params at hydration, so per-tool share
  // state lives in the URL hash (#r=…, #pal=…) — the deep link lives there
  // too. Written only when the player acts, never on load.
  const writeShareHash = useCallback((m: Mode, s: SpeedKey) => {
    try {
      const params = new URLSearchParams({ game: m, speed: String(SPEEDS[s]) })
      window.history.replaceState(null, '', `#${params.toString()}`)
    } catch {
      // URL writing is a convenience; the pickers still work without it
    }
  }, [])

  // deferred probe: best scores, coarse-pointer check and deep-link pickers,
  // after mount — every setState here happens inside the timeout so the
  // react-hooks/set-state-in-effect rule stays happy
  const deepLinkRef = useRef(false)
  useEffect(() => {
    const t = window.setTimeout(() => {
      setBests({ snake: readBest(BEST_KEYS.snake), flappy: readBest(BEST_KEYS.flappy) })
      try {
        setShowDpad(window.matchMedia('(pointer: coarse)').matches)
      } catch {
        setShowDpad(false)
      }
      // Deep links (#game=snake|flappy & #speed=<ms>): preselect the pickers
      // only — starting a run is still the player's decision. Unknown game
      // values are ignored; speed snaps to the nearest offered interval. The
      // share-state layer (store.ts replaceUrlForView) rewrites query params
      // at hydration, so the board's address lives in the URL hash — the same
      // home the regex (#r=) and palette (#pal=) links use. A direct load with
      // the params still in ?… counts too, before that sync strips them.
      try {
        const hashPart = window.location.hash.startsWith('#')
          ? window.location.hash.slice(1)
          : window.location.hash
        const params = new URLSearchParams(hashPart)
        const game = params.get('game') ?? new URLSearchParams(window.location.search).get('game')
        if (game === 'snake' || game === 'flappy') {
          setMode(game)
          deepLinkRef.current = true
        }
        const speedRaw = params.get('speed') ?? new URLSearchParams(window.location.search).get('speed')
        const raw = Number(speedRaw)
        if (Number.isFinite(raw) && raw > 0) {
          let nearest: SpeedKey = 'slow'
          let nearestDiff = Infinity
          for (const key of Object.keys(SPEEDS) as SpeedKey[]) {
            const diff = Math.abs(SPEEDS[key] - raw)
            if (diff < nearestDiff) {
              nearestDiff = diff
              nearest = key
            }
          }
          setSpeed(nearest)
          deepLinkRef.current = true
        }
      } catch {
        // malformed URL state — the defaults stand
      }
    }, 0)
    return () => window.clearTimeout(t)
  }, [])

  // Picker preferences, restored once the settings draft has hydrated — but
  // only when the load carried no deep link, which always wins (see
  // deepLinkRef above). One-shot, deferred like every other probe.
  const prefAppliedRef = useRef(false)
  useEffect(() => {
    if (!hydrated || prefAppliedRef.current) return
    prefAppliedRef.current = true
    const t = window.setTimeout(() => {
      if (deepLinkRef.current) return
      if (settings.mode !== DEFAULTS.mode) setMode(settings.mode)
      if (settings.speed !== DEFAULTS.speed) setSpeed(settings.speed)
    }, 0)
    return () => window.clearTimeout(t)
  }, [hydrated, settings.mode, settings.speed])

  // ------------------------------------------------------------------
  // controls
  // ------------------------------------------------------------------

  /** Snake steering — at most one queued turn per step, no 180° reversal. */
  const steer = useCallback((d: Vec) => {
    if (phaseRef.current !== 'running') return
    const run = snakeRef.current
    const reference = run.queue.length > 0 ? run.queue[run.queue.length - 1] : run.dir
    if (d.x === reference.x && d.y === reference.y) return // no-op
    if (d.x === -reference.x && d.y === -reference.y) return // reversal
    if (run.queue.length >= 1) return // one pending turn is the cap
    run.queue.push(d)
  }, [])

  const flap = useCallback(() => {
    if (phaseRef.current !== 'running') return
    flappyRef.current.vy = FLAP_IMPULSE
    flappyRef.current.wing = 0 // restart the wing cycle on each flap
  }, [])

  const togglePause = useCallback(() => {
    if (phaseRef.current === 'running') {
      autoPausedRef.current = false // manual pause does not auto-resume
      setPhaseSafe('paused')
    } else if (phaseRef.current === 'paused') {
      autoPausedRef.current = false
      setPhaseSafe('running')
    }
  }, [setPhaseSafe])

  const gameOver = useCallback((won = false, cause: DeathCause | null = null) => {
    const s = scoreRef.current
    const m = modeRef.current
    if (s > bestsRef.current[m]) {
      writeBest(BEST_KEYS[m], s)
      setBests((b) => ({ ...b, [m]: s }))
      setNewBest(true)
    }
    // A board-filling Snake run is a win, not a loss — it gets its own phase
    // so the overlay can say so honestly. The tip names what the collision
    // check actually saw, so failure teaches something specific.
    setDeathTip(cause ? DEATH_TIPS[cause] : null)
    setPhaseSafe(won ? 'won' : 'over')
  }, [setPhaseSafe])

  // ------------------------------------------------------------------
  // simulation steps — pure ref mutation; score syncs on discrete events
  // ------------------------------------------------------------------

  const stepSnake = useCallback(
    (dt: number) => {
      const run = snakeRef.current
      run.acc += dt * 1000
      let guard = 0
      while (run.acc >= run.interval && guard < 8 && phaseRef.current === 'running') {
        guard++
        run.acc -= run.interval
        const out = advanceSnake(run)
        if (out.cause) {
          gameOver(false, out.cause)
          return
        }
        if (out.ate) {
          scoreRef.current += 1
          setScore(scoreRef.current)
          if (out.won) {
            gameOver(true) // every cell filled — the run is complete, not lost
            return
          }
        }
      }
    },
    [gameOver],
  )

  const stepFlappy = useCallback(
    (dt: number) => {
      const out = advanceFlappy(flappyRef.current, dt, scoreRef.current)
      if (out.gained > 0) {
        scoreRef.current += out.gained
        setScore(scoreRef.current)
      }
      if (out.cause) gameOver(false, out.cause)
    },
    [gameOver],
  )

  // ------------------------------------------------------------------
  // drawing — always in virtual 480×360 space; the transform maps it onto
  // the dpr-sized backing store, so strokes stay crisp on retina
  // ------------------------------------------------------------------

  const draw = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas || canvas.width === 0 || canvas.height === 0) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    drawScene(ctx, mode, snakeRef.current, flappyRef.current)
  }, [mode])

  // main loop — only while running; dt clamped to 32ms so a throttled tab
  // resumes without a physics spike
  useEffect(() => {
    if (phase !== 'running') return
    let raf = 0
    let last = performance.now()
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick)
      const dt = Math.min((now - last) / 1000, 0.032)
      last = now
      if (phaseRef.current !== 'running') return
      if (mode === 'snake') stepSnake(dt)
      else stepFlappy(dt)
      draw()
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [phase, mode, stepSnake, stepFlappy, draw])

  // paint one frame whenever the loop isn't running (idle, paused, over,
  // after resize) so the board never goes stale or blank
  useEffect(() => {
    if (phase !== 'running') draw()
  }, [phase, draw])

  // canvas sizing — backing store = CSS size × min(dpr, 2), re-measured by
  // ResizeObserver; draw() is called on resize so the scene repaints crisply
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const resize = () => {
      // dpr is re-read on every resize — a monitor switch or browser zoom
      // changes it without remounting, and a stale value blurs the board.
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const w = canvas.clientWidth
      const h = canvas.clientHeight
      if (w === 0 || h === 0) return
      const bw = Math.round(w * dpr)
      const bh = Math.round(h * dpr)
      if (canvas.width !== bw || canvas.height !== bh) {
        canvas.width = bw
        canvas.height = bh
      }
      draw()
    }
    resize()
    const ro = new ResizeObserver(resize)
    ro.observe(canvas)
    return () => ro.disconnect()
  }, [draw])

  // attract mode — while the idle overlay shows, a silent self-playing demo
  // runs on the same board, under the translucent overlay card: the shared
  // physics helpers and renderer above, throwaway local state, simple
  // pseudo-random steering. No score kept, no sound, no bests written. It
  // stops on the first tick after Start (phaseRef leaves 'idle', before
  // React even re-renders) and its state dies with this effect, so Start
  // always begins a fresh real run from untouched refs.
  useEffect(() => {
    if (phase !== 'idle') return
    let snakeRun = makeSnakeRun(SPEEDS[speed])
    let flappyRun = makeFlappyRun()
    let demoScore = 0 // local — feeds the pipe-tightening curve only
    let snakeCooldown = 0
    let raf = 0
    let last = performance.now()

    const paint = () => {
      const canvas = canvasRef.current
      if (!canvas || canvas.width === 0 || canvas.height === 0) return
      const ctx = canvas.getContext('2d')
      if (!ctx) return
      drawScene(ctx, mode, snakeRun, flappyRun)
    }

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick)
      if (phaseRef.current !== 'idle') return // Start won — the real loop owns the board
      const dt = Math.min((now - last) / 1000, 0.032)
      last = now
      if (mode === 'snake') {
        snakeRun.acc += dt * 1000
        let guard = 0
        while (snakeRun.acc >= snakeRun.interval && guard < 8) {
          guard++
          snakeRun.acc -= snakeRun.interval
          // pseudo-random steering: mostly straight on a short cooldown,
          // never a reversal, turning early when the way ahead is a wall or
          // its own body — the same one-queued-turn rule as steer()
          snakeCooldown -= 1
          const reference = snakeRun.queue.length > 0 ? snakeRun.queue[snakeRun.queue.length - 1] : snakeRun.dir
          if (snakeCooldown <= 0 || !demoCellSafe(snakeRun, reference)) {
            snakeCooldown = 3 + Math.floor(Math.random() * 6)
            const options = DIRS.filter((d) => !(d.x === -reference.x && d.y === -reference.y))
            const safe = options.filter((d) => demoCellSafe(snakeRun, d))
            const pick = safe.length > 0 ? safe[Math.floor(Math.random() * safe.length)] : reference
            if (pick.x !== reference.x || pick.y !== reference.y) snakeRun.queue.push(pick)
          }
          const out = advanceSnake(snakeRun)
          if (out.cause !== null || out.won) {
            snakeRun = makeSnakeRun(SPEEDS[speed]) // silent restart — attract loops forever
            break
          }
        }
      } else {
        // flap toward the next gap's center; hover mid-board between pipes
        const nextPipe = flappyRun.pipes.find((p) => p.x + PIPE_W >= BIRD_X - BIRD_R)
        const targetY = nextPipe ? nextPipe.gapTop + nextPipe.gapH / 2 : VH * 0.45
        if (flappyRun.y > targetY + 26) {
          flappyRun.vy = FLAP_IMPULSE
          flappyRun.wing = 0
        }
        const out = advanceFlappy(flappyRun, dt, demoScore)
        if (out.gained > 0) demoScore += out.gained
        if (out.cause !== null) {
          flappyRun = makeFlappyRun()
          demoScore = 0
        }
      }
      paint()
    }

    paint()
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [phase, mode, speed])

  // auto-pause on tab hide or window blur; auto-resume only if the pause was
  // ours (a manual pause stays paused until the player resumes)
  useEffect(() => {
    const hide = () => {
      if (phaseRef.current === 'running') {
        autoPausedRef.current = true
        setPhaseSafe('paused')
      }
    }
    const resume = () => {
      if (autoPausedRef.current && phaseRef.current === 'paused') {
        autoPausedRef.current = false
        setPhaseSafe('running')
      }
    }
    const onVisibility = () => {
      if (document.hidden) hide()
      else resume()
    }
    document.addEventListener('visibilitychange', onVisibility)
    window.addEventListener('blur', hide)
    window.addEventListener('focus', resume)
    return () => {
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('blur', hide)
      window.removeEventListener('focus', resume)
    }
  }, [setPhaseSafe])

  // keyboard — window-level, but it only acts when focus is inside this tool
  // and the game is running, so typing elsewhere is never hijacked. Form
  // fields and the speed Select keep their own arrow-key behavior.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      const root = rootRef.current
      const active = document.activeElement
      if (!root || !active || !(active === root || root.contains(active))) return
      if (
        active instanceof HTMLInputElement ||
        active instanceof HTMLTextAreaElement ||
        active instanceof HTMLSelectElement
      ) {
        return
      }
      const role = active.getAttribute('role')
      if (role === 'combobox' || role === 'listbox' || role === 'option') return

      const p = phaseRef.current
      if (e.key === 'p' || e.key === 'P') {
        if (p === 'running' || p === 'paused') {
          e.preventDefault()
          togglePause()
        }
        return
      }
      if (modeRef.current === 'flappy' && e.code === 'Space') {
        if (p === 'running') {
          e.preventDefault() // keeps the page from scrolling and buttons from firing
          flap()
        }
        return
      }
      if (modeRef.current === 'snake' && p === 'running') {
        const d = DIR_KEYS[e.key]
        if (d) {
          e.preventDefault()
          steer(d)
        }
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [flap, steer, togglePause])

  // swipe steering on the canvas — native listeners so preventDefault works
  // (React root touch handlers are passive). Threshold 24px, dominant axis.
  useEffect(() => {
    if (mode !== 'snake') return
    const canvas = canvasRef.current
    if (!canvas) return
    let sx = 0
    let sy = 0
    let tracking = false
    const onStart = (e: TouchEvent) => {
      if (phaseRef.current !== 'running') return
      const t = e.touches[0]
      if (!t) return
      tracking = true
      sx = t.clientX
      sy = t.clientY
      e.preventDefault() // the board owns the touch while a run is live
    }
    const onMove = (e: TouchEvent) => {
      if (!tracking || phaseRef.current !== 'running') return
      const t = e.touches[0]
      if (!t) return
      const dx = t.clientX - sx
      const dy = t.clientY - sy
      if (Math.max(Math.abs(dx), Math.abs(dy)) >= SWIPE_THRESHOLD) {
        if (Math.abs(dx) >= Math.abs(dy)) steer(dx > 0 ? RIGHT : LEFT)
        else steer(dy > 0 ? DOWN : UP)
        sx = t.clientX // reset so one long drag can chain several turns
        sy = t.clientY
      }
      e.preventDefault()
    }
    const onEnd = () => {
      tracking = false
    }
    canvas.addEventListener('touchstart', onStart, { passive: false })
    canvas.addEventListener('touchmove', onMove, { passive: false })
    canvas.addEventListener('touchend', onEnd)
    return () => {
      canvas.removeEventListener('touchstart', onStart)
      canvas.removeEventListener('touchmove', onMove)
      canvas.removeEventListener('touchend', onEnd)
    }
  }, [mode, steer])

  // ------------------------------------------------------------------
  // run control (event handlers — safe to setState here)
  // ------------------------------------------------------------------

  const startRun = () => {
    if (mode === 'snake') snakeRef.current = makeSnakeRun(SPEEDS[speed])
    else flappyRef.current = makeFlappyRun()
    scoreRef.current = 0
    autoPausedRef.current = false
    setScore(0)
    setNewBest(false)
    setDeathTip(null)
    setPhaseSafe('running')
    // The overlay button that launched the run unmounts with its overlay, so
    // keyboard focus would fall to <body> and the window key handler (which
    // only acts inside the tool root) would go dead. Pull focus onto the
    // canvas — it is tabbable (tabIndex={0}) and already the play surface.
    canvasRef.current?.focus()
  }

  const switchMode = (m: Mode) => {
    if (m === mode) return
    if (m === 'snake') snakeRef.current = makeSnakeRun(SPEEDS[speed])
    else flappyRef.current = makeFlappyRun()
    scoreRef.current = 0
    autoPausedRef.current = false
    setMode(m)
    set({ mode: m }) // picker preference — not the URL hash, which only follows player actions
    writeShareHash(m, speedKeyRef.current)
    setScore(0)
    setNewBest(false)
    setDeathTip(null)
    setPhaseSafe('idle')
  }

  const clearBest = () => {
    clearBestKey(BEST_KEYS[mode])
    setBests((b) => ({ ...b, [mode]: 0 }))
    setNewBest(false)
  }

  const onCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.focus() // so Space/keys land inside the tool afterwards
    if (mode === 'flappy' && phaseRef.current === 'running') flap()
  }

  // D-pad keyboard activation: pointer presses go through onPointerDown;
  // Enter and Space are handled on keydown instead of click, so a focused
  // d-pad button steers for keyboard users without ever double-firing for
  // touch (the pointerdown already preventDefaults, and a keydown never
  // follows a pointer press).
  const onDpadKey = (dir: Vec) => (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      steer(dir)
    }
  }

  const best = bests[mode]
  const showPause = phase === 'running' || phase === 'paused'

  return (
    <div ref={rootRef} className="space-y-4">
      {/* mode picker — two big cards, aria-pressed */}
      <div role="group" aria-label="Pick a game" className="grid grid-cols-2 gap-2">
        {(
          [
            { id: 'snake', name: 'Snake', blurb: 'Grid chases at three speeds', Icon: Worm },
            { id: 'flappy', name: 'Flappy', blurb: 'Tap to dodge the pipes', Icon: Bird },
          ] as const
        ).map(({ id, name, blurb, Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => switchMode(id)}
            aria-pressed={mode === id}
            className={cn(
              'flex items-center gap-3 rounded-xl border p-3 text-left transition-colors',
              mode === id ? 'border-primary bg-primary/10' : 'bg-card hover:bg-muted/50',
            )}
          >
            <Icon className={cn('size-6 shrink-0', mode === id ? 'text-primary' : 'text-muted-foreground')} aria-hidden="true" />
            <span className="min-w-0">
              <span className="block text-sm font-medium">{name}</span>
              <span className="block truncate text-xs text-muted-foreground">{blurb}</span>
            </span>
          </button>
        ))}
      </div>

      <div className="rounded-xl border bg-card p-4 sm:p-5">
        {/* toolbar */}
        <div className="flex flex-wrap items-center gap-2">
          {mode === 'snake' && (
            <Select
              value={speed}
              onValueChange={(v: string) => {
                const next = v as SpeedKey
                setSpeed(next)
                set({ speed: next }) // picker preference
                writeShareHash(modeRef.current, next)
              }}
            >
              <SelectTrigger aria-label="Snake speed" className="w-[150px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="slow">Slow (160 ms)</SelectItem>
                <SelectItem value="normal">Normal (110 ms)</SelectItem>
                <SelectItem value="fast">Fast (75 ms)</SelectItem>
              </SelectContent>
            </Select>
          )}
          <div className="ml-auto flex items-center gap-2">
            {showPause && (
              <Button type="button" variant="outline" size="sm" className="min-h-11 sm:min-h-8" onClick={togglePause}>
                {phase === 'running' ? (
                  <>
                    <Pause className="size-3.5" aria-hidden="true" /> Pause
                  </>
                ) : (
                  <>
                    <Play className="size-3.5" aria-hidden="true" /> Resume
                  </>
                )}
              </Button>
            )}
            <Button type="button" variant="outline" size="sm" className="min-h-11 sm:min-h-8" onClick={startRun}>
              <RotateCcw className="size-3.5" aria-hidden="true" /> Restart
            </Button>
            {best > 0 && (
              <Button type="button" variant="ghost" size="sm" className="min-h-11 sm:min-h-8" onClick={clearBest}>
                <Trophy className="size-3.5" aria-hidden="true" /> Clear best
              </Button>
            )}
          </div>
        </div>

        {/* score region — announced politely as points land */}
        <div role="status" aria-live="polite" className="mt-4 grid grid-cols-2 gap-2">
          <div className="rounded-lg border bg-background px-3 py-2">
            <p className="text-xs text-muted-foreground">Score</p>
            <p className="font-mono text-xl font-semibold tabular-nums">{score}</p>
          </div>
          <div className="rounded-lg border bg-background px-3 py-2">
            <p className="flex items-center gap-1 text-xs text-muted-foreground">
              <Trophy className="size-3" aria-hidden="true" /> Best
            </p>
            <p className="font-mono text-xl font-semibold tabular-nums">{best}</p>
          </div>
        </div>

        {/* board + overlays */}
        <div className="relative mt-4 overflow-hidden rounded-lg border">
          <canvas
            ref={canvasRef}
            tabIndex={0}
            aria-label={
              mode === 'snake'
                ? 'Snake playfield. Use arrow keys, WASD, swipe or the d-pad to steer.'
                : 'Flappy playfield. Tap, click or press Space to flap.'
            }
            onPointerDown={onCanvasPointerDown}
            onContextMenu={(e) => e.preventDefault()}
            className="block aspect-[4/3] w-full touch-none select-none outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />

          {phase === 'idle' && (
            <div className="absolute inset-0 z-10 flex items-center justify-center bg-black/55 p-4">
              <Card className="w-full max-w-[250px] gap-3 rounded-xl px-5 py-5 text-center">
                <CardTitle className="text-base">Ready to play</CardTitle>
                <CardDescription>
                  {mode === 'snake'
                    ? 'Arrows, WASD, swipe or the d-pad steer the snake.'
                    : 'Tap, click or press Space to flap between the pipes.'}
                </CardDescription>
                <Button type="button" className="mx-auto min-h-11" onClick={startRun}>
                  <Play className="size-4" aria-hidden="true" /> Start
                </Button>
              </Card>
            </div>
          )}

          {phase === 'paused' && (
            <div className="absolute inset-0 z-10 flex items-center justify-center bg-black/55 p-4">
              <Card className="w-full max-w-[250px] gap-3 rounded-xl px-5 py-5 text-center">
                <CardTitle className="text-base">Paused</CardTitle>
                <CardDescription>The run froze itself: the tab lost focus or you pressed P.</CardDescription>
                <Button type="button" className="mx-auto min-h-11" autoFocus onClick={togglePause}>
                  <Play className="size-4" aria-hidden="true" /> Resume
                </Button>
              </Card>
            </div>
          )}

          {phase === 'over' && (
            <div className="absolute inset-0 z-10 flex items-center justify-center bg-black/55 p-4">
              <Card className="w-full max-w-[250px] gap-2 rounded-xl px-5 py-5 text-center">
                <CardTitle className="text-base">Game over: score {score}, best {best}</CardTitle>
                {deathTip && <p className="text-sm text-muted-foreground">{deathTip}</p>}
                {newBest && <p className="text-sm font-semibold text-primary">New best!</p>}
                <Button type="button" className="mx-auto min-h-11" autoFocus onClick={startRun}>
                  <RotateCcw className="size-4" aria-hidden="true" /> Restart
                </Button>
              </Card>
            </div>
          )}

          {phase === 'won' && (
            <div className="absolute inset-0 z-10 flex items-center justify-center bg-black/55 p-4">
              <Card className="w-full max-w-[250px] gap-2 rounded-xl px-5 py-5 text-center">
                <CardTitle className="text-base">Board filled. Perfect run! Score {score}, best {best}</CardTitle>
                {newBest && <p className="text-sm font-semibold text-primary">New best!</p>}
                <Button type="button" className="mx-auto min-h-11" autoFocus onClick={startRun}>
                  <RotateCcw className="size-4" aria-hidden="true" /> Play again
                </Button>
              </Card>
            </div>
          )}
        </div>

        <p className="mt-2 text-xs text-muted-foreground">
          {mode === 'snake' ? (
            <>
              Arrow keys or <kbd className="rounded border bg-muted px-1 font-mono text-[10px]">WASD</kbd> steer, swipe
              on the board works on touch, and <kbd className="rounded border bg-muted px-1 font-mono text-[10px]">P</kbd>{' '}
              pauses.
            </>
          ) : (
            <>
              Tap, click or <kbd className="rounded border bg-muted px-1 font-mono text-[10px]">Space</kbd> flaps, and{' '}
              <kbd className="rounded border bg-muted px-1 font-mono text-[10px]">P</kbd> pauses.
            </>
          )}
        </p>

        {/* on-screen d-pad — coarse pointers only (deferred probe) */}
        {mode === 'snake' && showDpad && (
          <div role="group" aria-label="Snake d-pad" className="mx-auto mt-3 grid w-max grid-cols-3 gap-1.5">
            <span />
            <button
              type="button"
              aria-label="Snake up"
              onPointerDown={(e) => {
                e.preventDefault()
                steer(UP)
              }}
              onKeyDown={onDpadKey(UP)}
              className="flex size-11 touch-none select-none items-center justify-center rounded-lg border bg-background shadow-sm active:bg-muted"
            >
              <ChevronUp className="size-5" aria-hidden="true" />
            </button>
            <span />
            <button
              type="button"
              aria-label="Snake left"
              onPointerDown={(e) => {
                e.preventDefault()
                steer(LEFT)
              }}
              onKeyDown={onDpadKey(LEFT)}
              className="flex size-11 touch-none select-none items-center justify-center rounded-lg border bg-background shadow-sm active:bg-muted"
            >
              <ChevronLeft className="size-5" aria-hidden="true" />
            </button>
            <button
              type="button"
              aria-label="Snake down"
              onPointerDown={(e) => {
                e.preventDefault()
                steer(DOWN)
              }}
              onKeyDown={onDpadKey(DOWN)}
              className="flex size-11 touch-none select-none items-center justify-center rounded-lg border bg-background shadow-sm active:bg-muted"
            >
              <ChevronDown className="size-5" aria-hidden="true" />
            </button>
            <button
              type="button"
              aria-label="Snake right"
              onPointerDown={(e) => {
                e.preventDefault()
                steer(RIGHT)
              }}
              onKeyDown={onDpadKey(RIGHT)}
              className="flex size-11 touch-none select-none items-center justify-center rounded-lg border bg-background shadow-sm active:bg-muted"
            >
              <ChevronRight className="size-5" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>

      <PrivacyStrip detail="Two classics, no accounts. Best scores and your last picker choices live in this browser only (sow-arcade-*-best and sow-arcade-settings-v1); there is no leaderboard because there is no server." />
    </div>
  )
}
