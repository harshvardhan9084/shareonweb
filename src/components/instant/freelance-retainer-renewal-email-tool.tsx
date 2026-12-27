'use client'

// Retainer Renewal Email — drafts a professional plain-text email reminding a client
// their retainer is ending. Everything happens in this tab; no data leaves the device.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { TwoStepClear } from '@/components/instant/two-step-clear'

const DEFAULTS = { tone: 'friendly' as 'friendly' | 'firm' }

export function FreelanceRetainerRenewalEmailTool() {
  const [settings, setSettings] = useToolSettings<typeof DEFAULTS>('freelance-retainer-renewal-email', DEFAULTS)
  const [clientName, setClientName] = useState('')
  const [service, setService] = useState('')
  const [currentFee, setCurrentFee] = useState('')
  const [proposedFee, setProposedFee] = useState('')
  const [effectiveDate, setEffectiveDate] = useState('')
  const [note, setNote] = useState('')

  const emailBody = useMemo(() => {
    const missing: string[] = []
    if (!clientName.trim()) missing.push('client name')
    if (!service.trim()) missing.push('service')
    if (!currentFee.trim()) missing.push('current fee')
    if (!proposedFee.trim()) missing.push('proposed fee')
    if (!effectiveDate.trim()) missing.push('effective date')
    if (missing.length) return null

    const tone = settings.tone
    const opening = tone === 'friendly'
      ? `Hi ${clientName.trim()},`
      : `Dear ${clientName.trim()},`
    const reminder = tone === 'friendly'
      ? `I wanted to reach out because your retainer for ${service.trim()} is coming to an end.`
      : `This is a formal notice that your retainer agreement for ${service.trim()} is ending.`
    const feeLine = tone === 'friendly'
      ? `To continue working together, I'd like to propose a new monthly retainer of $${proposedFee.trim()}, effective ${effectiveDate.trim()} (currently $${currentFee.trim()}).`
      : `The new monthly retainer will be $${proposedFee.trim()}, effective ${effectiveDate.trim()}, replacing the current rate of $${currentFee.trim()}.`
    const close = tone === 'friendly'
      ? 'Please let me know if you have any questions or would like to discuss this. I really value our work together.'
      : 'Please confirm your acceptance by the effective date so we can update the agreement accordingly.'
    const noteLine = note.trim() ? `\n\nPersonal note: ${note.trim()}` : ''

    return `${opening}\n\n${reminder}\n\n${feeLine}\n\n${close}${noteLine}\n\nBest regards,\n[Your name]`
  }, [clientName, service, currentFee, proposedFee, effectiveDate, note, settings.tone])

  const handleCopy = useCallback(() => {
    if (!emailBody) {
      toast.error('Fill in all required fields first.')
      return
    }
    copyWithFeedback(emailBody)
  }, [emailBody])

  const handleClear = useCallback(() => {
    setClientName('')
    setService('')
    setCurrentFee('')
    setProposedFee('')
    setEffectiveDate('')
    setNote('')
    setSettings({ tone: 'friendly' })
  }, [setSettings])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Your client details stay on this device — nothing is uploaded." />

      <TwoStepClear
        question="Clear all retainer renewal email fields?"
        onErase={handleClear}
        confirmLabel="Clear all"
        keepLabel="Keep"
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="clientName">Client name</Label>
          <Input id="clientName" value={clientName} onChange={(e) => setClientName(e.target.value)} className="min-h-11" placeholder="Jane Smith" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="service">Service</Label>
          <Input id="service" value={service} onChange={(e) => setService(e.target.value)} className="min-h-11" placeholder="Social media management" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="currentFee">Current monthly fee ($)</Label>
          <Input id="currentFee" type="number" min="0" step="1" value={currentFee} onChange={(e) => setCurrentFee(e.target.value)} className="min-h-11" placeholder="500" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="proposedFee">Proposed monthly fee ($)</Label>
          <Input id="proposedFee" type="number" min="0" step="1" value={proposedFee} onChange={(e) => setProposedFee(e.target.value)} className="min-h-11" placeholder="650" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="effectiveDate">Effective date</Label>
          <Input id="effectiveDate" type="date" value={effectiveDate} onChange={(e) => setEffectiveDate(e.target.value)} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="tone">Tone</Label>
          <Select value={settings.tone} onValueChange={(v) => setSettings({ tone: v as 'friendly' | 'firm' })}>
            <SelectTrigger id="tone" className="min-h-11 w-full">
              <span>{settings.tone === 'friendly' ? 'Friendly' : 'Firm'}</span>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="friendly">Friendly</SelectItem>
              <SelectItem value="firm">Firm</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="note">Personal note (optional)</Label>
        <Textarea id="note" value={note} onChange={(e) => setNote(e.target.value)} className="min-h-24" placeholder="e.g. Great progress on the Q3 campaign!" />
      </div>

      <div className="space-y-2">
        <Label>Email preview</Label>
        <div className="rounded-md border border-border bg-background p-4">
          {emailBody ? (
            <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed">{emailBody}</pre>
          ) : (
            <p className="text-sm text-muted-foreground">Complete the required fields to see your email.</p>
          )}
        </div>
      </div>

      <Button onClick={handleCopy} className="min-h-11 w-full sm:w-auto">Copy email</Button>
    </div>
  )
}
