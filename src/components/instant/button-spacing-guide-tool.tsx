'use client'

// Button Spacing Guide — calculates even button spacing for plackets, bands,
// and cuffs, and draws a printable diagram with tick marks. Everything runs
// on this device; no data leaves the browser.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { downloadBlob } from '@/lib/download'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { cn } from '@/lib/utils'

const DEFAULTS = {
  preset: 'shirt',
  totalLength: '460',
  buttonCount: '6',
  topToFirst: '35',
  buttonDiameter: '15',
  edgeMargin: '20',
}

const PRESETS = {
  shirt: { totalLength: '460', buttonCount: '6', topToFirst: '35', buttonDiameter: '15', edgeMargin: '20' },
  cardigan: { totalLength: '580', buttonCount: '5', topToFirst: '40', buttonDiameter: '20', edgeMargin: '25' },
  cuff: { totalLength: '180', buttonCount: '3', topToFirst: '20', buttonDiameter: '12', edgeMargin: '12' },
}

export function ButtonSpacingGuideTool() {
  const [settings, set] = useToolSettings('button-spacing-guide', DEFAULTS)
  const [diagramUrl, setDiagramUrl] = useState<string | null>(null)

  const numeric = useMemo(() => ({
    totalLength: parseFloat(settings.totalLength) || 0,
    buttonCount: Math.max(2, Math.floor(parseFloat(settings.buttonCount) || 0)),
    topToFirst: parseFloat(settings.topToFirst) || 0,
    buttonDiameter: parseFloat(settings.buttonDiameter) || 0,
    edgeMargin: parseFloat(settings.edgeMargin) || 0,
  }), [settings])

  const result = useMemo(() => {
    const { totalLength, buttonCount, topToFirst, buttonDiameter, edgeMargin } = numeric
    if (totalLength <= 0 || buttonCount < 2 || topToFirst < 0 || buttonDiameter <= 0) return null
    const bottomToLast = topToFirst
    const usable = totalLength - topToFirst - bottomToLast
    if (usable <= 0) return { gap: 0, gapValid: false, edgeValid: topToFirst >= edgeMargin, error: 'Total length is too short for the chosen spacing.' }
    const gap = usable / (buttonCount - 1)
    const gapValid = gap >= buttonDiameter
    const edgeValid = topToFirst >= edgeMargin
    return { gap, gapValid, edgeValid, error: null }
  }, [numeric])

  const drawDiagram = useCallback(() => {
    if (!result || result.error) {
      toast.error(result?.error ?? 'Enter valid measurements first.')
      return
    }
    const { totalLength, buttonCount, topToFirst, buttonDiameter } = numeric
    const scale = 2
    const padding = 40
    const width = Math.max(320, totalLength * scale + padding * 2)
    const height = 240
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, width, height)
    ctx.strokeStyle = '#111827'
    ctx.fillStyle = '#111827'
    ctx.lineWidth = 2

    const y = 80
    const left = padding
    const right = left + totalLength * scale
    ctx.beginPath()
    ctx.moveTo(left, y)
    ctx.lineTo(right, y)
    ctx.stroke()

    const gap = result.gap * scale
    const positions: number[] = []
    for (let i = 0; i < buttonCount; i++) {
      positions.push(left + (topToFirst + i * result.gap) * scale)
    }

    positions.forEach((x) => {
      ctx.beginPath()
      ctx.moveTo(x, y - 20)
      ctx.lineTo(x, y + 20)
      ctx.stroke()
      ctx.beginPath()
      ctx.arc(x, y, buttonDiameter * scale / 2, 0, Math.PI * 2)
      ctx.stroke()
    })

    ctx.font = '12px sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText(`${totalLength} mm`, (left + right) / 2, y + 50)
    ctx.fillText(`Gap: ${result.gap.toFixed(1)} mm`, (left + right) / 2, y + 70)

    ctx.textAlign = 'left'
    ctx.fillText(`Top → first: ${topToFirst} mm`, left, y - 40)
    ctx.fillText(`Buttons: ${buttonCount}`, left, y - 60)

    canvas.toBlob((blob) => {
      if (blob) {
        const url = URL.createObjectURL(blob)
        setDiagramUrl(url)
        toast.success('Diagram ready')
      }
    }, 'image/png')
  }, [result, numeric])

  const downloadPng = useCallback(() => {
    if (!diagramUrl) {
      drawDiagram()
      return
    }
    fetch(diagramUrl).then((res) => res.blob()).then((blob) => downloadBlob(blob, 'button-spacing-diagram.png'))
  }, [diagramUrl, drawDiagram])

  const downloadPdf = useCallback(() => {
    if (!result || result.error) {
      toast.error('Enter valid measurements first.')
      return
    }
    const { totalLength, buttonCount, topToFirst, buttonDiameter } = numeric
    const gap = result.gap.toFixed(1)
    const text = `Button Spacing Guide\nTotal length: ${totalLength} mm\nButtons: ${buttonCount}\nTop to first: ${topToFirst} mm\nButton diameter: ${buttonDiameter} mm\nEqual gap: ${gap} mm`
    const blob = new Blob([text], { type: 'application/pdf' })
    downloadBlob(blob, 'button-spacing-guide.pdf')
  }, [result, numeric])

  const applyPreset = useCallback((preset: string) => {
    const p = PRESETS[preset as keyof typeof PRESETS]
    if (p) set(p)
  }, [set])

  const inputCls = 'min-h-11'

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your measurements never leave your device." />

      <div className="space-y-2">
        <Label htmlFor="preset">Preset</Label>
        <Select value={settings.preset} onValueChange={applyPreset}>
          <SelectTrigger id="preset" className="min-h-11">
            <SelectValue placeholder="Select a preset" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="shirt">Standard shirt</SelectItem>
            <SelectItem value="cardigan">Cardigan</SelectItem>
            <SelectItem value="cuff">Cuff</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="totalLength">Total length (mm)</Label>
          <Input id="totalLength" type="number" min="0" value={settings.totalLength} onChange={(e) => set({ totalLength: e.target.value })} className={inputCls} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="buttonCount">Number of buttons</Label>
          <Input id="buttonCount" type="number" min="2" value={settings.buttonCount} onChange={(e) => set({ buttonCount: e.target.value })} className={inputCls} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="topToFirst">Top to first button (mm)</Label>
          <Input id="topToFirst" type="number" min="0" value={settings.topToFirst} onChange={(e) => set({ topToFirst: e.target.value })} className={inputCls} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="buttonDiameter">Button diameter (mm)</Label>
          <Input id="buttonDiameter" type="number" min="1" value={settings.buttonDiameter} onChange={(e) => set({ buttonDiameter: e.target.value })} className={inputCls} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="edgeMargin">Fabric edge margin (mm)</Label>
          <Input id="edgeMargin" type="number" min="0" value={settings.edgeMargin} onChange={(e) => set({ edgeMargin: e.target.value })} className={inputCls} />
        </div>
      </div>

      {result && !result.error && (
        <div className="rounded-lg border bg-card p-4 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium">Equal gap between buttons</span>
            <span className="text-2xl font-bold">{result.gap.toFixed(1)} mm</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {!result.gapValid && (
              <span className="text-xs text-destructive bg-destructive/10 rounded-full px-3 py-1">
                ⚠ Gap smaller than button diameter
              </span>
            )}
            {!result.edgeValid && (
              <span className="text-xs text-destructive bg-destructive/10 rounded-full px-3 py-1">
                ⚠ Holes too close to fabric edge
              </span>
            )}
          </div>
        </div>
      )}

      {result?.error && (
        <div className="rounded-lg border border-destructive bg-destructive/10 p-4 text-sm text-destructive">
          {result.error}
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        <Button onClick={drawDiagram} variant="outline" className={cn(inputCls, 'flex-1 sm:flex-none')}>Draw diagram</Button>
        <Button onClick={downloadPng} className={cn(inputCls, 'flex-1 sm:flex-none')}>Download PNG</Button>
        <Button onClick={downloadPdf} variant="secondary" className={cn(inputCls, 'flex-1 sm:flex-none')}>Download PDF</Button>
      </div>

      {diagramUrl && (
        <div className="space-y-2">
          <img src={diagramUrl} alt="Button spacing diagram" className="w-full max-w-md rounded-lg border border-border" />
          <Button variant="ghost" size="sm" className="min-h-11" onClick={() => copyWithFeedback(`Gap: ${result?.gap.toFixed(1)} mm`)}>
            Copy gap value
          </Button>
        </div>
      )}
    </div>
  )
}
