'use client'

// vCard Maker — creates a .vcf contact card entirely in the browser.
// No data leaves this device; the vCard text is generated locally.

import { useCallback, useMemo, useState } from 'react'
import { Copy, Download } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function VcardMakerTool() {
  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    phone: '',
    email: '',
    org: '',
    title: '',
    notes: '',
  })

  const [settings, setSettings] = useToolSettings('vcard-maker', { includeNotes: true })

  const set = useCallback((key: keyof typeof form, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }))
  }, [])

  const escapeVCard = useCallback((text: string) => {
    return text.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n')
  }, [])

  const vcard = useMemo(() => {
    const lines = ['BEGIN:VCARD', 'VERSION:3.0']
    const fullName = [form.firstName, form.lastName].filter(Boolean).join(' ')
    if (fullName) {
      lines.push(`FN:${escapeVCard(fullName)}`)
      lines.push(`N:${escapeVCard(form.lastName)};${escapeVCard(form.firstName)};;;`)
    }
    if (form.phone.trim()) lines.push(`TEL;TYPE=CELL:${form.phone.trim()}`)
    if (form.email.trim()) lines.push(`EMAIL:${form.email.trim()}`)
    if (form.org.trim()) lines.push(`ORG:${escapeVCard(form.org.trim())}`)
    if (form.title.trim()) lines.push(`TITLE:${escapeVCard(form.title.trim())}`)
    if (settings.includeNotes && form.notes.trim()) lines.push(`NOTE:${escapeVCard(form.notes.trim())}`)
    lines.push('END:VCARD')
    return lines.join('\r\n') + '\r\n'
  }, [form, settings.includeNotes, escapeVCard])

  const hasContent = useMemo(() => Object.values(form).some((v) => v.trim() !== ''), [form])

  const handleDownload = useCallback(() => {
    if (!hasContent) {
      toast.error('Add at least one detail first.')
      return
    }
    const name = [form.firstName, form.lastName].filter(Boolean).join('_') || 'contact'
    const blob = new Blob([vcard], { type: 'text/vcard' })
    downloadBlob(blob, `${safeFilename(name)}.vcf`)
    toast.success('vCard downloaded')
  }, [vcard, form, hasContent])

  const handleCopy = useCallback(() => {
    if (!hasContent) {
      toast.error('Add at least one detail first.')
      return
    }
    copyWithFeedback(vcard)
  }, [vcard, hasContent])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="first-name">First name</Label>
          <Input
            id="first-name"
            value={form.firstName}
            onChange={(e) => set('firstName', e.target.value)}
            placeholder="Jane"
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="last-name">Last name</Label>
          <Input
            id="last-name"
            value={form.lastName}
            onChange={(e) => set('lastName', e.target.value)}
            placeholder="Doe"
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="phone">Phone</Label>
          <Input
            id="phone"
            type="tel"
            value={form.phone}
            onChange={(e) => set('phone', e.target.value)}
            placeholder="+1 555 123 4567"
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            type="email"
            value={form.email}
            onChange={(e) => set('email', e.target.value)}
            placeholder="jane@example.com"
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="org">Organization</Label>
          <Input
            id="org"
            value={form.org}
            onChange={(e) => set('org', e.target.value)}
            placeholder="Acme Inc."
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="title">Job title</Label>
          <Input
            id="title"
            value={form.title}
            onChange={(e) => set('title', e.target.value)}
            placeholder="Product Manager"
            className="min-h-11"
          />
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="notes">Notes</Label>
        <Textarea
          id="notes"
          value={form.notes}
          onChange={(e) => set('notes', e.target.value)}
          placeholder="Optional extra info…"
          className="min-h-11"
        />
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={handleCopy} className="min-h-11 w-full sm:w-auto" disabled={!hasContent}>
          <Copy className="mr-2 h-4 w-4" /> Copy vCard
        </Button>
        <Button onClick={handleDownload} variant="outline" className="min-h-11 w-full sm:w-auto" disabled={!hasContent}>
          <Download className="mr-2 h-4 w-4" /> Download .vcf
        </Button>
      </div>
      <div className="space-y-2">
        <Label>Live preview</Label>
        <pre className="max-h-48 overflow-auto rounded-md border border-border bg-background p-3 text-xs leading-relaxed text-muted-foreground">
          {vcard}
        </pre>
      </div>
    </div>
  )
}
