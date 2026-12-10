'use client'

// Diagram & Flowchart Maker — boxes, diamonds and arrows on one SVG, drawn by
// hand or tidied by algorithm. Connect mode: click source, click target, the
// arrow appears (labelable for the yes/no branches). Drag anything anywhere,
// or nudge the focused shape with the arrow keys; Tidy restores layered
// order; Undo covers the last 24 moves; auto-save in localStorage; exports
// are honest SVG / 2x PNG rendered on this device.

import { useCallback, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { Download, FileImage, Link2, Plus, RotateCcw, Trash2, Undo2, X } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { useIsDark } from '@/components/platform/theme'

type NodeType = 'start' | 'process' | 'decision' | 'end'

interface FNode {
  id: string
  label: string
  type: NodeType
  x: number // center
  y: number // center
}

interface FEdge {
  id: string
  from: string
  to: string
  label: string
}

interface Stored {
  nodes: FNode[]
  edges: FEdge[]
}

const LS_KEY = 'sow-flowchart-v1'

const SAMPLE: Stored = {
  nodes: [
    { id: 'n1', label: 'Customer order', type: 'start', x: 60, y: 40 },
    { id: 'n2', label: 'Item in stock?', type: 'decision', x: 60, y: 150 },
    { id: 'n3', label: 'Pack & ship', type: 'process', x: 260, y: 150 },
    { id: 'n4', label: 'Restock from supplier', type: 'process', x: 60, y: 280 },
    { id: 'n5', label: 'Order delivered', type: 'end', x: 260, y: 270 },
  ],
  edges: [
    { id: 'e1', from: 'n1', to: 'n2', label: '' },
    { id: 'e2', from: 'n2', to: 'n3', label: 'yes' },
    { id: 'e3', from: 'n2', to: 'n4', label: 'no' },
    { id: 'e4', from: 'n4', to: 'n2', label: '' },
    { id: 'e5', from: 'n3', to: 'n5', label: '' },
  ],
}

function load(): Stored | null {
  try {
    const raw = window.localStorage.getItem(LS_KEY)
    if (raw) {
      const p = JSON.parse(raw) as Stored
      if (Array.isArray(p.nodes) && p.nodes.length > 0) return { nodes: p.nodes, edges: Array.isArray(p.edges) ? p.edges : [] }
    }
  } catch {
    /* ignore */
  }
  return null
}

let cache: Stored | null = null
const listeners = new Set<() => void>()

function read(): Stored {
  if (cache) return cache
  cache = load() ?? SAMPLE
  return cache
}

function write(next: Stored, persist: boolean) {
  cache = next
  if (persist) {
    try {
      window.localStorage.setItem(LS_KEY, JSON.stringify(next))
    } catch {
      /* storage full or blocked — the tab still works */
    }
  }
  for (const l of listeners) l()
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  // A 'storage' event reaches this tab only when ANOTHER tab wrote this
  // diagram: invalidate the cache so getSnapshot does a fresh read, then
  // notify. Without the invalidation React bails out on the stale object —
  // the other tab's change never renders, and this tab's next write would
  // persist its stale snapshot over their change.
  const onStorage = () => {
    cache = null
    listener()
  }
  window.addEventListener('storage', onStorage)
  return () => {
    listeners.delete(listener)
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

const NODE_H = 44
const DIA_H = 72

function nodeW(n: FNode): number {
  const t = Math.min(190, Math.max(110, textWidth(n.label) + 34))
  return n.type === 'decision' ? Math.max(150, t + 40) : t
}

function halfExtents(n: FNode): { hx: number; hy: number } {
  if (n.type === 'decision') return { hx: nodeW(n) / 2, hy: DIA_H / 2 }
  return { hx: nodeW(n) / 2, hy: NODE_H / 2 }
}

/** Where the straight line from a's center toward b's center crosses a's box. */
function boundary(from: FNode, toward: FNode): { x: number; y: number } {
  const dx = toward.x - from.x
  const dy = toward.y - from.y
  const { hx, hy } = halfExtents(from)
  const tx = dx !== 0 ? hx / Math.abs(dx) : Infinity
  const ty = dy !== 0 ? hy / Math.abs(dy) : Infinity
  const t = Math.min(tx, ty)
  return { x: from.x + dx * t, y: from.y + dy * t }
}

const TYPE_OPTIONS: Array<{ id: NodeType; label: string }> = [
  { id: 'process', label: 'Process box' },
  { id: 'decision', label: 'Decision diamond' },
  { id: 'start', label: 'Start pill' },
  { id: 'end', label: 'End pill' },
]

const TYPE_LABEL: Record<NodeType, string> = {
  start: 'Start',
  process: 'Process',
  decision: 'Decision',
  end: 'End',
}

/** Every ink color the on-screen diagram draws with — real hexes per theme
 *  (chart-maker's approach): the dotted canvas flips with the theme, and the
 *  SVG/PNG export clones the live element, so exports carry the same ink. */
type Ink = {
  edge: string
  shapeStroke: string
  processFill: string
  decisionFill: string
  selection: string
  chipFill: string
  chipStroke: string
  chipText: string
  nodeText: string
}

function shapeFor(n: FNode, w: number, selected: boolean, ink: Ink) {
  const stroke = selected ? { stroke: ink.selection, strokeWidth: 3 } : { stroke: ink.shapeStroke, strokeWidth: 1.5 }
  if (n.type === 'decision') {
    return { kind: 'polygon' as const, points: `${n.x},${n.y - DIA_H / 2} ${n.x + w / 2},${n.y} ${n.x},${n.y + DIA_H / 2} ${n.x - w / 2},${n.y}`, fill: ink.decisionFill, ...stroke }
  }
  if (n.type === 'start' || n.type === 'end') {
    const fill = n.type === 'start' ? '#0f766e' : '#134e4a'
    return { kind: 'rect' as const, rx: NODE_H / 2, fill, stroke: fill, strokeWidth: 0, noStroke: true }
  }
  return { kind: 'rect' as const, rx: 10, fill: ink.processFill, ...stroke }
}

export function FlowchartMakerTool() {
  const state = useSyncExternalStore(subscribe, read, () => SAMPLE)
  const [selected, setSelected] = useState<string | null>(null)
  const [selectedEdge, setSelectedEdge] = useState<string | null>(null)
  const [labelDraft, setLabelDraft] = useState('')
  const [edgeLabelDraft, setEdgeLabelDraft] = useState('')
  const [newType, setNewType] = useState<NodeType>('process')
  const [connectMode, setConnectMode] = useState(false)
  const [linkFrom, setLinkFrom] = useState<string | null>(null)
  const svgRef = useRef<SVGSVGElement | null>(null)
  const dragRef = useRef<{ id: string; dx: number; dy: number } | null>(null)
  // id of the node in an open keyboard-nudge burst (its pre-move state is
  // already on the undo stack); null means no burst
  const nudgeRef = useRef<string | null>(null)
  const snapshotRef = useRef<Stored | null>(null)
  const undoRef = useRef<Stored[]>([])
  const [undoLen, setUndoLen] = useState(0)
  const placeCount = useRef(0)
  // Light/dark ink pairs for the on-screen render; isDark avoids shadowing the
  // per-node `dark` ("this node is a dark pill") flag inside the render map.
  const isDark = useIsDark()
  const ink: Ink = isDark
    ? {
        edge: '#8a8f98',
        shapeStroke: '#8a8f98',
        processFill: '#232323',
        decisionFill: '#422006',
        selection: '#1cab8d',
        chipFill: '#232323',
        chipStroke: '#57534e',
        chipText: '#e7e5e4',
        nodeText: '#e7e5e4',
      }
    : {
        edge: '#475569',
        shapeStroke: '#334155',
        processFill: '#ffffff',
        decisionFill: '#fefce8',
        selection: '#0f766e',
        chipFill: '#ffffff',
        chipStroke: '#d6d3d1',
        chipText: '#334155',
        nodeText: '#111827',
      }

  const commit = useCallback(
    (next: Stored) => {
      undoRef.current = [...undoRef.current.slice(-24), state]
      setUndoLen(undoRef.current.length)
      write(next, true)
    },
    [state],
  )

  const undo = useCallback(() => {
    const last = undoRef.current.pop()
    setUndoLen(undoRef.current.length)
    if (last) {
      write(last, true)
      setSelected(null)
      setSelectedEdge(null)
      setLinkFrom(null)
    }
  }, [])

  const selNode = state.nodes.find((n) => n.id === selected) ?? null
  const selEdge = state.edges.find((e) => e.id === selectedEdge) ?? null

  const select = useCallback((n: FNode | null) => {
    setSelected(n?.id ?? null)
    setLabelDraft(n?.label ?? '')
    setSelectedEdge(null)
    setEdgeLabelDraft('')
  }, [])

  const addNode = useCallback(() => {
    const baseY = state.nodes.reduce((m, n) => Math.max(m, n.y), 0)
    const id = `n${Date.now().toString(36)}-${placeCount.current++}`
    const node: FNode = {
      id,
      label: TYPE_LABEL[newType] + ' — rename me',
      type: newType,
      x: 80 + ((placeCount.current * 60) % 240),
      y: baseY + 90,
    }
    commit({ nodes: [...state.nodes, node], edges: state.edges })
    select(node)
  }, [state, newType, commit, select])

  const rename = useCallback(() => {
    if (!selNode) return
    const label = labelDraft.trim().slice(0, 60)
    if (!label) return
    commit({ nodes: state.nodes.map((n) => (n.id === selNode.id ? { ...n, label } : n)), edges: state.edges })
  }, [selNode, labelDraft, state, commit])

  const deleteNode = useCallback(() => {
    if (!selNode) return
    commit({
      nodes: state.nodes.filter((n) => n.id !== selNode.id),
      edges: state.edges.filter((e) => e.from !== selNode.id && e.to !== selNode.id),
    })
    select(null)
  }, [selNode, state, commit, select])

  const deleteEdge = useCallback(() => {
    if (!selEdge) return
    commit({ nodes: state.nodes, edges: state.edges.filter((e) => e.id !== selEdge.id) })
    setSelectedEdge(null)
    setEdgeLabelDraft('')
  }, [selEdge, state, commit])

  const renameEdge = useCallback(() => {
    if (!selEdge) return
    commit({
      nodes: state.nodes,
      edges: state.edges.map((e) => (e.id === selEdge.id ? { ...e, label: edgeLabelDraft.trim().slice(0, 24) } : e)),
    })
  }, [selEdge, edgeLabelDraft, state, commit])

  /** Connect mode click: pick source, then target; the edge appears. */
  const onNodeClick = useCallback(
    (n: FNode) => {
      if (connectMode) {
        if (!linkFrom) {
          setLinkFrom(n.id)
          setSelected(n.id)
          setLabelDraft(n.label)
          return
        }
        if (linkFrom === n.id) {
          setLinkFrom(null)
          return
        }
        const dup = state.edges.some((e) => (e.from === linkFrom && e.to === n.id) || (e.from === n.id && e.to === linkFrom))
        if (!dup) {
          commit({ nodes: state.nodes, edges: [...state.edges, { id: `e${Date.now().toString(36)}`, from: linkFrom, to: n.id, label: '' }] })
        }
        setLinkFrom(null)
        return
      }
      select(n)
    },
    [connectMode, linkFrom, state, commit, select],
  )

  /** Tidy: layered layout — depth by BFS from entry nodes, order by prior y. */
  const tidy = useCallback(() => {
    const { nodes, edges } = state
    if (nodes.length === 0) return
    const incoming = new Map<string, number>()
    for (const n of nodes) incoming.set(n.id, 0)
    for (const e of edges) incoming.set(e.to, (incoming.get(e.to) ?? 0) + 1)
    // entries: start pills first, then anything without incoming edges
    let frontier = nodes.filter((n) => n.type === 'start' || (incoming.get(n.id) ?? 0) === 0).map((n) => n.id)
    const rest = nodes.filter((n) => !frontier.includes(n.id)).map((n) => n.id)
    const depth = new Map<string, number>()
    let d = 0
    for (const id of frontier) depth.set(id, d)
    while (frontier.length > 0 && rest.length > 0) {
      d++
      const nextFrontier: string[] = []
      for (const id of frontier) {
        for (const e of edges) {
          if (e.from === id && !depth.has(e.to) && rest.includes(e.to)) {
            depth.set(e.to, d)
            nextFrontier.push(e.to)
          }
        }
      }
      for (const id of nextFrontier) {
        const i = rest.indexOf(id)
        if (i >= 0) rest.splice(i, 1)
      }
      frontier = nextFrontier
    }
    // anything unreachable docks at the deepest layer
    for (const id of rest) depth.set(id, d + 1)

    const layers = new Map<number, FNode[]>()
    for (const n of nodes) {
      const dd = depth.get(n.id) ?? 0
      const list = layers.get(dd) ?? []
      list.push(n)
      layers.set(dd, list)
    }
    const gapX = 200
    const gapY = 84
    const placed: FNode[] = []
    const maxDepth = Math.max(...layers.keys())
    for (let dd = 0; dd <= maxDepth; dd++) {
      const list = (layers.get(dd) ?? []).sort((a, b) => a.y - b.y || a.x - b.x)
      const colH = list.length * gapY
      list.forEach((n, i) => {
        placed.push({ ...n, x: 90 + dd * gapX, y: 60 + i * gapY - colH / 2 + (list.length > 1 ? colH / 2 : 0) })
      })
    }
    commit({ nodes: placed, edges })
    select(null)
  }, [state, commit, select])

  /* ------------------------------------------------------ pointer drag */
  const localPoint = useCallback((e: React.PointerEvent): { x: number; y: number } | null => {
    if (!svgRef.current) return null
    const pt = svgRef.current.createSVGPoint()
    pt.x = e.clientX
    pt.y = e.clientY
    const ctm = svgRef.current.getScreenCTM()
    if (!ctm) return null
    return pt.matrixTransform(ctm.inverse())
  }, [])

  const onPointerDown = useCallback(
    (e: React.PointerEvent, id: string) => {
      const local = localPoint(e)
      const cur = state.nodes.find((n) => n.id === id)
      if (!local || !cur) return
      snapshotRef.current = state
      dragRef.current = { id, dx: local.x - cur.x, dy: local.y - cur.y }
      setSelected(id)
      setLabelDraft(cur.label)
      setSelectedEdge(null)
      ;(e.target as Element).setPointerCapture?.(e.pointerId)
    },
    [state, localPoint],
  )

  const onPointerMove = useCallback(
    (e: React.PointerEvent) => {
      const drag = dragRef.current
      if (!drag) return
      const local = localPoint(e)
      if (!local) return
      write(
        {
          nodes: state.nodes.map((n) => (n.id === drag.id ? { ...n, x: Math.round(local.x - drag.dx), y: Math.round(local.y - drag.dy) } : n)),
          edges: state.edges,
        },
        false, // drag frames stay off the disk; pointer-up persists
      )
    },
    [state, localPoint],
  )

  const onPointerUp = useCallback(() => {
    const drag = dragRef.current
    const snapshot = snapshotRef.current
    if (drag && snapshot) {
      const moved = state.nodes.find((n) => n.id === drag.id)
      const before = snapshot.nodes.find((n) => n.id === drag.id)
      if (moved && before && (moved.x !== before.x || moved.y !== before.y)) {
        undoRef.current = [...undoRef.current.slice(-24), snapshot]
        setUndoLen(undoRef.current.length)
      }
      write(state, true)
    }
    dragRef.current = null
    snapshotRef.current = null
  }, [state])

  /* ------------------------------------------------------ keyboard move */
  // Arrow keys nudge the focused node, same pattern as the mind-map tool:
  // one undo snapshot per burst (not per keypress), Shift gives a finer step,
  // Escape deselects. No guard for the rename input is needed — it lives in
  // the panel above the SVG, so keys typed there never reach these handlers.
  const nudge = useCallback(
    (id: string, dx: number, dy: number) => {
      const node = state.nodes.find((n) => n.id === id)
      if (!node) return
      if (nudgeRef.current !== id) {
        undoRef.current = [...undoRef.current.slice(-24), state]
        setUndoLen(undoRef.current.length)
        nudgeRef.current = id
      }
      write(
        {
          nodes: state.nodes.map((n) => (n.id === id ? { ...n, x: Math.round(node.x + dx), y: Math.round(node.y + dy) } : n)),
          edges: state.edges,
        },
        true, // a nudge is a discrete committed move — persist like pointer-up
      )
    },
    [state],
  )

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
    const box = layoutBox(state)
    const clone = svgRef.current.cloneNode(true) as SVGSVGElement
    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg')
    clone.setAttribute('viewBox', `${box.x} ${box.y} ${box.w} ${box.h}`)
    clone.setAttribute('width', String(Math.round(box.w)))
    clone.setAttribute('height', String(Math.round(box.h)))
    clone.setAttribute('style', 'background:#ffffff')
    clone.querySelectorAll('[data-select]').forEach((el) => el.removeAttribute('data-select'))
    return new XMLSerializer().serializeToString(clone)
  }, [state])

  const exportSvg = useCallback(() => {
    const svg = svgMarkup()
    if (svg) downloadBlob(new Blob([svg], { type: 'image/svg+xml' }), 'flowchart.svg')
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
          if (blob) downloadBlob(blob, 'flowchart.png')
          else toast.error('Could not encode the image — try again.')
        }, 'image/png')
      }
      URL.revokeObjectURL(url)
    }
    img.onerror = () => URL.revokeObjectURL(url)
    img.src = url
  }, [svgMarkup])

  /* ---------------------------------------------------------- geometry */
  const { box, edgeGeom } = useMemo(() => {
    const edges: Array<{ edge: FEdge; p1: { x: number; y: number }; p2: { x: number; y: number } }> = []
    for (const e of state.edges) {
      const a = state.nodes.find((n) => n.id === e.from)
      const b = state.nodes.find((n) => n.id === e.to)
      if (!a || !b) continue
      const p1 = boundary(a, b)
      const p2 = boundary(b, a)
      // pull both ends back a little so the arrowhead lands on the shape
      const dx = p2.x - p1.x
      const dy = p2.y - p1.y
      const len = Math.hypot(dx, dy) || 1
      const trim = Math.min(9, len / 3)
      const ux = dx / len
      const uy = dy / len
      edges.push({
        edge: e,
        p1: { x: p1.x + ux * trim, y: p1.y + uy * trim },
        p2: { x: p2.x - ux * trim * 0.6, y: p2.y - uy * trim * 0.6 },
      })
    }
    return { box: layoutBox(state), edgeGeom: edges }
  }, [state])

  return (
    <div>
      {/* ------------------------------------------------------ toolbar */}
      <div className="flex flex-wrap items-center gap-2">
        <select
          value={newType}
          onChange={(e) => setNewType(e.target.value as NodeType)}
          className="h-9 rounded-md border bg-background px-3 text-sm"
          aria-label="Shape type to add"
        >
          {TYPE_OPTIONS.map((t) => (
            <option key={t.id} value={t.id}>{t.label}</option>
          ))}
        </select>
        <Button size="sm" className="h-9 gap-1.5" onClick={addNode}>
          <Plus className="size-4" aria-hidden="true" /> Add shape
        </Button>
        <Button
          size="sm"
          variant={connectMode ? 'default' : 'outline'}
          className="h-9 gap-1.5"
          aria-pressed={connectMode}
          onClick={() => {
            setConnectMode((c) => !c)
            setLinkFrom(null)
          }}
        >
          {connectMode ? <X className="size-4" aria-hidden="true" /> : <Link2 className="size-4" aria-hidden="true" />}
          {connectMode ? 'Exit connect' : 'Connect'}
        </Button>
        <Button size="sm" variant="outline" className="h-9 gap-1.5" onClick={tidy}>
          <RotateCcw className="size-4" aria-hidden="true" /> Tidy
        </Button>
        <Button size="sm" variant="outline" className="h-9 gap-1.5" onClick={undo} disabled={undoLen === 0}>
          <Undo2 className="size-4" aria-hidden="true" /> Undo
        </Button>
        <Button
          size="sm"
          variant="ghost"
          className="h-9 text-muted-foreground"
          onClick={() => {
            commit(SAMPLE)
            select(null)
            setSelectedEdge(null)
          }}
        >
          Sample flow
        </Button>
        <span className="ml-auto flex gap-2">
          <Button size="sm" variant="outline" className="h-9 gap-1.5" onClick={exportSvg}>
            <Download className="size-4" aria-hidden="true" /> SVG
          </Button>
          <Button size="sm" variant="outline" className="h-9 gap-1.5" onClick={exportPng}>
            <FileImage className="size-4" aria-hidden="true" /> PNG
          </Button>
        </span>
      </div>

      {connectMode && (
        <p className="mt-3 text-xs font-medium text-primary" role="status">
          {linkFrom
            ? 'Now click the target shape — the arrow lands there. Press the same shape again to cancel.'
            : 'Click the source shape first, then the target.'}
        </p>
      )}

      {selNode && (
        <div className="mt-4 flex flex-wrap items-end gap-2 rounded-xl border bg-card p-4">
          <div className="min-w-56 flex-1">
            <Label htmlFor="fc-label" className="text-xs font-medium text-muted-foreground">
              Selected: {TYPE_LABEL[selNode.type]}
            </Label>
            <Input
              id="fc-label"
              value={labelDraft}
              onChange={(e) => setLabelDraft(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') rename() }}
              className="mt-1.5"
              aria-label="Node label"
            />
          </div>
          <Button size="sm" className="h-9" onClick={rename}>Rename</Button>
          <Button size="sm" variant="outline" className="h-9 gap-1.5 text-destructive hover:text-destructive" onClick={deleteNode}>
            <Trash2 className="size-4" aria-hidden="true" /> Delete shape
          </Button>
        </div>
      )}

      {selEdge && (
        <div className="mt-4 flex flex-wrap items-end gap-2 rounded-xl border bg-card p-4">
          <div className="min-w-40 flex-1">
            <Label htmlFor="fc-elabel" className="text-xs font-medium text-muted-foreground">Arrow label (e.g. yes / no)</Label>
            <Input
              id="fc-elabel"
              value={edgeLabelDraft}
              onChange={(e) => setEdgeLabelDraft(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') renameEdge() }}
              className="mt-1.5"
              aria-label="Arrow label"
            />
          </div>
          <Button size="sm" className="h-9" onClick={renameEdge}>Save label</Button>
          <Button size="sm" variant="outline" className="h-9 gap-1.5 text-destructive hover:text-destructive" onClick={deleteEdge}>
            <Trash2 className="size-4" aria-hidden="true" /> Delete arrow
          </Button>
        </div>
      )}

      {/* --------------------------------------------------- the diagram */}
      <div className="mt-4 overflow-auto rounded-xl border bg-[radial-gradient(circle_at_1px_1px,hsl(var(--border))_1px,transparent_0)] [background-size:16px_16px]">
        <svg
          ref={svgRef}
          viewBox={`${box.x} ${box.y} ${Math.max(560, box.w)} ${Math.max(320, box.h)}`}
          className="h-auto w-full min-w-[560px] touch-none select-none"
          role="group"
          aria-label="Flowchart canvas"
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
        >
          {/* edges */}
          {edgeGeom.map(({ edge, p1, p2 }) => {
            const isSel = selectedEdge === edge.id
            const dx = p2.x - p1.x
            const dy = p2.y - p1.y
            const len = Math.hypot(dx, dy) || 1
            const ux = dx / len
            const uy = dy / len
            const ah = 9
            const wing = Math.PI / 7
            const ax1x = p2.x - ah * Math.cos(Math.atan2(uy, ux) - wing) * 1
            const ax1y = p2.y - ah * Math.sin(Math.atan2(uy, ux) - wing) * 1
            const ax2x = p2.x - ah * Math.cos(Math.atan2(uy, ux) + wing) * 1
            const ax2y = p2.y - ah * Math.sin(Math.atan2(uy, ux) + wing) * 1
            const mx = (p1.x + p2.x) / 2
            const my = (p1.y + p2.y) / 2
            return (
              <g key={edge.id}>
                <line
                  x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y}
                  stroke={isSel ? ink.selection : ink.edge}
                  strokeWidth={isSel ? 3 : 1.8}
                />
                <polygon
                  points={`${p2.x},${p2.y} ${ax1x},${ax1y} ${ax2x},${ax2y}`}
                  fill={isSel ? ink.selection : ink.edge}
                />
                {/* fat invisible hit line — arrows are thin, clicks should not be */}
                <line
                  x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y}
                  stroke="transparent" strokeWidth={14}
                  style={{ cursor: 'pointer' }}
                  onPointerDown={(e) => {
                    e.stopPropagation()
                    if (connectMode) return
                    setSelectedEdge(edge.id)
                    setEdgeLabelDraft(edge.label)
                    setSelected(null)
                  }}
                />
                {edge.label && (
                  <g style={{ pointerEvents: 'none' }}>
                    <rect
                      x={mx - textWidth(edge.label) / 2 - 5}
                      y={my - 9}
                      width={textWidth(edge.label) + 10}
                      height={18}
                      rx={4}
                      fill={ink.chipFill}
                      stroke={ink.chipStroke}
                    />
                    <text
                      x={mx}
                      y={my + 4}
                      textAnchor="middle"
                      fontSize={11}
                      fontWeight={600}
                      fill={ink.chipText}
                      style={{ fontFamily: 'ui-sans-serif, system-ui, sans-serif' }}
                    >
                      {edge.label}
                    </text>
                  </g>
                )}
              </g>
            )
          })}

          {/* nodes */}
          {state.nodes.map((n) => {
            const w = nodeW(n)
            const isSel = selected === n.id || linkFrom === n.id
            const shape = shapeFor(n, w, isSel, ink)
            const dark = n.type === 'start' || n.type === 'end'
            return (
              <g
                key={n.id}
                tabIndex={0}
                role="button"
                aria-label={n.label}
                aria-pressed={isSel}
                onPointerDown={(e) => onPointerDown(e, n.id)}
                onClick={() => onNodeClick(n)}
                onFocus={() => { if (selected !== n.id) select(n) }}
                onBlur={() => { nudgeRef.current = null }}
                onKeyDown={(e) => onNodeKeyDown(e, n.id)}
                style={{ cursor: connectMode ? 'crosshair' : 'grab' }}
              >
                {shape.kind === 'polygon' ? (
                  <polygon points={shape.points} fill={shape.fill} stroke={shape.stroke} strokeWidth={shape.strokeWidth} />
                ) : (
                  <rect
                    x={n.x - w / 2}
                    y={n.y - NODE_H / 2}
                    width={w}
                    height={NODE_H}
                    rx={shape.rx}
                    fill={shape.fill}
                    stroke={shape.stroke}
                    strokeWidth={shape.strokeWidth}
                  />
                )}
                <text
                  x={n.x}
                  y={n.y + 4.5}
                  textAnchor="middle"
                  fontSize={13}
                  fontWeight={600}
                  fill={dark ? '#ffffff' : ink.nodeText}
                  style={{ pointerEvents: 'none', fontFamily: 'ui-sans-serif, system-ui, sans-serif' }}
                >
                  {n.label.length > 30 ? `${n.label.slice(0, 29)}…` : n.label}
                </text>
                {isSel && (
                  <rect
                    data-select="1"
                    x={n.x - w / 2 - 4}
                    y={n.y - NODE_H / 2 - 4}
                    width={w + 8}
                    height={NODE_H + 8}
                    rx={14}
                    fill="transparent"
                    stroke={ink.selection}
                    strokeOpacity={0.35}
                    strokeWidth={6}
                  />
                )}
                {linkFrom === n.id && (
                  <circle data-select="1" cx={n.x + w / 2 + 10} cy={n.y - NODE_H / 2 - 10} r={6} fill={ink.selection} />
                )}
              </g>
            )
          })}
        </svg>
      </div>

      <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
        {state.nodes.length} shapes · {state.edges.length} arrows · click an arrow to label or delete it · the diagram
        auto-saves in this browser. Nodes also move with the arrow keys. Export SVG for docs, PNG for slides — both
        generated right here.
      </p>

      <PrivacyStrip detail="The diagram lives in this browser's localStorage and exports are generated on this device — labels, positions and arrows never touch a server." />
    </div>
  )
}

/** Content box for the viewBox — nodes plus a margin, minimum sane size. */
function layoutBox(state: Stored): { x: number; y: number; w: number; h: number } {
  const ws = state.nodes.map((n) => nodeW(n) / 2 + 16)
  const xs = state.nodes.map((n) => n.x)
  const ys = state.nodes.map((n) => n.y)
  const minX = Math.min(-100, ...xs.map((v, i) => v - (ws[i] ?? 60)))
  const minY = Math.min(-80, ...ys.map((v) => v - 50))
  const maxX = Math.max(460, ...xs.map((v, i) => v + (ws[i] ?? 60)))
  const maxY = Math.max(240, ...ys.map((v) => v + 50))
  return { x: minX, y: minY, w: maxX - minX, h: maxY - minY }
}
