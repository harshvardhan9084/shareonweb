'use client'

// PCB Trace Width Calc — computes required trace width from current, copper
// weight, and temperature rise using IPC-2221, plus resistance/voltage drop.
// All math happens in this tab; nothing is sent anywhere.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  current: '1',
  copperOz: '1',
  length: '25',
  ambient: '25',
  rise: '10',
  layer: 'external',
}

const STANDARD_WIDTHS_MIL = [5, 6, 8, 10, 12, 15, 20, 25, 30, 40, 50, 75, 100, 150, 200, 250, 300, 400, 500]

interface Result {
  area: number
  widthMil: number
  widthMm: number
  resistance: number
  voltageDrop: number
  standardRows: { mil: number; mm: number; ok: boolean }[]
}

export function PcbTraceCurrentCapacityTool() {
  const [settings, set] = useToolSettings('pcb-trace-current-capacity', DEFAULTS)
  const [result, setResult] = useState<Result | null>(null)

  const current = parseFloat(settings.current)
  const copperOz = parseFloat(settings.copperOz)
  const length = parseFloat(settings.length)
  const ambient = parseFloat(settings.ambient)
  const rise = parseFloat(settings.rise)
  const layer = settings.layer

  const run = useCallback(() => {
    if (!current || current <= 0) {
      toast.error('Enter a positive current in amps.')
      return
    }
    if (!copperOz || copperOz <= 0) {
      toast.error('Enter a positive copper weight in oz/ft².')
      return
    }
    if (!length || length <= 0) {
      toast.error('Enter a positive trace length in mm.')
      return
    }
    if (ambient < 0 || rise <= 0) {
      toast.error('Temperature must be non-negative and rise must be positive.')
      return
    }

    const k = layer === 'internal' ? 0.024 : 0.048
    const b = layer === 'internal' ? 0.44 : 0.44
    const c = layer === 'internal' ? 0.725 : 0.725
    const d = layer === 'internal' ? 1.0 : 1.0

    const area = Math.pow(current / (k * Math.pow(rise, b)), 1 / c) // mil²
    const widthMil = area / (copperOz * 1.378)
    const widthMm = widthMil * 0.0254

    // Resistance: R = ρ * L / A, ρ = 1.724e-5 Ω·mm for copper at 20°C
    // Area in mm² = area mil² * 0.00064516
    const areaMm2 = area * 0.00064516
    const tempCoeff = 1 + 0.00393 * (ambient + rise - 20)
    const resistance = (1.724e-5 * length * tempCoeff) / areaMm2
    const voltageDrop = resistance * current

    const standardRows = STANDARD_WIDTHS_MIL.map((mil) => ({
      mil,
      mm: mil * 0.0254,
      ok: mil >= widthMil,
    }))

    setResult({ area, widthMil, widthMm, resistance, voltageDrop, standardRows })
  }, [current, copperOz, length, ambient, rise, layer])

  const formatted = useMemo(() => {
    if (!result) return null
    return {
      widthMil: result.widthMil.toFixed(2),
      widthMm: result.widthMm.toFixed(3),
      resistance: result.resistance.toFixed(4),
      voltageDrop: result.voltageDrop.toFixed(4),
    }
  }, [result])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All calculations run in this tab. Your values never leave your device." />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="current">Current (A)</Label>
          <Input
            id="current"
            type="number"
            min="0.001"
            step="0.1"
            value={settings.current}
            onChange={(e) => set({ current: e.target.value })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="copperOz">Copper thickness (oz/ft²)</Label>
          <Input
            id="copperOz"
            type="number"
            min="0.1"
            step="0.5"
            value={settings.copperOz}
            onChange={(e) => set({ copperOz: e.target.value })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="length">Trace length (mm)</Label>
          <Input
            id="length"
            type="number"
            min="0.1"
            step="1"
            value={settings.length}
            onChange={(e) => set({ length: e.target.value })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="ambient">Ambient temperature (°C)</Label>
          <Input
            id="ambient"
            type="number"
            min="0"
            step="1"
            value={settings.ambient}
            onChange={(e) => set({ ambient: e.target.value })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="rise">Temperature rise (°C)</Label>
          <Input
            id="rise"
            type="number"
            min="1"
            step="1"
            value={settings.rise}
            onChange={(e) => set({ rise: e.target.value })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="layer-select">Layer type</Label>
          <Select value={settings.layer} onValueChange={(v) => set({ layer: v })}>
            <SelectTrigger id="layer-select" className="min-h-11 w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="external">External</SelectItem>
              <SelectItem value="internal">Internal</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <Button onClick={run} className="min-h-11 w-full sm:w-auto">
        Calculate trace width
      </Button>

      {result && formatted && (
        <div className="space-y-4">
          <div className="rounded-md border bg-background p-4">
            <div className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
              <div>
                <p className="text-muted-foreground">Required width</p>
                <p className="text-lg font-semibold">{formatted.widthMil} mils</p>
                <p className="text-muted-foreground">{formatted.widthMm} mm</p>
              </div>
              <div>
                <p className="text-muted-foreground">Resistance (at temp)</p>
                <p className="text-lg font-semibold">{formatted.resistance} Ω</p>
                <p className="text-muted-foreground">Voltage drop: {formatted.voltageDrop} V</p>
              </div>
            </div>
          </div>

          <div>
            <h3 className="mb-2 text-sm font-medium">Nearest standard trace widths</h3>
            <div className="overflow-x-auto rounded-md border">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-muted/50">
                    <th className="p-2 text-left font-medium">mils</th>
                    <th className="p-2 text-left font-medium">mm</th>
                    <th className="p-2 text-left font-medium">Suitable</th>
                  </tr>
                </thead>
                <tbody>
                  {result.standardRows.slice(0, 12).map((row) => (
                    <tr key={row.mil} className="border-b last:border-0">
                      <td className="p-2">{row.mil}</td>
                      <td className="p-2">{row.mm.toFixed(3)}</td>
                      <td className="p-2">{row.ok ? '✓' : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <Button
            variant="outline"
            className="min-h-11 w-full sm:w-auto"
            onClick={() =>
              copyWithFeedback(
                `PCB Trace Width\nRequired width: ${formatted.widthMil} mils (${formatted.widthMm} mm)\nResistance: ${formatted.resistance} Ω\nVoltage drop: ${formatted.voltageDrop} V`
              )
            }
          >
            Copy results
          </Button>
        </div>
      )}
    </div>
  )
}
