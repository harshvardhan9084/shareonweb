'use client'

// Print Size Calculator — converts pixel dimensions to physical print sizes
// in inches and centimeters at a given DPI. All math happens in this tab,
// so nothing leaves your device.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { dpi: 300 }

const COMMON_DPIS = [72, 150, 300, 600, 1200]

function clampPixels(value: number): number {
  if (!Number.isFinite(value) || value <= 0) return 1
  return Math.floor(value)
}

function clampDpi(value: number): number {
  if (!Number.isFinite(value)) return 300
  return Math.max(10, Math.round(value))
}

function inchesToCm(inches: number): number {
  return inches * 2.54
}

export function DpiPrintSizeCalculatorTool() {
  const [width, setWidth] = useState('3000')
  const [height, setHeight] = useState('2000')
  const [settings, set] = useToolSettings('dpi-print-size-calculator', DEFAULTS)

  const widthPx = clampPixels(Number(width))
  const heightPx = clampPixels(Number(height))
  const dpi = clampDpi(Number(settings.dpi))

  const widthIn = widthPx / dpi
  const heightIn = heightPx / dpi
  const widthCm = inchesToCm(widthIn)
  const heightCm = inchesToCm(heightIn)

  const handleDpiChange = useCallback(
    (value: string) => {
      const parsed = Number(value)
      if (value === '' || Number.isNaN(parsed)) {
        set({ dpi: 300 })
        toast.error('Enter a valid DPI.')
        return
      }
      set({ dpi: parsed })
    },
    [set]
  )

  const buildTableText = useCallback(() => {
    const lines = COMMON_DPIS.map((d) => {
      const wIn = widthPx / d
      const hIn = heightPx / d
      return `${d} DPI: ${wIn.toFixed(2)} × ${hIn.toFixed(2)} in (${inchesToCm(wIn).toFixed(2)} × ${inchesToCm(hIn).toFixed(2)} cm)`
    })
    return lines.join('\n')
  }, [widthPx, heightPx])

  const copyTable = useCallback(async () => {
    const ok = await copyWithFeedback(buildTableText())
    if (!ok) toast.error('Could not copy the table.')
  }, [buildTableText])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All calculations happen in this tab. Your image data never leaves this device." />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="px-width">Image width (pixels)</Label>
          <Input
            id="px-width"
            type="number"
            min="1"
            value={width}
            onChange={(e) => setWidth(e.target.value)}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="px-height">Image height (pixels)</Label>
          <Input
            id="px-height"
            type="number"
            min="1"
            value={height}
            onChange={(e) => setHeight(e.target.value)}
            className="min-h-11"
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="dpi-input">DPI (dots per inch)</Label>
        <Input
          id="dpi-input"
          type="number"
          min="10"
          value={settings.dpi}
          onChange={(e) => handleDpiChange(e.target.value)}
          className="min-h-11"
        />
      </div>

      <div className="rounded-lg border bg-background p-4">
        <h2 className="text-sm font-semibold">Print size at {dpi} DPI</h2>
        <dl className="mt-2 grid grid-cols-1 gap-2 text-sm sm:grid-cols-2">
          <div className="flex justify-between gap-2">
            <dt className="text-muted-foreground">Width</dt>
            <dd className="font-medium">{widthIn.toFixed(2)} in ({widthCm.toFixed(2)} cm)</dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt className="text-muted-foreground">Height</dt>
            <dd className="font-medium">{heightIn.toFixed(2)} in ({heightCm.toFixed(2)} cm)</dd>
          </div>
        </dl>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold">Common DPI comparison</h2>
          <Button variant="outline" size="sm" className="min-h-11" onClick={copyTable}>
            Copy table
          </Button>
        </div>
        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-muted/50">
                <th className="px-3 py-2 text-left font-medium">DPI</th>
                <th className="px-3 py-2 text-left font-medium">Inches</th>
                <th className="px-3 py-2 text-left font-medium">Centimeters</th>
              </tr>
            </thead>
            <tbody>
              {COMMON_DPIS.map((d) => (
                <tr key={d} className="border-b last:border-0">
                  <td className="px-3 py-2">{d}</td>
                  <td className="px-3 py-2">
                    {(widthPx / d).toFixed(2)} × {(heightPx / d).toFixed(2)}
                  </td>
                  <td className="px-3 py-2">
                    {inchesToCm(widthPx / d).toFixed(2)} × {inchesToCm(heightPx / d).toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
