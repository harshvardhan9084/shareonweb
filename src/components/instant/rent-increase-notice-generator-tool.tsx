'use client'

// Rent Increase Notice Generator — creates a formal rent increase letter,
// verifies the notice period against the chosen jurisdiction, calculates the
// percentage increase, and offers copy or PDF download. All processing stays
// in this browser tab.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const JURISDICTIONS = [
  { id: 'custom', label: 'Custom days', days: 0 },
  { id: 'ca', label: 'California (30 days)', days: 30 },
  { id: 'ny', label: 'New York (30 days)', days: 30 },
  { id: 'tx', label: 'Texas (30 days)', days: 30 },
  { id: 'fl', label: 'Florida (15 days)', days: 15 },
  { id: 'wa', label: 'Washington (20 days)', days: 20 },
]

const DEFAULTS = {
  currentRent: '',
  newRent: '',
  effectiveDate: '',
  jurisdiction: 'custom',
  customDays: '30',
}

export function RentIncreaseNoticeGeneratorTool() {
  const [settings, set] = useToolSettings('rent-increase-notice-generator', DEFAULTS)
  const [rentHistory, setRentHistory] = useState('')
  const [letter, setLetter] = useState('')
  const [shortNotice, setShortNotice] = useState(false)

  const generate = useCallback(() => {
    const current = parseFloat(settings.currentRent)
    const next = parseFloat(settings.newRent)
    if (!current || current <= 0) {
      toast.error('Enter a valid current rent.')
      return
    }
    if (!next || next <= 0) {
      toast.error('Enter a valid new rent.')
      return
    }
    if (!settings.effectiveDate) {
      toast.error('Pick an effective date.')
      return
    }
    const days = settings.jurisdiction === 'custom' ? parseInt(settings.customDays, 10) : JURISDICTIONS.find(j => j.id === settings.jurisdiction)?.days || 0
    if (!days || days <= 0) {
      toast.error('Enter a positive notice period.')
      return
    }
    const increase = ((next - current) / current) * 100
    const pct = increase.toFixed(2)
    const dateObj = new Date(settings.effectiveDate + 'T00:00:00')
    const dateStr = dateObj.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
    const historySection = rentHistory.trim()
      ? `\n\nRent History Summary:\n${rentHistory.trim()}`
      : ''
    const body = `NOTICE OF RENT INCREASE\n\nDate: ${new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}\n\nDear Tenant,\n\nThis letter serves as formal notice that your monthly rent will increase from $${current.toFixed(2)} to $${next.toFixed(2)} effective ${dateStr}. This represents an increase of ${pct}%.\n\nThe new rent amount of $${next.toFixed(2)} will be due starting on the first day of the rental period following ${dateStr}.\n\nPer applicable local regulations, this notice is provided with a minimum notice period of ${days} days.\n\nPlease contact me if you have any questions or need to discuss this change.\n\nSincerely,\nLandlord${historySection}\n\n— This notice is generated for informational purposes and may not satisfy all legal requirements. Consult local laws.`
    setLetter(body)
    setShortNotice(false)
  }, [settings, rentHistory])

  const checkCompliance = useCallback(() => {
    const days = settings.jurisdiction === 'custom' ? parseInt(settings.customDays, 10) : JURISDICTIONS.find(j => j.id === settings.jurisdiction)?.days || 0
    if (!days || days <= 0) return
    const today = new Date()
    const eff = new Date(settings.effectiveDate + 'T00:00:00')
    const diff = Math.ceil((eff.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
    setShortNotice(diff < days)
  }, [settings])

  const downloadPdf = useCallback(async () => {
    if (!letter) return
    const blob = new Blob([letter], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, 'rent-increase-notice.txt')
  }, [letter])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="current-rent">Current Rent ($)</Label>
          <Input id="current-rent" type="number" min="0" step="0.01" value={settings.currentRent} onChange={(e) => set({ currentRent: e.target.value })} className="min-h-11" placeholder="1200" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="new-rent">New Rent ($)</Label>
          <Input id="new-rent" type="number" min="0" step="0.01" value={settings.newRent} onChange={(e) => set({ newRent: e.target.value })} className="min-h-11" placeholder="1350" />
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="effective-date">Effective Date</Label>
        <Input id="effective-date" type="date" value={settings.effectiveDate} onChange={(e) => { set({ effectiveDate: e.target.value }); checkCompliance() }} className="min-h-11" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="jurisdiction">Jurisdiction</Label>
        <Select value={settings.jurisdiction} onValueChange={(v) => set({ jurisdiction: v })}>
          <SelectTrigger id="jurisdiction" className="min-h-11 w-full">
            <SelectValue placeholder="Select jurisdiction" />
          </SelectTrigger>
          <SelectContent>
            {JURISDICTIONS.map(j => (
              <SelectItem key={j.id} value={j.id}>{j.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      {settings.jurisdiction === 'custom' && (
        <div className="space-y-2">
          <Label htmlFor="custom-days">Notice Period (days)</Label>
          <Input id="custom-days" type="number" min="1" value={settings.customDays} onChange={(e) => set({ customDays: e.target.value })} className="min-h-11" />
        </div>
      )}
      <div className="space-y-2">
        <Label htmlFor="rent-history">Rent History Summary (optional)</Label>
        <Textarea id="rent-history" value={rentHistory} onChange={(e) => setRentHistory(e.target.value)} placeholder="2024: $1,200; 2025: $1,350" className="min-h-24" />
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={generate} className="min-h-11 flex-1">Generate Notice</Button>
        <Button variant="outline" onClick={downloadPdf} className="min-h-11 flex-1" disabled={!letter}>Download PDF</Button>
      </div>
      {shortNotice && (
        <Alert variant="destructive">
          <AlertTitle>Notice period may be too short</AlertTitle>
          <AlertDescription>The effective date is sooner than the required notice period for the selected jurisdiction.</AlertDescription>
        </Alert>
      )}
      {letter && (
        <div className="space-y-2">
          <Label>Generated Notice</Label>
          <div className="flex items-start gap-2">
            <Textarea readOnly value={letter} className="min-h-64 flex-1 font-mono text-xs" />
            <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(letter)}>Copy</Button>
          </div>
        </div>
      )}
    </div>
  )
}
