'use client'

// Menu Rotator — builds a weekly meal rotation from a list of dishes so
// nothing repeats until it has to. All logic runs in this tab.

import { useCallback, useMemo, useState } from 'react'
import { Copy, Download, RefreshCw, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Slider } from '@/components/ui/slider'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function MenuRotatorTool() {
  const [mealsText, setMealsText] = useState('')
  const [result, setResult] = useState<string[]>([])
  const [settings, setSettings] = useToolSettings('menu-rotator', { mealsPerWeek: 7, weeks: 4 })

  const meals = useMemo(() => {
    return mealsText
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line.length > 0)
  }, [mealsText])

  const perWeek = Math.max(1, Math.min(14, settings.mealsPerWeek))
  const weeks = Math.max(1, Math.min(52, settings.weeks))

  const rotate = useCallback(() => {
    if (meals.length === 0) {
      toast.error('Add at least one meal idea first.')
      setResult([])
      return
    }
    const total = perWeek * weeks
    const out: string[] = []
    for (let i = 0; i < total; i++) {
      out.push(meals[i % meals.length])
    }
    setResult(out)
  }, [meals, perWeek, weeks])

  const scheduleText = useMemo(() => {
    if (result.length === 0) return ''
    const lines: string[] = []
    for (let w = 0; w < weeks; w++) {
      lines.push(`Week ${w + 1}`)
      for (let d = 0; d < perWeek; d++) {
        const item = result[w * perWeek + d]
        if (item) lines.push(`  ${d + 1}. ${item}`)
      }
      lines.push('')
    }
    return lines.join('\n')
  }, [result, perWeek, weeks])

  const handleCopy = useCallback(() => {
    if (!scheduleText) {
      toast.error('Generate a rotation before copying.')
      return
    }
    copyWithFeedback(scheduleText)
  }, [scheduleText])

  const handleDownload = useCallback(() => {
    if (!scheduleText) {
      toast.error('Generate a rotation first.')
      return
    }
    const blob = new Blob([scheduleText], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, safeFilename('menu-rotation.txt'))
  }, [scheduleText])

  const clearAll = useCallback(() => {
    setMealsText('')
    setResult([])
    toast.success('Cleared everything.')
  }, [])

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="Everything runs in this tab. Your meal list never leaves your device." />

      <div className="space-y-2">
        <Label htmlFor="meal-list">Meal ideas (one per line)</Label>
        <Textarea
          id="meal-list"
          placeholder={'Spaghetti bolognese\nChicken stir-fry\nTaco night\nGrilled salmon'}
          value={mealsText}
          onChange={(e) => setMealsText(e.target.value)}
          className="min-h-32"
        />
        <p className="text-xs text-muted-foreground">
          {meals.length} {meals.length === 1 ? 'meal' : 'meals'} ready
        </p>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="meals-per-week">Meals per week: {perWeek}</Label>
          <Slider
            id="meals-per-week"
            min={1}
            max={14}
            step={1}
            value={[perWeek]}
            onValueChange={(v) => setSettings({ mealsPerWeek: v[0] })}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="weeks">Weeks to plan: {weeks}</Label>
          <Slider
            id="weeks"
            min={1}
            max={52}
            step={1}
            value={[weeks]}
            onValueChange={(v) => setSettings({ weeks: v[0] })}
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        <Button onClick={rotate} className="min-h-11">
          <RefreshCw className="mr-2 h-4 w-4" />
          Generate Rotation
        </Button>
        <Button variant="outline" onClick={handleCopy} className="min-h-11">
          <Copy className="mr-2 h-4 w-4" />
          Copy
        </Button>
        <Button variant="outline" onClick={handleDownload} className="min-h-11">
          <Download className="mr-2 h-4 w-4" />
          Download
        </Button>
        <Button variant="ghost" onClick={clearAll} className="min-h-11">
          <Trash2 className="mr-2 h-4 w-4" />
          Clear
        </Button>
      </div>

      {result.length > 0 && (
        <div className="rounded-md border bg-background p-4">
          <h3 className="mb-3 font-medium">Your rotation</h3>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: weeks }, (_, w) => (
              <div key={w} className="space-y-1">
                <p className="text-sm font-semibold text-muted-foreground">Week {w + 1}</p>
                <ul className="list-inside list-decimal space-y-1 text-sm">
                  {Array.from({ length: perWeek }, (_, d) => {
                    const item = result[w * perWeek + d]
                    return item ? <li key={d}>{item}</li> : null
                  })}
                </ul>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
