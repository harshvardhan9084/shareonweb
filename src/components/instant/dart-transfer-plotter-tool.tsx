'use client'

// Dart Transfer Plotter — plan relocated darts on a bodice or skirt pattern.
// Uses rotation math to plot a new dart center, draws old/new seam lines on an
// SVG preview, and outputs shift distance plus side-seam adjustment. All math
// and rendering happen in this tab — nothing is sent anywhere.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  currentX: '10',
  currentY: '5',
  dartLength: '8',
  dartAngle: '15',
  newX: '14',
  newY: '5',
  seam: 'waist',
}

export function DartTransferPlotterTool() {
  const [settings, set] = useToolSettings('dart-transfer-plotter', DEFAULTS)
  const [result, setResult] = useState<{ shift: number; seamAdj: number } | null>(null)

  const parseNum = (s: string) => {
    const n = parseFloat(s)
    return isNaN(n) ? null : n
  }

  const run = useCallback(() => {
    const cx = parseNum(settings.currentX)
    const cy = parseNum(settings.currentY)
    const len = parseNum(settings.dartLength)
    const ang = parseNum(settings.dartAngle)
    const nx = parseNum(settings.newX)
    const ny = parseNum(settings.newY)
    if (cx === null || cy === null || len === null || ang === null || nx === null || ny === null) {
      toast.error('Fill all fields with numbers first.')
      return
    }
    if (len <= 0) {
      toast.error('Dart length must be positive.')
      return
    }
    const rad = (ang * Math.PI) / 180
    const dx = nx - cx
    const dy = ny - cy
    const shift = Math.sqrt(dx * dx + dy * dy)
    const seamAdj = settings.seam === 'waist' ? len * Math.sin(rad) : len * Math.cos(rad)
    setResult({ shift, seamAdj })
  }, [settings])

  const svg = useMemo(() => {
    const cx = parseNum(settings.currentX) ?? 10
    const cy = parseNum(settings.currentY) ?? 5
    const len = parseNum(settings.dartLength) ?? 8
    const ang = parseNum(settings.dartAngle) ?? 15
    const nx = parseNum(settings.newX) ?? 14
    const ny = parseNum(settings.newY) ?? 5
    const rad = (ang * Math.PI) / 180
    const oldTipX = cx + len * Math.cos(rad)
    const oldTipY = cy + len * Math.sin(rad)
    const newTipX = nx + len * Math.cos(rad)
    const newTipY = ny + len * Math.sin(rad)
    const oldAngle = Math.atan2(oldTipY - cy, oldTipX - cx) + Math.PI / 2
    const oldLegX = cx + len * 0.6 * Math.cos(oldAngle - 0.4)
    const oldLegY = cy + len * 0.6 * Math.sin(oldAngle - 0.4)
    const newAngle = Math.atan2(newTipY - ny, newTipX - nx) + Math.PI / 2
    const newLegX = nx + len * 0.6 * Math.cos(newAngle - 0.4)
    const newLegY = ny + len * 0.6 * Math.sin(newAngle - 0.4)
    return { cx, cy, nx, ny, oldTipX, oldTipY, newTipX, newTipY, oldLegX, oldLegY, newLegX, newLegY }
  }, [settings])

  const downloadOverlay = useCallback(() => {
    const svgContent = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300" viewBox="0 0 40 30">
  <rect x="0" y="0" width="40" height="30" fill="white" stroke="#ccc"/>
  <line x1="0" y1="0" x2="40" y2="0" stroke="#999" stroke-width="0.2"/>
  <line x1="0" y1="30" x2="40" y2="30" stroke="#999" stroke-width="0.2"/>
  <line x1="${svg.cx}" y1="${svg.cy}" x2="${svg.oldTipX}" y2="${svg.oldTipY}" stroke="#ef4444" stroke-width="0.3"/>
  <line x1="${svg.cx}" y1="${svg.cy}" x2="${svg.oldLegX}" y2="${svg.oldLegY}" stroke="#ef4444" stroke-width="0.3"/>
  <line x1="${svg.nx}" y1="${svg.ny}" x2="${svg.newTipX}" y2="${svg.newTipY}" stroke="#3b82f6" stroke-width="0.3"/>
  <line x1="${svg.nx}" y1="${svg.ny}" x2="${svg.newLegX}" y2="${svg.newLegY}" stroke="#3b82f6" stroke-width="0.3"/>
  <circle cx="${svg.cx}" cy="${svg.cy}" r="0.5" fill="#ef4444"/>
  <circle cx="${svg.nx}" cy="${svg.ny}" r="0.5" fill="#3b82f6"/>
</svg>`
    const blob = new Blob([svgContent], { type: 'image/svg+xml' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'dart-transfer-overlay.svg'
    a.click()
    URL.revokeObjectURL(url)
    toast.success('Pattern overlay downloaded.')
  }, [svg])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All dart math and SVG rendering happen on this device. Nothing leaves your tab." />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="currentX">Current dart X (cm)</Label>
          <Input id="currentX" type="number" value={settings.currentX} onChange={(e) => set({ currentX: e.target.value })} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="currentY">Current dart Y (cm)</Label>
          <Input id="currentY" type="number" value={settings.currentY} onChange={(e) => set({ currentY: e.target.value })} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="dartLength">Dart length (cm)</Label>
          <Input id="dartLength" type="number" value={settings.dartLength} onChange={(e) => set({ dartLength: e.target.value })} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="dartAngle">Dart angle (°)</Label>
          <Input id="dartAngle" type="number" value={settings.dartAngle} onChange={(e) => set({ dartAngle: e.target.value })} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="newX">New dart X (cm)</Label>
          <Input id="newX" type="number" value={settings.newX} onChange={(e) => set({ newX: e.target.value })} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="newY">New dart Y (cm)</Label>
          <Input id="newY" type="number" value={settings.newY} onChange={(e) => set({ newY: e.target.value })} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="seam">Target seam</Label>
          <Select value={settings.seam} onValueChange={(v) => set({ seam: v })}>
            <SelectTrigger id="seam" className="min-h-11"><span>{settings.seam === 'waist' ? 'Waist' : 'Side'}</span></SelectTrigger>
            <SelectContent>
              <SelectItem value="waist">Waist</SelectItem>
              <SelectItem value="side">Side</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={run} className="min-h-11 w-full sm:w-auto">Plot dart</Button>
        {result && (
          <>
            <Button variant="outline" className="min-h-11 w-full sm:w-auto" onClick={() => copyWithFeedback(`Shift: ${result.shift.toFixed(2)} cm, Side-seam adjustment: ${result.seamAdj.toFixed(2)} cm`)}>
              Copy results
            </Button>
            <Button variant="outline" className="min-h-11 w-full sm:w-auto" onClick={downloadOverlay}>
              Export overlay
            </Button>
          </>
        )}
      </div>
      {result && (
        <div className="rounded-md border bg-background p-4 text-sm">
          <p className="font-medium">Shift distance: <span className="text-foreground">{result.shift.toFixed(2)} cm</span></p>
          <p className="font-medium">Side-seam adjustment: <span className="text-foreground">{result.seamAdj.toFixed(2)} cm</span></p>
        </div>
      )}
      <div className="rounded-md border bg-background p-2">
        <svg viewBox="0 0 40 30" className="w-full h-auto" role="img" aria-label="Pattern preview with old and new dart lines">
          <rect x="0" y="0" width="40" height="30" fill="white" stroke="#ccc" strokeWidth="0.2"/>
          <line x1="0" y1="0" x2="40" y2="0" stroke="#999" strokeWidth="0.2"/>
          <line x1="0" y1="30" x2="40" y2="30" stroke="#999" strokeWidth="0.2"/>
          <line x1={svg.cx} y1={svg.cy} x2={svg.oldTipX} y2={svg.oldTipY} stroke="#ef4444" strokeWidth="0.3"/>
          <line x1={svg.cx} y1={svg.cy} x2={svg.oldLegX} y2={svg.oldLegY} stroke="#ef4444" strokeWidth="0.3"/>
          <line x1={svg.nx} y1={svg.ny} x2={svg.newTipX} y2={svg.newTipY} stroke="#3b82f6" strokeWidth="0.3"/>
          <line x1={svg.nx} y1={svg.ny} x2={svg.newLegX} y2={svg.newLegY} stroke="#3b82f6" strokeWidth="0.3"/>
          <circle cx={svg.cx} cy={svg.cy} r="0.5" fill="#ef4444"/>
          <circle cx={svg.nx} cy={svg.ny} r="0.5" fill="#3b82f6"/>
        </svg>
      </div>
      <p className="text-xs text-muted-foreground">Red = old dart, blue = new dart. Numbers are in cm on a 40×30 grid.</p>
    </div>
  )
}
