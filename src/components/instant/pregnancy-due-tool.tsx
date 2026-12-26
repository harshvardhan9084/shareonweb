'use client'

// Due Date Calculator — estimates due date and current pregnancy week from LMP.
// All date math runs in the browser, so no personal data leaves this device.

import { useCallback, useMemo, useState } from 'react'
import { Baby, Copy, Download } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Progress } from '@/components/ui/progress'
import { Card, CardContent } from '@/components/ui/card'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function PregnancyDueTool() {
  const [lmp, setLmp] = useState('')
  const [settings, setSettings] = useToolSettings('pregnancy-due', { weekStart: 'sunday' })

  const result = useMemo(() => {
    if (!lmp) return null
    const lmpDate = new Date(lmp + 'T00:00:00')
    if (isNaN(lmpDate.getTime())) return null

    const due = new Date(lmpDate)
    due.setDate(due.getDate() + 280)

    const now = new Date()
    const msPerDay = 86400000
    const daysPregnant = Math.floor((now.getTime() - lmpDate.getTime()) / msPerDay)
    const totalDays = 280
    const clampedDays = Math.max(0, Math.min(daysPregnant, totalDays))
    const week = Math.floor(clampedDays / 7) + 1
    const dayInWeek = clampedDays % 7
    const percent = Math.round((clampedDays / totalDays) * 100)

    const daysToDue = Math.max(0, Math.ceil((due.getTime() - now.getTime()) / msPerDay))

    return {
      due: due.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }),
      week,
      dayInWeek,
      percent,
      daysToDue,
    }
  }, [lmp])

  const run = useCallback(() => {
    if (!lmp) {
      toast.error('Please enter your last menstrual period date.')
      return
    }
    if (!result) {
      toast.error('That date looks invalid. Please check it.')
      return
    }
    toast.success('Due date calculated')
  }, [lmp, result])

  const copyResult = useCallback(() => {
    if (!result) return
    const text = `Due date: ${result.due}\nCurrent: Week ${result.week}, Day ${result.dayInWeek}\n${result.percent}% of pregnancy complete\n${result.daysToDue} days to go`
    copyWithFeedback(text)
  }, [result])

  const downloadResult = useCallback(() => {
    if (!result) return
    const text = `Due Date Calculator\nLMP: ${lmp}\nDue date: ${result.due}\nCurrent week: ${result.week}\nDay of week: ${result.dayInWeek}\nProgress: ${result.percent}%\nDays until due: ${result.daysToDue}`
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, safeFilename('due-date-calculator') + '.txt')
  }, [result, lmp])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="lmp">First day of last menstrual period</Label>
        <Input
          id="lmp"
          type="date"
          value={lmp}
          onChange={(e) => setLmp(e.target.value)}
          className="min-h-11"
        />
      </div>
      <Button onClick={run} className="min-h-11 w-full sm:w-auto">
        <Baby className="mr-2 h-4 w-4" />
        Calculate Due Date
      </Button>
      {result && (
        <Card>
          <CardContent className="space-y-3 pt-6">
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Estimated due date</p>
              <p className="text-lg font-semibold">{result.due}</p>
            </div>
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Current pregnancy</p>
              <p className="text-base">Week {result.week}, day {result.dayInWeek}</p>
            </div>
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Progress</span>
                <span>{result.percent}%</span>
              </div>
              <Progress value={result.percent} className="h-2" />
              <p className="text-sm text-muted-foreground">{result.daysToDue} days until your due date</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" size="sm" className="min-h-11" onClick={copyResult}>
                <Copy className="mr-2 h-4 w-4" />
                Copy
              </Button>
              <Button variant="outline" size="sm" className="min-h-11" onClick={downloadResult}>
                <Download className="mr-2 h-4 w-4" />
                Download
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
