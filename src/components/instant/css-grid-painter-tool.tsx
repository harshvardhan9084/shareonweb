'use client'

// CSS Grid Painter — design a CSS grid layout by painting cells, then copy
// the generated grid-template-areas code. All rendering happens locally in
// this tab via the Canvas API and plain DOM, so nothing is ever uploaded.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  rows: 3,
  cols: 4,
  gap: 4,
  background: '#ffffff',
  aspect: false,
}

const PALETTE = ['#f87171', '#fbbf24', '#34d399', '#60a5fa', '#c084fc', '#f472b6', '#94a3b8', '#000000']

export function CssGridPainterTool() {
  const [settings, set] = useToolSettings('css-grid-painter', DEFAULTS)
  const [cells, setCells] = useState<string[]>(() => Array(settings.rows * settings.cols).fill(''))
  const [activeColor, setActiveColor] = useState(PALETTE[0])

  const count = settings.rows * settings.cols
  const grid = useMemo(() => {
    if (cells.length !== count) return Array(count).fill('')
    return cells
  }, [cells, count])

  const paint = useCallback((i: number) => {
    setCells(prev => {
      const next = [...prev]
      next[i] = next[i] ? '' : activeColor
      return next
    })
  }, [activeColor])

  const reset = useCallback(() => {
    setCells(Array(count).fill(''))
  }, [count])

  const updateRows = useCallback((v: string) => {
    const n = Math.max(1, Math.min(12, Number(v) || 1))
    set({ rows: n })
    setCells(prev => {
      const next = Array(settings.cols * n).fill('')
      for (let r = 0; r < Math.min(settings.rows, n); r++) {
        for (let c = 0; c < settings.cols; c++) {
          next[r * settings.cols + c] = prev[r * settings.cols + c] || ''
        }
      }
      return next
    })
  }, [settings.rows, settings.cols, set])

  const updateCols = useCallback((v: string) => {
    const n = Math.max(1, Math.min(12, Number(v) || 1))
    set({ cols: n })
    setCells(prev => {
      const next = Array(settings.rows * n).fill('')
      for (let r = 0; r < settings.rows; r++) {
        for (let c = 0; c < Math.min(settings.cols, n); c++) {
          next[r * n + c] = prev[r * settings.cols + c] || ''
        }
      }
      return next
    })
  }, [settings.rows, settings.cols, set])

  const generateCss = useCallback(() => {
    const names: string[][] = []
    let idx = 0
    for (let r = 0; r < settings.rows; r++) {
      const row: string[] = []
      for (let c = 0; c < settings.cols; c++) {
        const color = grid[r * settings.cols + c]
        if (color) {
          const existing = names.findIndex(rowArr => rowArr.includes(color))
          if (existing >= 0) {
            row.push((existing + 1).toString())
          } else {
            idx++
            row.push(idx.toString())
          }
        } else {
          row.push('.')
        }
      }
      names.push(row)
    }

    const areas = names.map(row => `    "${row.join(' ')}"`).join('\n')
    const square = settings.aspect ? '\n  aspect-ratio: 1;' : ''
    return `display: grid;\n  grid-template-columns: repeat(${settings.cols}, 1fr);\n  grid-template-rows: repeat(${settings.rows}, 1fr);\n  gap: ${settings.gap}px;\n  background: ${settings.background};\n  grid-template-areas: \n${areas};${square}`
  }, [grid, settings])

  const copyCss = useCallback(() => {
    const css = generateCss()
    copyWithFeedback(css)
  }, [generateCss])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Your grid and colors are drawn and processed entirely in this tab — nothing is sent anywhere." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="grid-rows">Rows</Label>
          <Input
            id="grid-rows"
            type="number"
            min={1}
            max={12}
            value={settings.rows}
            onChange={(e) => updateRows(e.target.value)}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="grid-cols">Columns</Label>
          <Input
            id="grid-cols"
            type="number"
            min={1}
            max={12}
            value={settings.cols}
            onChange={(e) => updateCols(e.target.value)}
            className="min-h-11"
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label>Gap</Label>
        <Slider
          value={[settings.gap]}
          onValueChange={([v]) => set({ gap: v })}
          min={0}
          max={40}
          step={1}
          className="py-2"
        />
        <span className="text-sm text-muted-foreground">{settings.gap}px</span>
      </div>

      <div className="space-y-2">
        <Label htmlFor="grid-bg">Background</Label>
        <Input
          id="grid-bg"
          type="color"
          value={settings.background}
          onChange={(e) => set({ background: e.target.value })}
          className="h-11 w-20 p-1"
        />
      </div>

      <div className="flex flex-wrap gap-2">
        {PALETTE.map(color => (
          <button
            key={color}
            type="button"
            onClick={() => setActiveColor(color)}
            aria-label={`Use color ${color}`}
            className={`h-11 w-11 rounded-md border transition-transform ${activeColor === color ? 'scale-110 ring-2 ring-ring' : ''}`}
            style={{ backgroundColor: color }}
          />
        ))}
      </div>

      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={settings.aspect}
          onChange={(e) => set({ aspect: e.target.checked })}
          className="h-5 w-5"
        />
        Lock aspect ratio (square cells)
      </label>

      <div
        className="grid w-full gap-2 rounded-lg border p-3"
        style={{
          gridTemplateColumns: `repeat(${settings.cols}, 1fr)`,
          gridTemplateRows: `repeat(${settings.rows}, 1fr)`,
          background: settings.background,
          aspectRatio: settings.aspect ? '1' : undefined,
          minHeight: 200,
        }}
      >
        {grid.map((color, i) => (
          <button
            key={i}
            type="button"
            onClick={() => paint(i)}
            aria-label={`Paint cell ${i + 1}`}
            className="min-h-11 rounded-sm transition-colors"
            style={{ backgroundColor: color || 'transparent', border: '1px solid rgba(0,0,0,0.2)' }}
          />
        ))}
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={copyCss} className="min-h-11">Copy CSS</Button>
        <TwoStepClear onErase={reset} question="Clear the entire grid?" />
      </div>

      <div className="rounded-md border bg-muted p-4">
        <pre className="overflow-x-auto text-xs leading-relaxed">
          <code>{generateCss()}</code>
        </pre>
      </div>
    </div>
  )
}