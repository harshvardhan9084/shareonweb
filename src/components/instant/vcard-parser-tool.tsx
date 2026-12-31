'use client'

// vCard Parser — reads .vcf files, builds an editable table, and lets you
// copy or download the result. Everything happens in this tab via FileReader
// and text parsing; no data is ever sent anywhere.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { PrivacyStrip, useFilePick, copyWithFeedback } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {}

interface ContactRow {
  name: string
  phone: string
  email: string
  org: string
}

function parseVCard(text: string): ContactRow[] {
  const cards = text.split(/\r?\n\s*BEGIN:VCARD\s*\r?\n/i).filter(Boolean)
  const rows: ContactRow[] = []

  for (const raw of cards) {
    const block = raw.split(/\r?\n\s*END:VCARD\s*\r?\n/i)[0] ?? raw
    const lines = block.split(/\r?\n/)
    let name = ''
    let phone = ''
    let email = ''
    let org = ''

    for (const line of lines) {
      const idx = line.indexOf(':')
      if (idx === -1) continue
      const key = line.slice(0, idx).toUpperCase()
      const value = line.slice(idx + 1).trim()

      if (key.startsWith('FN')) {
        name = value
      } else if (key.startsWith('TEL')) {
        phone = value
      } else if (key.startsWith('EMAIL')) {
        email = value
      } else if (key.startsWith('ORG')) {
        org = value
      }
    }

    if (name || phone || email || org) {
      rows.push({ name, phone, email, org })
    }
  }

  return rows
}

function contactsToTSV(rows: ContactRow[]): string {
  const header = ['Name', 'Phone', 'Email', 'Org'].join('\t')
  const body = rows.map((r) => [r.name, r.phone, r.email, r.org].map((v) => v.replace(/\t/g, ' ')).join('\t')).join('\n')
  return header + '\n' + body
}

function contactsToCSV(rows: ContactRow[]): string {
  const escape = (v: string) => `"${v.replace(/"/g, '""')}"`
  const header = ['Name', 'Phone', 'Email', 'Org'].map(escape).join(',')
  const body = rows.map((r) => [r.name, r.phone, r.email, r.org].map(escape).join(',')).join('\n')
  return header + '\n' + body
}

export function VcardParserTool() {
  const [rows, setRows] = useState<ContactRow[]>([])
  const [fileName, setFileName] = useState('')
  const [settings, set] = useToolSettings('vcard-parser', DEFAULTS)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleFiles = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      const text = String(reader.result ?? '')
      if (!text.trim()) {
        toast.error('That file is empty.')
        return
      }
      const parsed = parseVCard(text)
      if (parsed.length === 0) {
        toast.error('No vCard entries found in that file.')
        return
      }
      setRows(parsed)
      setFileName(file.name)
      toast.success(`Found ${parsed.length} contact${parsed.length === 1 ? '' : 's'}.`)
    }
    reader.onerror = () => toast.error('Could not read that file.')
    reader.readAsText(file)
  }, [])

  const { pick, input } = useFilePick('.vcf,text/vcard,text/x-vcard', false, false, handleFiles)

  const updateRow = useCallback((index: number, field: keyof ContactRow, value: string) => {
    setRows((prev) => prev.map((r, i) => (i === index ? { ...r, [field]: value } : r)))
  }, [])

  const handleCopy = useCallback(async () => {
    if (rows.length === 0) {
      toast.error('Nothing to copy yet — add a vCard file first.')
      return
    }
    const ok = await copyWithFeedback(contactsToTSV(rows))
    if (!ok) toast.error('Copy failed.')
  }, [rows])

  const handleDownload = useCallback(() => {
    if (rows.length === 0) {
      toast.error('Nothing to download yet — add a vCard file first.')
      return
    }
    const csv = contactsToCSV(rows)
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = fileName.replace(/\.vcf$/i, '') + '.csv'
    a.click()
    URL.revokeObjectURL(a.href)
    toast.success('CSV downloaded.')
  }, [rows, fileName])

  const handleClear = useCallback(() => {
    setRows([])
    setFileName('')
    if (fileInputRef.current) fileInputRef.current.value = ''
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="This parser runs entirely in your browser. Your .vcf file never leaves this device." />

      <div className="space-y-2">
        <Label htmlFor="vcf-input">vCard file</Label>
        <Button id="vcf-input" variant="outline" className="min-h-11 w-full sm:w-auto" onClick={pick}>
          Choose .vcf file
        </Button>
        {input}
        {fileName && <p className="text-sm text-muted-foreground">{fileName}</p>}
      </div>

      {rows.length > 0 && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <Button className="min-h-11" onClick={handleCopy}>Copy table</Button>
            <Button variant="outline" className="min-h-11" onClick={handleDownload}>Download CSV</Button>
            <TwoStepClear
              question="Clear all contacts?"
              onErase={handleClear}
              confirmLabel="Clear"
              keepLabel="Cancel"
            />
          </div>

          <div className="rounded-md border overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="min-w-32">Name</TableHead>
                  <TableHead className="min-w-32">Phone</TableHead>
                  <TableHead className="min-w-32">Email</TableHead>
                  <TableHead className="min-w-32">Org</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((row, i) => (
                  <TableRow key={i}>
                    <TableCell>
                      <Input value={row.name} onChange={(e) => updateRow(i, 'name', e.target.value)} className="min-h-11" aria-label={`Contact ${i + 1} name`} />
                    </TableCell>
                    <TableCell>
                      <Input value={row.phone} onChange={(e) => updateRow(i, 'phone', e.target.value)} className="min-h-11" aria-label={`Contact ${i + 1} phone`} />
                    </TableCell>
                    <TableCell>
                      <Input value={row.email} onChange={(e) => updateRow(i, 'email', e.target.value)} className="min-h-11" aria-label={`Contact ${i + 1} email`} />
                    </TableCell>
                    <TableCell>
                      <Input value={row.org} onChange={(e) => updateRow(i, 'org', e.target.value)} className="min-h-11" aria-label={`Contact ${i + 1} org`} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>
      )}
    </div>
  )
}
