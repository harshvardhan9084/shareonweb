'use client'

// Visa Requirements Checklist — builds a personalized visa document checklist
// based on destination, nationality, and trip purpose. All logic runs in the
// browser; nothing is sent anywhere.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { Checkbox } from '@/components/ui/checkbox'
import { Progress } from '@/components/ui/progress'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { TwoStepClear } from '@/components/instant/two-step-clear'

const DEFAULTS = {
  destination: 'United States',
  nationality: 'India',
  purpose: 'tourist',
}

const DESTINATIONS = ['United States', 'United Kingdom', 'Schengen Area', 'Japan', 'Canada', 'Australia']
const NATIONALITIES = ['India', 'United States', 'United Kingdom', 'China', 'Nigeria', 'Brazil', 'Philippines', 'South Africa']

const BASE_ITEMS = [
  { id: 'passport', label: 'Passport valid for 6 months beyond stay' },
  { id: 'photos', label: 'Two recent passport-sized photos (white background)' },
  { id: 'form', label: 'Completed visa application form' },
  { id: 'itinerary', label: 'Flight itinerary and accommodation booking' },
  { id: 'bank', label: 'Bank statements from the last 3–6 months' },
  { id: 'employment', label: 'Employment letter or proof of income' },
  { id: 'insurance', label: 'Travel health insurance (min coverage varies)' },
]

const PURPOSE_ITEMS: Record<string, { id: string; label: string }[]> = {
  tourist: [
    { id: 'return', label: 'Proof of return ticket' },
    { id: 'funds', label: 'Proof of sufficient funds for the trip' },
  ],
  business: [
    { id: 'invite', label: 'Invitation letter from host company' },
    { id: 'company', label: 'Company registration documents' },
  ],
  transit: [
    { id: 'nextticket', label: 'Confirmed onward ticket to a third country' },
    { id: 'nextvisa', label: 'Visa for the final destination (if required)' },
  ],
}

const PURPOSE_LABEL: Record<string, string> = {
  tourist: 'Tourist',
  business: 'Business',
  transit: 'Transit',
}

export function VisaRequirementsChecklistTool() {
  const [settings, set] = useToolSettings('visa-requirements-checklist', DEFAULTS)
  const [gathered, setGathered] = useState<Record<string, boolean>>({})

  const items = useMemo(() => {
    const extra = PURPOSE_ITEMS[settings.purpose] || []
    return [...BASE_ITEMS, ...extra]
  }, [settings.purpose])

  const total = items.length
  const done = items.filter((item) => gathered[item.id]).length
  const progress = total === 0 ? 0 : Math.round((done / total) * 100)

  const pitfalls = useMemo(() => {
    const warnings: string[] = []
    if (settings.destination === 'Schengen Area' && !gathered['passport']) {
      warnings.push('Schengen visas require passport validity of at least 3 months beyond your return date.')
    }
    if (settings.destination === 'United States' && !gathered['photos']) {
      warnings.push('US visa photos must be 2x2 inches with a plain white background — no glasses.')
    }
    if (settings.purpose === 'transit' && !gathered['nextvisa']) {
      warnings.push('Even for transit, you may need a visa for your final destination.')
    }
    if (settings.nationality === 'China' && settings.destination === 'United States') {
      warnings.push('Chinese nationals often need extra background checks — start early.')
    }
    return warnings
  }, [settings, gathered])

  const toggle = useCallback((id: string) => {
    setGathered((prev) => ({ ...prev, [id]: !prev[id] }))
  }, [])

  const buildOutput = useCallback(() => {
    const lines = [
      `Visa Requirements Checklist — ${PURPOSE_LABEL[settings.purpose]} visa`,
      `Destination: ${settings.destination}`,
      `Nationality: ${settings.nationality}`,
      '',
      'Required documents:',
      ...items.map((item) => {
        const mark = gathered[item.id] ? '[x]' : '[ ]'
        return `${mark} ${item.label}`
      }),
      '',
      `Progress: ${done}/${total} items gathered (${progress}%)`,
    ]
    if (pitfalls.length > 0) {
      lines.push('', 'Pitfall warnings:', ...pitfalls.map((w) => `- ${w}`))
    }
    return lines.join('\n')
  }, [items, gathered, done, total, progress, pitfalls, settings])

  const handleCopy = useCallback(async () => {
    const text = buildOutput()
    if (!text) {
      toast.error('Nothing to copy yet.')
      return
    }
    await copyWithFeedback(text)
  }, [buildOutput])

  const handleClear = useCallback(() => {
    setGathered({})
    toast.success('Checklist cleared.')
  }, [])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Your selections stay in this tab — nothing is uploaded or shared." />

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="destination">Destination country</Label>
          <Select value={settings.destination} onValueChange={(v) => set({ destination: v })}>
            <SelectTrigger id="destination" className="min-h-11">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {DESTINATIONS.map((d) => (
                <SelectItem key={d} value={d}>{d}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="nationality">Your nationality</Label>
          <Select value={settings.nationality} onValueChange={(v) => set({ nationality: v })}>
            <SelectTrigger id="nationality" className="min-h-11">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {NATIONALITIES.map((n) => (
                <SelectItem key={n} value={n}>{n}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="purpose">Trip purpose</Label>
          <Select value={settings.purpose} onValueChange={(v) => set({ purpose: v })}>
            <SelectTrigger id="purpose" className="min-h-11">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="tourist">Tourist</SelectItem>
              <SelectItem value="business">Business</SelectItem>
              <SelectItem value="transit">Transit</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium">Progress</span>
          <span className="text-sm text-muted-foreground">{done}/{total} items — {progress}%</span>
        </div>
        <Progress value={progress} className="h-2" />
      </div>

      <div className="space-y-2">
        <Label>Required documents</Label>
        <div className="rounded-md border border-border p-4 space-y-2">
          {items.map((item) => (
            <label key={item.id} className="flex items-start gap-3 cursor-pointer py-1 min-h-11">
              <Checkbox
                checked={!!gathered[item.id]}
                onCheckedChange={() => toggle(item.id)}
                className="mt-1"
              />
              <span className="text-sm leading-snug">{item.label}</span>
            </label>
          ))}
        </div>
      </div>

      {pitfalls.length > 0 && (
        <Alert>
          <AlertDescription className="text-sm space-y-1">
            {pitfalls.map((w, i) => (
              <p key={i}>{w}</p>
            ))}
          </AlertDescription>
        </Alert>
      )}

      <div className="flex flex-wrap gap-3">
        <Button onClick={handleCopy} className="min-h-11">Copy checklist</Button>
        <TwoStepClear
          question="Clear the checklist?"
          onErase={handleClear}
        />
      </div>
    </div>
  )
}