'use client'

// Mind Map Maker — an outline becomes a map: type indented lines, or build
// node by node (select a node, add a child, drag it anywhere). Horizontal
// tree layout with manual drag overrides, branch colors, SVG/PNG export and
// JSON persistence in localStorage. No canvas library, no server — one SVG
// element doing honest work.

import { useCallback, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { Download, FileImage, ListTree, Plus, RotateCcw, Trash2, Undo2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { useIsDark } from '@/components/platform/theme'

interface Node {
  id: string
  label: string
  parentId: string | null
  color: string
  /** manual drag position (layout coordinates) — wins over auto-layout */
  mx?: number
  my?: number
}

const BRANCH_COLORS = [
  '#0f766e', // teal-700 (the hub green's family)
  '#b45309', // amber-700
  '#be185d', // pink-700
  '#4d7c0f', // lime-700
  '#7c3aed', // violet-600
  '#0e7490', // cyan-700
  '#c2410c', // orange-700
  '#1d4ed8', // blue-700 — used sparingly, it is a brand-adjacent blue
]

const LS_KEY = 'sow-mindmap-v1'
const ROW_H = 38
const ROW_GAP = 10
const COL_W = 64

const SAMPLE: Node[] = (() => {
  const mk = (id: string, label: string, parentId: string | null, color: string): Node => ({
    id, label, parentId, color,
  })
  return [
    mk('r', 'Product launch', null, BRANCH_COLORS[0]),
    mk('c1', 'Marketing', 'r', BRANCH_COLORS[1]),
    mk('c1a', 'Teaser posts', 'c1', BRANCH_COLORS[1]),
    mk('c1b', 'Press note', 'c1', BRANCH_COLORS[1]),
    mk('c2', 'Build', 'r', BRANCH_COLORS[2]),
    mk('c2a', 'Landing page', 'c2', BRANCH_COLORS[2]),
    mk('c2b', 'Payment test', 'c2', BRANCH_COLORS[2]),
    mk('c3', 'Support ready', 'r', BRANCH_COLORS[3]),
  ]
})()

interface Stored { nodes: Node[] }

function loadNodes(): Node[] | null {
  try {
    const raw = window.localStorage.getItem(LS_KEY)
    if (raw) {
      const p = JSON.parse(raw) as Stored
      if (Array.isArray(p.nodes) && p.nodes.length > 0) return p.nodes
    }
  } catch {
    /* ignore */
  }
  return null
}

// House store shape: server snapshot is the sample map (SSR and a fresh
// client agree), the client snapshot reads real storage after hydration.
// `persist: false` keeps drag frames off the disk — only the released state
// and the real commits write through. Cross-tab 'storage' events drop the
// cache before notifying (see subscribeMm): the next read re-parses what the
// other tab wrote instead of React bailing out on the stale object.
let mmCache: Node[] | null = null
const mmListeners = new Set<() => void>()

function readMm(): Node[] {
  if (mmCache) return mmCache
  mmCache = loadNodes() ?? SAMPLE
  return mmCache
}

function writeMm(next: Node[], persist: boolean) {
  mmCache = next
  if (persist) {
    try {
      window.localStorage.setItem(LS_KEY, JSON.stringify({ nodes: next }))
    } catch {
      /* storage full or blocked — the tab still works */
    }
  }
  for (const l of mmListeners) l()
}

function subscribeMm(listener: () => void) {
  mmListeners.add(listener)
  // A 'storage' event reaches this tab only when ANOTHER tab wrote the key:
  // invalidate the cache so getSnapshot does a fresh read, then notify.
  const onStorage = () => {
    mmCache = null
    listener()
  }
  window.addEventListener('storage', onStorage)
  return () => {
    mmListeners.delete(listener)
    window.removeEventListener('storage', onStorage)
  }
}

/** Text width via canvas measureText — honest node boxes, no font guessing. */
let measureCtx: CanvasRenderingContext2D | null = null
function textWidth(label: string): number {
  if (typeof document === 'undefined') return label.length * 7
  if (!measureCtx) {
    const c = document.createElement('canvas')
    measureCtx = c.getContext('2d')
  }
  if (!measureCtx) return label.length * 7
  measureCtx.font = '600 13px ui-sans-serif, system-ui, sans-serif'
  return measureCtx.measureText(label).width
}

interface Laid {
  node: Node
  x: number
  y: number
  w: number
}

/** Horizontal tidy tree: leaves stack in rows, an internal node centers on
 *  its children's band, depth sets the column. Manual drags (mx/my) win over
 *  the computed spot; the rest keeps flowing. */
function layout(nodes: Node[]): { placed: Laid[]; box: { x: number; y: number; w: number; h: number } } {
  const byParent = new Map<string, Node[]>()
  let root: Node | null = null
  for (const n of nodes) {
    if (n.parentId === null) root = n
    else {
      const list = byParent.get(n.parentId) ?? []
      list.push(n)
      byParent.set(n.parentId, list)
    }
  }
  const placed = new Map<string, { x: number; y: number; w: number }>()
  let cursorY = 0

  const wOf = (n: Node) => Math.min(260, Math.max(96, textWidth(n.label) + 30))

  const place = (n: Node, depth: number): void => {
    if (n.mx !== undefined && n.my !== undefined) {
      placed.set(n.id, { x: n.mx, y: n.my, w: wOf(n) })
      for (const k of byParent.get(n.id) ?? []) place(k, depth + 1)
      return
    }
    const kids = byParent.get(n.id) ?? []
    if (kids.length === 0) {
      placed.set(n.id, { x: depth * 280, y: cursorY + ROW_H / 2, w: wOf(n) })
      cursorY += ROW_H + ROW_GAP
      return
    }
    for (const k of kids) place(k, depth + 1)
    const ys = kids.map((k) => placed.get(k.id)!.y)
    placed.set(n.id, { x: depth * 280, y: (Math.min(...ys) + Math.max(...ys)) / 2, w: wOf(n) })
  }
  if (root) place(root, 0)

  const list: Laid[] = nodes
    .filter((n) => placed.has(n.id))
    .map((n) => {
      const p = placed.get(n.id)!
      return { node: n, x: p.x, y: p.y, w: p.w }
    })
  // orphans (parent deleted mid-flight) still render, docked to the bottom
  for (const n of nodes) {
    if (!placed.has(n.id)) {
      list.push({ node: n, x: 280, y: cursorY + ROW_H / 2, w: wOf(n) })
      cursorY += ROW_H + ROW_GAP
    }
  }

  const xs = list.map((l) => l.x)
  const ys = list.map((l) => l.y - ROW_H / 2)
  const rights = list.map((l) => l.x + l.w)
  const box = {
    x: Math.min(0, ...xs) - 24,
    y: Math.min(0, ...ys) - 24,
    w: Math.max(400, ...rights) - Math.min(0, ...xs) + 48,
    h: Math.max(200, ...ys.map((v) => v + ROW_H)) - Math.min(0, ...ys) + 48,
  }
  return { placed: list, box }
}

/** Indented outline → tree. One space or one tab = one level. */
function outlineToNodes(text: string): Node[] {
  const lines = text.split('\n').map((l) => l.replace(/\r/g, '')).filter((l) => l.trim())
  if (lines.length === 0) return []
  const nodes: Node[] = []
  const stack: Array<{ depth: number; id: string }> = []
  let n = 0
  const colorFor = (depth: number) => (depth <= 1 ? BRANCH_COLORS[0] : BRANCH_COLORS[(depth - 1) % (BRANCH_COLORS.length - 1) + 1])
  for (const line of lines) {
    // a tab or a two-space step is one level — the two conventions people
    // actually paste meet at the same depth
    const raw = line.replace(/\t/g, '  ')
    const spaces = (raw.match(/^(\s*)/)?.[1].length ?? 0)
    const depth = Math.min(6, Math.round(spaces / 2))
    const label = line.trim().slice(0, 80)
    const id = `n${Date.now().toString(36)}-${n++}`
    while (stack.length > 0 && stack[stack.length - 1].depth >= depth) stack.pop()
    const parentId = stack.length === 0 ? null : stack[stack.length - 1].id
    nodes.push({ id, label, parentId, color: parentId === null ? BRANCH_COLORS[0] : colorFor(depth) })
    stack.push({ depth, id })
  }
  // exactly one root
  if (nodes.length > 1 && nodes[0].parentId === null) {
    for (let i = 1; i < nodes.length; i++) {
      if (nodes[i].parentId === null) nodes[i].parentId = nodes[0].id
    }
  }
  return nodes
}

export function MindMapTool() {
  const nodes = useSyncExternalStore(subscribeMm, readMm, () => SAMPLE)
  const [selected, setSelected] = useState<string | null>(null)
  const [labelDraft, setLabelDraft] = useState('')
  const [outlineOpen, setOutlineOpen] = useState(false)
  const [outlineText, setOutlineText] = useState('')
  const svgRef = useRef<SVGSVGElement | null>(null)
  const dragRef = useRef<{ id: string; dx: number; dy: number } | null>(null)
  // id of the node in an open keyboard-nudge burst (its pre-move state is
  // already on the undo stack); null means no burst
  const nudgeRef = useRef<string | null>(null)
  const snapshotRef = useRef<Node[] | null>(null)
  const undoRef = useRef<Node[][]>([])
  const [undoLen, setUndoLen] = useState(0)
  // R31: theme-aware ink, chart-maker style — the dotted canvas flips with the
  // theme, so node pills, text and the selection ring resolve real hexes at
  // draw time (never CSS variables: exports serialize the live SVG verbatim).
  const isDark = useIsDark()
  const ink = isDark
    ? { pill: '#232323', text: '#e7e5e4', selection: '#1cab8d' }
    : { pill: '#ffffff', text: '#111827', selection: '#0f766e' }

  const commit = useCallback((next: Node[]) => {
    undoRef.current = [...undoRef.current.slice(-24), nodes]
    setUndoLen(undoRef.current.length)
    writeMm(next, true)
  }, [nodes])

  const selectedNode = nodes.find((n) => n.id === selected) ?? null

  const select = useCallback((n: Node | null) => {
    nudgeRef.current = null // a fresh selection ends any keyboard-nudge burst
    setSelected(n?.id ?? null)
    setLabelDraft(n?.label ?? '')
  }, [])

  const addChild = useCallback(() => {
    const parent = selectedNode ?? nodes.find((n) => n.parentId === null) ?? nodes[0]
    if (!parent) return
    const siblings = nodes.filter((n) => n.parentId === parent.id)
    const color = parent.parentId === null
      ? BRANCH_COLORS[siblings.length % BRANCH_COLORS.length]
      : parent.color
    const node: Node = {
      id: `n${Date.now().toString(36)}`,
      label: 'New idea',
      parentId: parent.id,
      color,
    }
    commit([...nodes, node])
    select(node)
  }, [nodes, selectedNode, commit, select])

  const deleteNode = useCallback(() => {
    if (!selectedNode) return
    const doomed = new Set<string>([selectedNode.id])
    let grew = true
    while (grew) {
      grew = false
      for (const n of nodes) {
        if (n.parentId && doomed.has(n.parentId) && !doomed.has(n.id)) {
          doomed.add(n.id)
          grew = true
        }
      }
    }
    commit(nodes.filter((n) => !doomed.has(n.id)))
    select(null)
  }, [nodes, selectedNode, commit, select])

  const rename = useCallback(() => {
    if (!selectedNode) return
    const label = labelDraft.trim().slice(0, 80)
    if (!label) return
    commit(nodes.map((n) => (n.id === selectedNode.id ? { ...n, label, mx: undefined, my: undefined } : n)))
  }, [nodes, selectedNode, labelDraft, commit])

  const tidy = useCallback(() => {
    commit(nodes.map((n) => ({ ...n, mx: undefined, my: undefined })))
  }, [nodes, commit])

  const undo = useCallback(() => {
    const last = undoRef.current.pop()
    setUndoLen(undoRef.current.length)
    if (last) {
      writeMm(last, true)
      select(null)
    }
  }, [select])

  const applyOutline = useCallback(() => {
    const next = outlineToNodes(outlineText)
    if (next.length === 0) return
    commit(next)
    setOutlineOpen(false)
    setOutlineText('')
    select(null)
  }, [outlineText, commit, select])

  /* ------------------------------------------------------ pointer drag */
  const onPointerDown = useCallback((e: React.PointerEvent, id: string) => {
    if (!svgRef.current) return
    const pt = svgRef.current.createSVGPoint()
    pt.x = e.clientX
    pt.y = e.clientY
    const ctm = svgRef.current.getScreenCTM()
    if (!ctm) return
    const local = pt.matrixTransform(ctm.inverse())
    const cur = nodes.find((n) => n.id === id)
    const laid = layout(nodes).placed.find((l) => l.node.id === id)
    if (!laid || !cur) return
    const cx = cur.mx ?? laid.x
    const cy = cur.my ?? laid.y
    snapshotRef.current = nodes
    dragRef.current = { id, dx: local.x - cx, dy: local.y - cy }
    setSelected(id)
    setLabelDraft(cur.label)
    ;(e.target as Element).setPointerCapture?.(e.pointerId)
  }, [nodes])

  const onPointerMove = useCallback((e: React.PointerEvent) => {
    const drag = dragRef.current
    if (!drag || !svgRef.current) return
    const pt = svgRef.current.createSVGPoint()
    pt.x = e.clientX
    pt.y = e.clientY
    const ctm = svgRef.current.getScreenCTM()
    if (!ctm) return
    const local = pt.matrixTransform(ctm.inverse())
    writeMm(
      nodes.map((n) =>
        n.id === drag.id ? { ...n, mx: Math.round(local.x - drag.dx), my: Math.round(local.y - drag.dy) } : n,
      ),
      false, // drag frames stay off the disk; pointer-up persists
    )
  }, [nodes])

  const onPointerUp = useCallback(() => {
    const drag = dragRef.current
    const snapshot = snapshotRef.current
    if (drag && snapshot) {
      const moved = nodes.find((n) => n.id === drag.id)
      const before = snapshot.find((n) => n.id === drag.id)
      if (moved && before && (moved.mx !== before.mx || moved.my !== before.my)) {
        undoRef.current = [...undoRef.current.slice(-24), snapshot]
        setUndoLen(undoRef.current.length)
      }
      writeMm(nodes, true)
    }
    dragRef.current = null
    snapshotRef.current = null
  }, [nodes])

  /* ------------------------------------------------------ keyboard move */
  // Arrow keys nudge the focused node with pointer-drag semantics: a manual
  // mx/my position that wins over auto-layout, Undo restores the pre-burst
  // position. Shift gives a finer step. Escape deselects.
  const nudge = useCallback((id: string, dx: number, dy: number) => {
    const node = nodes.find((n) => n.id === id)
    const laid = layout(nodes).placed.find((l) => l.node.id === id)
    if (!node || !laid) return
    if (nudgeRef.current !== id) {
      undoRef.current = [...undoRef.current.slice(-24), nodes]
      setUndoLen(undoRef.current.length)
      nudgeRef.current = id
    }
    const cx = node.mx ?? laid.x
    const cy = node.my ?? laid.y
    writeMm(
      nodes.map((n) => (n.id === id ? { ...n, mx: Math.round(cx + dx), my: Math.round(cy + dy) } : n)),
      true,
    )
  }, [nodes])

  const onNodeKeyDown = useCallback((e: React.KeyboardEvent<SVGGElement>, id: string) => {
    const step = e.shiftKey ? 1 : 10
    const d =
      e.key === 'ArrowLeft' ? [-step, 0]
      : e.key === 'ArrowRight' ? [step, 0]
      : e.key === 'ArrowUp' ? [0, -step]
      : e.key === 'ArrowDown' ? [0, step]
      : null
    if (d) {
      e.preventDefault()
      nudge(id, d[0], d[1])
    } else if (e.key === 'Escape') {
      e.preventDefault()
      e.currentTarget.blur()
      select(null)
    }
  }, [nudge, select])

  /* ---------------------------------------------------------- exports */
  const svgMarkup = useCallback((): string | null => {
    if (!svgRef.current) return null
    const { box } = layout(nodes)
    const clone = svgRef.current.cloneNode(true) as SVGSVGElement
    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg')
    clone.setAttribute('viewBox', `${box.x} ${box.y} ${box.w} ${box.h}`)
    clone.setAttribute('width', String(Math.round(box.w)))
    clone.setAttribute('height', String(Math.round(box.h)))
    clone.setAttribute('style', 'background:#ffffff')
    // drop interaction hints — the file is the artifact
    clone.querySelectorAll('[data-select]').forEach((el) => el.removeAttribute('data-select'))
    clone.querySelectorAll('[tabindex]').forEach((el) => el.removeAttribute('tabindex'))
    return new XMLSerializer().serializeToString(clone)
  }, [nodes])

  const exportSvg = useCallback(() => {
    const svg = svgMarkup()
    if (svg) downloadBlob(new Blob([svg], { type: 'image/svg+xml' }), 'mind-map.svg')
  }, [svgMarkup])

  const exportPng = useCallback(() => {
    const svg = svgMarkup()
    if (!svg) return
    const img = new Image()
    const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }))
    img.onload = () => {
      const scale = 2
      const canvas = document.createElement('canvas')
      canvas.width = img.width * scale
      canvas.height = img.height * scale
      const ctx = canvas.getContext('2d')
      if (ctx) {
        ctx.fillStyle = '#ffffff'
        ctx.fillRect(0, 0, canvas.width, canvas.height)
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
        canvas.toBlob((blob) => {
          if (blob) downloadBlob(blob, 'mind-map.png')
        }, 'image/png')
      }
      URL.revokeObjectURL(url)
    }
    img.onerror = () => URL.revokeObjectURL(url)
    img.src = url
  }, [svgMarkup])

  const { placed, box } = useMemo(() => layout(nodes), [nodes])

  const root = nodes.find((n) => n.parentId === null)
  const nodeById = new Map(nodes.map((n) => [n.id, n]))

  return (
    <div>
      {/* ------------------------------------------------------ toolbar */}
      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" className="h-9 gap-1.5" onClick={addChild} disabled={!root}>
          <Plus className="size-4" aria-hidden="true" /> Add child
        </Button>
        <Button size="sm" variant="outline" className="h-9 gap-1.5" onClick={deleteNode} disabled={!selectedNode || selectedNode.parentId === null}>
          <Trash2 className="size-4" aria-hidden="true" /> Delete
        </Button>
        <Button size="sm" variant="outline" className="h-9 gap-1.5" onClick={tidy}>
          <RotateCcw className="size-4" aria-hidden="true" /> Tidy layout
        </Button>
        <Button size="sm" variant="outline" className="h-9 gap-1.5" onClick={undo} disabled={undoLen === 0}>
          <Undo2 className="size-4" aria-hidden="true" /> Undo
        </Button>
        <Button size="sm" variant="outline" className="h-9 gap-1.5" onClick={() => setOutlineOpen((o) => !o)} aria-expanded={outlineOpen}>
          <ListTree className="size-4" aria-hidden="true" /> Outline → map
        </Button>
        <Button size="sm" variant="ghost" className="h-9 text-muted-foreground" onClick={() => commit(SAMPLE)}>
          Sample map
        </Button>
        <span className="ml-auto flex gap-2">
          <Button size="sm" variant="outline" className="h-9 gap-1.5" onClick={exportSvg} disabled={!root}>
            <Download className="size-4" aria-hidden="true" /> SVG
          </Button>
          <Button size="sm" variant="outline" className="h-9 gap-1.5" onClick={exportPng} disabled={!root}>
            <FileImage className="size-4" aria-hidden="true" /> PNG
          </Button>
        </span>
      </div>

      {outlineOpen && (
        <div className="mt-4 rounded-xl border bg-card p-4 sm:p-5">
          <Label htmlFor="mm-outline" className="text-sm font-semibold">Paste an outline (indentation = depth)</Label>
          <Textarea
            id="mm-outline"
            value={outlineText}
            onChange={(e) => setOutlineText(e.target.value)}
            rows={7}
            className="mt-2 font-mono text-sm"
            placeholder={'Product launch\n  Marketing\n    Teaser posts\n    Press note\n  Build\n    Landing page\n  Support ready'}
            aria-label="Outline text"
          />
          <div className="mt-3 flex gap-2">
            <Button size="sm" className="h-9" onClick={applyOutline} disabled={!outlineText.trim()}>Build the map</Button>
            <Button size="sm" variant="ghost" className="h-9" onClick={() => setOutlineOpen(false)}>Cancel</Button>
          </div>
        </div>
      )}

      {selectedNode && (
        <div className="mt-4 flex flex-wrap items-end gap-2 rounded-xl border bg-card p-4">
          <div className="min-w-56 flex-1">
            <Label htmlFor="mm-label" className="text-xs font-medium text-muted-foreground">
              Selected node ({nodeById.get(selectedNode.parentId ?? '')?.label ?? 'root'})
            </Label>
            <Input
              id="mm-label"
              value={labelDraft}
              onChange={(e) => setLabelDraft(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') rename() }}
              className="mt-1.5"
              aria-label="Node label"
            />
          </div>
          <Button size="sm" className="h-9" onClick={rename}>Rename</Button>
          <Button size="sm" variant="outline" className="h-9 gap-1.5" onClick={addChild}>
            <Plus className="size-4" aria-hidden="true" /> Child
          </Button>
          <span className="text-xs text-muted-foreground">Drag nodes to rearrange — the layout keeps the rest.</span>
        </div>
      )}

      {/* ------------------------------------------------------ the map */}
      <div className="mt-4 overflow-auto rounded-xl border bg-[radial-gradient(circle_at_1px_1px,hsl(var(--border))_1px,transparent_0)] [background-size:16px_16px]">
        <svg
          ref={svgRef}
          viewBox={`${box.x} ${box.y} ${Math.max(560, box.w)} ${Math.max(320, box.h)}`}
          className="h-auto w-full min-w-[560px] touch-none select-none"
          role="group"
          aria-label="Mind map canvas"
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
        >
          {/* edges first */}
          {placed.map((l) => {
            if (l.node.parentId === null) return null
            const p = placed.find((q) => q.node.id === l.node.parentId)
            if (!p) return null
            const x1 = p.x + p.w
            const y1 = p.y + ROW_H / 2
            const x2 = l.x
            const y2 = l.y + ROW_H / 2
            const mid = (x1 + x2) / 2
            return (
              <path
                key={`e-${l.node.id}`}
                d={`M ${x1} ${y1} C ${mid} ${y1}, ${mid} ${y2}, ${x2} ${y2}`}
                fill="none"
                stroke={l.node.color}
                strokeWidth={2}
                opacity={0.55}
              />
            )
          })}
          {/* nodes */}
          {placed.map((l) => {
            const isSel = selected === l.node.id
            const isRoot = l.node.parentId === null
            return (
              <g
                key={l.node.id}
                transform={`translate(${l.x}, ${l.y})`}
                tabIndex={0}
                role="button"
                aria-label={l.node.label}
                aria-pressed={isSel}
                onPointerDown={(e) => onPointerDown(e, l.node.id)}
                onFocus={() => { if (selected !== l.node.id) select(l.node) }}
                onBlur={() => { nudgeRef.current = null }}
                onKeyDown={(e) => onNodeKeyDown(e, l.node.id)}
                style={{ cursor: 'grab' }}
              >
                <rect
                  width={l.w}
                  height={ROW_H}
                  rx={isRoot ? 19 : 12}
                  fill={isRoot ? l.node.color : ink.pill}
                  stroke={isRoot ? l.node.color : l.node.color}
                  strokeWidth={isSel ? 3 : isRoot ? 0 : 1.5}
                  opacity={isRoot ? 1 : 0.95}
                />
                <text
                  x={l.w / 2}
                  y={ROW_H / 2 + 4.5}
                  textAnchor="middle"
                  fontSize={13}
                  fontWeight={isRoot ? 700 : 600}
                  fill={isRoot ? '#ffffff' : ink.text}
                  style={{ pointerEvents: 'none', fontFamily: 'ui-sans-serif, system-ui, sans-serif' }}
                >
                  {l.node.label.length > 34 ? `${l.node.label.slice(0, 33)}…` : l.node.label}
                </text>
                {isSel && <rect width={l.w} height={ROW_H} rx={isRoot ? 19 : 12} fill="transparent" data-select="1" stroke={ink.selection} strokeOpacity={0.35} strokeWidth={7} />}
              </g>
            )
          })}
        </svg>
      </div>

      {/* role="status": the node count changes while editing, so assistive
          tech should announce the update (aria-live="polite" implied). */}
      <p role="status" className="mt-3 text-xs leading-relaxed text-muted-foreground">
        {nodes.length} nodes · the map auto-saves to this browser on every change. Export the SVG for
        crisp docs, the PNG for slides — both generated right here.
      </p>

      <PrivacyStrip detail="The map lives in this browser's localStorage and exports are generated on this device — outline, labels and drags never touch a server." />
    </div>
  )
}
