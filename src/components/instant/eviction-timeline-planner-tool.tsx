'use client'

// Eviction Timeline Planner — builds a dated timeline from state presets or
// custom legal steps, with weekend/holiday skipping, delay insertion, a
// document checklist, CSV export and print. All computation happens in the
// browser on this device.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { downloadBlob } from '@/lib/download'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { TwoStepClear } from '@/components/instant/two-step-clear'

const DEFAULTS = {
  state: 'custom',
  skipWeekends: true,
  skipHolidays: false,
  delayDays: 0,
}

const STATE_STEPS: Record<string, { label: string; days: number; doc: string }[]> = {
  california: [
    { label: 'Serve notice to pay or quit', days: 0, doc: 'Three-day notice (signed proof of service)' },
    { label: 'Wait for notice period to expire', days: 3, doc: 'Proof of service form' },
    { label: 'File unlawful detainer lawsuit', days: 7, doc: 'Complaint, summons, court filing fee' },
    { label: 'Serve summons and complaint', days: 3, doc: 'Proof of service for summons' },
    { label: 'Tenant response deadline', days: 5, doc: 'Answer or response form (if any)' },
    { label: 'Court hearing', days: 20, doc: 'Case number, hearing notice, evidence packet' },
    { label: 'Judgment entered', days: 5, doc: 'Judgment form, court order' },
    { label: 'Writ of possession issued', days: 5, doc: 'Writ application, court order' },
  ],
  texas: [
    { label: 'Serve notice to vacate', days: 0, doc: 'Three-day notice to vacate' },
    { label: 'File eviction suit in JP court', days: 3, doc: 'Petition, filing fee, lease copy' },
    { label: 'Serve citation', days: 3, doc: 'Citation with proof of service' },
    { label: 'Court hearing', days: 10, doc: 'Case number, evidence, witness list' },
    { label: 'Judgment for possession', days: 5, doc: 'Judgment form' },
    { label: 'Writ of possession issued', days: 5, doc: 'Writ request, court order' },
  ],
  florida: [
    { label: 'Serve notice to pay or quit', days: 0, doc: 'Three-day notice (signed proof)' },
    { label: 'File eviction complaint', days: 3, doc: 'Complaint, summons, filing fee' },
    { label: 'Serve summons', days: 3, doc: 'Summons with proof of service' },
    { label: 'Tenant response deadline', days: 5, doc: 'Answer form (if any)' },
    { label: 'Trial date', days: 15, doc: 'Trial notice, evidence packet' },
    { label: 'Judgment entered', days: 5, doc: 'Judgment form' },
    { label: 'Writ of possession issued', days: 3, doc: 'Writ application, court order' },
  ],
  newyork: [
    { label: 'Serve rent demand', days: 0, doc: 'Rent demand notice (14-day)' },
    { label: 'Wait for demand period', days: 14, doc: 'Proof of service for demand' },
    { label: 'File holdover or nonpayment petition', days: 7, doc: 'Petition, notice of petition, filing fee' },
    { label: 'Serve petition', days: 3, doc: 'Proof of service' },
    { label: 'Court appearance', days: 15, doc: 'Case number, evidence, lease' },
    { label: 'Judgment', days: 5, doc: 'Judgment form' },
    { label: 'Warrant of eviction', days: 7, doc: 'Warrant request, court order' },
  ],
  illinois: [
    { label: 'Serve notice to quit', days: 0, doc: 'Five-day notice to quit' },
    { label: 'Wait for notice period', days: 5, doc: 'Proof of service' },
    { label: 'File forcible entry and detainer suit', days: 5, doc: 'Complaint, summons, filing fee' },
    { label: 'Serve summons', days: 3, doc: 'Proof of service' },
    { label: 'Court hearing', days: 14, doc: 'Case number, evidence packet' },
    { label: 'Judgment entered', days: 5, doc: 'Judgment form' },
    { label: 'Order of possession', days: 5, doc: 'Order form' },
  ],
  custom: [
    { label: 'Serve notice to pay or quit', days: 0, doc: 'Notice with proof of service' },
    { label: 'Notice period expires', days: 3, doc: 'Proof of service' },
    { label: 'File eviction lawsuit', days: 5, doc: 'Complaint, summons, filing fee' },
    { label: 'Serve summons and complaint', days: 3, doc: 'Proof of service' },
    { label: 'Tenant answer deadline', days: 5, doc: 'Answer form (if any)' },
    { label: 'Court hearing', days: 15, doc: 'Evidence packet, case number' },
    { label: 'Judgment entered', days: 5, doc: 'Judgment form' },
    { label: 'Writ of possession issued', days: 5, doc: 'Writ application' },
  ],
}

const HOLIDAYS_2025 = [
  '2025-01-01', '2025-01-20', '2025-02-17', '2025-05-26',
  '2025-06-19', '2025-07-04', '2025-09-01', '2025-10-13',
  '2025-11-11', '2025-11-27', '2025-12-25',
]

function isWeekend(d: Date): boolean {
  const day = d.getDay()
  return day === 0 || day === 6
}

function isHoliday(d: Date): boolean {
  const iso = d.toISOString().slice(0, 10)
  return HOLIDAYS_2025.includes(iso)
}

function addBusinessDays(start: Date, days: number, skipWeekends: boolean, skipHolidays: boolean): Date {
  const d = new Date(start)
  let remaining = days
  while (remaining > 0) {
    d.setDate(d.getDate() + 1)
    if (skipWeekends && isWeekend(d)) continue
    if (skipHolidays && isHoliday(d)) continue
    remaining -= 1
  }
  return d
}

function toLocalISO(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

function formatDate(d: Date): string {
  return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })
}

export function EvictionTimelinePlannerTool() {
  const [startDate, setStartDate] = useState(() => toLocalISO(new Date()))
  const [settings, set] = useToolSettings('eviction-timeline-planner', DEFAULTS)
  const [customSteps, setCustomSteps] = useState('')
  const [timeline, setTimeline] = useState<{ label: string; date: Date; doc: string }[]>([])

  const steps = useMemo(() => {
    if (settings.state !== 'custom') return STATE_STEPS[settings.state] || []
    const parsed = customSteps
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const match = line.match(/^(.*?)\s*\|\s*(\d+)\s*\|\s*(.*)$/)
        if (match) return { label: match[1].trim(), days: parseInt(match[2], 10), doc: match[3].trim() }
        const fallback = line.match(/^(.*?)\s*,\s*(\d+)$/)
        if (fallback) return { label: fallback[1].trim(), days: parseInt(fallback[2], 10), doc: 'Required document' }
        return null
      })
      .filter((s): s is { label: string; days: number; doc: string } => s !== null && s.days >= 0)
    return parsed
  }, [settings.state, customSteps])

  const generate = useCallback(() => {
    if (!startDate) {
      toast.error('Pick a start date first.')
      return
    }
    if (steps.length === 0) {
      toast.error('Add at least one step (format: label | days | doc).')
      return
    }
    const start = new Date(startDate + 'T00:00:00')
    const result: { label: string; date: Date; doc: string }[] = []
    let cursor = new Date(start)
    for (const step of steps) {
      cursor = addBusinessDays(cursor, step.days + settings.delayDays, settings.skipWeekends, settings.skipHolidays)
      result.push({ label: step.label, date: new Date(cursor), doc: step.doc })
    }
    setTimeline(result)
    toast.success('Timeline generated.')
  }, [startDate, steps, settings.delayDays, settings.skipWeekends, settings.skipHolidays])

  const exportCSV = useCallback(() => {
    if (timeline.length === 0) {
      toast.error('Generate a timeline first.')
      return
    }
    const header = 'Step,Date,Required Document\n'
    const rows = timeline.map((s) => {
      const label = s.label.replace(/,/g, ';')
      const doc = s.doc.replace(/,/g, ';')
      return `${label},${formatDate(s.date)},${doc}`
    }).join('\n')
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' })
    downloadBlob(blob, 'eviction-timeline.csv')
  }, [timeline])

  const printTimeline = useCallback(() => {
    if (timeline.length === 0) {
      toast.error('Generate a timeline first.')
      return
    }
    window.print()
  }, [timeline])

  const copyTimeline = useCallback(() => {
    if (timeline.length === 0) {
      toast.error('Generate a timeline first.')
      return
    }
    const text = timeline.map((s) => `${formatDate(s.date)} — ${s.label} (${s.doc})`).join('\n')
    copyWithFeedback(text)
  }, [timeline])

  const clearAll = useCallback(() => {
    setTimeline([])
    setCustomSteps('')
    setStartDate(toLocalISO(new Date()))
    set({ delayDays: 0 })
  }, [set])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. No data is sent anywhere." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="state-select">State preset</Label>
          <Select value={settings.state} onValueChange={(v) => set({ state: v })}>
            <SelectTrigger id="state-select" className="min-h-11 w-full">
              <SelectValue placeholder="Choose a state" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="custom">Custom steps</SelectItem>
              <SelectItem value="california">California</SelectItem>
              <SelectItem value="texas">Texas</SelectItem>
              <SelectItem value="florida">Florida</SelectItem>
              <SelectItem value="newyork">New York</SelectItem>
              <SelectItem value="illinois">Illinois</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="start-date">Start date</Label>
          <Input id="start-date" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="min-h-11" />
        </div>
      </div>

      {settings.state === 'custom' && (
        <div className="space-y-2">
          <Label htmlFor="custom-steps">Custom steps (one per line: label | days | doc)</Label>
          <textarea
            id="custom-steps"
            className="min-h-28 w-full rounded-md border bg-background p-3 text-sm"
            placeholder="Serve notice | 0 | Three-day notice with proof of service\nFile lawsuit | 5 | Complaint and summons"
            value={customSteps}
            onChange={(e) => setCustomSteps(e.target.value)}
          />
        </div>
      )}

      <div className="flex flex-wrap items-center gap-4">
        <div className="flex items-center gap-2">
          <Switch id="skip-weekends" checked={settings.skipWeekends} onCheckedChange={(v) => set({ skipWeekends: v })} />
          <Label htmlFor="skip-weekends">Skip weekends</Label>
        </div>
        <div className="flex items-center gap-2">
          <Switch id="skip-holidays" checked={settings.skipHolidays} onCheckedChange={(v) => set({ skipHolidays: v })} />
          <Label htmlFor="skip-holidays">Skip 2025 holidays</Label>
        </div>
        <div className="flex items-center gap-2">
          <Label htmlFor="delay-days" className="whitespace-nowrap">Add delay (days)</Label>
          <Input id="delay-days" type="number" min={0} max={60} value={settings.delayDays} onChange={(e) => set({ delayDays: Math.max(0, parseInt(e.target.value || '0', 10)) })} className="min-h-11 w-24" />
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={generate} className="min-h-11">Generate timeline</Button>
        <Button variant="outline" onClick={exportCSV} className="min-h-11" disabled={timeline.length === 0}>Export CSV</Button>
        <Button variant="outline" onClick={printTimeline} className="min-h-11" disabled={timeline.length === 0}>Print</Button>
        <Button variant="outline" onClick={copyTimeline} className="min-h-11" disabled={timeline.length === 0}>Copy</Button>
        <TwoStepClear
          question="Clear all timeline data?"
          onErase={clearAll}
          trigger={<Button variant="outline" className="min-h-11">Clear</Button>}
          confirmLabel="Clear"
          keepLabel="Cancel"
        />
      </div>

      {timeline.length > 0 && (
        <div className="space-y-4">
          <Separator />
          <h2 className="text-lg font-semibold">Timeline</h2>
          <ol className="space-y-3">
            {timeline.map((step, i) => (
              <li key={i} className="flex flex-col gap-1 rounded-md border bg-background p-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="font-medium">{step.label}</p>
                  <p className="text-sm text-muted-foreground">{formatDate(step.date)}</p>
                </div>
                <Badge variant="outline" className="w-fit">{step.doc}</Badge>
              </li>
            ))}
          </ol>

          <Separator />
          <h2 className="text-lg font-semibold">Required documents checklist</h2>
          <ul className="space-y-2">
            {timeline.map((step, i) => (
              <li key={i} className="flex items-start gap-2">
                <span className="mt-1.5 inline-block h-4 w-4 rounded-sm border border-border" aria-hidden="true" />
                <span className="text-sm">{step.doc}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}