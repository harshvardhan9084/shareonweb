'use client'

// Water Intake Calculator — estimates daily hydration target from weight,
// activity, and climate. All math happens locally in this tab.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  activity: 'moderate',
  climate: 'temperate'
}

const ACTIVITY_FACTOR: Record<string, number> = {
  sedentary: 0.9,
  light: 1.0,
  moderate: 1.1,
  active: 1.2,
  veryActive: 1.3
}

const CLIMATE_FACTOR: Record<string, number> = {
  temperate: 1.0,
  hot: 1.15,
  humid: 1.1,
  dry: 1.05
}

function ouncesToLiters(oz: number): string {
  return (oz * 0.0295735).toFixed(1)
}

export function WaterIntakeTool() {
  const [weight, setWeight] = useState('70')
  const [settings, set] = useToolSettings('water-intake', DEFAULTS)
  const [result, setResult] = useState<number | null>(null)

  const weightNum = useMemo(() => parseFloat(weight), [weight])

  const calculate = useCallback(() => {
    if (isNaN(weightNum) || weightNum <= 0) {
      toast.error('Enter a valid weight.')
      setResult(null)
      return
    }

    const base = weightNum * 0.033
    const activityFactor = ACTIVITY_FACTOR[settings.activity] ?? 1.0
    const climateFactor = CLIMATE_FACTOR[settings.climate] ?? 1.0
    const liters = base * activityFactor * climateFactor
    const oz = liters * 33.814
    setResult(oz)
    toast.success('Daily target calculated.')
  }, [weightNum, settings])

  const formattedResult = useMemo(() => {
    if (result === null) return null
    return `${result.toFixed(1)} oz (${ouncesToLiters(result)} L)`
  }, [result])

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="Everything runs in this tab. Your inputs never leave your device." />

      <div className="space-y-2">
        <Label htmlFor="weight">Weight (kg)</Label>
        <Input
          id="weight"
          type="number"
          min="1"
          step="0.1"
          value={weight}
          onChange={(e) => setWeight(e.target.value)}
          placeholder="e.g. 70"
          className="min-h-11"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="activity">Activity level</Label>
        <Select
          value={settings.activity}
          onValueChange={(v) => set({ activity: v })}
        >
          <SelectTrigger id="activity" className="min-h-11 w-full">
            <SelectValue placeholder="Select activity level" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="sedentary">Sedentary (little exercise)</SelectItem>
            <SelectItem value="light">Light (1–3 days/week)</SelectItem>
            <SelectItem value="moderate">Moderate (3–5 days/week)</SelectItem>
            <SelectItem value="active">Active (6–7 days/week)</SelectItem>
            <SelectItem value="veryActive">Very active (twice/day)</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="climate">Climate</Label>
        <Select
          value={settings.climate}
          onValueChange={(v) => set({ climate: v })}
        >
          <SelectTrigger id="climate" className="min-h-11 w-full">
            <SelectValue placeholder="Select climate" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="temperate">Temperate</SelectItem>
            <SelectItem value="hot">Hot</SelectItem>
            <SelectItem value="humid">Humid</SelectItem>
            <SelectItem value="dry">Dry</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <Button onClick={calculate} className="min-h-11 w-full sm:w-auto">
        Calculate target
      </Button>

      {formattedResult && (
        <div className="flex items-center gap-2">
          <code className="flex-1 break-all rounded-md border bg-background p-3 text-sm">
            {formattedResult}
          </code>
          <Button
            variant="outline"
            size="sm"
            className="min-h-11"
            onClick={() => copyWithFeedback(formattedResult)}
          >
            Copy
          </Button>
        </div>
      )}
    </div>
  )
}