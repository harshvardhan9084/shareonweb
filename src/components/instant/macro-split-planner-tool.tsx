'use client'

// Macro Split Planner — computes a balanced macro split from a calorie target
// and training goal, with adjustable sliders and a visual plate diagram.
// All math happens in this tab; nothing is sent anywhere.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  calories: 2200,
  goal: 'maintain',
  protein: 30,
  carbs: 40,
  fat: 30,
}

const GOAL_PRESETS = {
  cut: { protein: 40, carbs: 30, fat: 30 },
  bulk: { protein: 25, carbs: 50, fat: 25 },
  maintain: { protein: 30, carbs: 40, fat: 30 },
}

const GOAL_LABELS: Record<string, string> = {
  cut: 'Cut',
  bulk: 'Bulk',
  maintain: 'Maintain',
}

const MEAL_TIMING: Record<string, string> = {
  cut: '4 meals: 25% breakfast, 30% lunch, 30% dinner, 15% snack',
  bulk: '5 meals: 20% each, spaced every 3 hours',
  maintain: '3 meals: 30% breakfast, 40% lunch, 30% dinner',
}

export function MacroSplitPlannerTool() {
  const [settings, set] = useToolSettings('macro-split-planner', DEFAULTS)
  const [caloriesInput, setCaloriesInput] = useState(String(settings.calories))

  const calories = useMemo(() => {
    const n = parseInt(caloriesInput, 10)
    return Number.isFinite(n) && n > 0 ? n : 0
  }, [caloriesInput])

  const applyPreset = useCallback(() => {
    const preset = GOAL_PRESETS[settings.goal] ?? GOAL_PRESETS.maintain
    set({ protein: preset.protein, carbs: preset.carbs, fat: preset.fat })
  }, [settings.goal, set])

  const totalPercent = settings.protein + settings.carbs + settings.fat
  const proteinGrams = Math.round((calories * settings.protein / 100) / 4)
  const carbGrams = Math.round((calories * settings.carbs / 100) / 4)
  const fatGrams = Math.round((calories * settings.fat / 100) / 9)

  const handleCalories = useCallback(() => {
    if (!calories || calories < 800 || calories > 10000) {
      toast.error('Enter a calorie target between 800 and 10,000.')
      return
    }
    set({ calories })
    toast.success('Calorie target set.')
  }, [calories, set])

  const summaryText = useMemo(() => {
    const goalLabel = GOAL_LABELS[settings.goal] ?? 'Maintain'
    return `Macro Split Planner — ${goalLabel} — ${calories} kcal\nProtein: ${proteinGrams}g (${settings.protein}%)\nCarbs: ${carbGrams}g (${settings.carbs}%)\nFat: ${fatGrams}g (${settings.fat}%)\nMeal timing: ${MEAL_TIMING[settings.goal] ?? MEAL_TIMING.maintain}`
  }, [calories, settings, proteinGrams, carbGrams, fatGrams])

  const plateSegments = [
    { label: 'Protein', percent: settings.protein, grams: proteinGrams, color: 'bg-blue-500' },
    { label: 'Carbs', percent: settings.carbs, grams: carbGrams, color: 'bg-amber-500' },
    { label: 'Fat', percent: settings.fat, grams: fatGrams, color: 'bg-rose-500' },
  ]

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything runs in this tab. Your numbers never leave your device." />

      <div className="grid gap-6 md:grid-cols-2">
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="calories">Daily calorie target</Label>
            <div className="flex gap-2">
              <Input
                id="calories"
                type="number"
                inputMode="numeric"
                min={800}
                max={10000}
                value={caloriesInput}
                onChange={(e) => setCaloriesInput(e.target.value)}
                className="min-h-11"
              />
              <Button onClick={handleCalories} className="min-h-11 shrink-0">Set</Button>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="goal">Training goal</Label>
            <Select
              value={settings.goal}
              onValueChange={(v) => set({ goal: v })}
            >
              <SelectTrigger id="goal" className="min-h-11 w-full">
                <SelectValue placeholder="Choose a goal" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="cut">Cut</SelectItem>
                <SelectItem value="bulk">Bulk</SelectItem>
                <SelectItem value="maintain">Maintain</SelectItem>
              </SelectContent>
            </Select>
            <Button variant="outline" onClick={applyPreset} className="min-h-11 w-full">
              Apply {GOAL_LABELS[settings.goal] ?? 'goal'} preset
            </Button>
          </div>

          <div className="space-y-4">
            <div className="space-y-2">
              <div className="flex justify-between">
                <Label>Protein</Label>
                <span className="text-sm text-muted-foreground">{settings.protein}% · {proteinGrams}g</span>
              </div>
              <Slider
                value={[settings.protein]}
                min={10}
                max={60}
                step={1}
                onValueChange={([v]) => set({ protein: v })}
                className="min-h-11"
              />
            </div>
            <div className="space-y-2">
              <div className="flex justify-between">
                <Label>Carbs</Label>
                <span className="text-sm text-muted-foreground">{settings.carbs}% · {carbGrams}g</span>
              </div>
              <Slider
                value={[settings.carbs]}
                min={10}
                max={70}
                step={1}
                onValueChange={([v]) => set({ carbs: v })}
                className="min-h-11"
              />
            </div>
            <div className="space-y-2">
              <div className="flex justify-between">
                <Label>Fat</Label>
                <span className="text-sm text-muted-foreground">{settings.fat}% · {fatGrams}g</span>
              </div>
              <Slider
                value={[settings.fat]}
                min={10}
                max={50}
                step={1}
                onValueChange={([v]) => set({ fat: v })}
                className="min-h-11"
              />
            </div>
            <div className="rounded-md border p-3 text-sm">
              <span className="font-medium">Total: {totalPercent}%</span>
              {totalPercent !== 100 && (
                <span className="ml-2 text-muted-foreground">(adjust to 100%)</span>
              )}
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Plate diagram</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-center">
                <div className="relative h-44 w-44 rounded-full border-4 border-border overflow-hidden">
                  {plateSegments
                    .filter((s) => s.percent > 0)
                    .reduce<{ el: React.ReactNode; cum: number }[]>(
                      (acc, s) => {
                        const start = acc.length ? acc[acc.length - 1].cum : 0
                        const angle = (start / 100) * 360
                        const sweep = (s.percent / 100) * 360
                        acc.push({
                          el: (
                            <div
                              key={s.label}
                              className={`absolute inset-0 ${s.color}`}
                              style={{
                                clipPath: `polygon(50% 50%, 50% 0%, ${50 + 50 * Math.cos((angle * Math.PI) / 180)}% ${50 + 50 * Math.sin((angle * Math.PI) / 180)}%, ${50 + 50 * Math.cos(((angle + sweep) * Math.PI) / 180)}% ${50 + 50 * Math.sin(((angle + sweep) * Math.PI) / 180)}%, 50% 50%)`,
                              }}
                            />
                          ),
                          cum: start + s.percent,
                        })
                        return acc
                      },
                      []
                    )
                    .map((s) => s.el)}
                </div>
              </div>
              <div className="flex flex-wrap justify-center gap-2">
                {plateSegments.map((s) => (
                  <Badge key={s.label} variant="outline" className="gap-1.5">
                    <span className={`h-2.5 w-2.5 rounded-full ${s.color}`} />
                    {s.label} {s.percent}%
                  </Badge>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Summary</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-sm">
                <span className="font-medium">{calories}</span> kcal ·{' '}
                <span className="font-medium">{GOAL_LABELS[settings.goal] ?? 'Maintain'}</span>
              </p>
              <div className="flex justify-between text-sm">
                <span>Protein</span>
                <span className="text-muted-foreground">{proteinGrams}g ({settings.protein}%)</span>
              </div>
              <div className="flex justify-between text-sm">
                <span>Carbs</span>
                <span className="text-muted-foreground">{carbGrams}g ({settings.carbs}%)</span>
              </div>
              <div className="flex justify-between text-sm">
                <span>Fat</span>
                <span className="text-muted-foreground">{fatGrams}g ({settings.fat}%)</span>
              </div>
              <div className="border-t pt-3 text-sm">
                <span className="font-medium">Meal timing: </span>
                <span className="text-muted-foreground">{MEAL_TIMING[settings.goal] ?? MEAL_TIMING.maintain}</span>
              </div>
              <Button onClick={() => copyWithFeedback(summaryText)} className="min-h-11 w-full">
                Copy summary
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
