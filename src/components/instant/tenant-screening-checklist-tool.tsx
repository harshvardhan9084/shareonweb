'use client'

// Tenant Screening Checklist — scores a rental applicant against landlord-set
// thresholds (income-to-rent ratio, credit minimum) and shows pass/fail per
// criterion. All math runs in this tab; nothing is sent anywhere.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger, SelectContent, SelectItem } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  incomeRatioThreshold: 0.3,
  creditThreshold: 650,
}

interface Applicant {
  name: string
  employment: string
  annualIncome: string
  creditScore: string
  references: string
}

const emptyApplicant: Applicant = {
  name: '',
  employment: '',
  annualIncome: '',
  creditScore: '',
  references: '',
}

export function TenantScreeningChecklistTool() {
  const [applicant, setApplicant] = useState<Applicant>(emptyApplicant)
  const [monthlyRent, setMonthlyRent] = useState('')
  const [settings, set] = useToolSettings('tenant-screening-checklist', DEFAULTS)

  const setField = useCallback((field: keyof Applicant, value: string) => {
    setApplicant((prev) => ({ ...prev, [field]: value }))
  }, [])

  const runScreening = useCallback(() => {
    if (!applicant.name.trim()) {
      toast.error('Please enter the applicant\'s name.')
      return
    }
    const rent = parseFloat(monthlyRent)
    if (isNaN(rent) || rent <= 0) {
      toast.error('Enter a valid monthly rent amount.')
      return
    }

    const annual = parseFloat(applicant.annualIncome)
    const credit = parseInt(applicant.creditScore, 10)
    const hasIncome = !isNaN(annual) && annual > 0
    const hasCredit = !isNaN(credit) && credit >= 300 && credit <= 850

    const monthlyIncome = hasIncome ? annual / 12 : 0
    const ratio = hasIncome ? monthlyIncome / rent : null
    const ratioPass = ratio !== null && ratio >= settings.incomeRatioThreshold
    const creditPass = hasCredit && credit >= settings.creditThreshold

    const employmentPass = ['Employed', 'Self-employed'].includes(applicant.employment)
    const referenceCount = applicant.references
      .split(',')
      .map((r) => r.trim())
      .filter(Boolean).length
    const referencePass = referenceCount >= 2

    const passed = [ratioPass, creditPass, employmentPass, referencePass].filter(
      (p) => p === true
    ).length
    const total = [ratioPass, creditPass, employmentPass, referencePass].filter(
      (p) => p !== null
    ).length

    let recommendation = 'Reject'
    if (passed === total && total > 0) recommendation = 'Accept'
    else if (passed >= 2) recommendation = 'Conditional'

    const report = `Tenant Screening Report\n=======================\nApplicant: ${applicant.name}\nMonthly Rent: $${rent.toFixed(2)}\n\nCriterion Results:\n- Income-to-rent ratio: ${ratio !== null ? ratio.toFixed(2) : 'Not Provided'} (threshold ${settings.incomeRatioThreshold.toFixed(2)}) — ${ratioPass ? 'Pass' : ratio === null ? 'Not Provided' : 'Fail'}\n- Credit score: ${hasCredit ? credit : 'Not Provided'} (threshold ${settings.creditThreshold}) — ${creditPass ? 'Pass' : !hasCredit ? 'Not Provided' : 'Fail'}\n- Employment: ${applicant.employment || 'Not Provided'} — ${employmentPass ? 'Pass' : 'Fail'}\n- References: ${referenceCount} provided (need 2) — ${referencePass ? 'Pass' : 'Fail'}\n\nRecommendation: ${recommendation}\n`

    copyWithFeedback(report)
  }, [applicant, monthlyRent, settings])

  const clearAll = useCallback(() => {
    setApplicant(emptyApplicant)
    setMonthlyRent('')
  }, [])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="All scoring happens in this tab. Nothing is uploaded or shared." />

      <div className="space-y-2">
        <Label htmlFor="name">Applicant name</Label>
        <Input
          id="name"
          value={applicant.name}
          onChange={(e) => setField('name', e.target.value)}
          placeholder="Jordan Smith"
          className="min-h-11"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="employment">Employment status</Label>
        <Select
          value={applicant.employment}
          onValueChange={(v) => setField('employment', v)}
        >
          <SelectTrigger id="employment" className="min-h-11 w-full">
            <span>{applicant.employment || 'Select status'}</span>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="Employed">Employed</SelectItem>
            <SelectItem value="Self-employed">Self-employed</SelectItem>
            <SelectItem value="Unemployed">Unemployed</SelectItem>
            <SelectItem value="Student">Student</SelectItem>
            <SelectItem value="Retired">Retired</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="annualIncome">Annual income ($)</Label>
          <Input
            id="annualIncome"
            type="number"
            value={applicant.annualIncome}
            onChange={(e) => setField('annualIncome', e.target.value)}
            placeholder="60000"
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="creditScore">Credit score</Label>
          <Input
            id="creditScore"
            type="number"
            min={300}
            max={850}
            value={applicant.creditScore}
            onChange={(e) => setField('creditScore', e.target.value)}
            placeholder="680"
            className="min-h-11"
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="references">References (comma-separated)</Label>
        <Input
          id="references"
          value={applicant.references}
          onChange={(e) => setField('references', e.target.value)}
          placeholder="John Doe, Jane Roe"
          className="min-h-11"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="rent">Monthly rent ($)</Label>
          <Input
            id="rent"
            type="number"
            value={monthlyRent}
            onChange={(e) => setMonthlyRent(e.target.value)}
            placeholder="1500"
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="ratioThreshold">Income-to-rent ratio</Label>
          <Input
            id="ratioThreshold"
            type="number"
            step="0.05"
            value={settings.incomeRatioThreshold}
            onChange={(e) => set({ incomeRatioThreshold: parseFloat(e.target.value) || 0.3 })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="creditThreshold">Minimum credit score</Label>
          <Input
            id="creditThreshold"
            type="number"
            min={300}
            max={850}
            value={settings.creditThreshold}
            onChange={(e) => set({ creditThreshold: parseInt(e.target.value, 10) || 650 })}
            className="min-h-11"
          />
        </div>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <Button onClick={runScreening} className="min-h-11 flex-1">
          Run Screening & Copy Report
        </Button>
        <Button variant="outline" onClick={clearAll} className="min-h-11 flex-1">
          Clear
        </Button>
      </div>

      {applicant.name && (
        <div className="rounded-lg border bg-background p-4">
          <h3 className="mb-3 text-lg font-semibold">Applicant: {applicant.name}</h3>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span>Income-to-rent ratio</span>
              {(() => {
                const annual = parseFloat(applicant.annualIncome)
                const rent = parseFloat(monthlyRent)
                const hasIncome = !isNaN(annual) && annual > 0 && !isNaN(rent) && rent > 0
                const ratio = hasIncome ? (annual / 12) / rent : null
                const pass = ratio !== null && ratio >= settings.incomeRatioThreshold
                return (
                  <Badge variant={pass ? 'default' : ratio === null ? 'secondary' : 'destructive'}>
                    {ratio !== null ? ratio.toFixed(2) : 'Not Provided'}
                  </Badge>
                )
              })()}
            </div>
            <div className="flex justify-between">
              <span>Credit score</span>
              {(() => {
                const credit = parseInt(applicant.creditScore, 10)
                const hasCredit = !isNaN(credit) && credit >= 300 && credit <= 850
                const pass = hasCredit && credit >= settings.creditThreshold
                return (
                  <Badge variant={pass ? 'default' : !hasCredit ? 'secondary' : 'destructive'}>
                    {hasCredit ? credit : 'Not Provided'}
                  </Badge>
                )
              })()}
            </div>
            <div className="flex justify-between">
              <span>Employment</span>
              <Badge variant={['Employed', 'Self-employed'].includes(applicant.employment) ? 'default' : 'secondary'}>
                {applicant.employment || 'Not Provided'}
              </Badge>
            </div>
            <div className="flex justify-between">
              <span>References</span>
              {(() => {
                const count = applicant.references
                  .split(',')
                  .map((r) => r.trim())
                  .filter(Boolean).length
                const pass = count >= 2
                return (
                  <Badge variant={pass ? 'default' : count === 0 ? 'secondary' : 'destructive'}>
                    {count === 0 ? 'Not Provided' : `${count} provided`}
                  </Badge>
                )
              })()}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
