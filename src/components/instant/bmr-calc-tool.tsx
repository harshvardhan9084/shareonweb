'use client'

// BMR Calculator — Mifflin-St Jeor equation with activity multipliers.
// Everything runs on this device; no data leaves the tab.

import { useCallback, useState } from 'react'
import { HeartPulse, Copy, Check } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

interface BmrSettings {
  sex: 'male' | 'female'
  age: string
  heightCm: string
  weightKg: string
  activity: string
}

const ACTIVITY_MULTIPLIERS: Record<string, { label: string; multiplier: number }> = {
  sedentary: { label: 'Sedentary (little/no exercise)', multiplier: 1.2 },
  light: { label: 'Light (1-3 days/week)', multiplier: 1.375 },
  moderate: { label: 'Moderate (3-5 days/week)', multiplier: 1.55 },
  active: { label: 'Active (6-7 days/week)', multiplier: 1.725 },
  veryActive: { label: 'Very active (physical job/2x training)', multiplier: 1.9 },
}

export function BmrCalcTool() {
  const [settings, setSettings] = useToolSettings<BmrSettings>('bmr-calc-settings-v1', {
    sex: 'male',
    age: '30',
    heightCm: '175',
    weightKg: '70',
    activity: 'moderate',
  })
  const [result, setResult] = useState<{ bmr: number; daily: number } | null>(null)
  const [copied, setCopied] = useState(false)

  const run = useCallback(() => {
    const age = Number(settings.age)
    const height = Number(settings.heightCm)
    const weight = Number(settings.weightKg)

    if (!settings.age.trim() || !settings.heightCm.trim() || !settings.weightKg.trim()) {
      toast.error('Please fill in all fields.')
      return
    }
    if (!Number.isFinite(age) || !Number.isFinite(height) || !Number.isFinite(weight)) {
      toast.error('Please enter valid numbers.')
      return
    }
    if (age < 15 || age > 100) {
      toast.error('Enter an age between 15 and 100.')
      return
    }
    if (height < 100 || height > 250) {
      toast.error('Enter a height between 100 and 250 cm.')
      return
    }
    if (weight < 30 || weight > 300) {
      toast.error('Enter a weight between 30 and 300 kg.')
      return
    }

    const base = 10 * weight + 6.25 * height - 5 * age
    const bmr = settings.sex === 'male' ? base + 5 : base - 161
    const daily = bmr * ACTIVITY_MULTIPLIERS[settings.activity].multiplier

    setResult({ bmr: Math.round(bmr), daily: Math.round(daily) })
  }, [settings])

  const update = useCallback(
    (key: keyof BmrSettings, value: string) => {
      setSettings({ ...settings, [key]: value })
    },
    [settings, setSettings],
  )

  const copyResult = useCallback(() => {
    if (!result) return
    const text = `BMR: ${result.bmr} kcal/day\nDaily calorie needs (${ACTIVITY_MULTIPLIERS[settings.activity].label}): ${result.daily} kcal/day`
    copyWithFeedback(text)
    setCopied(true)
    window.setTimeout(() => setCopied(false), 2000)
  }, [result, settings.activity])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything runs in this tab. Your numbers never leave this device." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="sex">Sex</Label>
          <Select
            id="sex"
            value={settings.sex}
            onValueChange={(v) => update('sex', v)}
            className="min-h-11"
          >
            <option value="male">Male</option>
            <option value="female">Female</option>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="age">Age (years)</Label>
          <Input
            id="age"
            type="number"
            inputMode="numeric"
            min={15}
            max={100}
            value={settings.age}
            onChange={(e) => update('age', e.target.value)}
            className="min-h-11"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="height">Height (cm)</Label>
          <Input
            id="height"
            type="number"
            inputMode="decimal"
            min={100}
            max={250}
            value={settings.heightCm}
            onChange={(e) => update('heightCm', e.target.value)}
            className="min-h-11"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="weight">Weight (kg)</Label>
          <Input
            id="weight"
            type="number"
            inputMode="decimal"
            min={30}
            max={300}
            value={settings.weightKg}
            onChange={(e) => update('weightKg', e.target.value)}
            className="min-h-11"
          />
        </div>

        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="activity">Activity level</Label>
          <Select
            id="activity"
            value={settings.activity}
            onValueChange={(v) => update('activity', v)}
            className="min-h-11"
          >
            {Object.entries(ACTIVITY_MULTIPLIERS).map(([key, val]) => (
              <option key={key} value={key}>{val.label}</option>
            ))}
          </Select>
        </div>
      </div>

      <Button onClick={run} className="min-h-11 w-full sm:w-auto">
        <HeartPulse className="mr-2 h-4 w-4" />
        Calculate BMR
      </Button>

      {result && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Your results</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center justify-between rounded-md border bg-muted/50 p-3">
              <div>
                <p className="text-sm text-muted-foreground">BMR (resting calories)</p>
                <p className="text-2xl font-bold">{result.bmr} kcal/day</p>
              </div>
            </div>
            <div className="flex items-center justify-between rounded-md border bg-muted/50 p-3">
              <div>
                <p className="text-sm text-muted-foreground">Daily calorie needs</p>
                <p className="text-2xl font-bold">{result.daily} kcal/day</p>
              </div>
            </div>
            <Button variant="outline" onClick={copyResult} className="min-h-11 w-full sm:w-auto">
              {copied ? <Check className="mr-2 h-4 w-4" /> : <Copy className="mr-2 h-4 w-4" />}
              {copied ? 'Copied' : 'Copy results'}
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
