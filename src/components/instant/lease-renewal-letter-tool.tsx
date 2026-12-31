'use client'

// Lease Renewal Letter — builds a formal renewal offer or non-renewal notice
// entirely on this device. No text ever leaves your browser.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import {
  copyWithFeedback,
  downloadBlob,
  PrivacyStrip,
} from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  letterType: 'renewal',
  tone: 'friendly',
  landlord: '',
  tenant: '',
  address: '',
  newTerm: '',
  newRent: '',
  rentIncrease: '',
}

export function LeaseRenewalLetterTool() {
  const [settings, set] = useToolSettings('lease-renewal-letter', DEFAULTS)
  const [letter, setLetter] = useState('')

  const buildLetter = useCallback(() => {
    const { landlord, tenant, address, newTerm, newRent, rentIncrease, letterType, tone } = settings

    if (!landlord.trim() || !tenant.trim() || !address.trim()) {
      toast.error('Please fill in landlord, tenant, and address.')
      return
    }

    if (letterType === 'renewal') {
      if (!newTerm.trim() || !newRent.trim()) {
        toast.error('Please provide the new term and rent for the renewal.')
        return
      }
    }

    const today = new Date()
    const dateLine = `${today.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}`

    const greeting = tone === 'friendly' ? `Dear ${tenant},` : `Dear ${tenant}:`
    const closing = tone === 'friendly' ? 'Warm regards,' : 'Sincerely,'

    let body = ''
    if (letterType === 'renewal') {
      const rentLine = rentIncrease.trim()
        ? `This represents a ${rentIncrease.trim()}% increase over your current rent.`
        : ''
      body = `I am pleased to offer you a renewal of your lease for the property at ${address}. The new lease term will be ${newTerm}, with a monthly rent of $${newRent}. ${rentLine} Please let me know by the date below if you would like to accept this offer.`
    } else {
      body = `I am writing to inform you that your lease for the property at ${address} will not be renewed. Your current lease will expire at the end of its term, and you will need to vacate the premises by that date. Thank you for your tenancy.`
    }

    const signatureBlock = `\n\n${closing}\n\n${landlord}\nLandlord\n\nDate: ____________________\n\nTenant Signature: ____________________`

    setLetter(`${dateLine}\n\n${greeting}\n\n${body}${signatureBlock}`)
  }, [settings])

  const downloadLetter = useCallback(() => {
    if (!letter) {
      toast.error('Build the letter first.')
      return
    }
    downloadBlob(new Blob([letter], { type: 'text/plain' }), 'lease-renewal-letter.txt')
  }, [letter])

  const clearAll = useCallback(() => {
    set(DEFAULTS)
    setLetter('')
  }, [set])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. No data leaves your device." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="letter-type">Letter Type</Label>
          <Select value={settings.letterType} onValueChange={(v) => set({ letterType: v })}>
            <SelectTrigger id="letter-type" className="min-h-11">
              <span>{settings.letterType === 'renewal' ? 'Renewal Offer' : 'Non-Renewal Notice'}</span>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="renewal">Renewal Offer</SelectItem>
              <SelectItem value="non-renewal">Non-Renewal Notice</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="tone">Tone</Label>
          <Select value={settings.tone} onValueChange={(v) => set({ tone: v })}>
            <SelectTrigger id="tone" className="min-h-11">
              <span>{settings.tone === 'friendly' ? 'Friendly' : 'Formal'}</span>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="friendly">Friendly</SelectItem>
              <SelectItem value="formal">Formal</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="landlord">Landlord Name</Label>
        <Input
          id="landlord"
          value={settings.landlord}
          onChange={(e) => set({ landlord: e.target.value })}
          placeholder="Jordan Smith"
          className="min-h-11"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="tenant">Tenant Name</Label>
        <Input
          id="tenant"
          value={settings.tenant}
          onChange={(e) => set({ tenant: e.target.value })}
          placeholder="Alex Johnson"
          className="min-h-11"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="address">Property Address</Label>
        <Textarea
          id="address"
          value={settings.address}
          onChange={(e) => set({ address: e.target.value })}
          placeholder="123 Main St, Apt 4B, Springfield, IL 62701"
          className="min-h-11"
        />
      </div>

      {settings.letterType === 'renewal' && (
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-2">
            <Label htmlFor="new-term">New Term</Label>
            <Input
              id="new-term"
              value={settings.newTerm}
              onChange={(e) => set({ newTerm: e.target.value })}
              placeholder="12 months"
              className="min-h-11"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="new-rent">New Monthly Rent ($)</Label>
            <Input
              id="new-rent"
              type="number"
              min="0"
              value={settings.newRent}
              onChange={(e) => set({ newRent: e.target.value })}
              placeholder="1500"
              className="min-h-11"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="rent-increase">Rent Increase (%)</Label>
            <Input
              id="rent-increase"
              type="number"
              min="0"
              value={settings.rentIncrease}
              onChange={(e) => set({ rentIncrease: e.target.value })}
              placeholder="5"
              className="min-h-11"
            />
          </div>
        </div>
      )}

      <div className="flex flex-wrap gap-3">
        <Button onClick={buildLetter} className="min-h-11 flex-1 sm:flex-none">
          Build Letter
        </Button>
        <Button variant="outline" onClick={() => copyWithFeedback(letter)} disabled={!letter} className="min-h-11 flex-1 sm:flex-none">
          Copy
        </Button>
        <Button variant="outline" onClick={downloadLetter} disabled={!letter} className="min-h-11 flex-1 sm:flex-none">
          Download .txt
        </Button>
        <TwoStepClear
          question="Clear all letter details?"
          onErase={clearAll}
          trigger="Clear"
          confirmLabel="Yes, clear"
          keepLabel="Keep"
        />
      </div>

      {letter && (
        <div className="space-y-2">
          <Label htmlFor="letter-output">Your Letter</Label>
          <Textarea
            id="letter-output"
            readOnly
            value={letter}
            className="min-h-64 font-mono text-sm"
          />
        </div>
      )}
    </div>
  )
}