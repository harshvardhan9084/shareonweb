'use client'

// Car Timing Belt Schedule — track your timing belt replacement interval,
// predict the next due date, and flag overdue status. All calculations happen
// locally in this tab; nothing is sent anywhere.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Progress } from '@/components/ui/progress'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  make: 'Toyota',
  model: 'Camry',
  mileage: '120000',
  intervalMiles: '90000',
  intervalYears: '7',
  annualMiles: '12000',
  lastChangeMiles: '30000',
  lastChangeDate: ''
}

export function CarTimingBeltScheduleTool() {
  const [settings, set] = useToolSettings('car-timing-belt-schedule', DEFAULTS)
  const [showLog, setShowLog] = useState(false)

  const mileage = parseInt(settings.mileage) || 0
  const intervalMiles = parseInt(settings.intervalMiles) || 0
  const intervalYears = parseInt(settings.intervalYears) || 0
  const annualMiles = parseInt(settings.annualMiles) || 0
  const lastChangeMiles = parseInt(settings.lastChangeMiles) || 0

  const milesUsed = Math.max(0, mileage - lastChangeMiles)
  const progressPct = intervalMiles > 0 ? Math.min(100, Math.round((milesUsed / intervalMiles) * 100)) : 0
  const overdue = intervalMiles > 0 && milesUsed > intervalMiles

  const lastChangeDate = useMemo(
    () => (settings.lastChangeDate ? new Date(settings.lastChangeDate) : null),
    [settings.lastChangeDate]
  )
  const daysSinceLastChange = lastChangeDate
    ? Math.floor((Date.now() - lastChangeDate.getTime()) / (1000 * 60 * 60 * 24))
    : 0
  const yearsSinceLastChange = daysSinceLastChange / 365
  const nextDueDate = useMemo(
    () =>
      lastChangeDate && annualMiles > 0
        ? new Date(lastChangeDate.getTime() + (intervalMiles / annualMiles) * 365 * 24 * 60 * 60 * 1000)
        : null,
    [lastChangeDate, annualMiles, intervalMiles]
  )
  const overdueByDate = nextDueDate && Date.now() > nextDueDate.getTime()

  const handlePrint = useCallback(() => {
    window.print()
  }, [])

  const handleCopy = useCallback(() => {
    const summary = [
      'Timing Belt Schedule for ' + settings.make + ' ' + settings.model,
      'Current mileage: ' + mileage.toLocaleString() + ' miles',
      'Interval: ' + intervalMiles.toLocaleString() + ' miles / ' + intervalYears + ' years',
      'Miles used since last change: ' + milesUsed.toLocaleString() + ' miles',
      'Progress: ' + progressPct + '%',
      overdue ? 'Status: OVERDUE — replace as soon as possible.' : 'Status: OK',
      nextDueDate ? 'Predicted next due date: ' + nextDueDate.toLocaleDateString() : 'Predicted next due date: N/A',
      'Last change: ' + lastChangeMiles.toLocaleString() + ' miles' + (lastChangeDate ? ' on ' + lastChangeDate.toLocaleDateString() : '')
    ].join('\n')
    copyWithFeedback(summary)
  }, [settings, mileage, intervalMiles, intervalYears, milesUsed, progressPct, overdue, nextDueDate, lastChangeMiles, lastChangeDate])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything runs in this tab — your vehicle data never leaves this device." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="make">Make</Label>
          <Input
            id="make"
            value={settings.make}
            onChange={(e) => set({ make: e.target.value })}
            className="min-h-11"
            placeholder="e.g. Toyota"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="model">Model</Label>
          <Input
            id="model"
            value={settings.model}
            onChange={(e) => set({ model: e.target.value })}
            className="min-h-11"
            placeholder="e.g. Camry"
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="mileage">Current mileage (miles)</Label>
          <Input
            id="mileage"
            type="number"
            value={settings.mileage}
            onChange={(e) => set({ mileage: e.target.value })}
            className="min-h-11"
            placeholder="e.g. 120000"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="annualMiles">Average annual miles</Label>
          <Input
            id="annualMiles"
            type="number"
            value={settings.annualMiles}
            onChange={(e) => set({ annualMiles: e.target.value })}
            className="min-h-11"
            placeholder="e.g. 12000"
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="intervalMiles">Recommended interval (miles)</Label>
          <Input
            id="intervalMiles"
            type="number"
            value={settings.intervalMiles}
            onChange={(e) => set({ intervalMiles: e.target.value })}
            className="min-h-11"
            placeholder="e.g. 90000"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="intervalYears">Recommended interval (years)</Label>
          <Input
            id="intervalYears"
            type="number"
            value={settings.intervalYears}
            onChange={(e) => set({ intervalYears: e.target.value })}
            className="min-h-11"
            placeholder="e.g. 7"
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="lastChangeMiles">Mileage at last change</Label>
          <Input
            id="lastChangeMiles"
            type="number"
            value={settings.lastChangeMiles}
            onChange={(e) => set({ lastChangeMiles: e.target.value })}
            className="min-h-11"
            placeholder="e.g. 30000"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="lastChangeDate">Date of last change</Label>
          <Input
            id="lastChangeDate"
            type="date"
            value={settings.lastChangeDate}
            onChange={(e) => set({ lastChangeDate: e.target.value })}
            className="min-h-11"
          />
        </div>
      </div>

      <div className="rounded-lg border bg-background p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm font-medium">Miles used</span>
          <span className="text-sm text-muted-foreground">
            {milesUsed.toLocaleString()} / {intervalMiles.toLocaleString()} miles
          </span>
        </div>
        <Progress value={progressPct} className="h-3" />
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium">Progress</span>
          <span className="text-sm text-muted-foreground">{progressPct}%</span>
          {overdue && <Badge variant="destructive">Overdue</Badge>}
          {overdueByDate && !overdue && <Badge variant="destructive">Overdue by date</Badge>}
        </div>
        {nextDueDate && (
          <p className="text-sm text-muted-foreground">
            Predicted next due date: <span className="font-medium text-foreground">{nextDueDate.toLocaleDateString()}</span>
          </p>
        )}
      </div>

      <div className="flex flex-wrap gap-3">
        <Button onClick={handleCopy} className="min-h-11">Copy summary</Button>
        <Button variant="outline" onClick={handlePrint} className="min-h-11">Print log</Button>
        <Button variant="ghost" onClick={() => setShowLog(!showLog)} className="min-h-11">
          {showLog ? 'Hide log' : 'Show log'}
        </Button>
      </div>

      {showLog && (
        <div className="rounded-lg border bg-background p-4 space-y-3 print:block">
          <h2 className="text-lg font-semibold">Maintenance Log</h2>
          <Separator />
          <div className="space-y-2 text-sm">
            <p><span className="font-medium">Vehicle:</span> {settings.make} {settings.model}</p>
            <p><span className="font-medium">Last change:</span> {lastChangeMiles.toLocaleString()} miles{lastChangeDate ? ' on ' + lastChangeDate.toLocaleDateString() : ''}</p>
            <p><span className="font-medium">Interval:</span> {intervalMiles.toLocaleString()} miles / {intervalYears} years</p>
            <p><span className="font-medium">Miles used:</span> {milesUsed.toLocaleString()} miles</p>
            <p><span className="font-medium">Status:</span> {overdue ? 'Overdue — replace soon' : 'Within interval'}</p>
            {nextDueDate && (
              <p><span className="font-medium">Next due:</span> {nextDueDate.toLocaleDateString()}</p>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
