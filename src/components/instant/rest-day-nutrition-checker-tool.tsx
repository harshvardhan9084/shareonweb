'use client'

// Rest Day Nutrition Checker — compares your rest day macro intake to recommended
// targets and suggests food swaps for deficiencies. All computation happens in
// this browser tab; nothing is uploaded.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { copyWithFeedback, downloadBlob, PrivacyStrip, safeFilename } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  protein: 120,
  carbs: 250,
  fats: 70,
}

const TARGETS = {
  protein: { min: 100, max: 150 },
  carbs: { min: 200, max: 300 },
  fats: { min: 60, max: 90 },
}

const SWAPS: Record<string, { low: string; swap: string }[]> = {
  protein: [
    { low: 'Add eggs, Greek yogurt, or cottage cheese to breakfast.', swap: 'Swap a processed snack for a hard-boiled egg or a handful of almonds.' },
    { low: 'Include a lean protein like chicken, fish, or tofu in lunch.', swap: 'Swap white bread for a protein wrap or add a scoop of protein powder to a smoothie.' },
    { low: 'Have a protein-rich dinner with beans, lentils, or lean meat.', swap: 'Swap a pasta-heavy dinner for a stir-fry with tofu or chicken.' },
  ],
  carbs: [
    { low: 'Add whole grains like oats, brown rice, or quinoa.', swap: 'Swap a sugary drink for a piece of fruit or a glass of milk.' },
    { low: 'Include starchy vegetables like sweet potatoes or corn.', swap: 'Swap a salad-only lunch for a grain bowl with rice or farro.' },
    { low: 'Eat fruit as a snack instead of skipping carbs.', swap: 'Swap a low-carb snack bar for a banana or an apple.' },
  ],
  fats: [
    { low: 'Add healthy fats like avocado, nuts, or olive oil.', swap: 'Swap a fat-free dressing for one made with olive oil.' },
    { low: 'Include fatty fish like salmon or mackerel.', swap: 'Swap a white fish for salmon or add chia seeds to yogurt.' },
    { low: 'Use nut butters or seeds in meals.', swap: 'Swap butter for almond butter or add sunflower seeds to a salad.' },
  ],
}

function trafficLight(value: number, min: number, max: number) {
  if (value < min) return 'low'
  if (value > max) return 'high'
  return 'ok'
}

function scoreFor(status: string) {
  if (status === 'ok') return 100
  if (status === 'low') return 60
  return 40
}

export function RestDayNutritionCheckerTool() {
  const [settings, set] = useToolSettings('rest-day-nutrition-checker', DEFAULTS)
  const [protein, setProtein] = useState('')
  const [carbs, setCarbs] = useState('')
  const [fats, setFats] = useState('')
  const [result, setResult] = useState<{ status: string; score: number } | null>(null)

  const run = useCallback(() => {
    const p = parseFloat(protein)
    const c = parseFloat(carbs)
    const f = parseFloat(fats)
    if (isNaN(p) || isNaN(c) || isNaN(f) || p < 0 || c < 0 || f < 0) {
      toast.error('Enter valid numbers for all three macros.')
      return
    }
    if (p === 0 && c === 0 && f === 0) {
      toast.error('Enter at least one non-zero value.')
      return
    }
    const statuses = {
      protein: trafficLight(p, TARGETS.protein.min, TARGETS.protein.max),
      carbs: trafficLight(c, TARGETS.carbs.min, TARGETS.carbs.max),
      fats: trafficLight(f, TARGETS.fats.min, TARGETS.fats.max),
    }
    const score = Math.round(
      (scoreFor(statuses.protein) + scoreFor(statuses.carbs) + scoreFor(statuses.fats)) / 3
    )
    setResult({ status: JSON.stringify(statuses), score })
  }, [protein, carbs, fats])

  const copySummary = useCallback(() => {
    if (!result) return
    const text = `Rest Day Nutrition Summary\nScore: ${result.score}/100\nProtein: ${protein}g (target ${TARGETS.protein.min}-${TARGETS.protein.max}g)\nCarbs: ${carbs}g (target ${TARGETS.carbs.min}-${TARGETS.carbs.max}g)\nFats: ${fats}g (target ${TARGETS.fats.min}-${TARGETS.fats.max}g)`
    copyWithFeedback(text)
  }, [result, protein, carbs, fats])

  const downloadSummary = useCallback(() => {
    if (!result) return
    const text = `Rest Day Nutrition Summary\nScore: ${result.score}/100\nProtein: ${protein}g (target ${TARGETS.protein.min}-${TARGETS.protein.max}g)\nCarbs: ${carbs}g (target ${TARGETS.carbs.min}-${TARGETS.carbs.max}g)\nFats: ${fats}g (target ${TARGETS.fats.min}-${TARGETS.fats.max}g)`
    const blob = new Blob([text], { type: 'text/plain' })
    downloadBlob(blob, safeFilename('rest-day-nutrition-summary', 'txt'))
  }, [result, protein, carbs, fats])

  const statuses = result ? JSON.parse(result.status) : null

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your food entries are processed in this tab and never leave your device." />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="protein">Protein (g)</Label>
          <Input
            id="protein"
            type="number"
            min="0"
            placeholder="e.g. 120"
            value={protein}
            onChange={(e) => setProtein(e.target.value)}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="carbs">Carbs (g)</Label>
          <Input
            id="carbs"
            type="number"
            min="0"
            placeholder="e.g. 250"
            value={carbs}
            onChange={(e) => setCarbs(e.target.value)}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="fats">Fats (g)</Label>
          <Input
            id="fats"
            type="number"
            min="0"
            placeholder="e.g. 70"
            value={fats}
            onChange={(e) => setFats(e.target.value)}
            className="min-h-11"
          />
        </div>
      </div>
      <Button onClick={run} className="min-h-11 w-full sm:w-auto">Check my intake</Button>
      {result && statuses && (
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Traffic-light summary</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <div className="flex items-center justify-between">
                <span>Protein</span>
                <Badge variant={statuses.protein === 'ok' ? 'default' : statuses.protein === 'low' ? 'secondary' : 'destructive'}>
                  {statuses.protein}
                </Badge>
              </div>
              <div className="flex items-center justify-between">
                <span>Carbs</span>
                <Badge variant={statuses.carbs === 'ok' ? 'default' : statuses.carbs === 'low' ? 'secondary' : 'destructive'}>
                  {statuses.carbs}
                </Badge>
              </div>
              <div className="flex items-center justify-between">
                <span>Fats</span>
                <Badge variant={statuses.fats === 'ok' ? 'default' : statuses.fats === 'low' ? 'secondary' : 'destructive'}>
                  {statuses.fats}
                </Badge>
              </div>
              <div className="pt-2 text-sm font-medium">Score: {result.score}/100</div>
            </CardContent>
          </Card>
          {(statuses.protein === 'low' || statuses.carbs === 'low' || statuses.fats === 'low') && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Suggested food swaps</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                {statuses.protein === 'low' && SWAPS.protein.map((s, i) => (
                  <p key={i}>• {s.low} {s.swap}</p>
                ))}
                {statuses.carbs === 'low' && SWAPS.carbs.map((s, i) => (
                  <p key={i}>• {s.low} {s.swap}</p>
                ))}
                {statuses.fats === 'low' && SWAPS.fats.map((s, i) => (
                  <p key={i}>• {s.low} {s.swap}</p>
                ))}
              </CardContent>
            </Card>
          )}
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" className="min-h-11" onClick={copySummary}>Copy summary</Button>
            <Button variant="outline" className="min-h-11" onClick={downloadSummary}>Download</Button>
          </div>
        </div>
      )}
    </div>
  )
}
