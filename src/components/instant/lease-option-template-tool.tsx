'use client'

// Lease Option Template — generates a professional lease agreement as plain text
// entirely in the browser. No data leaves this device.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { copyWithFeedback, downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { TwoStepClear } from '@/components/instant/two-step-clear'

const DEFAULTS = {
  leaseType: 'residential',
  address: '',
  term: '12',
  rent: '',
  deposit: ''
}

function buildLease(settings: typeof DEFAULTS): string {
  const termMonths = settings.term.trim() === '' ? '12' : settings.term.trim()
  const rentLine = settings.rent.trim() ? `$${settings.rent.trim()} per month` : 'the agreed monthly rent'
  const depositLine = settings.deposit.trim() ? `$${settings.deposit.trim()}` : 'an agreed security deposit'

  const typeSection = settings.leaseType === 'commercial'
    ? 'This Lease Agreement is for commercial use of the premises for business purposes only.'
    : settings.leaseType === 'room'
    ? 'This Lease Agreement is for the rental of a single room within a shared dwelling, with common areas shared as agreed.'
    : 'This Lease Agreement is for residential use of the premises as a private dwelling.'

  return `LEASE AGREEMENT

This Lease Agreement ("Agreement") is entered into on this date between the Landlord and the Tenant for the premises located at:

${settings.address.trim() || '[Property Address]'}

1. LEASE TYPE
${typeSection}

2. TERM
This Agreement shall commence on the agreed start date and continue for a term of ${termMonths} months. The Tenant shall vacate the premises at the end of the term unless a new agreement is signed.

3. RENT
The Tenant agrees to pay ${rentLine} as rent. Rent is due on the first day of each month. Late payments may incur a fee as permitted by law.

4. SECURITY DEPOSIT
The Tenant shall pay ${depositLine} as a security deposit. The deposit will be held to cover damages beyond normal wear and tear and will be returned within the time frame required by law, less any lawful deductions.

5. USE OF PREMISES
The premises shall be used only for the purpose stated in Section 1. The Tenant shall not sublet the premises or assign this Agreement without the Landlord's prior written consent.

6. MAINTENANCE AND REPAIRS
The Landlord shall maintain the premises in a habitable condition. The Tenant shall keep the premises clean and promptly notify the Landlord of any needed repairs.

7. UTILITIES
Unless otherwise agreed in writing, the Tenant shall be responsible for all utility services that are separately metered to the premises. The Landlord shall be responsible for common area utilities.

8. DEFAULT
If the Tenant fails to pay rent or violates any term of this Agreement, the Landlord may terminate this Agreement and pursue all legal remedies available by law.

9. ENTIRE AGREEMENT
This Agreement constitutes the entire understanding between the parties and supersedes all prior written or oral agreements. Modifications must be in writing and signed by both parties.

10. GOVERNING LAW
This Agreement shall be governed by the laws of the jurisdiction where the premises is located.

IN WITNESS WHEREOF, the parties have executed this Agreement as of the date first written above.

_________________________
Landlord Signature / Date

_________________________
Tenant Signature / Date
`
}

export function LeaseOptionTemplateTool() {
  const [settings, set] = useToolSettings('lease-option-template', DEFAULTS)
  const [result, setResult] = useState('')
  const [touched, setTouched] = useState(false)

  const run = useCallback(() => {
    setTouched(true)
    if (!settings.address.trim()) {
      toast.error('Please enter the property address.')
      return
    }
    const lease = buildLease(settings)
    setResult(lease)
  }, [settings])

  const clearAll = useCallback(() => {
    set(DEFAULTS)
    setResult('')
    setTouched(false)
  }, [set])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your lease details never leave your device." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="lease-type">Lease type</Label>
          <Select value={settings.leaseType} onValueChange={(v) => set({ leaseType: v })}>
            <SelectTrigger id="lease-type" className="min-h-11 w-full">
              <span>{settings.leaseType === 'residential' ? 'Residential' : settings.leaseType === 'commercial' ? 'Commercial' : 'Room rental'}</span>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="residential">Residential</SelectItem>
              <SelectItem value="commercial">Commercial</SelectItem>
              <SelectItem value="room">Room rental</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="term">Term (months)</Label>
          <Input
            id="term"
            type="number"
            min={1}
            value={settings.term}
            onChange={(e) => set({ term: e.target.value })}
            className="min-h-11"
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="address">Property address</Label>
        <Input
          id="address"
          value={settings.address}
          onChange={(e) => set({ address: e.target.value })}
          placeholder="123 Main St, Anytown, ST 12345"
          className="min-h-11"
        />
        {touched && !settings.address.trim() && (
          <p className="text-sm text-destructive">Address is required.</p>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="rent">Monthly rent (USD)</Label>
          <Input
            id="rent"
            type="number"
            min={0}
            value={settings.rent}
            onChange={(e) => set({ rent: e.target.value })}
            placeholder="1500"
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="deposit">Security deposit (USD)</Label>
          <Input
            id="deposit"
            type="number"
            min={0}
            value={settings.deposit}
            onChange={(e) => set({ deposit: e.target.value })}
            placeholder="1500"
            className="min-h-11"
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={run} className="min-h-11 flex-1 sm:flex-none">Generate lease</Button>
        <TwoStepClear onErase={clearAll} question="Clear all lease fields?" />
      </div>

      {result && (
        <div className="space-y-2">
          <Label htmlFor="lease-output">Generated lease</Label>
          <Textarea
            id="lease-output"
            value={result}
            readOnly
            rows={18}
            className="min-h-48 font-mono text-xs"
          />
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" className="min-h-11 flex-1 sm:flex-none" onClick={() => copyWithFeedback(result)}>
              Copy text
            </Button>
            <Button
              variant="outline"
              className="min-h-11 flex-1 sm:flex-none"
              onClick={() => downloadBlob(new Blob([result], { type: 'text/plain' }), 'lease-agreement.txt')}
            >
              Download .txt
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
