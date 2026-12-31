'use client'

// Fuel Mix Calculator — calculates exact oil amounts for 2-stroke fuel
// ratios. All math happens in the browser with plain JavaScript.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { ratio: '50:1', unit: 'liters' }

const RATIOS = ['50:1', '40:1', '32:1', '25:1', '20:1', '16:1']

export function FuelMixTool() {
  const [fuel, setFuel] = useState('')
  const [customRatio, setCustomRatio] = useState('')
  const [result, setResult] = useState('')
  const [settings, set] = useToolSettings('fuel-mix', DEFAULTS)

  const ratioValue = settings.ratio === 'custom' ? customRatio : settings.ratio

  const calculate = useCallback(() => {
    const fuelNum = parseFloat(fuel)
    if (!fuelNum || fuelNum <= 0) {
      toast.error('Enter a valid fuel amount.')
      setResult('')
      return
    }

    const parts = ratioValue.split(':')
    const oilPart = parseInt(parts[0], 10)
    const fuelPart = parseInt(parts[1], 10)
    if (!fuelPart || fuelPart <= 0) {
      toast.error('Enter a valid ratio like 50:1.')
      setResult('')
      return
    }

    const oilAmount = fuelNum / fuelPart
    const unitLabel = settings.unit === 'liters' ? 'ml' : 'fl oz'
    const oilText = settings.unit === 'liters'
      ? (oilAmount * 1000).toFixed(1)
      : (oilAmount * 128).toFixed(1)

    setResult(`${oilText} ${unitLabel} of oil per ${fuelNum} ${settings.unit} of fuel`)
  }, [fuel, ratioValue, settings.unit])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. No data is sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="fuel">Fuel amount</Label>
        <div className="flex gap-2">
          <Input
            id="fuel"
            type="number"
            min="0"
            step="0.1"
            placeholder="e.g. 5"
            value={fuel}
            onChange={(e) => setFuel(e.target.value)}
            className="min-h-11 flex-1"
          />
          <Select
            value={settings.unit}
            onValueChange={(v) => set({ unit: v })}
          >
            <SelectTrigger className="min-h-11 w-28">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="liters">Liters</SelectItem>
              <SelectItem value="gallons">Gallons</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="ratio">Mix ratio</Label>
        <Select
          value={settings.ratio}
          onValueChange={(v) => set({ ratio: v })}
        >
          <SelectTrigger id="ratio" className="min-h-11 w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {RATIOS.map((r) => (
              <SelectItem key={r} value={r}>{r}</SelectItem>
            ))}
            <SelectItem value="custom">Custom</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {settings.ratio === 'custom' && (
        <div className="space-y-2">
          <Label htmlFor="customRatio">Custom ratio (oil:fuel)</Label>
          <Input
            id="customRatio"
            placeholder="e.g. 33:1"
            value={customRatio}
            onChange={(e) => setCustomRatio(e.target.value)}
            className="min-h-11"
          />
        </div>
      )}

      <Button onClick={calculate} className="min-h-11 w-full sm:w-auto">
        Calculate oil
      </Button>

      {result && (
        <div className="flex items-center gap-2">
          <code className="flex-1 break-all rounded-md border bg-background p-3 text-sm">
            {result}
          </code>
          <Button
            variant="outline"
            size="sm"
            className="min-h-11"
            onClick={() => copyWithFeedback(result)}
          >
            Copy
          </Button>
        </div>
      )}

      <TwoStepClear
        question="Clear all fuel calculations and reset settings?"
        onErase={() => {
          setFuel('')
          setCustomRatio('')
          setResult('')
          set({ ratio: DEFAULTS.ratio, unit: DEFAULTS.unit })
        }}
      />
    </div>
  )
}
