'use client'

// Lease Renewal Notice — calculates the deadline for sending a renewal notice
// and generates a formal letter. Runs entirely on this device.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { copyWithFeedback, PrivacyStrip, downloadBlob } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  leaseType: 'monthly',
  endDate: '',
  noticeDays: 30,
  tenantName: '',
  landlordName: '',
  response: 'accept',
}

export function LeaseRenewalNoticeGeneratorTool() {
  const [settings, set] = useToolSettings('lease-renewal-notice-generator', DEFAULTS)
  const [letter, setLetter] = useState('')

  const deadline = useMemo(() => {
    if (!settings.endDate) return null
    const end = new Date(settings.endDate)
    const d = new Date(end)
    d.setDate(d.getDate() - Number(settings.noticeDays))
    return d
  }, [settings.endDate, settings.noticeDays])

  const deadlinePassed = deadline ? deadline < new Date() : false

  const generateLetter = useCallback(() => {
    if (!settings.endDate) {
      toast.error('Enter the lease end date.')
      return
    }
    if (!settings.tenantName.trim() || !settings.landlordName.trim()) {
      toast.error('Enter both tenant and landlord names.')
      return
    }
    if (!deadline) {
      toast.error('Could not calculate the deadline.')
      return
    }
    if (Number(settings.noticeDays) < 1) {
      toast.error('Notice period must be at least 1 day.')
      return
    }

    const today = new Date()
    const fmt = (d: Date) => d.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
    const end = new Date(settings.endDate)
    const leaseTypeLabel = settings.leaseType === 'monthly' ? 'month-to-month' : 'yearly'
    const responseText = {
      accept: 'I am pleased to accept the renewal offer and will continue the lease under the stated terms.',
      decline: 'I regret to inform you that I will not be renewing the lease. I will vacate the premises by the end of the lease term.',
      propose: 'I would like to propose changes to the renewal terms. Please contact me to discuss the details.',
    }[settings.response]

    const lateNote = deadlinePassed
      ? `\n\nNote: The notice deadline (${fmt(deadline)}) has passed. This letter is sent late and requires approval from the landlord to proceed.`
      : ''

    const letterText = `LEASE RENEWAL NOTICE\n\nDate: ${fmt(today)}\n\nTo: ${settings.landlordName}\nFrom: ${settings.tenantName}\n\nRe: Renewal of ${leaseTypeLabel} lease ending ${fmt(end)}\n\nDear ${settings.landlordName},\n\nThis letter serves as formal notice regarding the renewal of the lease agreement for the property currently rented by ${settings.tenantName}. The current lease term ends on ${fmt(end)}.\n\n${responseText}\n\nPlease consider this letter as official notice per the ${settings.noticeDays}-day notice period. The required notice deadline was ${fmt(deadline)}.${lateNote}\n\nSincerely,\n${settings.tenantName}`

    setLetter(letterText)
  }, [settings, deadline, deadlinePassed])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your lease details never leave your device." />
      <div className="space-y-2">
        <Label htmlFor="lease-type">Lease Type</Label>
        <Select value={settings.leaseType} onValueChange={(v) => set({ leaseType: v })}>
          <SelectTrigger id="lease-type" className="min-h-11">
            <span>{settings.leaseType === 'monthly' ? 'Month-to-month' : 'Yearly'}</span>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="monthly">Month-to-month</SelectItem>
            <SelectItem value="yearly">Yearly</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-2">
        <Label htmlFor="end-date">Lease End Date</Label>
        <Input id="end-date" type="date" value={settings.endDate} onChange={(e) => set({ endDate: e.target.value })} className="min-h-11" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="notice-days">Notice Period (days)</Label>
        <Input id="notice-days" type="number" min={1} value={settings.noticeDays} onChange={(e) => set({ noticeDays: Number(e.target.value) })} className="min-h-11" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="tenant-name">Tenant Name</Label>
          <Input id="tenant-name" value={settings.tenantName} onChange={(e) => set({ tenantName: e.target.value })} placeholder="Jane Doe" className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="landlord-name">Landlord Name</Label>
          <Input id="landlord-name" value={settings.landlordName} onChange={(e) => set({ landlordName: e.target.value })} placeholder="John Smith" className="min-h-11" />
        </div>
      </div>
      <div className="space-y-2">
        <Label>Response</Label>
        <div className="flex flex-wrap gap-2">
          {['accept', 'decline', 'propose'].map((r) => (
            <Button
              key={r}
              type="button"
              variant={settings.response === r ? 'default' : 'outline'}
              className="min-h-11"
              onClick={() => set({ response: r })}
            >
              {r === 'accept' ? 'Accept' : r === 'decline' ? 'Decline' : 'Propose Changes'}
            </Button>
          ))}
        </div>
      </div>
      {deadline && deadlinePassed && (
        <div className="rounded-md border border-destructive bg-destructive/10 p-3 text-sm text-destructive">
          The notice deadline ({deadline.toLocaleDateString()}) has passed. You can still generate a letter with a late notice request.
        </div>
      )}
      <Button onClick={generateLetter} className="min-h-11 w-full sm:w-auto">Generate Letter</Button>
      {letter && (
        <div className="space-y-2">
          <Textarea value={letter} readOnly className="min-h-48 font-mono text-sm" />
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" className="min-h-11" onClick={() => copyWithFeedback(letter)}>Copy</Button>
            <Button variant="outline" className="min-h-11" onClick={() => downloadBlob(new Blob([letter], { type: 'text/plain' }), 'lease-renewal-notice.txt')}>Download</Button>
          </div>
        </div>
      )}
    </div>
  )
}
