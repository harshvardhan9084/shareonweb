'use client'

// Miniature Scale Converter — converts lengths between common tabletop scales
// (28mm, 54mm, 1:72, 1:100, 1:200) and real-world units. All math happens
// in this tab with plain browser APIs; nothing leaves the device.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

// All scales expressed as millimeters per real-world millimeter.
// 28mm and 54mm are actual height scales; ratios are 1:scale.
const SCALES = [
  { id: '28mm', label: '28mm scale', mmPerRealMm: 28 },
  { id: '54mm', label: '54mm scale', mmPerRealMm: 54 },
  { id: '1:72', label: '1:72', mmPerRealMm: 72 },
  { id: '1:100', label: '1:100', mmPerRealMm: 100 },
  { id: '1:200', label: '1:200', mmPerRealMm: 200 },
]

const DEFAULTS = { sourceScale: '28mm' }

const STANDARD_HEIGHTS = [
  { label: '25mm miniature', realHeightMm: 25 },
  { label: '28mm miniature', realHeightMm: 28 },
  { label: '32mm miniature', realHeightMm: 32 },
  { label: '54mm miniature', realHeightMm: 54 },
  { label: '75mm miniature', realHeightMm: 75 },
]

export function MiniatureScaleConverterTool() {
  const [value, setValue] = useState('')
  const [settings, set] = useToolSettings('miniature-scale-converter', DEFAULTS)

  const sourceScale = SCALES.find((s) => s.id === settings.sourceScale) ?? SCALES[0]

  const parsed = useMemo(() => {
    const n = parseFloat(value)
    return Number.isFinite(n) && n >= 0 ? n : null
  }, [value])

  const results = useMemo(() => {
    if (parsed === null) return []
    // Convert input to real-world mm, then to each scale.
    const realMm = parsed / sourceScale.mmPerRealMm
    return SCALES.map((s) => ({
      scale: s,
      valueMm: realMm * s.mmPerRealMm,
    }))
  }, [parsed, sourceScale])

  const handleCopy = useCallback((text: string) => {
    copyWithFeedback(text)
  }, [])

  const handleClear = useCallback(() => {
    setValue('')
  }, [])

  const handleRun = useCallback(() => {
    if (parsed === null) {
      toast.error('Enter a valid non-negative number first.')
    }
  }, [parsed])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="All conversions happen right in this tab. Nothing is sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="scale-select">Source scale</Label>
        <Select value={settings.sourceScale} onValueChange={(v) => set({ sourceScale: v })}>
          <SelectTrigger id="scale-select" className="min-h-11 w-full sm:w-64">
            <SelectValue placeholder="Pick a scale" />
          </SelectTrigger>
          <SelectContent>
            {SCALES.map((s) => (
              <SelectItem key={s.id} value={s.id}>{s.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="length-input">Length in {sourceScale.label}</Label>
        <Input
          id="length-input"
          type="number"
          min="0"
          step="any"
          placeholder="e.g. 28"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          className="min-h-11"
        />
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={handleRun} className="min-h-11 flex-1 sm:flex-none">Convert</Button>
        <TwoStepClear
          question="Clear the input value?"
          onErase={handleClear}
          confirmLabel="Clear"
          keepLabel="Cancel"
        />
      </div>

      {results.length > 0 && (
        <div className="space-y-2">
          <h2 className="text-sm font-medium text-muted-foreground">Equivalents</h2>
          <div className="grid gap-2 sm:grid-cols-2">
            {results.map((r) => (
              <div key={r.scale.id} className="flex items-center justify-between gap-2 rounded-md border bg-background p-3">
                <span className="text-sm font-medium">{r.scale.label}</span>
                <div className="flex items-center gap-2">
                  <code className="text-sm">{r.valueMm.toFixed(2)} mm</code>
                  <Button
                    variant="outline"
                    size="sm"
                    className="min-h-11"
                    onClick={() => handleCopy(`${r.valueMm.toFixed(2)} mm`)}
                  >
                    Copy
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="space-y-2">
        <h2 className="text-sm font-medium text-muted-foreground">Standard miniature heights</h2>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Miniature</TableHead>
              <TableHead>Real height</TableHead>
              <TableHead>In 1:72</TableHead>
              <TableHead>In 1:100</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {STANDARD_HEIGHTS.map((h) => (
              <TableRow key={h.label}>
                <TableCell className="font-medium">{h.label}</TableCell>
                <TableCell>{h.realHeightMm} mm</TableCell>
                <TableCell>{(h.realHeightMm / 72).toFixed(2)} mm</TableCell>
                <TableCell>{(h.realHeightMm / 100).toFixed(2)} mm</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}
