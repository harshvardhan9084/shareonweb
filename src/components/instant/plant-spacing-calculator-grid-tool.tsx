'use client'

// Plant Spacing Grid — calculates how many plants fit in a rectangular bed
// for staggered or grid layouts, draws the arrangement on a scaled canvas,
// and estimates plants needed for a row count. All math and drawing happen
// in this tab with plain browser APIs.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger, SelectContent, SelectItem } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  arrangement: 'staggered',
  spacing: '12',
}

const SPACING_OPTIONS = [
  { value: '6', label: '6 in' },
  { value: '12', label: '12 in' },
  { value: '18', label: '18 in' },
  { value: '24', label: '24 in' },
  { value: 'custom', label: 'Custom' },
]

export function PlantSpacingCalculatorGridTool() {
  const [settings, set] = useToolSettings('plant-spacing-calculator-grid', DEFAULTS)
  const [length, setLength] = useState('')
  const [width, setWidth] = useState('')
  const [customSpacing, setCustomSpacing] = useState('')
  const [rows, setRows] = useState('')
  const [result, setResult] = useState<{ plants: number; rowsCount: number; plantsPerRow: number; spacing: number } | null>(null)

  const spacingValue = useMemo(() => {
    return settings.spacing === 'custom' ? customSpacing : settings.spacing
  }, [settings.spacing, customSpacing])

  const calculate = useCallback(() => {
    const len = parseFloat(length)
    const wid = parseFloat(width)
    const sp = parseFloat(spacingValue)

    if (!len || len <= 0) {
      toast.error('Enter a bed length greater than zero.')
      return
    }
    if (!wid || wid <= 0) {
      toast.error('Enter a bed width greater than zero.')
      return
    }
    if (!sp || sp <= 0) {
      toast.error('Enter a spacing greater than zero.')
      return
    }

    const spacing = Math.floor(sp)
    const isStaggered = settings.arrangement === 'staggered'

    const cols = Math.floor(len / spacing)
    const rowsCount = Math.floor(wid / spacing)
    let plants = 0
    let plantsPerRow = 0

    if (cols > 0 && rowsCount > 0) {
      if (isStaggered) {
        plantsPerRow = cols
        plants = cols * rowsCount + Math.floor(cols / 2) * Math.max(0, rowsCount - 1)
      } else {
        plantsPerRow = cols
        plants = cols * rowsCount
      }
    }

    setResult({ plants, rowsCount, plantsPerRow, spacing })
  }, [length, width, spacingValue, settings.arrangement])

  const canvasRef = useCallback((canvas: HTMLCanvasElement | null) => {
    if (!canvas || !result) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const canvasW = 320
    const canvasH = 200
    canvas.width = canvasW
    canvas.height = canvasH
    ctx.clearRect(0, 0, canvasW, canvasH)

    const scale = Math.min(canvasW / (result.plantsPerRow * result.spacing), canvasH / (result.rowsCount * result.spacing))
    const dotR = 3
    const offsetX = (canvasW - result.plantsPerRow * result.spacing * scale) / 2
    const offsetY = (canvasH - result.rowsCount * result.spacing * scale) / 2

    ctx.fillStyle = '#16a34a'
    const isStaggered = settings.arrangement === 'staggered'

    for (let r = 0; r < result.rowsCount; r++) {
      const rowOffset = isStaggered && r % 2 === 1 ? result.spacing * scale / 2 : 0
      for (let c = 0; c < result.plantsPerRow; c++) {
        const x = offsetX + c * result.spacing * scale + rowOffset
        const y = offsetY + r * result.spacing * scale
        if (x <= canvasW - dotR && y <= canvasH - dotR) {
          ctx.beginPath()
          ctx.arc(x, y, dotR, 0, Math.PI * 2)
          ctx.fill()
        }
      }
    }
  }, [result, settings.arrangement])

  const rowEstimate = useMemo(() => {
    if (!result || !rows) return null
    const r = parseInt(rows, 10)
    if (!r || r <= 0) return null
    return r * result.plantsPerRow
  }, [result, rows])

  const summary = useMemo(() => {
    if (!result) return ''
    return `${result.plants} plants fit in ${result.rowsCount} rows (${result.plantsPerRow} per row) with ${result.spacing} in spacing.`
  }, [result])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All calculations and drawing happen in this tab. Nothing leaves your device." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="bed-length">Bed length (in)</Label>
          <Input
            id="bed-length"
            type="number"
            min="0"
            step="0.5"
            placeholder="e.g. 96"
            value={length}
            onChange={(e) => setLength(e.target.value)}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="bed-width">Bed width (in)</Label>
          <Input
            id="bed-width"
            type="number"
            min="0"
            step="0.5"
            placeholder="e.g. 48"
            value={width}
            onChange={(e) => setWidth(e.target.value)}
            className="min-h-11"
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="spacing-select">Spacing</Label>
          <Select value={settings.spacing} onValueChange={(v) => set({ spacing: v })}>
            <SelectTrigger id="spacing-select" className="min-h-11 w-full">
              <span>{SPACING_OPTIONS.find((o) => o.value === settings.spacing)?.label}</span>
            </SelectTrigger>
            <SelectContent>
              {SPACING_OPTIONS.map((o) => (
                <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        {settings.spacing === 'custom' && (
          <div className="space-y-2">
            <Label htmlFor="custom-spacing">Custom spacing (in)</Label>
            <Input
              id="custom-spacing"
              type="number"
              min="0"
              step="0.5"
              placeholder="e.g. 9"
              value={customSpacing}
              onChange={(e) => setCustomSpacing(e.target.value)}
              className="min-h-11"
            />
          </div>
        )}
      </div>

      <div className="flex gap-2">
        <Button
          variant={settings.arrangement === 'staggered' ? 'default' : 'outline'}
          className="min-h-11 flex-1"
          onClick={() => set({ arrangement: 'staggered' })}
        >
          Staggered
        </Button>
        <Button
          variant={settings.arrangement === 'grid' ? 'default' : 'outline'}
          className="min-h-11 flex-1"
          onClick={() => set({ arrangement: 'grid' })}
        >
          Grid
        </Button>
      </div>

      <Button onClick={calculate} className="min-h-11 w-full">Calculate</Button>

      {result && (
        <div className="space-y-4">
          <div className="rounded-md border bg-background p-4">
            <p className="text-lg font-semibold">{result.plants} plants</p>
            <p className="text-sm text-muted-foreground">
              {result.rowsCount} rows × {result.plantsPerRow} per row ({result.spacing} in spacing)
            </p>
            <canvas ref={canvasRef} className="mt-3 w-full rounded-md border" aria-label="Plant layout preview" />
          </div>

          <div className="space-y-2">
            <Label htmlFor="row-count">Rows you plan to plant</Label>
            <Input
              id="row-count"
              type="number"
              min="0"
              placeholder="e.g. 4"
              value={rows}
              onChange={(e) => setRows(e.target.value)}
              className="min-h-11"
            />
            {rowEstimate !== null && (
              <p className="text-sm text-muted-foreground">
                You'll need about {rowEstimate} plants for {rows} rows.
              </p>
            )}
          </div>

          <div className="flex items-center gap-2">
            <code className="flex-1 break-all rounded-md border bg-background p-3 text-sm">{summary}</code>
            <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(summary)}>
              Copy
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
