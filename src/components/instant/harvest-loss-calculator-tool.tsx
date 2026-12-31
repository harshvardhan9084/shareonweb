'use client'

// Harvest Loss Calculator — estimates harvest loss percentage and dollar value
// from yield and sample loss inputs. All math happens in this browser tab.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  cropType: 'corn',
  expectedYield: '',
  actualWeight: '',
  sampleLoss: '',
  price: '',
  sellableOnly: false,
}

const CROPS: Record<string, { unit: string; sampleArea: string }> = {
  corn: { unit: 'bu', sampleArea: '1/1000 acre' },
  soybean: { unit: 'bu', sampleArea: '1/1000 acre' },
  wheat: { unit: 'bu', sampleArea: '1/1000 acre' },
  barley: { unit: 'bu', sampleArea: '1/1000 acre' },
  oat: { unit: 'bu', sampleArea: '1/1000 acre' },
  sorghum: { unit: 'bu', sampleArea: '1/1000 acre' },
  sunflower: { unit: 'lb', sampleArea: '1/1000 acre' },
}

export function HarvestLossCalculatorTool() {
  const [settings, set] = useToolSettings('harvest-loss-calculator', DEFAULTS)
  const [result, setResult] = useState<{ lossPct: number; lossValue: number; expectedTotal: number; actualTotal: number } | null>(null)

  const crop = CROPS[settings.cropType] ?? CROPS.corn

  const run = useCallback(() => {
    const expected = parseFloat(settings.expectedYield)
    const actual = parseFloat(settings.actualWeight)
    const sample = parseFloat(settings.sampleLoss)
    const price = parseFloat(settings.price) || 0

    if (!settings.expectedYield || !settings.actualWeight || !settings.sampleLoss || !settings.price) {
      toast.error('Fill in all fields first.')
      return
    }
    if (isNaN(expected) || isNaN(actual) || isNaN(sample) || isNaN(price)) {
      toast.error('Enter valid numbers in every field.')
      return
    }
    if (actual <= 0) {
      toast.error('Actual harvested weight must be greater than zero.')
      return
    }

    const expectedTotal = expected
    const actualTotal = actual
    const lossPct = ((expectedTotal - actualTotal) / expectedTotal) * 100
    const lossValue = lossPct / 100 * expectedTotal * price

    setResult({ lossPct, lossValue, expectedTotal, actualTotal })

    if (lossPct > 10) {
      toast.warning('Loss exceeds 10% — consider adjusting your harvest settings.')
    }
  }, [settings])

  const chartData = useMemo(() => {
    if (!result) return null
    const max = Math.max(result.expectedTotal, result.actualTotal, 1)
    return {
      expectedPct: (result.expectedTotal / max) * 100,
      actualPct: (result.actualTotal / max) * 100,
    }
  }, [result])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything runs in this tab — no data is sent anywhere." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="crop-type">Crop type</Label>
          <Select
            value={settings.cropType}
            onValueChange={(v) => set({ cropType: v })}
          >
            <SelectTrigger id="crop-type" className="min-h-11 w-full">
              <span>{settings.cropType}</span>
            </SelectTrigger>
            <SelectContent>
              {Object.entries(CROPS).map(([key]) => (
                <SelectItem key={key} value={key}>{key}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="expected-yield">Expected yield (per acre)</Label>
          <Input
            id="expected-yield"
            type="number"
            inputMode="decimal"
            placeholder="e.g. 180"
            value={settings.expectedYield}
            onChange={(e) => set({ expectedYield: e.target.value })}
            className="min-h-11"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="actual-weight">Actual harvested weight (per acre)</Label>
          <Input
            id="actual-weight"
            type="number"
            inputMode="decimal"
            placeholder="e.g. 165"
            value={settings.actualWeight}
            onChange={(e) => set({ actualWeight: e.target.value })}
            className="min-h-11"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="sample-loss">Sample loss weight ({crop.sampleArea})</Label>
          <Input
            id="sample-loss"
            type="number"
            inputMode="decimal"
            placeholder="e.g. 0.5"
            value={settings.sampleLoss}
            onChange={(e) => set({ sampleLoss: e.target.value })}
            className="min-h-11"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="price">Price per {crop.unit}</Label>
          <Input
            id="price"
            type="number"
            inputMode="decimal"
            placeholder="e.g. 4.50"
            value={settings.price}
            onChange={(e) => set({ price: e.target.value })}
            className="min-h-11"
          />
        </div>

        <div className="flex items-center space-x-2 pt-6">
          <Switch
            id="sellable-only"
            checked={settings.sellableOnly}
            onCheckedChange={(v) => set({ sellableOnly: v })}
          />
          <Label htmlFor="sellable-only">Sellable loss only</Label>
        </div>
      </div>

      <Button onClick={run} className="min-h-11 w-full sm:w-auto">
        Calculate loss
      </Button>

      {result && chartData && (
        <Card>
          <CardHeader>
            <CardTitle>Results</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap gap-2">
              <Badge variant={result.lossPct > 10 ? 'destructive' : 'secondary'}>
                {result.lossPct.toFixed(1)}% loss
              </Badge>
              <Badge variant="outline">
                ${result.lossValue.toFixed(2)} lost
              </Badge>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span>Expected</span>
                <span>{result.expectedTotal.toFixed(1)} {crop.unit}</span>
              </div>
              <div className="h-4 w-full rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-primary"
                  style={{ width: `${chartData.expectedPct}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-sm">
                <span>Actual</span>
                <span>{result.actualTotal.toFixed(1)} {crop.unit}</span>
              </div>
              <div className="h-4 w-full rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-secondary"
                  style={{ width: `${chartData.actualPct}%` }}
                />
              </div>
            </div>

            <Button
              variant="outline"
              size="sm"
              className="min-h-11"
              onClick={() =>
                copyWithFeedback(
                  `Harvest Loss: ${result.lossPct.toFixed(1)}% ($${result.lossValue.toFixed(2)} lost)`
                )
              }
            >
              Copy summary
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
