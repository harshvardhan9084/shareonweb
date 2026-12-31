'use client'

// Brake Pad Wear Estimator — calculates pad wear percentage and predicts
// remaining miles from thickness and mileage data. All math runs locally.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { rear: false }

export function BrakePadWearEstimatorTool() {
  const [current, setCurrent] = useState('')
  const [fresh, setFresh] = useState('')
  const [miles, setMiles] = useState('')
  const [result, setResult] = useState<{ pct: number; left: number } | null>(null)
  const [settings, set] = useToolSettings('brake-pad-wear-estimator', DEFAULTS)

  const run = useCallback(() => {
    const cur = parseFloat(current)
    const newTh = parseFloat(fresh)
    const mi = parseFloat(miles)
    if (!current || !fresh || !miles || isNaN(cur) || isNaN(newTh) || isNaN(mi)) {
      toast.error('Enter all three values first.')
      return
    }
    if (cur <= 0 || newTh <= 0 || mi <= 0) {
      toast.error('Values must be positive numbers.')
      return
    }
    if (cur > newTh) {
      toast.error('Current thickness can\'t exceed new thickness.')
      return
    }
    const worn = newTh - cur
    const pct = (worn / newTh) * 100
    const rate = mi / Math.max(worn, 0.01)
    const factor = settings.rear ? 0.8 : 1
    const left = Math.max(0, Math.round(rate * worn * factor * (1 - pct / 100) * 0.01) * 100)
    setResult({ pct: Math.min(100, pct), left })
  }, [current, fresh, miles, settings.rear])

  const color = result ? (result.pct < 50 ? 'bg-green-500' : result.pct < 75 ? 'bg-yellow-500' : 'bg-red-500') : 'bg-muted'

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All calculations happen in this tab — nothing leaves your device." />
      <div className="space-y-2">
        <Label htmlFor="current">Current pad thickness (mm)</Label>
        <Input id="current" type="number" min="0" step="0.1" placeholder="e.g. 4.5" value={current} onChange={(e) => setCurrent(e.target.value)} className="min-h-11" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="fresh">New pad thickness (mm)</Label>
        <Input id="fresh" type="number" min="0" step="0.1" placeholder="e.g. 10" value={fresh} onChange={(e) => setFresh(e.target.value)} className="min-h-11" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="miles">Miles since last replacement</Label>
        <Input id="miles" type="number" min="0" step="100" placeholder="e.g. 15000" value={miles} onChange={(e) => setMiles(e.target.value)} className="min-h-11" />
      </div>
      <div className="flex items-center gap-2">
        <Checkbox id="rear" checked={settings.rear} onCheckedChange={(v) => set({ rear: v === true })} />
        <Label htmlFor="rear" className="text-sm">Rear brakes (lighter load)</Label>
      </div>
      <Button onClick={run} className="min-h-11 w-full sm:w-auto">Estimate wear</Button>
      {result && (
        <div className="space-y-3">
          <div className="rounded-md border bg-background p-4">
            <div className="flex justify-between text-sm font-medium">
              <span>Wear remaining</span>
              <span>{Math.round(100 - result.pct)}%</span>
            </div>
            <div className="mt-2 h-3 w-full overflow-hidden rounded-full bg-muted">
              <div className={`h-full rounded-full ${color}`} style={{ width: `${100 - result.pct}%` }} />
            </div>
            <p className="mt-2 text-sm text-muted-foreground">
              Estimated miles left: <span className="font-semibold text-foreground">{result.left.toLocaleString()}</span>
            </p>
          </div>
          <Button variant="outline" className="min-h-11 w-full sm:w-auto" onClick={() => copyWithFeedback(`Brake pads: ${Math.round(100 - result.pct)}% wear remaining, ~${result.left.toLocaleString()} miles left`)}>
            Copy result
          </Button>
        </div>
      )}
    </div>
  )
}
