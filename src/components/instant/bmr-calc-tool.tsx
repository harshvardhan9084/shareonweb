'use client'

// BMR Calculator — Mifflin-St Jeor with activity multipliers. All math runs
// in the browser; no data leaves the device.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  age: '',
  sex: 'male',
  weight: '',
  weightUnit: 'kg',
  height: '',
  heightUnit: 'cm',
  activity: '1.2',
}

const ACTIVITY_OPTIONS = [
  { value: '1.2', label: 'Sedentary (little or no exercise)' },
  { value: '1.375', label: 'Lightly active (1–3 days/week)' },
  { value: '1.55', label: 'Moderately active (3–5 days/week)' },
  { value: '1.725', label: 'Very active (6–7 days/week)' },
  { value: '1.9', label: 'Extra active (hard training / physical job)' },
]

export function BmrCalcTool() {
  const [settings, set] = useToolSettings('bmr-calc', DEFAULTS)
  const [bmr, setBmr] = useState<number | null>(null)
  const [tdee, setTdee] = useState<number | null>(null)

  const run = useCallback(() => {
    const age = parseFloat(settings.age)
    const weight = parseFloat(settings.weight)
    const height = parseFloat(settings.height)

    if (!settings.age || !settings.weight || !settings.height) {
      toast.error('Fill in all fields first.')
      return
    }
    if (isNaN(age) || isNaN(weight) || isNaN(height) || age < 10 || age > 120 || weight <= 0 || height <= 0) {
      toast.error('Please enter valid numbers.')
      return
    }

    const weightKg = settings.weightUnit === 'lbs' ? weight * 0.453592 : weight
    const heightCm = settings.heightUnit === 'in' ? height * 2.54 : height

    let bmrValue: number
    if (settings.sex === 'male') {
      bmrValue = 10 * weightKg + 6.25 * heightCm - 5 * age + 5
    } else {
      bmrValue = 10 * weightKg + 6.25 * heightCm - 5 * age - 161
    }

    const multiplier = parseFloat(settings.activity)
    const tdeeValue = bmrValue * multiplier

    setBmr(Math.round(bmrValue))
    setTdee(Math.round(tdeeValue))
  }, [settings])

  const copyResults = useCallback(() => {
    if (bmr === null || tdee === null) return
    const text = `BMR: ${bmr} kcal/day\nTDEE: ${tdee} kcal/day`
    copyWithFeedback(text)
  }, [bmr, tdee])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="This calculator runs entirely on your device. Nothing is sent anywhere." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="age">Age</Label>
          <Input
            id="age"
            type="number"
            inputMode="numeric"
            min={10}
            max={120}
            placeholder="e.g. 30"
            value={settings.age}
            onChange={(e) => set({ age: e.target.value })}
            className="min-h-11"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="sex">Sex</Label>
          <Select value={settings.sex} onValueChange={(v) => set({ sex: v })}>
            <SelectTrigger id="sex" className="min-h-11">
              <span>{settings.sex === 'male' ? 'Male' : 'Female'}</span>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="male">Male</SelectItem>
              <SelectItem value="female">Female</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="weight">Weight</Label>
          <div className="flex gap-2">
            <Input
              id="weight"
              type="number"
              inputMode="decimal"
              min={0}
              placeholder="e.g. 70"
              value={settings.weight}
              onChange={(e) => set({ weight: e.target.value })}
              className="min-h-11 flex-1"
            />
            <Select value={settings.weightUnit} onValueChange={(v) => set({ weightUnit: v })}>
              <SelectTrigger className="min-h-11 w-20">
                <span>{settings.weightUnit}</span>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="kg">kg</SelectItem>
                <SelectItem value="lbs">lbs</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="height">Height</Label>
          <div className="flex gap-2">
            <Input
              id="height"
              type="number"
              inputMode="decimal"
              min={0}
              placeholder="e.g. 175"
              value={settings.height}
              onChange={(e) => set({ height: e.target.value })}
              className="min-h-11 flex-1"
            />
            <Select value={settings.heightUnit} onValueChange={(v) => set({ heightUnit: v })}>
              <SelectTrigger className="min-h-11 w-20">
                <span>{settings.heightUnit}</span>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="cm">cm</SelectItem>
                <SelectItem value="in">in</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="activity">Activity Level</Label>
        <Select value={settings.activity} onValueChange={(v) => set({ activity: v })}>
          <SelectTrigger id="activity" className="min-h-11">
            <span>{ACTIVITY_OPTIONS.find((o) => o.value === settings.activity)?.label}</span>
          </SelectTrigger>
          <SelectContent>
            {ACTIVITY_OPTIONS.map((o) => (
              <SelectItem key={o.value} value={o.value}>
                {o.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <Button onClick={run} className="min-h-11 w-full sm:w-auto">
        Calculate BMR
      </Button>

      {bmr !== null && tdee !== null && (
        <Card>
          <CardContent className="space-y-3 pt-6">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-sm text-muted-foreground">Basal Metabolic Rate</p>
                <p className="text-2xl font-semibold">{bmr} kcal/day</p>
              </div>
              <Badge variant="secondary">BMR</Badge>
            </div>
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-sm text-muted-foreground">Daily calorie needs</p>
                <p className="text-2xl font-semibold">{tdee} kcal/day</p>
              </div>
              <Badge variant="secondary">TDEE</Badge>
            </div>
            <Button variant="outline" className="min-h-11 w-full" onClick={copyResults}>
              Copy results
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
