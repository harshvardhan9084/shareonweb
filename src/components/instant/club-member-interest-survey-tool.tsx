'use client'

// Member Interest Survey — build a 1–5 interest survey from a list of club
// activities, see live averages in a bar chart, share an in-app link, and
// export per-question results as CSV. Everything runs on this device.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Progress } from '@/components/ui/progress'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob, safeFilename } from '@/lib/download'

const DEFAULTS = { activities: '', ratings: '' }

function parseActivities(text: string): string[] {
  return text.split('\n').map((s) => s.trim()).filter(Boolean)
}

function parseRatings(text: string, count: number): number[] {
  const nums = text.split(/[,\s]+/).map(Number).filter((n) => Number.isFinite(n) && n >= 1 && n <= 5)
  const out: number[] = []
  for (let i = 0; i < count; i++) {
    out.push(nums[i] ?? 3)
  }
  return out
}

export function ClubMemberInterestSurveyTool() {
  const [settings, set] = useToolSettings('club-member-interest-survey', DEFAULTS)
  const [ratings, setRatings] = useState<number[]>([])

  const activities = useMemo(() => parseActivities(settings.activities), [settings.activities])

  const syncRatings = useCallback((list: string[]) => {
    setRatings(parseRatings(settings.ratings, list.length))
  }, [settings.ratings])

  const setActivityText = useCallback((value: string) => {
    set({ activities: value })
    syncRatings(parseActivities(value))
  }, [set, syncRatings])

  const setRatingText = useCallback((value: string) => {
    set({ ratings: value })
    setRatings(parseRatings(value, activities.length))
  }, [set, activities.length])

  const data = useMemo(() => {
    return activities.map((name, i) => ({ name, rating: ratings[i] ?? 3 }))
  }, [activities, ratings])

  const averages = useMemo(() => {
    const map = new Map<string, { total: number; count: number }>()
    data.forEach((d) => {
      const cur = map.get(d.name) ?? { total: 0, count: 0 }
      cur.total += d.rating
      cur.count += 1
      map.set(d.name, cur)
    })
    return Array.from(map.entries())
      .map(([name, v]) => ({ name, avg: v.total / v.count }))
      .sort((a, b) => b.avg - a.avg)
  }, [data])

  const shareLink = useCallback(() => {
    if (activities.length === 0) {
      toast.error('Add at least one activity first.')
      return
    }
    const payload = encodeURIComponent(JSON.stringify({ a: activities, r: ratings }))
    const link = `${window.location.origin}${window.location.pathname}?survey=${payload}`
    copyWithFeedback(link)
  }, [activities, ratings])

  const exportCsv = useCallback(() => {
    if (averages.length === 0) {
      toast.error('Nothing to export yet.')
      return
    }
    const header = 'Activity,Average Rating,Ratings Count\n'
    const rows = averages.map((a) => {
      const count = data.filter((d) => d.name === a.name).length
      return `${a.name},${a.avg.toFixed(2)},${count}`
    }).join('\n')
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8' })
    downloadBlob(blob, safeFilename('member-interest-survey.csv', 'survey.csv'))
  }, [averages, data])

  const clearAll = useCallback(() => {
    set({ activities: '', ratings: '' })
    setRatings([])
  }, [set])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this browser tab. No data is sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="activities">Club activities (one per line)</Label>
        <textarea
          id="activities"
          value={settings.activities}
          onChange={(e) => setActivityText(e.target.value)}
          placeholder={"Bake sale\nMovie night\nHiking trip"}
          className="min-h-32 w-full rounded-md border bg-background p-3 text-sm"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="ratings">Your ratings (1–5, comma separated)</Label>
        <Input
          id="ratings"
          value={settings.ratings}
          onChange={(e) => setRatingText(e.target.value)}
          placeholder="4, 5, 3"
          className="min-h-11"
        />
      </div>

      <TwoStepClear
        question="Clear all activities and ratings?"
        onErase={clearAll}
        confirmLabel="Clear"
        keepLabel="Cancel"
      />

      {averages.length > 0 && (
        <div className="space-y-4 rounded-md border p-4">
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" className="min-h-11" onClick={shareLink}>
              Copy shareable link
            </Button>
            <Button variant="outline" className="min-h-11" onClick={exportCsv}>
              Export CSV
            </Button>
          </div>

          <div className="space-y-3">
            {averages.map((a) => (
              <div key={a.name} className="space-y-1">
                <div className="flex justify-between text-sm">
                  <span>{a.name}</span>
                  <span className="text-muted-foreground">{a.avg.toFixed(2)}</span>
                </div>
                <Progress value={(a.avg / 5) * 100} className="h-3" />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}