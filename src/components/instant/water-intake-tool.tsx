'use client'

// Water Intake Calculator — estimates daily hydration target from weight,
// activity, and climate. All math happens locally in this tab.

import { useCallback, useMemo, useState } from 'react'
import { Copy, Download, Waves } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function WaterIntakeTool() {
  const [weight, setWeight] = useState('70')
  const settings = useToolSettings('water-intake-settings-v1', {
    unit: 'kg',
    activity: 'moderate',
    climate: 'temperate',
  })

  const activityFactor = useMemo(() => {
    const map: Record<string, number> = {
      sedentary: 1.0,
      light: 1.1,
      moderate: 1.2,
      active: 1.35,
      veryActive: 1.5,
    }
    return map[settings.activity] ?? 1.2
  }, [settings.activity])

  const climateFactor = useMemo(() => {
    const map: Record<string, number> = {
      temperate: 1.0,
      hot: 1.1,
      humid: 1.15,
    }
    return map[settings.climate] ?? 1.0
  }, [settings.climate])

  const numericWeight = useMemo(() => {
    const trimmed = weight.trim()
    if (!trimmed) return null
    const parsed = Number(trimmed)
    if (isNaN(parsed) || parsed <= 0 || parsed > 1000) return null
    return parsed
  }, [weight])

  const result = useMemo(() => {
    if (!numericWeight) return null
    const kg = settings.unit === 'lb' ? numericWeight * 0.4536 : numericWeight
    const baseline = kg * 35 // ml per kg
    const totalMl = baseline * activityFactor * climateFactor
    return Math.round(totalMl)
  }, [numericWeight, settings.unit, activityFactor, climateFactor])

  const handleUnitChange = useCallback(
    (next: string) => {
      settings.set({ ...settings, unit: next })
    },
    [settings],
  )

  const handleActivityChange = useCallback(
    (next: string) => {
      settings.set({ ...settings, activity: next })
    },
    [settings],
  )

  const handleClimateChange = useCallback(
    (next: string) => {
      settings.set({ ...settings, climate: next })
    },
    [settings],
  )

  const handleWeightChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setWeight(e.target.value)
  }, [])

  const handleCopy = useCallback(() => {
    if (!result) {
      toast.error('Enter a valid weight between 1 and 1000.')
      return
    }
    const text = `Daily water target: ${result} ml (${(result / 1000).toFixed(2)} L)`
    copyWithFeedback(text)
  }, [result])

  const handleDownload = useCallback(() => {
    if (!result) {
      toast.error('Enter a valid weight between 1 and 1000.')
      return
    }
    const text = `Water Intake Estimate\nWeight: ${numericWeight} ${settings.unit}\nActivity: ${settings.activity}\nClimate: ${settings.climate}\nDaily target: ${result} ml (${(result / 1000).toFixed(2)} L)\nGenerated locally on this device.`
    const blob = new Blob([text], { type: 'text/plain' })
    downloadBlob(blob, safeFilename('water-intake-result.txt'))
  }, [result, numericWeight, settings])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="weight">Weight</Label>
        <div className="flex gap-2">
          <Input
            id="weight"
            type="number"
            min="1"
            max="1000"
            step="0.5"
            value={weight}
            onChange={handleWeightChange}
            className="min-h-11 flex-1"
            placeholder="e.g. 70"
          />
          <Select value={settings.unit} onValueChange={handleUnitChange}>
            <SelectTrigger className="min-h-11 w-24" aria-label="Unit">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="kg">kg</SelectItem>
              <SelectItem value="lb">lb</SelectItem>
            </SelectContent>
          </Select>
        </div>
        {!numericWeight && weight.trim() !== '' && (
          <p className="text-sm text-destructive" role="alert">
            Enter a weight between 1 and 1000.
          </p>
        )}
      </div>
      <div className="space-y-2">
        <Label htmlFor="activity">Activity level</Label>
        <Select value={settings.activity} onValueChange={handleActivityChange}>
          <SelectTrigger id="activity" className="min-h-11">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="sedentary">Sedentary</SelectItem>
            <SelectItem value="light">Light (1–3 days/week)</SelectItem>
            <SelectItem value="moderate">Moderate (3–5 days/week)</SelectItem>
            <SelectItem value="active">Active (6–7 days/week)</SelectItem>
            <SelectItem value="veryActive">Very active (daily + physical job)</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-2">
        <Label htmlFor="climate">Climate</Label>
        <Select value={settings.climate} onValueChange={handleClimateChange}>
          <SelectTrigger id="climate" className="min-h-11">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="temperate">Temperate</SelectItem>
            <SelectItem value="hot">Hot</SelectItem>
            <SelectItem value="humid">Hot & humid</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="rounded-lg border bg-background p-4">
        <div className="flex items-center gap-2 text-muted-foreground">
          <Waves className="h-4 w-4" />
          <span className="text-sm">Daily target</span>
        </div>
        {result ? (
          <p className="mt-1 text-2xl font-semibold">
            {result.toLocaleString()} ml
            <span className="ml-2 text-sm font-normal text-muted-foreground">
              ({(result / 1000).toFixed(2)} L)
            </span>
          </p>
        ) : (
          <p className="mt-1 text-sm text-muted-foreground">
            Enter a valid weight to see your target.
          </p>
        )}
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={handleCopy} className="min-h-11 flex-1" disabled={!result}>
          <Copy className="mr-2 h-4 w-4" />
          Copy
        </Button>
        <Button onClick={handleDownload} variant="outline" className="min-h-11 flex-1" disabled={!result}>
          <Download className="mr-2 h-4 w-4" />
          Download
        </Button>
      </div>
    </div>
  )
}