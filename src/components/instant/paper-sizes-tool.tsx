'use client'

// Paper Size Studio: the reference page behind every page-size dropdown —
// the ISO A, B and C series plus DL and the North American set, in
// millimetres and inches, with a pixels row at the DPI you pick and a
// to-scale drawing of any two sheets overlaid with the area delta printed.
// The system's logic (A0's square metre, the √2 halving, B's geometric mean,
// C's envelope fit) prints beside the table. A static table, one
// multiplication and an SVG in this tab: no library, no network, no storage.
import { useMemo, useState } from 'react'
import { Label } from '@/components/ui/label'
import { PrivacyStrip } from '@/components/instant/instant-kit'

// [name, width mm, height mm] — the dimensions the standards publish.
const SIZES: Array<{ n: string; w: number; h: number; fam: 'A' | 'B' | 'C' | 'NA' }> = [
  { n: 'A0', w: 841, h: 1189, fam: 'A' },
  { n: 'A1', w: 594, h: 841, fam: 'A' },
  { n: 'A2', w: 420, h: 594, fam: 'A' },
  { n: 'A3', w: 297, h: 420, fam: 'A' },
  { n: 'A4', w: 210, h: 297, fam: 'A' },
  { n: 'A5', w: 148, h: 210, fam: 'A' },
  { n: 'A6', w: 105, h: 148, fam: 'A' },
  { n: 'A7', w: 74, h: 105, fam: 'A' },
  { n: 'A8', w: 52, h: 74, fam: 'A' },
  { n: 'B0', w: 1000, h: 1414, fam: 'B' },
  { n: 'B1', w: 707, h: 1000, fam: 'B' },
  { n: 'B2', w: 500, h: 707, fam: 'B' },
  { n: 'B3', w: 353, h: 500, fam: 'B' },
  { n: 'B4', w: 250, h: 353, fam: 'B' },
  { n: 'B5', w: 176, h: 250, fam: 'B' },
  { n: 'B6', w: 125, h: 176, fam: 'B' },
  { n: 'B7', w: 88, h: 125, fam: 'B' },
  { n: 'B8', w: 62, h: 88, fam: 'B' },
  { n: 'C4 envelope', w: 229, h: 324, fam: 'C' },
  { n: 'C5 envelope', w: 162, h: 229, fam: 'C' },
  { n: 'C6 envelope', w: 114, h: 162, fam: 'C' },
  { n: 'DL envelope', w: 110, h: 220, fam: 'C' },
  { n: 'Letter', w: 215.9, h: 279.4, fam: 'NA' },
  { n: 'Legal', w: 215.9, h: 355.6, fam: 'NA' },
  { n: 'Tabloid', w: 279.4, h: 431.8, fam: 'NA' },
  { n: 'ANSI C', w: 431.8, h: 558.8, fam: 'NA' },
  { n: 'ANSI D', w: 558.8, h: 863.6, fam: 'NA' },
  { n: 'Executive', w: 184.15, h: 266.7, fam: 'NA' },
]

const DPIS = [72, 96, 150, 300] as const

const byName = new Map(SIZES.map((s) => [s.n, s]))

function mm(v: number): string {
  return v.toLocaleString('en-IN', { maximumFractionDigits: 1 })
}

function inches(v: number): string {
  return (v / 25.4).toFixed(2)
}

function px(v: number, dpi: number): number {
  return Math.round((v / 25.4) * dpi)
}

function DrawPair({ a, b }: { a: string; b: string }) {
  const sa = byName.get(a)
  const sb = byName.get(b)
  if (!sa || !sb) return null
  const BOX = 210
  const scale = BOX / Math.max(sa.h, sb.h, sa.w, sb.w)
  const cx = 125
  const cy = 115
  const rect = (s: { w: number; h: number }, dx: number) => ({
    x: cx - (s.w * scale) / 2 + dx,
    y: cy - (s.h * scale) / 2,
    w: s.w * scale,
    h: s.h * scale,
  })
  const ra = rect(sa, sa.n === b ? -4 : 0)
  const rb = rect(sb, sb.n === a ? 4 : 0)
  return (
    <svg viewBox="0 0 250 230" className="mx-auto max-w-full" aria-label={`To-scale drawing of ${a} beside ${b}`}>
      <rect x={rb.x} y={rb.y} width={rb.w} height={rb.h} fill="rgba(0,134,109,0.10)" stroke="currentColor" strokeDasharray="4 3" className="text-muted-foreground" />
      <rect x={ra.x} y={ra.y} width={ra.w} height={ra.h} fill="rgba(0,134,109,0.22)" stroke="currentColor" strokeWidth="1.6" className="text-primary" />
      <text x={ra.x + ra.w / 2} y={ra.y + ra.h + 12} textAnchor="middle" fontSize="10" fill="currentColor" className="text-primary">
        {sa.n} · {mm(sa.w)} × {mm(sa.h)} mm
      </text>
      <text x={rb.x + rb.w / 2} y={rb.y - 5} textAnchor="middle" fontSize="10" fill="currentColor" className="text-muted-foreground">
        {sb.n}
      </text>
    </svg>
  )
}

export function PaperSizesTool() {
  const [dpi, setDpi] = useState<number>(96)
  const [cmpA, setCmpA] = useState('A4')
  const [cmpB, setCmpB] = useState('Letter')

  const delta = useMemo(() => {
    const sa = byName.get(cmpA)
    const sb = byName.get(cmpB)
    if (!sa || !sb) return null
    const areaA = sa.w * sa.h
    const areaB = sb.w * sb.h
    const pct = ((areaB - areaA) / areaA) * 100
    return { pct, taller: sb.h - sa.h, wider: sb.w - sa.w }
  }, [cmpA, cmpB])

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-xs font-medium text-muted-foreground">Pixels at</span>
        {DPIS.map((d) => (
          <button
            key={d}
            type="button"
            onClick={() => setDpi(d)}
            aria-pressed={dpi === d}
            className={`rounded-lg border px-2.5 py-1 text-xs transition-colors ${
              dpi === d ? 'border-primary bg-primary/10 text-primary' : 'bg-card hover:bg-muted/60'
            }`}
          >
            {d} DPI
          </button>
        ))}
        <span className="text-xs text-muted-foreground">— px = mm ÷ 25.4 × DPI, rounded to the whole pixel</span>
      </div>

      <div className="max-h-96 overflow-y-auto rounded-xl border bg-card" data-testid="paper-table">
        <table className="w-full text-sm">
          <thead className="sticky top-0 bg-card">
            <tr className="text-xs text-muted-foreground">
              <th className="px-3 py-2 text-left font-medium">Sheet</th>
              <th className="px-3 py-2 text-right font-medium">mm (W × H)</th>
              <th className="px-3 py-2 text-right font-medium">inches</th>
              <th className="px-3 py-2 text-right font-medium">px @ {dpi}</th>
            </tr>
          </thead>
          <tbody>
            {SIZES.map((s) => (
              <tr key={s.n} className="border-t">
                <td className="px-3 py-1.5 font-medium">
                  {s.n}
                  {s.fam === 'NA' && <span className="ml-1.5 text-xs text-muted-foreground">NA</span>}
                  {s.fam === 'C' && <span className="ml-1.5 text-xs text-muted-foreground">envelope</span>}
                </td>
                <td className="px-3 py-1.5 text-right tabular-nums">
                  {mm(s.w)} × {mm(s.h)}
                </td>
                <td className="px-3 py-1.5 text-right tabular-nums text-muted-foreground">
                  {inches(s.w)} × {inches(s.h)}
                </td>
                <td className="px-3 py-1.5 text-right tabular-nums">
                  {px(s.w, dpi)} × {px(s.h, dpi)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="rounded-xl border bg-card p-4" data-testid="paper-draw">
        <p className="text-xs font-medium text-muted-foreground">Draw two sheets to scale, one over the other</p>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          <div className="space-y-1">
            <Label htmlFor="paper-a" className="text-xs">
              First sheet
            </Label>
            <select
              id="paper-a"
              value={cmpA}
              onChange={(e) => setCmpA(e.target.value)}
              className="w-full rounded-lg border bg-background px-2.5 py-1.5 text-sm"
            >
              {SIZES.map((s) => (
                <option key={s.n} value={s.n}>
                  {s.n}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1">
            <Label htmlFor="paper-b" className="text-xs">
              Second sheet
            </Label>
            <select
              id="paper-b"
              value={cmpB}
              onChange={(e) => setCmpB(e.target.value)}
              className="w-full rounded-lg border bg-background px-2.5 py-1.5 text-sm"
            >
              {SIZES.map((s) => (
                <option key={s.n} value={s.n}>
                  {s.n}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="mt-2">
          <DrawPair a={cmpA} b={cmpB} />
        </div>
        {delta && (
          <p className="mt-1 text-center text-sm" aria-live="polite">
            {cmpB} is {delta.pct >= 0 ? '+' : '−'}
            {Math.abs(delta.pct).toFixed(1)}% in area against {cmpA} — {delta.wider >= 0 ? `${mm(Math.abs(delta.wider))} mm wider` : `${mm(Math.abs(delta.wider))} mm narrower`} and{' '}
            {delta.taller >= 0 ? `${mm(Math.abs(delta.taller))} mm taller` : `${mm(Math.abs(delta.taller))} mm shorter`}
          </p>
        )}
      </div>

      <div className="rounded-xl border bg-card p-4 text-sm leading-relaxed text-muted-foreground">
        <p className="text-xs font-medium text-foreground">The system&apos;s own logic, printed with the sizes</p>
        <ul className="mt-2 space-y-1.5">
          <li>
            A0 is exactly one square metre (841 × 1189 mm) and every step down halves it — the √2 aspect is what survives
            the halving, so a layout rescales without reflowing.
          </li>
          <li>B sits as the geometric mean between the A steps; C envelopes take the A sheet of their own number — C4
            takes A4 unfolded, C5 and C6 with one and two folds, DL with three.</li>
          <li>The NA set folds its own way: Tabloid (11 × 17 in) halves to Letter twice over, and ANSI C and D keep the
            chain running upward.</li>
        </ul>
      </div>

      <p className="rounded-lg border bg-muted/40 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
        The honesty of the job, on the page: these are the dimensions the standards publish (ISO 216 and the ANSI/ASME
        sheets), the arithmetic is exact to the millimetre — and your printer&apos;s margins, not this table, decide the
        day&apos;s real usable area.
      </p>

      <PrivacyStrip detail="Runs entirely on this device: a static dimensions table, one multiplication for the pixels and an SVG drawing, computed on pick with no library and no network code. Nothing is stored — no localStorage key exists, so reload clears the picks." />
    </div>
  )
}
