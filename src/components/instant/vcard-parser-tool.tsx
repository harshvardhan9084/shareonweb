'use client'

// vCard Parser — reads .vcf files, parses vCard 2.1/3.0/4.0 fields,
// and shows them in an editable table. Runs fully on-device with no server.

import { useCallback, useMemo, useState } from 'react'
import { Plus, Trash2, Download, Copy } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { DropZone, PrivacyStrip, copyWithFeedback, downloadBlob, safeFilename, formatBytes } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

type ContactRow = {
  id: number
  name: string
  phone: string
  email: string
  org: string
  title: string
}

function decodeQuotedPrintable(input: string): string {
  return input.replace(/=(\r?\n|\r|\n)/g, '').replace(/=([0-9A-Fa-f]{2})/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
}

function parseVCard(text: string): ContactRow[] {
  const normalized = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n')
  const blocks = normalized.split(/\nBEGIN:VCARD\n/i).slice(1)
  if (blocks.length === 0 && /BEGIN:VCARD/i.test(normalized)) {
    const first = normalized.indexOf('BEGIN:VCARD')
    if (first >= 0) blocks.push(normalized.slice(first + 11))
  }
  return blocks.map((block, idx) => {
    const lines = block.split(/\n/)
    let name = '', phone = '', email = '', org = '', title = ''
    for (let i = 0; i < lines.length; i++) {
      let line = lines[i]
      if (line.startsWith(' ') || line.startsWith('\t')) {
        if (i > 0) lines[i - 1] += line.slice(1)
        continue
      }
      const lower = line.toLowerCase()
      if (lower.startsWith('fn:')) name = decodeQuotedPrintable(line.slice(3)).trim()
      else if (lower.startsWith('n:')) {
        const parts = line.slice(2).split(';')
        if (!name) name = [parts[1], parts[0]].filter(Boolean).join(' ').trim()
      } else if (lower.startsWith('tel')) {
        const val = line.split(':').slice(1).join(':')
        if (!phone) phone = decodeQuotedPrintable(val).trim()
      } else if (lower.startsWith('email')) {
        const val = line.split(':').slice(1).join(':')
        if (!email) email = decodeQuotedPrintable(val).trim()
      } else if (lower.startsWith('org')) {
        const val = line.split(':').slice(1).join(':')
        if (!org) org = decodeQuotedPrintable(val).trim()
      } else if (lower.startsWith('title')) {
        const val = line.split(':').slice(1).join(':')
        if (!title) title = decodeQuotedPrintable(val).trim()
      }
    }
    return { id: idx, name, phone, email, org, title }
  })
}

function contactsToVCF(rows: ContactRow[]): string {
  return rows.map(row => {
    const lines = ['BEGIN:VCARD', 'VERSION:3.0']
    if (row.name) lines.push(`FN:${row.name}`)
    if (row.phone) lines.push(`TEL;TYPE=CELL:${row.phone}`)
    if (row.email) lines.push(`EMAIL:${row.email}`)
    if (row.org) lines.push(`ORG:${row.org}`)
    if (row.title) lines.push(`TITLE:${row.title}`)
    lines.push('END:VCARD')
    return lines.join('\r\n')
  }).join('\r\n\r\n')
}

function contactsToCSV(rows: ContactRow[]): string {
  const header = ['Name', 'Phone', 'Email', 'Organization', 'Title']
  const escape = (v: string) => `"${v.replace(/"/g, '""')}"`
  const body = rows.map(r => [r.name, r.phone, r.email, r.org, r.title].map(escape).join(','))
  return [header.join(','), ...body].join('\n')
}

export function VcardParserTool() {
  const [rows, setRows] = useState<ContactRow[]>([])
  const [fileName, setFileName] = useState('')
  const [settings, setSettings] = useToolSettings('vcard-parser', { lastFileName: '' })

  const handleFile = useCallback((file: File) => {
    if (!file.name.toLowerCase().endsWith('.vcf')) {
      toast.error('Please choose a .vcf file.')
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error('File is too large (max 5 MB).')
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      const text = String(reader.result || '')
      if (!text.trim()) {
        toast.error('The file is empty.')
        return
      }
      const parsed = parseVCard(text)
      if (parsed.length === 0) {
        toast.error('No vCard entries found in this file.')
        return
      }
      setRows(parsed)
      setFileName(file.name)
      toast.success(`Parsed ${parsed.length} contact${parsed.length === 1 ? '' : 's'} from ${file.name} (${formatBytes(file.size)}).`)
    }
    reader.onerror = () => toast.error('Could not read that file.')
    reader.readAsText(file)
  }, [])

  const handlePaste = useCallback((text: string) => {
    if (!text.trim()) {
      toast.error('Paste some vCard text first.')
      return
    }
    const parsed = parseVCard(text)
    if (parsed.length === 0) {
      toast.error('No vCard entries found in that text.')
      return
    }
    setRows(parsed)
    setFileName('pasted.vcf')
    toast.success(`Parsed ${parsed.length} contact${parsed.length === 1 ? '' : 's'} from pasted text.`)
  }, [])

  const updateRow = useCallback((id: number, field: keyof ContactRow, value: string) => {
    setRows(prev => prev.map(r => r.id === id ? { ...r, [field]: value } : r))
  }, [])

  const addRow = useCallback(() => {
    setRows(prev => [...prev, { id: Date.now(), name: '', phone: '', email: '', org: '', title: '' }])
  }, [])

  const deleteRow = useCallback((id: number) => {
    setRows(prev => prev.filter(r => r.id !== id))
  }, [])

  const handleDownload = useCallback(() => {
    if (rows.length === 0) {
      toast.error('Nothing to download yet.')
      return
    }
    const vcf = contactsToVCF(rows)
    const base = settings.lastFileName || fileName || 'contacts'
    const name = safeFilename(base.replace(/\.vcf$/i, '') + '.vcf')
    downloadBlob(new Blob([vcf], { type: 'text/vcard' }), name)
    toast.success('Downloaded updated .vcf file.')
  }, [rows, fileName, settings.lastFileName])

  const handleCopyCSV = useCallback(() => {
    if (rows.length === 0) {
      toast.error('Nothing to copy yet.')
      return
    }
    copyWithFeedback(contactsToCSV(rows))
  }, [rows])

  const hasData = useMemo(() => rows.length > 0, [rows])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your contacts never leave your device." />

      {!hasData ? (
        <DropZone
          onFiles={(files) => handleFile(files[0])}
          accept=".vcf"
          label="Drop a .vcf file here or click to browse"
        />
      ) : null}

      {!hasData ? (
        <div className="space-y-2">
          <Label htmlFor="vcard-paste">Or paste vCard text</Label>
          <textarea
            id="vcard-paste"
            className="min-h-11 w-full rounded-md border border-border bg-background p-3 text-sm"
            placeholder="BEGIN:VCARD..."
            onPaste={(e) => {
              const text = e.clipboardData.getData('text')
              if (text.includes('BEGIN:VCARD')) {
                e.preventDefault()
                handlePaste(text)
              }
            }}
          />
        </div>
      ) : null}

      {hasData ? (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm text-muted-foreground">
              {rows.length} contact{rows.length === 1 ? '' : 's'} from {fileName}
            </span>
            <div className="ml-auto flex flex-wrap gap-2">
              <Button variant="outline" size="sm" className="min-h-11" onClick={addRow}>
                <Plus className="mr-2 h-4 w-4" /> Add
              </Button>
              <Button variant="outline" size="sm" className="min-h-11" onClick={handleCopyCSV}>
                <Copy className="mr-2 h-4 w-4" /> CSV
              </Button>
              <Button size="sm" className="min-h-11" onClick={handleDownload}>
                <Download className="mr-2 h-4 w-4" /> .vcf
              </Button>
            </div>
          </div>

          <div className="max-h-[480px] overflow-auto rounded-md border border-border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Phone</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Org</TableHead>
                  <TableHead>Title</TableHead>
                  <TableHead className="w-12" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map(row => (
                  <TableRow key={row.id}>
                    <TableCell><Input value={row.name} onChange={(e) => updateRow(row.id, 'name', e.target.value)} className="min-h-11" aria-label="Name" /></TableCell>
                    <TableCell><Input value={row.phone} onChange={(e) => updateRow(row.id, 'phone', e.target.value)} className="min-h-11" aria-label="Phone" /></TableCell>
                    <TableCell><Input value={row.email} onChange={(e) => updateRow(row.id, 'email', e.target.value)} className="min-h-11" aria-label="Email" /></TableCell>
                    <TableCell><Input value={row.org} onChange={(e) => updateRow(row.id, 'org', e.target.value)} className="min-h-11" aria-label="Organization" /></TableCell>
                    <TableCell><Input value={row.title} onChange={(e) => updateRow(row.id, 'title', e.target.value)} className="min-h-11" aria-label="Title" /></TableCell>
                    <TableCell>
                      <Button variant="ghost" size="icon" className="min-h-11 min-w-11" onClick={() => deleteRow(row.id)} aria-label="Delete row">
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </>
      ) : null}
    </div>
  )
}
