'use client'

// Paint Area Calculator — estimates paint needed for a room's walls and ceiling
// from dimensions, doors, windows, and coats. All math runs on-device in the browser.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob, safeFilename } from '@/lib/download'

const DEFAULTS = {
  length: '4',
  width: '3',
  height: '2.5',
  doors: '1',
  windows: '1',
  coats: '2',
  unit: 'metric',
  includeCeiling: true,
}

const COVERAGE_L_PER_M2 = 0.1 // typical paint coverage: 10 m² per liter per coat
const SQFT_PER_M2 = 10.7639
const DOOR_M2 = 1.8
const WINDOW_M2 = 1.2
const MAX_VALUE = 10000

export function PaintAreaTool() {
  const [settings, set] = useToolSettings('paint-area', DEFAULTS)
  const [summary, setSummary] = useState('')

  const parseNum = (s: string) => {
    const cleaned = s.trim().replace(',', '.')
    const v = parseFloat(cleaned)
    if (!Number.isFinite(v) || v <= 0 || v > MAX_VALUE) return null
    return v
  }

  const length = parseNum(settings.length)
  const width = parseNum(settings.width)
  const height = parseNum(settings.height)
  const doors = parseNum(settings.doors)
  const windows = parseNum(settings.windows)
  const coats = Math.min(4, Math.max(1, Math.round(Number(settings.coats) || 2)))

  const result = useMemo(() => {
    const toM2 = (v: number) => (settings.unit === 'imperial' ? v / SQFT_PER_M2 : v)
    if (length === null || width === null || height === null) return null
    const doorsM2 = doors === null ? 0 : toM2(doors * DOOR_M2)
    const windowsM2 = windows === null ? 0 : toM2(windows * WINDOW_M2)
    const wallArea = Math.max(0, 2 * (length + width) * height - doorsM2 - windowsM2)
    const ceilingArea = settings.includeCeiling ? length * width : 0
    const wallLiters = (wallArea * COVERAGE_L_PER_M2 * coats).toFixed(1)
    const ceilingLiters = (ceilingArea * COVERAGE_L_PER_M2 * coats).toFixed(1)
    return {
      wallArea: wallArea.toFixed(1),
      ceilingArea: ceilingArea.toFixed(1),
      wallLiters,
      ceilingLiters,
      total: (parseFloat(wallLiters) + parseFloat(ceilingLiters)).toFixed(1),
    }
  }, [length, width, height, doors, windows, coats, settings.unit, settings.includeCeiling])

  const buildSummary = useCallback(() => {
    if (!result) return ''
    const unitLabel = settings.unit === 'imperial' ? 'sq ft' : 'm²'
    const lines = [
      'Paint Area Estimate',
      `Walls: ${result.wallArea} ${unitLabel} → ${result.wallLiters} L`,
    ]
    if (settings.includeCeiling) {
      lines.push(`Ceiling: ${result.ceilingArea} ${unitLabel} → ${result.ceilingLiters} L`)
    }
    lines.push(`Coats: ${coats}`, `Total paint needed: ${result.total} L`)
    return lines.join('\n')
  }, [result, settings.unit, settings.includeCeiling, coats])

  const run = useCallback(() => {
    if (length === null || width === null || height === null) {
      toast.error('Enter valid room length, width, and height.')
      return
    }
    const text = buildSummary()
    setSummary(text)
    toast.success('Estimate ready.')
  }, [length, width, height, buildSummary])

  const handleDownload = useCallback(() => {
    if (!summary) {
      toast.error('Calculate first before downloading.')
      return
    }
    const blob = new Blob([summary], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, safeFilename('paint-area-estimate.txt', 'paint-estimate.txt'))
  }, [summary])

  const clearAll = useCallback(() => {
    set({ length: '', width: '', height: '', doors: '', windows: '' })
    setSummary('')
    toast.success('Cleared.')
  }, [set])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything is calculated in this tab. No data leaves your device." />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="length">Room length</Label>
          <Input
            id="length"
            type="number"
            min="0.1"
            max={String(MAX_VALUE)}
            step="0.1"
            value={settings.length}
            onChange={(e) => set({ length: e.target.value })}
            className="min-h-11"
            placeholder="e.g. 4"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="width">Room width</Label>
          <Input
            id="width"
            type="number"
            min="0.1"
            max={String(MAX_VALUE)}
            step="0.1"
            value={settings.width}
            onChange={(e) => set({ width: e.target.value })}
            className="min-h-11"
            placeholder="e.g. 3"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="height">Ceiling height</Label>
          <Input
            id="height"
            type="number"
            min="0.1"
            max={String(MAX_VALUE)}
            step="0.1"
            value={settings.height}
            onChange={(e) => set({ height: e.target.value })}
            className="min-h-11"
            placeholder="e.g. 2.5"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="doors">Doors</Label>
          <Input
            id="doors"
            type="number"
            min="0"
            max={String(MAX_VALUE)}
            step="1"
            value={settings.doors}
            onChange={(e) => set({ doors: e.target.value })}
            className="min-h-11"
            placeholder="e.g. 1"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="windows">Windows</Label>
          <Input
            id="windows"
            type="number"
            min="0"
            max={String(MAX_VALUE)}
            step="1"
            value={settings.windows}
            onChange={(e) => set({ windows: e.target.value })}
            className="min-h-11"
            placeholder="e.g. 1"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="unit">Units</Label>
          <Select value={settings.unit} onValueChange={(v) => set({ unit: v })}>
            <SelectTrigger id="unit" className="min-h-11">
              <span>{settings.unit === 'metric' ? 'Metric (m)' : 'Imperial (ft)'}</span>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="metric">Metric (m)</SelectItem>
              <SelectItem value="imperial">Imperial (ft)</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="coats">Coats</Label>
          <Select value={String(coats)} onValueChange={(v) => set({ coats: v })}>
            <SelectTrigger id="coats" className="min-h-11">
              <span>{coats}</span>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="1">1</SelectItem>
              <SelectItem value="2">2</SelectItem>
              <SelectItem value="3">3</SelectItem>
              <SelectItem value="4">4</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="flex items-end pb-2">
          <label className="flex items-center gap-2 text-sm font-medium">
            <Switch checked={settings.includeCeiling} onCheckedChange={(v) => set({ includeCeiling: v })} />
            Include ceiling
          </label>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={run} className="min-h-11">Calculate</Button>
        <TwoStepClear
          question="Clear all paint area inputs?"
          onErase={clearAll}
          trigger={<Button variant="outline" className="min-h-11">Clear</Button>}
        />
      </div>

      {result && (
        <div className="rounded-md border border-border bg-background p-4 text-sm">
          <p className="font-medium">Estimated paint needed</p>
          <p>Walls: <span className="font-semibold">{result.wallLiters} L</span> ({result.wallArea} {settings.unit === 'imperial' ? 'sq ft' : 'm²'})</p>
          {settings.includeCeiling && (
            <p>Ceiling: <span className="font-semibold">{result.ceilingLiters} L</span> ({result.ceilingArea} {settings.unit === 'imperial' ? 'sq ft' : 'm²'})</p>
          )}
          <p className="mt-1 border-t pt-1">Total: <span className="font-semibold">{result.total} L</span> for {coats} coat{coats > 1 ? 's' : ''}</p>
        </div>
      )}

      {summary && (
        <div className="flex flex-wrap items-center gap-2">
          <pre className="flex-1 whitespace-pre-wrap rounded-md border border-border bg-background p-3 text-xs">{summary}</pre>
          <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(summary)}>Copy</Button>
          <Button variant="outline" size="sm" className="min-h-11" onClick={handleDownload}>Download</Button>
        </div>
      )}
    </div>
  )
}