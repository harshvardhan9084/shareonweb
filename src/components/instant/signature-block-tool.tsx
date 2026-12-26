'use client'

// Email Signature Builder — compose a clean signature block and get copy-ready HTML.
// All fields are processed locally in this tab; nothing is uploaded anywhere.

import { useCallback, useState } from 'react'
import { Check, Copy, Download, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function SignatureBlockTool() {
  const [settings, setSettings] = useToolSettings('signature-block', {
    name: '',
    title: '',
    company: '',
    phone: '',
    email: '',
    website: '',
    linkedin: '',
    twitter: '',
    github: '',
  })

  const [copied, setCopied] = useState(false)

  const set = useCallback((key: keyof typeof settings) => (e: React.ChangeEvent<HTMLInputElement>) => {
    settings[key] = e.target.value
  }, [settings])

  const hasAny = Object.values(settings).some((v) => v.trim() !== '')

  const escapeHtml = useCallback((s: string) => {
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;')
  }, [])

  const buildHtml = useCallback(() => {
    const esc = escapeHtml
    const lines = ['<table role="presentation" cellpadding="0" cellspacing="0" style="font-family: Arial, sans-serif; font-size: 14px; color: #333; line-height: 1.5;">']
    lines.push('  <tr>')
    lines.push('    <td style="padding-right: 12px; vertical-align: middle;">')
    lines.push('      <div style="width: 48px; height: 48px; border-radius: 50%; background: #e2e8f0; display: flex; align-items: center; justify-content: center; font-weight: bold; font-size: 18px; color: #64748b;">')
    lines.push(`        ${esc(settings.name.trim().charAt(0).toUpperCase() || '?')}`)
    lines.push('      </div>')
    lines.push('    </td>')
    lines.push('    <td style="vertical-align: middle;">')
    if (settings.name.trim()) lines.push(`      <div style="font-weight: bold; font-size: 16px;">${esc(settings.name.trim())}</div>`)
    if (settings.title.trim()) lines.push(`      <div>${esc(settings.title.trim())}</div>`)
    if (settings.company.trim()) lines.push(`      <div>${esc(settings.company.trim())}</div>`)
    lines.push('      <div style="margin-top: 4px;">')
    const contact = []
    if (settings.email.trim()) contact.push(`<a href="mailto:${esc(settings.email.trim())}" style="color: #2563eb; text-decoration: none;">${esc(settings.email.trim())}</a>`)
    if (settings.phone.trim()) contact.push(`<span style="color: #475569;">${esc(settings.phone.trim())}</span>`)
    if (settings.website.trim()) contact.push(`<a href="${esc(settings.website.trim())}" style="color: #2563eb; text-decoration: none;">${esc(settings.website.trim())}</a>`)
    lines.push(`        ${contact.join(' &nbsp;·&nbsp; ')}`)
    lines.push('      </div>')
    const social = []
    if (settings.linkedin.trim()) social.push(`<a href="${esc(settings.linkedin.trim())}" style="color: #2563eb; text-decoration: none;">LinkedIn</a>`)
    if (settings.twitter.trim()) social.push(`<a href="${esc(settings.twitter.trim())}" style="color: #2563eb; text-decoration: none;">Twitter</a>`)
    if (settings.github.trim()) social.push(`<a href="${esc(settings.github.trim())}" style="color: #2563eb; text-decoration: none;">GitHub</a>`)
    if (social.length) {
      lines.push('      <div style="margin-top: 4px; font-size: 12px;">')
      lines.push(`        ${social.join(' &nbsp;·&nbsp; ')}`)
      lines.push('      </div>')
    }
    lines.push('    </td>')
    lines.push('  </tr>')
    lines.push('</table>')
    return lines.join('\n')
  }, [settings, escapeHtml])

  const html = hasAny ? buildHtml() : ''

  const handleCopy = useCallback(() => {
    if (!html) {
      toast.error('Add at least one detail first.')
      return
    }
    copyWithFeedback(html)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }, [html])

  const handleDownload = useCallback(() => {
    if (!html) {
      toast.error('Add at least one detail first.')
      return
    }
    const filename = safeFilename(settings.name.trim() ? `${settings.name.trim()}-signature` : 'email-signature') + '.html'
    downloadBlob(new Blob([html], { type: 'text/html' }), filename)
  }, [html, settings.name])

  const handleClear = useCallback(() => {
    settings.name = ''
    settings.title = ''
    settings.company = ''
    settings.phone = ''
    settings.email = ''
    settings.website = ''
    settings.linkedin = ''
    settings.twitter = ''
    settings.github = ''
  }, [settings])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything runs in this tab. Your details are never sent anywhere." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="sig-name">Name</Label>
          <Input id="sig-name" value={settings.name} onChange={set('name')} placeholder="Jane Doe" className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="sig-title">Title</Label>
          <Input id="sig-title" value={settings.title} onChange={set('title')} placeholder="Product Manager" className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="sig-company">Company</Label>
          <Input id="sig-company" value={settings.company} onChange={set('company')} placeholder="Acme Inc." className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="sig-phone">Phone</Label>
          <Input id="sig-phone" value={settings.phone} onChange={set('phone')} placeholder="+1 (555) 123-4567" className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="sig-email">Email</Label>
          <Input id="sig-email" type="email" value={settings.email} onChange={set('email')} placeholder="jane@acme.com" className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="sig-website">Website</Label>
          <Input id="sig-website" value={settings.website} onChange={set('website')} placeholder="https://acme.com" className="min-h-11" />
        </div>
      </div>

      <Separator />

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="sig-linkedin">LinkedIn URL</Label>
          <Input id="sig-linkedin" value={settings.linkedin} onChange={set('linkedin')} placeholder="https://linkedin.com/in/janedoe" className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="sig-twitter">Twitter URL</Label>
          <Input id="sig-twitter" value={settings.twitter} onChange={set('twitter')} placeholder="https://twitter.com/janedoe" className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="sig-github">GitHub URL</Label>
          <Input id="sig-github" value={settings.github} onChange={set('github')} placeholder="https://github.com/janedoe" className="min-h-11" />
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={handleCopy} className="min-h-11">
          {copied ? <Check className="mr-2 h-4 w-4" /> : <Copy className="mr-2 h-4 w-4" />}
          {copied ? 'Copied!' : 'Copy HTML'}
        </Button>
        <Button onClick={handleDownload} variant="outline" className="min-h-11">
          <Download className="mr-2 h-4 w-4" />
          Download .html
        </Button>
        <Button onClick={handleClear} variant="ghost" className="min-h-11">
          <Trash2 className="mr-2 h-4 w-4" />
          Clear
        </Button>
      </div>

      {html && (
        <div className="space-y-2">
          <Label>Live Preview</Label>
          <div className="rounded-md border bg-background p-4">
            <div dangerouslySetInnerHTML={{ __html: html }} />
          </div>
          <Label>Generated HTML</Label>
          <pre className="max-h-64 overflow-auto rounded-md border bg-muted p-3 text-xs">{html}</pre>
        </div>
      )}
    </div>
  )
}
