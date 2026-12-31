'use client'

// Due Date Calculator — estimates due date and current week from LMP.
// All math happens in this tab with plain Date objects; nothing is uploaded.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { lmp: '' }

export function PregnancyDueTool() {
  const [settings, set] = useToolSettings('pregnancy-due', DEFAULTS)
  const [result, setResult] = useState<{ due: Date; weeks: number; days: number; trimester: string; remaining: number } | null>(null)

  const run = useCallback(() => {
    const lmpStr = settings.lmp.trim()
    if (!lmpStr) {
      toast.error('Please enter your last menstrual period date.')
      return
    }
    const lmp = new Date(lmpStr)
    if (isNaN(lmp.getTime())) {
      toast.error('That date does not look valid.')
      return
    }
    const due = new Date(lmp)
    due.setDate(due.getDate() + 280)
    const now = new Date()
    const diffMs = now.getTime() - lmp.getTime()
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))
    if (diffDays < 0) {
      toast.error('LMP cannot be in the future.')
      return
    }
    const weeks = Math.floor(diffDays / 7)
    const days = diffDays % 7
    const trimester = weeks < 13 ? 'First' : weeks < 27 ? 'Second' : 'Third'
    const remaining = Math.max(0, Math.ceil((due.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)))
    setResult({ due, weeks, days, trimester, remaining })
  }, [settings.lmp])

  const formatDate = (d: Date) =>
    d.toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })

  const copySummary = useCallback(() => {
    if (!result) return
    const text = `Due date: ${formatDate(result.due)}\nCurrent: ${result.weeks} weeks ${result.days} days\nTrimester: ${result.trimester}\nDays remaining: ${result.remaining}`
    copyWithFeedback(text)
  }, [result])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your dates are processed only in this tab and never leave your device." />
      <div className="space-y-2">
        <Label htmlFor="lmp">First day of last menstrual period</Label>
        <Input
          id="lmp"
          type="date"
          value={settings.lmp}
          onChange={(e) => set({ lmp: e.target.value })}
          className="min-h-11"
        />
      </div>
      <Button onClick={run} className="min-h-11 w-full sm:w-auto">Calculate</Button>
      {result && (
        <Card>
          <CardContent className="space-y-3 pt-6">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm text-muted-foreground">Estimated due date</span>
              <span className="font-medium">{formatDate(result.due)}</span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm text-muted-foreground">Current pregnancy</span>
              <span className="font-medium">{result.weeks} weeks {result.days} days</span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm text-muted-foreground">Trimester</span>
              <Badge variant="secondary" className="min-h-8">{result.trimester}</Badge>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm text-muted-foreground">Days until due date</span>
              <span className="font-medium">{result.remaining}</span>
            </div>
            <Button variant="outline" size="sm" className="min-h-11 w-full" onClick={copySummary}>
              Copy summary
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
