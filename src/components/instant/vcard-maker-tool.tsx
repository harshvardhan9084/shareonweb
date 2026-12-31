'use client'

// vCard Maker — builds a .vcf contact card from form fields.
// All text is assembled locally with the File API; nothing leaves this device.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { downloadBlob, copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  firstName: '',
  lastName: '',
  phone: '',
  email: '',
  org: '',
  title: '',
  website: '',
  address: '',
}

function escapeVcf(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n')
}

export function VcardMakerTool() {
  const [settings, set] = useToolSettings('vcard-maker', DEFAULTS)
  const [result, setResult] = useState('')

  const buildVcf = useCallback(() => {
    const name = `${settings.firstName} ${settings.lastName}`.trim()
    if (!name && !settings.phone && !settings.email) {
      toast.error('Add at least a name, phone, or email.')
      return ''
    }

    const lines: string[] = [
      'BEGIN:VCARD',
      'VERSION:3.0',
      `FN:${escapeVcf(name || 'Contact')}`,
    ]
    if (settings.firstName || settings.lastName) {
      lines.push(`N:${escapeVcf(settings.lastName)};${escapeVcf(settings.firstName)};;;`)
    }
    if (settings.phone) lines.push(`TEL;TYPE=CELL:${escapeVcf(settings.phone)}`)
    if (settings.email) lines.push(`EMAIL:${escapeVcf(settings.email)}`)
    if (settings.org) lines.push(`ORG:${escapeVcf(settings.org)}`)
    if (settings.title) lines.push(`TITLE:${escapeVcf(settings.title)}`)
    if (settings.website) lines.push(`URL:${escapeVcf(settings.website)}`)
    if (settings.address) lines.push(`ADR:;;${escapeVcf(settings.address)};;;;;`)
    lines.push('END:VCARD')
    return lines.join('\r\n') + '\r\n'
  }, [settings])

  const run = useCallback(() => {
    const vcf = buildVcf()
    if (!vcf) return
    setResult(vcf)
    toast.success('vCard generated.')
  }, [buildVcf])

  const download = useCallback(() => {
    if (!result) {
      run()
      return
    }
    const name = `${settings.firstName}${settings.lastName ? '-' + settings.lastName : ''}`.toLowerCase().replace(/[^a-z0-9-]/g, '') || 'contact'
    downloadBlob(new Blob([result], { type: 'text/vcard' }), `${name}.vcf`)
  }, [result, run, settings])

  const setField = (key: keyof typeof DEFAULTS) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    set({ [key]: e.target.value })

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="first-name">First name</Label>
          <Input id="first-name" value={settings.firstName} onChange={setField('firstName')} placeholder="Ada" className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="last-name">Last name</Label>
          <Input id="last-name" value={settings.lastName} onChange={setField('lastName')} placeholder="Lovelace" className="min-h-11" />
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="phone">Phone</Label>
          <Input id="phone" type="tel" value={settings.phone} onChange={setField('phone')} placeholder="+1 555 0100" className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input id="email" type="email" value={settings.email} onChange={setField('email')} placeholder="ada@example.com" className="min-h-11" />
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="org">Organization</Label>
          <Input id="org" value={settings.org} onChange={setField('org')} placeholder="Analytical Engines" className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="title">Job title</Label>
          <Input id="title" value={settings.title} onChange={setField('title')} placeholder="Analyst" className="min-h-11" />
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="website">Website</Label>
        <Input id="website" type="url" value={settings.website} onChange={setField('website')} placeholder="https://example.com" className="min-h-11" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="address">Address</Label>
        <Textarea id="address" value={settings.address} onChange={setField('address')} placeholder="1 Analytical St, London" className="min-h-11" rows={2} />
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={run} className="min-h-11 w-full sm:w-auto">Generate vCard</Button>
        <Button variant="outline" onClick={download} className="min-h-11 w-full sm:w-auto">Download .vcf</Button>
      </div>
      {result && (
        <div className="space-y-2">
          <Label>Preview</Label>
          <div className="flex items-start gap-2">
            <code className="flex-1 break-all rounded-md border bg-background p-3 text-sm whitespace-pre-wrap">{result}</code>
            <Button variant="outline" size="sm" className="min-h-11 shrink-0" onClick={() => copyWithFeedback(result)}>Copy</Button>
          </div>
        </div>
      )}
    </div>
  )
}
