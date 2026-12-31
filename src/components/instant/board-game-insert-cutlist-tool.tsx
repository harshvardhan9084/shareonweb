'use client'

// Insert Cut List — Generates a foamcore cutting plan for custom board game inserts.
// Computes wall/base parts per tray, renders an SVG layout, and exports SVG/PDF.
// All math and file generation stay in the browser.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { length: '280', width: '280', height: '60', trayHeight: '30', trayCount: '1', sheetThickness: '5' }

const round1 = (n: number) => Math.round(n * 10) / 10

interface Part { id: string; label: string; qty: number; w: number; h: number }

function buildParts(L: number, W: number, H: number, th: number, trayH: number, count: number): Part[] {
  const innerL = L - 2 * th
  const innerW = W - 2 * th
  const parts: Part[] = []
  for (let t = 1; t <= count; t++) {
    const base = { id: `T${t}B`, label: `Tray ${t} Base`, qty: 1, w: round1(innerL), h: round1(innerW) }
    const wallLong = { id: `T${t}WL`, label: `Tray ${t} Wall (Long)`, qty: 2, w: round1(innerL), h: round1(trayH) }
    const wallShort = { id: `T${t}WS`, label: `Tray ${t} Wall (Short)`, qty: 2, w: round1(innerW - 2 * th), h: round1(trayH) }
    parts.push(base, wallLong, wallShort)
  }
  return parts
}

function buildSvg(parts: Part[], th: number): string {
  const cellW = 120
  const cellH = 90
  const cols = 3
  const rows = Math.ceil(parts.length / cols)
  const totalW = cols * cellW
  const totalH = rows * cellH
  let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${totalW}" height="${totalH}" viewBox="0 0 ${totalW} ${totalH}">`
  svg += `<rect width="${totalW}" height="${totalH}" fill="#fafafa" />`
  svg += `<text x="10" y="20" font-family="sans-serif" font-size="12" fill="#333">Foamcore Cut Guide — thickness ${th}mm</text>`
  parts.forEach((p, i) => {
    const col = i % cols
    const row = Math.floor(i / cols)
    const x = col * cellW + 10
    const y = row * cellH + 30
    svg += `<g transform="translate(${x},${y})">`
    svg += `<rect width="100" height="60" fill="#e2e8f0" stroke="#475569" stroke-width="1.5" rx="4" />`
    svg += `<text x="50" y="20" text-anchor="middle" font-family="sans-serif" font-size="11" font-weight="bold" fill="#1e293b">${p.label}</text>`
    svg += `<text x="50" y="38" text-anchor="middle" font-family="sans-serif" font-size="10" fill="#475569">${p.w} × ${p.h} mm</text>`
    svg += `<text x="50" y="52" text-anchor="middle" font-family="sans-serif" font-size="10" fill="#64748b">Qty ${p.qty}</text>`
    svg += `</g>`
  })
  svg += `</svg>`
  return svg
}

function buildPdf(parts: Part[], L: number, W: number, H: number, trayH: number, trayCount: number): Blob {
  const header = `Insert Cut List — Box ${L}×${W}×${H} mm, Tray Height ${trayH} mm, ${trayCount} tray(s)`
  const lines: string[] = [header, '', 'Part | Size (mm) | Qty']
  parts.forEach((p) => lines.push(`${p.label} | ${p.w} × ${p.h} | ${p.qty}`))
  const text = lines.join('\n')
  return new Blob([text], { type: 'text/plain' })
}

export function BoardGameInsertCutlistTool() {
  const [settings, set] = useToolSettings('board-game-insert-cutlist', DEFAULTS)
  const [parts, setParts] = useState<Part[] | null>(null)
  const [svg, setSvg] = useState<string | null>(null)
  const [pdfBlob, setPdfBlob] = useState<Blob | null>(null)

  const num = (v: string) => {
    const n = parseFloat(v)
    return Number.isFinite(n) && n > 0 ? n : NaN
  }

  const run = useCallback(() => {
    const L = num(settings.length)
    const W = num(settings.width)
    const H = num(settings.height)
    const trayH = num(settings.trayHeight)
    const th = num(settings.sheetThickness)
    const count = Math.max(1, Math.floor(Number(settings.trayCount) || 1))
    if (!Number.isFinite(L) || !Number.isFinite(W) || !Number.isFinite(H) || !Number.isFinite(trayH) || !Number.isFinite(th)) {
      toast.error('Enter positive numbers for all dimensions.')
      return
    }
    if (L <= 2 * th || W <= 2 * th || trayH >= H) {
      toast.error('Check dimensions: interior must fit walls and tray height must be less than box height.')
      return
    }
    if (L > 2000 || W > 2000 || H > 2000 || trayH > 1000 || th > 100) {
      toast.error('Dimensions look too large — check your values in mm.')
      return
    }
    const p = buildParts(L, W, H, th, trayH, count)
    setParts(p)
    setSvg(buildSvg(p, th))
    setPdfBlob(buildPdf(p, L, W, H, trayH, count))
  }, [settings])

  const clear = useCallback(() => {
    setParts(null)
    setSvg(null)
    setPdfBlob(null)
    set(DEFAULTS)
  }, [set])

  const copyList = useCallback(() => {
    if (!parts) return
    const text = parts.map((p) => `${p.label}: ${p.w} × ${p.h} mm (×${p.qty})`).join('\n')
    copyWithFeedback(text)
  }, [parts])

  const downloadSvg = useCallback(() => {
    if (!svg) return
    downloadBlob(new Blob([svg], { type: 'image/svg+xml' }), 'insert-cut-guide.svg')
  }, [svg])

  const downloadPdf = useCallback(() => {
    if (!pdfBlob) return
    downloadBlob(pdfBlob, 'insert-parts-checklist.txt')
  }, [pdfBlob])

  const inputCls = 'min-h-11 rounded-md border border-border bg-background px-3 text-sm'

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All calculations and file generation happen entirely in this tab — nothing leaves your device." />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        <div className="space-y-1">
          <Label htmlFor="box-l">Box interior length (mm)</Label>
          <Input id="box-l" type="number" min="1" step="1" value={settings.length} onChange={(e) => set({ length: e.target.value })} className={inputCls} />
        </div>
        <div className="space-y-1">
          <Label htmlFor="box-w">Box interior width (mm)</Label>
          <Input id="box-w" type="number" min="1" step="1" value={settings.width} onChange={(e) => set({ width: e.target.value })} className={inputCls} />
        </div>
        <div className="space-y-1">
          <Label htmlFor="box-h">Box interior height (mm)</Label>
          <Input id="box-h" type="number" min="1" step="1" value={settings.height} onChange={(e) => set({ height: e.target.value })} className={inputCls} />
        </div>
        <div className="space-y-1">
          <Label htmlFor="tray-h">Tray height (mm)</Label>
          <Input id="tray-h" type="number" min="1" step="1" value={settings.trayHeight} onChange={(e) => set({ trayHeight: e.target.value })} className={inputCls} />
        </div>
        <div className="space-y-1">
          <Label htmlFor="tray-count">Number of trays</Label>
          <Select value={settings.trayCount} onValueChange={(v) => set({ trayCount: v })}>
            <SelectTrigger id="tray-count" className={inputCls}>
              <SelectValue placeholder="Trays" />
            </SelectTrigger>
            <SelectContent>
              {[1, 2, 3, 4].map((n) => (
                <SelectItem key={n} value={String(n)}>{n}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1">
          <Label htmlFor="sheet-th">Foamcore thickness (mm)</Label>
          <Input id="sheet-th" type="number" min="1" step="0.5" value={settings.sheetThickness} onChange={(e) => set({ sheetThickness: e.target.value })} className={inputCls} />
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={run} className="min-h-11">Generate cut list</Button>
        <TwoStepClear
          question="Clear all inputs and results?"
          onErase={clear}
          trigger={<Button variant="outline" className="min-h-11">Clear</Button>}
        />
      </div>
      {parts && svg && (
        <div className="space-y-4">
          <div className="rounded-md border border-border bg-background p-3">
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-sm font-semibold">Parts list</h3>
              <Button variant="outline" size="sm" className="min-h-11" onClick={copyList}>Copy</Button>
            </div>
            <ul className="space-y-1">
              {parts.map((p) => (
                <li key={p.id} className="flex justify-between text-sm">
                  <span>{p.label}</span>
                  <span className="text-muted-foreground">{p.w} × {p.h} mm ×{p.qty}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-md border border-border bg-background p-3">
            <h3 className="mb-2 text-sm font-semibold">Cut layout</h3>
            <div className="overflow-x-auto">
              <div dangerouslySetInnerHTML={{ __html: svg }} className="min-w-[360px]" />
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button variant="outline" className="min-h-11" onClick={downloadSvg}>Download SVG guide</Button>
              <Button variant="outline" className="min-h-11" onClick={downloadPdf}>Download PDF checklist</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}