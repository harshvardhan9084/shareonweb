'use client'

// VCF Viewer — parses vCard (.vcf) files entirely in the browser and lists
// contacts with names, phones, emails, orgs, and more. No data leaves the device.

import { useCallback, useRef, useState } from 'react'
import { Check, Copy, Download, FileUp, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { DropZone, PrivacyStrip, copyWithFeedback, downloadBlob, safeFilename } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

interface Contact {
  name: string
  phones: string[]
  emails: string[]
  org: string
  title: string
  notes: string
}

interface RawField {
  key: string
  value: string
}

function parseVCard(text: string): Contact[] {
  const contacts: Contact[] = []
  // Split on BEGIN:VCARD boundaries; handle multiple vCards in one file.
  const blocks = text.split(/BEGIN:VCARD/i).filter(b => b.trim())

  for (const block of blocks) {
    const lines = block.split(/\r?\n/)
    let inNote = false
    let noteBuffer = ''
    const fields: RawField[] = []

    for (const rawLine of lines) {
      // Handle folded lines (continuation lines start with space/tab).
      if (inNote) {
        if (/^[ \t]/.test(rawLine)) {
          noteBuffer += rawLine.trim()
          continue
        } else {
          fields.push({ key: 'NOTE', value: noteBuffer })
          inNote = false
        }
      }
      if (/^NOTE:/i.test(rawLine)) {
        inNote = true
        noteBuffer = rawLine.replace(/^NOTE:/i, '').trim()
        continue
      }
      const colonIdx = rawLine.indexOf(':')
      if (colonIdx <= 0) continue
      const key = rawLine.slice(0, colonIdx).split(';')[0].toUpperCase()
      let value = rawLine.slice(colonIdx + 1).trim()
      // Unescape common vCard escapes.
      value = value.replace(/\\n/g, '\n').replace(/\\,/g, ',').replace(/\\;/g, ';').replace(/\\\\/g, '\\')
      fields.push({ key, value })
    }
    if (inNote) fields.push({ key: 'NOTE', value: noteBuffer })

    // Stop at END:VCARD.
    const endIdx = fields.findIndex(f => f.key === 'END')
    const effectiveFields = endIdx >= 0 ? fields.slice(0, endIdx) : fields

    const getField = (key: string) => effectiveFields.filter(f => f.key === key).map(f => f.value)
    const nameField = getField('FN')[0] || getField('N')[0] || ''
    const name = nameField.replace(/;/g, ' ').replace(/\s+/g, ' ').trim() || 'Unnamed contact'
    const phones = getField('TEL').map(v => v.replace(/\s+/g, ' ').trim())
    const emails = getField('EMAIL').map(v => v.trim())
    const org = getField('ORG')[0] || ''
    const title = getField('TITLE')[0] || ''
    const notes = (getField('NOTE')[0] || '').replace(/\n/g, ' ').trim()
    contacts.push({ name, phones, emails, org, title, notes })
  }
  return contacts
}

function contactsToText(contacts: Contact[]): string {
  return contacts.map(c => {
    const lines = [`Name: ${c.name}`]
    c.phones.forEach(p => lines.push(`Phone: ${p}`))
    c.emails.forEach(e => lines.push(`Email: ${e}`))
    if (c.org) lines.push(`Organization: ${c.org}`)
    if (c.title) lines.push(`Title: ${c.title}`)
    if (c.notes) lines.push(`Notes: ${c.notes}`)
    return lines.join('\n')
  }).join('\n\n')
}

export function VcfViewerTool() {
  const [text, setText] = useState('')
  const [contacts, setContacts] = useState<Contact[]>([])
  const [fileName, setFileName] = useState('')
  const [copied, setCopied] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [settings, setSettings] = useToolSettings('vcf-viewer', { showNotes: true })

  const runParse = useCallback((input: string, fname = '') => {
    if (!input.trim()) {
      toast.error('Paste vCard text or drop a .vcf file first.')
      return
    }
    const parsed = parseVCard(input)
    if (!parsed.length) {
      toast.error('No valid vCard data found. Check the file format.')
      setContacts([])
      return
    }
    setContacts(parsed)
    setFileName(fname)
    toast.success(`Found ${parsed.length} contact${parsed.length === 1 ? '' : 's'}.`)
  }, [])

  const handleFiles = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      const content = String(reader.result || '')
      setText(content)
      runParse(content, file.name)
    }
    reader.onerror = () => toast.error('Could not read that file.')
    reader.readAsText(file)
  }, [runParse])

  const handleCopy = useCallback(() => {
    if (!contacts.length) return
    copyWithFeedback(contactsToText(contacts))
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }, [contacts])

  const handleDownload = useCallback(() => {
    if (!contacts.length) return
    const base = fileName ? fileName.replace(/\.vcf$/i, '') : 'contacts'
    downloadBlob(contactsToText(contacts), safeFilename(`${base}-contacts.txt`), 'text/plain')
  }, [contacts, fileName])

  const clearAll = useCallback(() => {
    setText('')
    setContacts([])
    setFileName('')
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your contacts never leave your device." />
      <DropZone onFiles={handleFiles} accept=".vcf,text/vcard,text/x-vcard" />
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" className="min-h-11" onClick={() => fileInputRef.current?.click()}>
          <FileUp className="mr-2 h-4 w-4" /> Pick file
        </Button>
        <input
          ref={fileInputRef}
          type="file"
          accept=".vcf,text/vcard,text/x-vcard"
          className="hidden"
          aria-label="Choose vCard file"
          onChange={e => {
            const f = e.target.files?.[0]
            if (f) handleFiles([f])
            e.target.value = ''
          }}
        />
        {contacts.length > 0 && (
          <>
            <Button variant="outline" className="min-h-11" onClick={handleCopy}>
              {copied ? <Check className="mr-2 h-4 w-4" /> : <Copy className="mr-2 h-4 w-4" />}
              {copied ? 'Copied' : 'Copy all'}
            </Button>
            <Button variant="outline" className="min-h-11" onClick={handleDownload}>
              <Download className="mr-2 h-4 w-4" /> Download .txt
            </Button>
            <Button variant="ghost" className="min-h-11" onClick={clearAll}>
              <Trash2 className="mr-2 h-4 w-4" /> Clear
            </Button>
          </>
        )}
      </div>
      <div className="space-y-2">
        <Label htmlFor="vcf-text">Paste vCard text (optional)</Label>
        <Textarea
          id="vcf-text"
          value={text}
          onChange={e => setText(e.target.value)}
          placeholder="BEGIN:VCARD&#10;VERSION:3.0&#10;FN:Jane Doe&#10;TEL:+15551234567&#10;EMAIL:jane@example.com&#10;END:VCARD"
          className="min-h-32 font-mono text-sm"
        />
      </div>
      <Button className="min-h-11 w-full sm:w-auto" onClick={() => runParse(text, fileName)}>
        Parse contacts
      </Button>
      {contacts.length > 0 && (
        <div className="space-y-3">
          <Separator />
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-medium">{contacts.length} contact{contacts.length === 1 ? '' : 's'}</h3>
            {fileName && <Badge variant="secondary">{fileName}</Badge>}
          </div>
          <ul className="space-y-3">
            {contacts.map((c, i) => (
              <li key={i} className="rounded-lg border bg-background p-4">
                <p className="font-medium">{c.name}</p>
                {c.phones.map((p, j) => (
                  <p key={`p${j}`} className="mt-1 text-sm text-muted-foreground">📞 {p}</p>
                ))}
                {c.emails.map((e, j) => (
                  <p key={`e${j}`} className="mt-1 text-sm text-muted-foreground">✉️ {e}</p>
                ))}
                {c.org && <p className="mt-1 text-sm text-muted-foreground">🏢 {c.org}</p>}
                {c.title && <p className="mt-1 text-sm text-muted-foreground">💼 {c.title}</p>}
                {settings.showNotes && c.notes && (
                  <p className="mt-1 text-sm text-muted-foreground">📝 {c.notes}</p>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}