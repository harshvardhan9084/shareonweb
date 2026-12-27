'use client'

// Child Care Hourly Cost — calculates the percentage of take-home income absorbed
// by childcare and the true hourly cost of care. Runs entirely in the browser.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Card, CardContent } from '@/components/ui/card'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  children: 1,
  schedule: 'full' as 'full' | 'part'
}

export function ChildCareHourlyCostCalcTool() {
  const [salary, setSalary] = useState('')
  const [hours, setHours] = useState('')
  const [cost, setCost] = useState('')
  const [settings, set] = useToolSettings('child-care-hourly-cost-calc', DEFAULTS)

  const salaryNum = parseFloat(salary)
  const hoursNum = parseFloat(hours)
  const costNum = parseFloat(cost)

  const isValid = salaryNum > 0 && hoursNum > 0 && costNum >= 0

  const results = useMemo(() => {
    if (!isValid) return null
    const hourlyRate = salaryNum / hoursNum
    const costPerHour = costNum / hoursNum
    const percentOfIncome = (costNum / salaryNum) * 100
    const costPerChild = costNum / Math.max(1, settings.children)
    const costPerChildPerHour = costPerChild / hoursNum
    return { hourlyRate, costPerHour, percentOfIncome, costPerChild, costPerChildPerHour }
  }, [isValid, salaryNum, hoursNum, costNum, settings.children])

  const handleClear = useCallback(() => {
    setSalary('')
    setHours('')
    setCost('')
  }, [])

  const handleCopy = useCallback(() => {
    if (!results) {
      toast.error('Enter valid numbers first.')
      return
    }
    const summary = `Child Care Summary\nWeekly Salary: $${salaryNum.toFixed(2)}\nHours/Week: ${hoursNum}\nWeekly Care Cost: $${costNum.toFixed(2)}\nCare as % of Income: ${results.percentOfIncome.toFixed(1)}%\nCost per Hour Worked: $${results.costPerHour.toFixed(2)}\nCost per Child per Hour: $${results.costPerChildPerHour.toFixed(2)}`
    copyWithFeedback(summary)
  }, [results, salaryNum, hoursNum, costNum])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything stays in this tab. No data is sent anywhere." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="salary">Weekly Salary ($)</Label>
          <Input
            id="salary"
            type="number"
            min="0"
            step="0.01"
            placeholder="1200"
            value={salary}
            onChange={(e) => setSalary(e.target.value)}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="hours">Hours per Week</Label>
          <Input
            id="hours"
            type="number"
            min="0"
            step="0.5"
            placeholder="40"
            value={hours}
            onChange={(e) => setHours(e.target.value)}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="cost">Weekly Child Care Cost ($)</Label>
          <Input
            id="cost"
            type="number"
            min="0"
            step="0.01"
            placeholder="300"
            value={cost}
            onChange={(e) => setCost(e.target.value)}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="children">Number of Children</Label>
          <Input
            id="children"
            type="number"
            min="1"
            step="1"
            placeholder="1"
            value={settings.children}
            onChange={(e) => set({ children: Math.max(1, parseInt(e.target.value) || 1) })}
            className="min-h-11"
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label>Schedule</Label>
        <Select value={settings.schedule} onValueChange={(v) => set({ schedule: v as 'full' | 'part' })}>
          <SelectTrigger id="schedule" className="min-h-11 w-full sm:w-48">
            <SelectValue placeholder="Select schedule" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="full">Full-time (40h)</SelectItem>
            <SelectItem value="part">Part-time (20h)</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={handleCopy} className="min-h-11">Copy Summary</Button>
        <TwoStepClear onErase={handleClear} question="Clear all inputs?" />
      </div>

      {!isValid && (
        <Card>
          <CardContent className="p-4 text-sm text-muted-foreground">
            Enter your weekly salary, hours, and care cost to see the breakdown.
          </CardContent>
        </Card>
      )}

      {results && (
        <Card>
          <CardContent className="p-4 space-y-3">
            <div className="grid gap-2 sm:grid-cols-2">
              <div className="rounded-md border p-3">
                <p className="text-xs text-muted-foreground">Care as % of Income</p>
                <p className="text-2xl font-bold">{results.percentOfIncome.toFixed(1)}%</p>
              </div>
              <div className="rounded-md border p-3">
                <p className="text-xs text-muted-foreground">Cost per Hour Worked</p>
                <p className="text-2xl font-bold">${results.costPerHour.toFixed(2)}</p>
              </div>
              <div className="rounded-md border p-3">
                <p className="text-xs text-muted-foreground">Your Hourly Rate</p>
                <p className="text-2xl font-bold">${results.hourlyRate.toFixed(2)}</p>
              </div>
              <div className="rounded-md border p-3">
                <p className="text-xs text-muted-foreground">Cost per Child per Hour</p>
                <p className="text-2xl font-bold">${results.costPerChildPerHour.toFixed(2)}</p>
              </div>
            </div>

            <div className="rounded-md bg-muted p-3 text-sm">
              <p className="font-medium">Breakdown</p>
              <p>Total care cost: ${costNum.toFixed(2)}/week</p>
              <p>Per child: ${results.costPerChild.toFixed(2)}/week</p>
              <p>You earn ${salaryNum.toFixed(2)}/week for {hoursNum} hours</p>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
