'use client'

// Data Anonymizer — masks emails, phones, names, and IDs in datasets
// entirely on this device. No data leaves the browser.

import { useCallback, useMemo, useState } from 'react'
import { Download, Fingerprint, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { DropZone, PrivacyStrip, copyWithFeedback, downloadBlob, safeFilename } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const FAKE_NAMES = ['Alex Smith', 'Jordan Lee', 'Casey Kim', 'Morgan Patel', 'Taylor Nguyen', 'Riley Brown', 'Avery Garcia', 'Quinn Chen', 'Sam Wilson', 'Jamie Moore']
const FAKE_DOMAINS = ['example.com', 'mail.test', 'demo.org', 'fake.net']
const FAKE_PHONES = ['555-0100', '555-0123', '555-0145', '555-0167', '555-0189']
const FAKE_IDS = ['ID-48291', 'ID-73510', 'ID-90234', 'ID-11876', 'ID-56329']

const EMAIL_RE = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g
const PHONE_RE = /\+?[0-9][0-9 ()-]{7,}[0-9]/g
const NAME_RE = /\b[A-Z][a-z]+ [A-Z][a-z]+\b/g
const ID_RE = /\b[A-Z]{2,4}-?[0-9]{4,8}\b/g

function anonymizeText(text: string, maskEmail: boolean, maskPhone: boolean, maskName: boolean, maskId: boolean): string {
  let out = text
  let nameIdx = 0
  let phoneIdx = 0
  let idIdx = 0

  if (maskEmail) {
    out = out.replace(EMAILIL_RE, () => `user${Math.floor(Math.random() * 1000)}@${FAKE_DOMAINS[Math.floor(Math.random() * FAKE_DOMAINS.length)]}`)
  }

  if (maskPhone) {
    out = out.replace(PHONE_RE, () => FAKE_PHONES[phoneIdx++ % FAKE_PHONES.length])
  }

  if (maskName) {
    out = out.replace(NAME_RE, () => FAKE_NAMES[nameIdx++ % FAKE_NAMES.length])
  }

  if (maskId) {
    out = out.replace(ID_RE, () => FAKE_IDS[idIdx++ % FAKE_IDS.length])
  }

  return out
}

export function DataAnonymizerTool() {
  const [input, setInput] = useState('')
  const [result, setResult] = useState('')
  const [fileName, setFileName] = useState('')
  const settings = useToolSettings('data-anonymizer-settings-v1', {
    maskEmail: true,
    maskPhone: true,
    maskName: true,
    maskId: true,
    format: 'csv' as 'csv' | 'tsv',
  })

  const handleFile = useCallback((file: File) => {
    const ext = file.name.split('.').pop()?.toLowerCase()
    if (ext === 'tsv') {
      settings.format = 'tsv'
    } else {
      settings.format = 'csv'
    }
    setFileName(file.name)
    const reader = new FileReader()
    reader.onload = (e) => {
      const text = String(e.target?.result ?? '')
      setInput(text)
      setResult(anonymizeText(text, settings.maskEmail, settings.maskPhone, settings.maskName, settings.maskId))
      toast.success('File loaded and anonymized.')
    }
    reader.readAsText(file)
  }, [settings])

  const run = useCallback(() => {
    if (!input.trim()) {
      toast.error('Paste some data first.')
      return
    }
    const out = anonymizeText(input, settings.maskEmail, settings.maskPhone, settings.maskName, settings.maskId)
    setResult(out)
    toast.success('Anonymized.')
  }, [input, settings])

  const download = useCallback(() => {
    if (!result) return
    const ext = settings.format === 'tsv' ? 'tsv' : 'csv'
    const base = fileName ? fileName.replace(/\.(csv|tsv)$/i, '') : 'data'
    downloadBlob(result, `${safeFilename(base)}-anonymized.${ext}`, settings.format === 'tsv' ? 'text/tab-separated-values' : 'text/csv')
  }, [result, settings.format, fileName])

  const stats = useMemo(() => {
    if (!result) return ''
    const emails = (result.match(EMAILIL_RE) || []).length
    const phones = (result.match(PHONE_RE) || []).length
    const names = (result.match(NAME_RE) || []).length
    const ids = (result.match(ID_RE) || []).length
    const parts = []
    if (emails) parts.push(`${emails} emails`)
    if (phones) parts.push(`${phones} phones`)
    if (names) parts.push(`${names} names`)
    if (ids) parts.push(`${ids} IDs`)
    return parts.join(' · ')
  }, [result])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />
      <DropZone onFile={handleFile} accept=".csv,.tsv,text/csv,text/tab-separated-values" />
      <div className="space-y-2">
        <Label htmlFor="anon-input">Paste your dataset (CSV, TSV, or plain text)</Label>
        <Textarea
          id="anon-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="name,email,phone,id\nJohn Doe,john@example.com,555-1234,ID-12345"
          className="min-h-32 font-mono text-sm"
        />
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="flex items-center justify-between gap-2 rounded-md border p-3">
          <Label htmlFor="mask-email" className="text-sm">Emails</Label>
          <Switch id="mask-email" checked={settings.maskEmail} onCheckedChange={(v) => { settings.maskEmail = v; run() }} />
        </div>
        <div className="flex items-center justify-between gap-2 rounded-md border p-3">
          <Label htmlFor="mask-phone" className="text-sm">Phones</Label>
          <Switch id="mask-phone" checked={settings.maskPhone} onCheckedChange={(v) => { settings.maskPhone = v; run() }} />
        </div>
        <div className="flex items-center justify-between gap-2 rounded-md border p-3">
          <Label htmlFor="mask-name" className="text-sm">Names</Label>
          <Switch id="mask-name" checked={settings.maskName} onCheckedChange={(v) => { settings.maskName = v; run() }} />
        </div>
        <div className="flex items-center justify-between gap-2 rounded-md border p-3">
          <Label htmlFor="mask-id" className="text-sm">IDs</Label>
          <Switch id="mask-id" checked={settings.maskId} onCheckedChange={(v) => { settings.maskId = v; run() }} />
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={run} className="min-h-11">
          <Fingerprint className="mr-2 h-4 w-4" />
          Anonymize
        </Button>
        {result && (
          <>
            <Button variant="outline" onClick={() => copyWithFeedback(result)} className="min-h-11">Copy</Button>
            <Button variant="outline" onClick={download} className="min-h-11">
              <Download className="mr-2 h-4 w-4" />
              Download
            </Button>
            <Button variant="ghost" onClick={() => { setInput(''); setResult(''); setFileName('') }} className="min-h-11">
              <Trash2 className="mr-2 h-4 w-4" />
              Clear
            </Button>
          </>
        )}
      </div>
      {stats && <p className="text-sm text-muted-foreground">Masked: {stats}</p>}
      {result && (
        <div className="space-y-2">
          <Label>Anonymized output</Label>
          <pre className="max-h-64 overflow-auto rounded-md border bg-background p-3 text-xs leading-relaxed">{result}</pre>
        </div>
      )}
    </div>
  )
}
