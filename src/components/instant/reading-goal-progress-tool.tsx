'use client'

// Reading Goal Progress — calculates reading pace and projected completion
// date entirely in the browser. No data leaves this device.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Progress } from '@/components/ui/progress'
import { Copy } from 'lucide-react'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { TwoStepClear } from '@/components/instant/two-step-clear'

const DEFAULTS = { mode: 'books', endDate: '' }

const DAYS_PER_WEEK = 7

export function ReadingGoalProgressTool() {
  const [settings, set] = useToolSettings('reading-goal-progress', DEFAULTS)
  const [target, setTarget] = useState('52')
  const [progress, setProgress] = useState('12')
  const [startDate, setStartDate] = useState(() => {
    const d = new Date()
    d.setMonth(d.getMonth() - 2)
    return d.toISOString().slice(0, 10)
  })

  const targetNum = Number(target)
  const progressNum = Number(progress)
  const cappedProgress = Math.min(Math.max(progressNum, 0), Math.max(targetNum, progressNum))

  const pace = useMemo(() => {
    if (!startDate || targetNum <= 0 || progressNum < 0) return null
    const start = new Date(startDate + 'T00:00:00')
    const now = new Date()
    const days = Math.max((now.getTime() - start.getTime()) / 86400000, 1)
    return (cappedProgress / days) * DAYS_PER_WEEK
  }, [startDate, targetNum, progressNum, cappedProgress])

  const projectedDate = useMemo(() => {
    if (!pace || pace <= 0 || targetNum <= 0) return null
    const remaining = targetNum - cappedProgress
    if (remaining <= 0) return new Date()
    const daysLeft = remaining / (pace / DAYS_PER_WEEK)
    const projected = new Date()
    projected.setDate(projected.getDate() + Math.ceil(daysLeft))
    return projected
  }, [pace, targetNum, cappedProgress])

  const percent = targetNum > 0 ? Math.min(100, (cappedProgress / targetNum) * 100) : 0

  const endDateOK = useMemo(() => {
    if (!settings.endDate || !projectedDate) return null
    return projectedDate <= new Date(settings.endDate + 'T00:00:00')
  }, [settings.endDate, projectedDate])

  const summary = useMemo(() => {
    if (targetNum <= 0) return 'Set a target greater than zero to see your pace.'
    if (progressNum < 0) return 'Progress cannot be negative.'
    if (!pace) return 'Enter a valid start date.'
    const unit = settings.mode === 'books' ? 'books' : 'pages'
    const paceStr = `${pace.toFixed(1)} ${unit}/week`
    if (!projectedDate) return `Pace: ${paceStr}`
    const dateStr = projectedDate.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
    if (cappedProgress >= targetNum) return `Target met! Pace: ${paceStr}.`
    const onTrack = endDateOK === null ? '' : endDateOK ? ' — on track.' : ' — behind schedule.'
    return `Pace: ${paceStr} · Projected finish: ${dateStr}${onTrack}`
  }, [targetNum, progressNum, pace, projectedDate, cappedProgress, settings.mode, endDateOK])

  const run = useCallback(() => {
    if (!target || !progress || !startDate) {
      toast.error('Fill in target, progress, and start date.')
      return
    }
    if (targetNum <= 0) {
      toast.warning('Target must be greater than zero.')
      return
    }
    toast.success(summary)
  }, [target, progress, startDate, targetNum, summary])

  const copyResult = useCallback(() => {
    if (!summary) {
      toast.error('Nothing to copy yet.')
      return
    }
    copyWithFeedback(summary)
  }, [summary])

  const clearAll = useCallback(() => {
    setTarget('')
    setProgress('')
    setStartDate('')
    set({ endDate: '' })
  }, [set])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your reading data never leaves your device." />

      <div className="space-y-2">
        <Label htmlFor="mode">Mode</Label>
        <Select value={settings.mode} onValueChange={(v) => set({ mode: v })}>
          <SelectTrigger id="mode" className="w-full min-h-11">
            <SelectValue placeholder="Select mode" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="books">Books</SelectItem>
            <SelectItem value="pages">Pages</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="target">Target {settings.mode}</Label>
          <Input id="target" type="number" min="1" value={target} onChange={(e) => setTarget(e.target.value)} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="progress">Current {settings.mode}</Label>
          <Input id="progress" type="number" min="0" value={progress} onChange={(e) => setProgress(e.target.value)} className="min-h-11" />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="start">Start date</Label>
          <Input id="start" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="end">Optional end date</Label>
          <Input id="end" type="date" value={settings.endDate} onChange={(e) => set({ endDate: e.target.value })} className="min-h-11" />
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-2">
        <Button onClick={run} className="min-h-11 w-full sm:w-auto">Calculate progress</Button>
        <Button variant="outline" onClick={copyResult} className="min-h-11 w-full sm:w-auto">
          <Copy className="w-4 h-4 mr-2" /> Copy summary
        </Button>
        <TwoStepClear question="Clear all reading progress data?" onErase={clearAll} />
      </div>

      {targetNum <= 0 && (
        <p className="text-sm text-destructive">⚠ Warning: target must be greater than zero.</p>
      )}

      {(targetNum > 0 || progressNum > 0) && (
        <div className="space-y-3 border rounded-lg p-4 bg-background">
          <div className="flex items-center justify-between text-sm">
            <span className="font-medium">{Math.round(percent)}% complete</span>
            <span className="text-muted-foreground">{cappedProgress} / {targetNum} {settings.mode}</span>
          </div>
          <Progress value={percent} className="h-2" />
          <p className="text-sm text-muted-foreground">{summary}</p>
          {endDateOK !== null && (
            <p className="text-sm text-muted-foreground">
              {endDateOK ? 'On track to finish by your target date.' : 'Behind schedule — you may miss your target date.'}
            </p>
          )}
        </div>
      )}
    </div>
  )
}