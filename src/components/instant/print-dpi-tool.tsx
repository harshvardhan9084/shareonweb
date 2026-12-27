'use client'

// Print DPI Calculator — calculates the maximum print size for an image
// based on its pixel dimensions and target DPI. Runs entirely in the browser.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { dpi: 300 }

const DPI_PRESETS = [72, 150, 200, 300, 600]

export function PrintDpiTool() {
  const [width, setWidth] = useState('')
  const [height, setHeight] = useState('')
  const [settings, set] = useToolSettings('print-dpi', DEFAULTS)

  const run = useCallback(() => {
    const w = parseFloat(width)
    const h = parseFloat(height)
    if (!width || !height || isNaN(w) || isNaN(h) || w <= 0 || h <= 0) {
      toast.error('Enter valid positive numbers for width and height.')
      return
    }
    const dpi = settings.dpi
    const widthIn = w / dpi
    const heightIn = h / dpi
    const widthCm = widthIn * 2.54
    const heightCm = heightIn * 2.54
    const result = `${widthIn.toFixed(2)} × ${heightIn.toFixed(2)} in (${widthCm.toFixed(2)} × ${heightCm.toFixed(2)} cm)`
    copyWithFeedback(result)
  }, [width, height, settings.dpi])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All calculations happen in this tab. Nothing is sent anywhere." />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="img-width">Image width (pixels)</Label>
          <Input
            id="img-width"
            type="number"
            min="1"
            placeholder="e.g. 3000"
            value={width}
            onChange={(e) => setWidth(e.target.value)}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="img-height">Image height (pixels)</Label>
          <Input
            id="img-height"
            type="number"
            min="1"
            placeholder="e.g. 2000"
            value={height}
            onChange={(e) => setHeight(e.target.value)}
            className="min-h-11"
          />
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="dpi-select">Target DPI</Label>
        <Select value={String(settings.dpi)} onValueChange={(v) => set({ dpi: parseInt(v, 10) })}>
          <SelectTrigger id="dpi-select" className="min-h-11 w-full sm:w-auto">
            <SelectValue placeholder="Select DPI" />
          </SelectTrigger>
          <SelectContent>
            {DPI_PRESETS.map((dpi) => (
              <SelectItem key={dpi} value={String(dpi)}>
                {dpi} DPI
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <Button onClick={run} className="min-h-11 w-full sm:w-auto">
        Calculate & Copy
      </Button>
    </div>
  )
}
