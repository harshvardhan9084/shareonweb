'use client'

// Freelance Rate Calculator — computes hourly and project rates from target income
// and billable capacity. All math happens in the browser; nothing is sent anywhere.

import { useCallback, useMemo, useState } from 'react'
import { Calculator, Copy } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function FreelanceRateTool() {
  const [settings, setSettings] = useToolSettings('freelance-rate', {
    targetIncome: '80000',
    hoursPerWeek: 35,
    weeksPerYear: 46,
    projectHours: '40',
  })

  const [targetIncome, setTargetIncome] = useState(settings.targetIncome)
  const [hoursPerWeek, setHoursPerWeek] = useState(settings.hoursPerWeek)
  const [weeksPerYear, setWeeksPerYear] = useState(settings.weeksPerYear)
  const [projectHours, setProjectHours] = useState(settings.projectHours)

  const income = parseFloat(targetIncome)
  const hours = hoursPerWeek * weeksPerYear
  const hourlyRate = hours > 0 ? income / hours : 0
  const projectRate = hourlyRate * (parseFloat(projectHours) || 0)

  const summary = useMemo(() => {
    if (!income || !isFinite(income) || income <= 0 || hours <= 0) return null
    return {
      hourly: hourlyRate,
      project: projectRate,
      billableHours: hours,
      monthly: income / 12,
    }
  }, [income, hours, hourlyRate, projectRate])

  const copyResults = useCallback(() => {
    if (!summary) {
      toast.error('Enter a valid target income and hours first.')
      return
    }
    const text = `Freelance Rate Summary\nTarget annual income: $${income.toFixed(0)}\nBillable hours/year: ${summary.billableHours}\nHourly rate: $${summary.hourly.toFixed(2)}\nProject rate (${projectHours}h): $${summary.project.toFixed(2)}`
    copyWithFeedback(text)
  }, [summary, income, projectHours, hourlyRate, projectRate])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything runs in this tab. No numbers are sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="income">Target annual income (USD)</Label>
        <Input
          id="income"
          type="number"
          min="0"
          placeholder="80000"
          value={targetIncome}
          onChange={(e) => setTargetIncome(e.target.value)}
          className="min-h-11"
        />
      </div>

      <div className="space-y-2">
        <Label>Billable hours per week</Label>
        <Slider
          min={5}
          max={60}
          step={1}
          value={[hoursPerWeek]}
          onValueChange={(v) => setHoursPerWeek(v[0])}
          className="py-2"
        />
        <p className="text-sm text-muted-foreground">{hoursPerWeek} hours/week</p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="weeks">Working weeks per year</Label>
        <Input
          id="weeks"
          type="number"
          min="1"
          max="52"
          value={weeksPerYear}
          onChange={(e) => setWeeksPerYear(Math.max(1, Math.min(52, parseInt(e.target.value) || 1)))}
          className="min-h-11"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="project">Typical project hours</Label>
        <Input
          id="project"
          type="number"
          min="0"
          placeholder="40"
          value={projectHours}
          onChange={(e) => setProjectHours(e.target.value)}
          className="min-h-11"
        />
      </div>

      <Button onClick={copyResults} className="min-h-11 w-full sm:w-auto">
        <Copy className="mr-2 h-4 w-4" /> Copy results
      </Button>

      {summary ? (
        <div className="rounded-lg border border-border bg-background p-4 space-y-3">
          <div className="flex items-center gap-2">
            <Calculator className="h-4 w-4 text-muted-foreground" />
            <h3 className="text-sm font-medium">Your rates</h3>
          </div>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-muted-foreground">Hourly rate</p>
              <p className="text-2xl font-bold">${summary.hourly.toFixed(2)}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Project rate</p>
              <p className="text-2xl font-bold">${summary.project.toFixed(2)}</p>
            </div>
          </div>
          <div className="border-t border-border pt-3 text-xs text-muted-foreground space-y-1">
            <p>Billable hours/year: {summary.billableHours}</p>
            <p>Monthly target: ${summary.monthly.toFixed(0)}</p>
          </div>
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">Enter a target income and hours to see your rates.</p>
      )}
    </div>
  )
}
