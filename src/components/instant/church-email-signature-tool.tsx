'use client'

// Church Email Signature — builds a polished HTML email signature with live
// preview, copy, and download. All processing happens on-device.

import { useCallback, useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, downloadBlob, PrivacyStrip, safeFilename } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { style: 'modern', accent: '#4a6fa5' }

export function ChurchEmailSignatureTool() {
  const [settings, set] = useToolSettings('church-email-signature', DEFAULTS)
  const [church, setChurch] = useState('')
  const [name, setName] = useState('')
  const [role, setRole] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [website, setWebsite] = useState('')
  const [logo, setLogo] = useState('')
  const [facebook, setFacebook] = useState('')
  const [instagram, setInstagram] = useState('')
  const [youtube, setYoutube] = useState('')
  const [errors, setErrors] = useState<Record<string, boolean>>({})
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleLogoUpload = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      toast.error('Please choose an image file.')
      return
    }
    if (file.size > 2 * 1024 * 1024) {
      toast.error('Logo must be under 2 MB.')
      return
    }
    const reader = new FileReader()
    reader.onload = () => setLogo(String(reader.result))
    reader.readAsDataURL(file)
  }, [])

  const validate = useCallback(() => {
    const errs: Record<string, boolean> = {}
    if (!church.trim()) errs.church = true
    if (!name.trim()) errs.name = true
    if (!role.trim()) errs.role = true
    setErrors(errs)
    if (Object.keys(errs).length) {
      toast.error('Please fill in the required fields.')
      return false
    }
    return true
  }, [church, name, role])

  const escapeHtml = useCallback((text: string) => {
    return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;')
  }, [])

  const html = useMemo(() => {
    const accent = settings.accent
    const isClassic = settings.style === 'classic'
    const isMinimal = settings.style === 'minimal'
    const churchSafe = escapeHtml(church.trim())
    const nameSafe = escapeHtml(name.trim())
    const roleSafe = escapeHtml(role.trim())
    const phoneSafe = escapeHtml(phone.trim())
    const emailSafe = escapeHtml(email.trim())
    const websiteSafe = escapeHtml(website.trim())
    const facebookSafe = escapeHtml(facebook.trim())
    const instagramSafe = escapeHtml(instagram.trim())
    const youtubeSafe = escapeHtml(youtube.trim())

    const socialLinks = [
      facebookSafe && { href: facebookSafe, label: 'Facebook' },
      instagramSafe && { href: instagramSafe, label: 'Instagram' },
      youtubeSafe && { href: youtubeSafe, label: 'YouTube' },
    ].filter(Boolean) as { href: string; label: string }[]

    const contactParts = [
      phoneSafe && `<a href="tel:${phoneSafe}" style="color:${accent};text-decoration:none;">${phoneSafe}</a>`,
      emailSafe && `<a href="mailto:${emailSafe}" style="color:${accent};text-decoration:none;">${emailSafe}</a>`,
      websiteSafe && `<a href="${websiteSafe}" style="color:${accent};text-decoration:none;">${websiteSafe}</a>`,
    ].filter(Boolean).join(' &nbsp;|&nbsp; ')

    const socialHtml = socialLinks.length
      ? `<div style="margin-top:8px;">${socialLinks.map(s => `<a href="${s.href}" style="color:${accent};text-decoration:none;margin-right:8px;">${s.label}</a>`).join('')}</div>`
      : ''

    const layoutStyle = isMinimal
      ? 'font-family:Arial,sans-serif;font-size:14px;color:#333;line-height:1.6;'
      : isClassic
        ? 'font-family:Georgia,serif;font-size:14px;color:#2c2c2c;line-height:1.7;border-top:3px double ' + accent + ';padding-top:12px;'
        : 'font-family:Helvetica,Arial,sans-serif;font-size:14px;color:#333;line-height:1.6;border-left:4px solid ' + accent + ';padding-left:16px;'

    return `<div style="${layoutStyle}">
  <table cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;">
    <tr>
      ${logo ? `<td valign="middle" style="padding-right:12px;"><img src="${logo}" alt="${churchSafe} logo" style="max-height:60px;max-width:60px;border-radius:4px;" /></td>` : ''}
      <td valign="middle">
        <div style="font-size:18px;font-weight:bold;color:${accent};">${churchSafe}</div>
        <div style="margin-top:2px;"><strong>${nameSafe}</strong> — ${roleSafe}</div>
        ${contactParts ? `<div style="margin-top:6px;">${contactParts}</div>` : ''}
        ${socialHtml}
      </td>
    </tr>
  </table>
</div>`
  }, [settings, church, name, role, phone, email, website, logo, facebook, instagram, youtube, escapeHtml])

  const handleCopy = useCallback(() => {
    if (!validate()) return
    copyWithFeedback(html)
  }, [html, validate])

  const handleDownload = useCallback(() => {
    if (!validate()) return
    const blob = new Blob([html], { type: 'text/html' })
    downloadBlob(blob, `${safeFilename(church, 'church-signature')}.html`)
  }, [html, validate, church])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your details and logo never leave your device." />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="church">Church Name *</Label>
          <Input id="church" value={church} onChange={(e) => { setChurch(e.target.value); setErrors(prev => ({ ...prev, church: false })) }} placeholder="Grace Community Church" className={`min-h-11 ${errors.church ? 'border-red-500' : ''}`} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="name">Your Name *</Label>
          <Input id="name" value={name} onChange={(e) => { setName(e.target.value); setErrors(prev => ({ ...prev, name: false })) }} placeholder="John Smith" className={`min-h-11 ${errors.name ? 'border-red-500' : ''}`} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="role">Role *</Label>
          <Input id="role" value={role} onChange={(e) => { setRole(e.target.value); setErrors(prev => ({ ...prev, role: false })) }} placeholder="Pastor" className={`min-h-11 ${errors.role ? 'border-red-500' : ''}`} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="phone">Phone</Label>
          <Input id="phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+1 (555) 123-4567" className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="john@gracechurch.org" className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="website">Website</Label>
          <Input id="website" type="url" value={website} onChange={(e) => setWebsite(e.target.value)} placeholder="https://gracechurch.org" className="min-h-11" />
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="style">Layout Style</Label>
          <Select value={settings.style} onValueChange={(v) => set({ style: v })}>
            <SelectTrigger id="style" className="min-h-11"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="modern">Modern</SelectItem>
              <SelectItem value="classic">Classic</SelectItem>
              <SelectItem value="minimal">Minimal</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="accent">Accent Color</Label>
          <Input id="accent" type="color" value={settings.accent} onChange={(e) => set({ accent: e.target.value })} className="min-h-11 h-11 w-full cursor-pointer" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="logo">Logo</Label>
          <div className="flex items-center gap-2">
            <Input ref={fileInputRef} id="logo" type="file" accept="image/*" onChange={handleLogoUpload} className="min-h-11 hidden" />
            <Button type="button" variant="outline" className="min-h-11 w-full" onClick={() => fileInputRef.current?.click()}>
              {logo ? 'Change Logo' : 'Upload Logo'}
            </Button>
            {logo && <Button type="button" variant="ghost" size="sm" className="min-h-11" onClick={() => setLogo('')}>Remove</Button>}
          </div>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="facebook">Facebook URL</Label>
          <Input id="facebook" type="url" value={facebook} onChange={(e) => setFacebook(e.target.value)} placeholder="https://facebook.com/gracechurch" className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="instagram">Instagram URL</Label>
          <Input id="instagram" type="url" value={instagram} onChange={(e) => setInstagram(e.target.value)} placeholder="https://instagram.com/gracechurch" className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="youtube">YouTube URL</Label>
          <Input id="youtube" type="url" value={youtube} onChange={(e) => setYoutube(e.target.value)} placeholder="https://youtube.com/@gracechurch" className="min-h-11" />
        </div>
      </div>

      <div className="space-y-2">
        <Label>Preview</Label>
        <div className="rounded-md border bg-background p-4">
          <div dangerouslySetInnerHTML={{ __html: html }} />
        </div>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={handleCopy} className="min-h-11 sm:flex-1">Copy HTML</Button>
        <Button onClick={handleDownload} variant="outline" className="min-h-11 sm:flex-1">Download .html</Button>
      </div>
    </div>
  )
}
