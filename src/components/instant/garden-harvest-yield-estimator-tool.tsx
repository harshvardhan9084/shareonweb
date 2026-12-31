'use client'

// Harvest Yield Estimator — estimates total garden harvest from crop type,
// plant count, and per-plant yield, and shows a comparison bar chart.
// All math runs in this tab; nothing leaves the device.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Plus, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  unit: 'lb' as 'lb' | 'kg',
}

const PRESETS: Record<string, number> = {
  Tomatoes: 10,
  Peppers: 5,
  Zucchini: 8,
  Cucumbers: 6,
  Carrots: 1,
  Lettuce: 0.5,
  Beans: 2,
  Potatoes: 5,
  Onions: 0.5,
  Garlic: 0.2,
  Strawberries: 1,
  Herbs: 0.5,
}

interface CropRow {
  id: number
  preset: string
  customName: string
  plants: string
  yieldPerPlant: string
}

const LB_TO_KG = 0.453592
const SERVINGS_PER_LB = 4

export function GardenHarvestYieldEstimatorTool() {
  const [settings, set] = useToolSettings('garden-harvest-yield-estimator', DEFAULTS)
  const [crops, setCrops] = useState<CropRow[]>([
    { id: 1, preset: 'Tomatoes', customName: '', plants: '10', yieldPerPlant: '10' },
    { id: 2, preset: 'Peppers', customName: '', plants: '5', yieldPerPlant: '5' },
  ])
  const [results, setResults] = useState<{ name: string; total: number; servings: number }[]>([])
  const [nextId, setNextId] = useState(3)
  const [maxTotal, setMaxTotal] = useState(0)

  const addCrop = useCallback(() => {
    setCrops((prev) => [
      ...prev,
      { id: nextId, preset: 'Tomatoes', customName: '', plants: '', yieldPerPlant: '' },
    ])
    setNextId((id) => id + 1)
  }, [nextId])

  const removeCrop = useCallback((id: number) => {
    setCrops((prev) => {
      const filtered = prev.filter((c) => c.id !== id)
      if (filtered.length === 0) {
        toast.error('Keep at least one crop.')
        return prev
      }
      return filtered
    })
  }, [])

  const updateCrop = useCallback((id: number, field: keyof CropRow, value: string) => {
    setCrops((prev) => prev.map((c) => (c.id === id ? { ...c, [field]: value } : c)))
  }, [])

  const run = useCallback(() => {
    const validCrops = crops.filter((c) => {
      const plants = parseFloat(c.plants)
      const yieldPer = parseFloat(c.yieldPerPlant)
      if (isNaN(plants) || plants < 0 || isNaN(yieldPer) || yieldPer < 0) return false
      return true
    })

    if (validCrops.length === 0) {
      toast.error('Enter valid plant counts and yields.')
      setResults([])
      setMaxTotal(0)
      return
    }

    const computed = validCrops.map((c) => {
      const plants = parseFloat(c.plants)
      const yieldPer = parseFloat(c.yieldPerPlant)
      const rawTotal = plants * yieldPer
      const total = settings.unit === 'kg' ? rawTotal * LB_TO_KG : rawTotal
      const servings = Math.round(total * SERVINGS_PER_LB)
      const name = c.preset === 'custom' ? c.customName.trim() || 'Custom' : c.preset
      return { name, total, servings }
    })

    const max = Math.max(...computed.map((r) => r.total), 0.001)
    setResults(computed)
    setMaxTotal(max)

    if (computed.every((r) => r.total === 0)) {
      toast.info('Zero plants or zero yield gives zero harvest.')
    }
  }, [crops, settings.unit])

  const clearAll = useCallback(() => {
    setCrops([{ id: 1, preset: 'Tomatoes', customName: '', plants: '', yieldPerPlant: '' }])
    setResults([])
    setMaxTotal(0)
  }, [])

  const copyResults = useCallback(() => {
    if (results.length === 0) {
      toast.error('Nothing to copy yet.')
      return
    }
    const unit = settings.unit === 'kg' ? 'kg' : 'lb'
    const lines = results.map(
      (r) => `${r.name}: ${r.total.toFixed(1)} ${unit}, ~${r.servings} servings/week`,
    )
    copyWithFeedback('Harvest Estimate\n' + lines.join('\n'))
  }, [results, settings.unit])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your garden data stays on your device." />

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-2">
          <Label htmlFor="unit-select">Unit</Label>
          <Select
            value={settings.unit}
            onValueChange={(v: 'lb' | 'kg') => set({ unit: v })}
          >
            <SelectTrigger id="unit-select" className="min-h-11 w-full sm:w-40">
              <SelectValue placeholder="Unit" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="lb">Pounds (lb)</SelectItem>
              <SelectItem value="kg">Kilograms (kg)</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <TwoStepClear
          question="Clear all crops?"
          onErase={clearAll}
        />
      </div>

      <div className="space-y-3">
        {crops.map((crop) => (
          <Card key={crop.id}>
            <CardContent className="space-y-3 pt-4">
              <div className="flex items-center justify-between gap-2">
                <Label htmlFor={`crop-select-${crop.id}`} className="text-sm font-medium">
                  Crop
                </Label>
                <Button
                  variant="ghost"
                  size="icon"
                  className="min-h-11 min-w-11"
                  onClick={() => removeCrop(crop.id)}
                  aria-label={`Remove ${crop.preset === 'custom' ? crop.customName || 'custom' : crop.preset}`}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>

              <Select
                value={crop.preset}
                onValueChange={(v: string) => {
                  updateCrop(crop.id, 'preset', v)
                  if (v !== 'custom') {
                    const presetYield = PRESETS[v] ?? 1
                    updateCrop(crop.id, 'yieldPerPlant', String(presetYield))
                  }
                }}
              >
                <SelectTrigger
                  id={`crop-select-${crop.id}`}
                  className="min-h-11 w-full"
                >
                  <SelectValue placeholder="Select crop" />
                </SelectTrigger>
                <SelectContent>
                  {Object.keys(PRESETS).map((name) => (
                    <SelectItem key={name} value={name}>
                      {name}
                    </SelectItem>
                  ))}
                  <SelectItem value="custom">Custom…</SelectItem>
                </SelectContent>
              </Select>

              {crop.preset === 'custom' && (
                <div className="space-y-2">
                  <Label htmlFor={`custom-name-${crop.id}`}>Custom crop name</Label>
                  <Input
                    id={`custom-name-${crop.id}`}
                    value={crop.customName}
                    onChange={(e) => updateCrop(crop.id, 'customName', e.target.value)}
                    placeholder="e.g. Kale"
                    className="min-h-11"
                  />
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label htmlFor={`plants-${crop.id}`}>Number of plants</Label>
                  <Input
                    id={`plants-${crop.id}`}
                    type="number"
                    min="0"
                    step="1"
                    value={crop.plants}
                    onChange={(e) => updateCrop(crop.id, 'plants', e.target.value)}
                    placeholder="0"
                    className="min-h-11"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor={`yield-${crop.id}`}>
                    Avg yield per plant ({settings.unit})
                  </Label>
                  <Input
                    id={`yield-${crop.id}`}
                    type="number"
                    min="0"
                    step="0.1"
                    value={crop.yieldPerPlant}
                    onChange={(e) => updateCrop(crop.id, 'yieldPerPlant', e.target.value)}
                    placeholder="0"
                    className="min-h-11"
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <Button onClick={addCrop} variant="outline" className="min-h-11 flex-1 sm:flex-none">
          <Plus className="mr-2 h-4 w-4" />
          Add Crop
        </Button>
        <Button onClick={run} className="min-h-11 flex-1 sm:flex-none">
          Estimate Harvest
        </Button>
        <Button
          onClick={copyResults}
          variant="outline"
          className="min-h-11 flex-1 sm:flex-none"
        >
          Copy Results
        </Button>
      </div>

      {results.length > 0 && (
        <div className="space-y-4">
          <div className="space-y-3">
            {results.map((r) => (
              <div
                key={r.name}
                className="flex flex-col gap-1 rounded-md border p-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-center gap-2">
                  <Badge variant="secondary" className="min-w-20 justify-center">
                    {r.name}
                  </Badge>
                  <span className="text-sm text-muted-foreground">
                    {r.total.toFixed(1)} {settings.unit}
                  </span>
                </div>
                <span className="text-sm font-medium">
                  ~{r.servings} servings/week
                </span>
              </div>
            ))}
          </div>

          <Card>
            <CardContent className="space-y-3 pt-4">
              <h3 className="text-sm font-semibold">Comparison</h3>
              <div className="space-y-2" role="img" aria-label="Bar chart comparing crop totals">
                {results.map((r) => (
                  <div key={r.name} className="space-y-1">
                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                      <span>{r.name}</span>
                      <span>
                        {r.total.toFixed(1)} {settings.unit}
                      </span>
                    </div>
                    <div className="h-3 w-full overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full rounded-full bg-primary"
                        style={{
                          width: `${(r.total / maxTotal) * 100}%`,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}