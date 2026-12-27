'use client'

// Tractor Wheel Slip — calculates slip percentage, power loss, and speed correction.
// All math runs locally in the browser; nothing is transmitted.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { unit: 'mph', tireSize: '18.4R38' }

const TIRE_SIZES = ['18.4R38', '20.8R42', '16.9R30', '14.9R28', '23.1R30', '12.4R16']

export function TractorWheelSlipCalcTool() {
  const [groundSpeed, setGroundSpeed] = useState('')
  const [wheelSpeed, setWheelSpeed] = useState('')
  const [settings, set] = useToolSettings('tractor-wheel-slip-calc', DEFAULTS)
  const [result, setResult] = useState<{ slip: number; powerLoss: number; correction: number; unit: string } | null>(null)

  const run = useCallback(() => {
    const gs = parseFloat(groundSpeed)
    const ws = parseFloat(wheelSpeed)
    if (groundSpeed.trim() === '' || isNaN(gs) || gs < 0) {
      toast.error('Enter a valid ground speed.')
      return
    }
    if (wheelSpeed.trim() === '' || isNaN(ws) || ws <= 0) {
      toast.error('Theoretical wheel speed must be positive.')
      return
    }
    if (gs === 0) {
      toast.error('Ground speed is zero — the tractor is stationary, so slip is undefined.')
      setResult(null)
      return
    }
    const slip = Math.max(0, ((ws - gs) / ws) * 100)
    const powerLoss = Math.min(100, slip * 0.7)
    const correction = ws * (1 - 0.1 * (slip / 100))
    setResult({ slip, powerLoss, correction, unit: settings.unit })
  }, [groundSpeed, wheelSpeed, settings.unit])

  const copyResult = useCallback(() => {
    if (!result) return
    const text = `Slip: ${result.slip.toFixed(1)}%\nPower loss: ${result.powerLoss.toFixed(1)}%\nRecommended ground speed: ${result.correction.toFixed(1)} ${result.unit}`
    copyWithFeedback(text)
  }, [result])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All calculations happen in this tab — nothing leaves your device." />
      <div className="space-y-2">
        <Label htmlFor="unit">Unit</Label>
        <Select value={settings.unit} onValueChange={(v) => set({ unit: v })}>
          <SelectTrigger id="unit" className="min-h-11">
            <span>{settings.unit}</span>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="mph">mph</SelectItem>
            <SelectItem value="km/h">km/h</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-2">
        <Label htmlFor="ground-speed">Actual ground speed ({settings.unit})</Label>
        <Input id="ground-speed" type="number" min="0" step="0.1" placeholder="e.g. 5.0" value={groundSpeed} onChange={(e) => setGroundSpeed(e.target.value)} className="min-h-11" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="wheel-speed">Theoretical wheel speed ({settings.unit})</Label>
        <Input id="wheel-speed" type="number" min="0" step="0.1" placeholder="e.g. 5.5" value={wheelSpeed} onChange={(e) => setWheelSpeed(e.target.value)} className="min-h-11" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="tire-size">Tire size</Label>
        <Select value={settings.tireSize} onValueChange={(v) => set({ tireSize: v })}>
          <SelectTrigger id="tire-size" className="min-h-11">
            <span>{settings.tireSize}</span>
          </SelectTrigger>
          <SelectContent>
            {TIRE_SIZES.map((size) => (
              <SelectItem key={size} value={size}>{size}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <Button onClick={run} className="min-h-11 w-full sm:w-auto">Calculate slip</Button>
      {result && (
        <div className="space-y-3 rounded-md border bg-background p-4">
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">Slip</span>
            <span className={`text-2xl font-bold ${result.slip > 30 ? 'text-destructive' : 'text-foreground'}`}>
              {result.slip.toFixed(1)}%
            </span>
          </div>
          <div className="h-3 w-full overflow-hidden rounded-full bg-muted">
            <div className={`h-full rounded-full ${result.slip > 30 ? 'bg-destructive' : 'bg-primary'}`} style={{ width: `${Math.min(100, result.slip)}%` }} />
          </div>
          {result.slip > 30 && (
            <p className="text-sm text-destructive">Warning: slip above 30% — you are losing significant traction.</p>
          )}
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">Effective pulling power loss</span>
            <span className="font-semibold">{result.powerLoss.toFixed(1)}%</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">Recommended ground speed</span>
            <span className="font-semibold">{result.correction.toFixed(1)} {result.unit}</span>
          </div>
          <Button variant="outline" size="sm" className="min-h-11 w-full" onClick={copyResult}>Copy result</Button>
        </div>
      )}
    </div>
  )
}
