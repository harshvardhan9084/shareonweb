'use client'

// Study Time Equation — computes days remaining until an exam, recommends daily
// study hours from material volume and readability, and shows a 7-day plan.
// All math happens in the browser; no data leaves the device.

import { useState, useCallback } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  examDate: '',
  todayDate: new Date().toISOString().slice(0, 10),
  pages: 120,
  readability: 'medium' as 'easy' | 'medium' | 'hard',
  hoursPerDay: 3,
}

const READABILITY_FACTOR: Record<string, number> = {
  easy: 0.8,
  medium: 1,
  hard: 1.3,
}

export function StudyTimeEquationTool() {
  const [settings, set] = useToolSettings('study-time-equation', DEFAULTS)
  const [daysLeft, setDaysLeft] = useState<number | null>(null)
  const [recommendedHours, setRecommendedHours] = useState<number | null>(null)
  const [plan, setPlan] = useState<{ day: string; hours: number }[]>([])
  const [examPassed, setExamPassed] = useState(false)

  const run = useCallback(() => {
    if (!settings.examDate || !settings.todayDate) {
      toast.error('Pick both dates first.')
      return
    }

    const exam = new Date(settings.examDate + 'T00:00:00')
    const today = new Date(settings.todayDate + 'T00:00:00')
    const diffMs = exam.getTime() - today.getTime()
    const diffDays = Math.ceil(diffMs / 86400000)

    if (diffDays < 0) {
      setExamPassed(true)
      setDaysLeft(null)
      setRecommendedHours(null)
      setPlan([])
      return
    }

    setExamPassed(false)
    setDaysLeft(diffDays)

    const factor = READABILITY_FACTOR[settings.readability] ?? 1
    const hours = Math.max(1, Math.round((settings.pages / 50) * factor))
    setRecommendedHours(hours)

    const days = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(today)
      d.setDate(d.getDate() + i)
      const label = d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })
      return { day: label, hours: settings.hoursPerDay }
    })
    setPlan(days)
  }, [settings])

  const planText = plan
    .map((d) => `${d.day}: ${d.hours} hours`)
    .join('\n')

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="All calculations happen in this tab. Your dates and page counts never leave your device." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="exam-date">Exam date</Label>
          <Input
            id="exam-date"
            type="date"
            value={settings.examDate}
            onChange={(e) => set({ examDate: e.target.value })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="today-date">Today</Label>
          <Input
            id="today-date"
            type="date"
            value={settings.todayDate}
            onChange={(e) => set({ todayDate: e.target.value })}
            className="min-h-11"
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="pages">Total material pages</Label>
          <Input
            id="pages"
            type="number"
            min={1}
            max={10000}
            value={settings.pages}
            onChange={(e) => set({ pages: Math.min(10000, Math.max(1, Number(e.target.value) || 1)) })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="readability">Readability</Label>
          <Select
            value={settings.readability}
            onValueChange={(v) => set({ readability: v as 'easy' | 'medium' | 'hard' })}
          >
            <SelectTrigger id="readability" className="min-h-11">
              <SelectValue placeholder="Pick one" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="easy">Easy — familiar material</SelectItem>
              <SelectItem value="medium">Medium — new but clear</SelectItem>
              <SelectItem value="hard">Hard — dense or technical</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="hours-slider">Hours per day — {settings.hoursPerDay}</Label>
        <Slider
          id="hours-slider"
          min={1}
          max={10}
          step={0.5}
          value={[settings.hoursPerDay]}
          onValueChange={([v]) => set({ hoursPerDay: v })}
          className="py-2"
        />
      </div>

      <Button onClick={run} className="min-h-11 w-full sm:w-auto">
        Calculate plan
      </Button>

      {examPassed && (
        <div className="rounded-md border border-border bg-background p-4 text-sm">
          <p className="font-medium">Exam already passed</p>
          <p className="text-muted-foreground">Pick a future exam date to see your plan.</p>
        </div>
      )}

      {daysLeft !== null && !examPassed && (
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-md border border-border bg-background p-4">
              <p className="text-sm text-muted-foreground">Days remaining</p>
              <p className="text-2xl font-bold">{daysLeft}</p>
            </div>
            <div className="rounded-md border border-border bg-background p-4">
              <p className="text-sm text-muted-foreground">Recommended daily hours</p>
              <p className="text-2xl font-bold">{recommendedHours}</p>
            </div>
          </div>

          <div className="rounded-md border border-border bg-background p-4">
            <h3 className="text-sm font-medium">Next 7 days</h3>
            <ul className="mt-2 space-y-1 text-sm">
              {plan.map((d) => (
                <li key={d.day} className="flex justify-between">
                  <span>{d.day}</span>
                  <span className="text-muted-foreground">{d.hours} hours</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              className="min-h-11"
              onClick={() => copyWithFeedback(planText)}
            >
              Copy plan
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
