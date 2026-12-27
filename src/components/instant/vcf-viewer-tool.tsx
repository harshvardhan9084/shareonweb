'use client'

// VCF Viewer — parses vCard files locally and lists contacts.
// Contact data never leaves the device; all parsing happens in-browser.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Badge } from '@/components/ui/badge'
import { Download, Search, Copy, FileText } from 'lucide-react'
import { copyWithFeedback, PrivacyStrip, DropZone, downloadBlob } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { query: '' }

interface Contact {
  name: string
  phones: string[]
  emails: string[]
  org: string
  title: string
  note: string
}

function decodeQuotedPrintable(text: string): string {
  try {
    return decodeURIComponent(text.replace(/\r\n/g, '\n').replace(/=(\r?\n)/g, '').replace(/%/g, '%25').replace(/=([0-9A-F]{2})/g, '%$1'))
  } catch {
    return text
  }
}

function parseVCard(data: string): Contact[] {
  const contacts: Contact[] = []
  const normalized = data.replace(/\r\n/g, '\n').replace(/\r/g, '\n')
  const blocks = normalized.split(/\n(?:\n)+/).filter(b => b.trim().toUpperCase().startsWith('BEGIN:VCARD'))
  if (blocks.length === 0) {
    const single = normalized.split('\n').filter(l => l.trim().length)
    if (single.length > 0 && single[0].trim().toUpperCase() === 'BEGIN:VCARD') {
      blocks.push(single.join('\n'))
    }
  }
  for (const block of blocks) {
    const lines = block.split('\n')
    const contact: Contact = { name: '', phones: [], emails: [], org: '', title: '', note: '' }
    let currentProp = ''
    for (const rawLine of lines) {
      const line = rawLine.trim()
      if (!line) continue
      if ((line.startsWith(' ') || line.startsWith('\t')) && currentProp) {
        const val = line.trim()
        if (currentProp === 'NOTE') {
          contact.note = contact.note ? contact.note + ' ' + val : val
        } else if (currentProp === 'ORG') {
          contact.org = contact.org ? contact.org + ' ' + val : val
        } else if (currentProp === 'FN') {
          contact.name = contact.name ? contact.name + ' ' + val : val
        }
        continue
      }
      const colonIdx = line.indexOf(':')
      if (colonIdx === -1) continue
      const keyPart = line.slice(0, colonIdx)
      let value = line.slice(colonIdx + 1)
      const key = keyPart.toUpperCase().split(';')[0]
      const params = keyPart.split(';').slice(1).map(p => p.toUpperCase())
      if (params.includes('QUOTED-PRINTABLE')) {
        value = decodeQuotedPrintable(value)
      }
      currentProp = key
      value = value.replace(/\\n/g, '\n').replace(/\\,/g, ',').replace(/\\;/g, ';').replace(/\\\\/g, '\\').trim()
      if (key === 'FN') {
        contact.name = value
      } else if (key === 'N') {
        if (!contact.name) {
          const parts = value.split(';')
          contact.name = [parts[1], parts[0]].filter(Boolean).join(' ').trim()
        }
      } else if (key === 'TEL') {
        if (value) contact.phones.push(value)
      } else if (key === 'EMAIL') {
        if (value) contact.emails.push(value)
      } else if (key === 'ORG') {
        contact.org = value
      } else if (key === 'TITLE') {
        contact.title = value
      } else if (key === 'NOTE') {
        contact.note = value
      }
    }
    if (contact.name || contact.phones.length || contact.emails.length) {
      contacts.push(contact)
    }
  }
  return contacts
}

export function VcfViewerTool() {
  const [contacts, setContacts] = useState<Contact[]>([])
  const [fileName, setFileName] = useState('')
  const [settings, set] = useToolSettings('vcf-viewer', DEFAULTS)

  const handleFiles = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      const text = String(reader.result || '')
      if (!text.trim()) {
        toast.error('That file is empty.')
        return
      }
      const parsed = parseVCard(text)
      if (parsed.length === 0) {
        toast.error('No valid vCards found in this file.')
        setContacts([])
        setFileName('')
        return
      }
      setContacts(parsed)
      setFileName(file.name)
      toast.success(`Found ${parsed.length} contact${parsed.length === 1 ? '' : 's'}.`)
    }
    reader.onerror = () => toast.error('Could not read that file.')
    reader.readAsText(file)
  }, [])

  const filtered = useMemo(() => {
    const q = settings.query.trim().toLowerCase()
    if (!q) return contacts
    return contacts.filter(c =>
      c.name.toLowerCase().includes(q) ||
      c.phones.some(p => p.toLowerCase().includes(q)) ||
      c.emails.some(e => e.toLowerCase().includes(q)) ||
      c.org.toLowerCase().includes(q)
    )
  }, [contacts, settings.query])

  const downloadTxt = useCallback(() => {
    if (contacts.length === 0) return
    const lines = contacts.map((c, i) => {
      const parts = [`${i + 1}. ${c.name || 'Unnamed'}`]
      if (c.phones.length) parts.push(`   Phone: ${c.phones.join(', ')}`)
      if (c.emails.length) parts.push(`   Email: ${c.emails.join(', ')}`)
      if (c.org) parts.push(`   Org: ${c.org}`)
      if (c.title) parts.push(`   Title: ${c.title}`)
      if (c.note) parts.push(`   Note: ${c.note}`)
      return parts.join('\n')
    })
    const blob = new Blob([lines.join('\n\n')], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, fileName ? fileName.replace(/\.vcf$/i, '') + '-contacts.txt' : 'contacts.txt')
  }, [contacts, fileName])

  const copyContact = useCallback((c: Contact) => {
    const text = [
      c.name || 'Unnamed',
      c.phones.length ? `Phone: ${c.phones.join(', ')}` : '',
      c.emails.length ? `Email: ${c.emails.join(', ')}` : '',
      c.org ? `Org: ${c.org}` : '',
      c.title ? `Title: ${c.title}` : '',
      c.note ? `Note: ${c.note}` : ''
    ].filter(Boolean).join('\n')
    copyWithFeedback(text)
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your vCard files are parsed on this device and never leave your browser." />
      {contacts.length === 0 ? (
        <DropZone
          onFiles={handleFiles}
          title="Drop a vCard file here"
          hint="or click to browse — .vcf files"
          accept=".vcf,vcf,text/vcard,text/x-vcard"
          multiple={false}
        />
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="secondary" className="min-h-8">
              <FileText className="mr-1 h-3.5 w-3.5" />
              {fileName} — {contacts.length} contact{contacts.length === 1 ? '' : 's'}
            </Badge>
            <Button variant="outline" size="sm" className="min-h-11" onClick={() => { setContacts([]); setFileName(''); set({ query: '' }) }}>
              New file
            </Button>
            <Button variant="outline" size="sm" className="min-h-11" onClick={downloadTxt}>
              <Download className="mr-2 h-4 w-4" />
              Download list
            </Button>
          </div>
          <div className="space-y-2">
            <Label htmlFor="vcf-search" className="sr-only">Search contacts</Label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="vcf-search"
                className="min-h-11 pl-9"
                placeholder="Search by name, number or email…"
                value={settings.query}
                onChange={(e) => set({ query: e.target.value })}
              />
            </div>
          </div>
          {filtered.length === 0 ? (
            <p className="text-sm text-muted-foreground">No contacts match your search.</p>
          ) : (
            <ScrollArea className="max-h-[420px] rounded-md border">
              <ul className="divide-y">
                {filtered.map((c, i) => (
                  <li key={i} className="flex items-start justify-between gap-3 p-3">
                    <div className="min-w-0 space-y-1">
                      <p className="font-medium leading-tight">{c.name || 'Unnamed'}</p>
                      {c.phones.length > 0 && (
                        <p className="text-sm text-muted-foreground">{c.phones.join(' · ')}</p>
                      )}
                      {c.emails.length > 0 && (
                        <p className="text-sm text-muted-foreground break-all">{c.emails.join(' · ')}</p>
                      )}
                      {(c.org || c.title) && (
                        <p className="text-xs text-muted-foreground">
                          {[c.org, c.title].filter(Boolean).join(' — ')}
                        </p>
                      )}
                      {c.note && (
                        <p className="text-xs text-muted-foreground line-clamp-2">{c.note}</p>
                      )}
                    </div>
                    <Button variant="ghost" size="sm" className="min-h-11 shrink-0" onClick={() => copyContact(c)}>
                      <Copy className="h-4 w-4" />
                      <span className="ml-1 hidden sm:inline">Copy</span>
                    </Button>
                  </li>
                ))}
              </ul>
            </ScrollArea>
          )}
        </>
      )}
    </div>
  )
}
