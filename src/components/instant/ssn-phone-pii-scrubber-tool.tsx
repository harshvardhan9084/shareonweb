'use client'

// PII Scrubber — finds SSNs, credit cards, phones, and emails in pasted text
// and replaces each with a configurable placeholder. All regex runs locally in
// this browser tab — no text is ever sent anywhere.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { DownloadAllButton, PrivacyStrip, copyWithFeedback } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { TwoStepClear } from '@/components/instant/two-step-clear'

const DEFAULTS = {
  ssnPh: '[SSN]',
  ccPh: '[CARD]',
  phonePh: '[PHONE]',
  emailPh: '[EMAIL]',
}

const PATTERNS = {
  ssn: /\b\d{3}-\d{2}-\d{4}\b/g,
  cc: /\b(?:\d{4}[- ]?){3}\d{4}\b/g,
  phone: /\b\+?\d{1,3}[- .]?\(?\d{2,4}\)?[- .]?\d{3,4}[- .]?\d{3,4}\b/g,
  email: /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi,
}

export function SsnPhonePiiScrubberTool() {
  const [input, setInput] = useState('')
  const [output, setOutput] = useState('')
  const [counts, setCounts] = useState({ ssn: 0, cc: 0, phone: 0, email: 0 })
  const [settings, set] = useToolSettings('ssn-phone-pii-scrubber', DEFAULTS)

  const scrub = useCallback(() => {
    if (!input.trim()) {
      toast.error('Paste some text first.')
      return
    }
    let text = input
    const nextCounts = { ssn: 0, cc: 0, phone: 0, email: 0 }

    text = text.replace(PATTERNS.email, () => { nextCounts.email++; return settings.emailPh })
    text = text.replace(PATTERNS.ssn, () => { nextCounts.ssn++; return settings.ssnPh })
    text = text.replace(PATTERNS.cc, () => { nextCounts.cc++; return settings.ccPh })
    text = text.replace(PATTERNS.phone, () => { nextCounts.phone++; return settings.phonePh })

    setCounts(nextCounts)
    setOutput(text)
    const total = Object.values(nextCounts).reduce((a, b) => a + b, 0)
    toast.success('Scrubbed ' + total + ' item(s).')
  }, [input, settings])

  const total = counts.ssn + counts.cc + counts.phone + counts.email

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All scanning happens in this tab using your browser's regex engine. Nothing is uploaded." />

      <div className="space-y-2">
        <Label htmlFor="pii-input">Text to scrub</Label>
        <Textarea
          id="pii-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Paste logs, emails, or any text containing personal data…"
          className="min-h-32"
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="ssn-ph">SSN placeholder</Label>
          <Select value={settings.ssnPh} onValueChange={(v) => set({ ssnPh: v })}>
            <SelectTrigger id="ssn-ph" className="min-h-11 w-full">
              <span>{settings.ssnPh}</span>
            </SelectTrigger>
            <SelectContent>
              {['[SSN]', '[REDACTED]', '[###-##-####]'].map((opt) => (
                <SelectItem key={opt} value={opt}>{opt}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="cc-ph">Card placeholder</Label>
          <Select value={settings.ccPh} onValueChange={(v) => set({ ccPh: v })}>
            <SelectTrigger id="cc-ph" className="min-h-11 w-full">
              <span>{settings.ccPh}</span>
            </SelectTrigger>
            <SelectContent>
              {['[CARD]', '[REDACTED]', '[####-####-####-####]'].map((opt) => (
                <SelectItem key={opt} value={opt}>{opt}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="phone-ph">Phone placeholder</Label>
          <Select value={settings.phonePh} onValueChange={(v) => set({ phonePh: v })}>
            <SelectTrigger id="phone-ph" className="min-h-11 w-full">
              <span>{settings.phonePh}</span>
            </SelectTrigger>
            <SelectContent>
              {['[PHONE]', '[REDACTED]', '[###-###-####]'].map((opt) => (
                <SelectItem key={opt} value={opt}>{opt}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="email-ph">Email placeholder</Label>
          <Select value={settings.emailPh} onValueChange={(v) => set({ emailPh: v })}>
            <SelectTrigger id="email-ph" className="min-h-11 w-full">
              <span>{settings.emailPh}</span>
            </SelectTrigger>
            <SelectContent>
              {['[EMAIL]', '[REDACTED]', '[user@example.com]'].map((opt) => (
                <SelectItem key={opt} value={opt}>{opt}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        <Button onClick={scrub} className="min-h-11">Scrub text</Button>
        <TwoStepClear
          question="Clear input and output?"
          onErase={() => { setInput(''); setOutput(''); setCounts({ ssn: 0, cc: 0, phone: 0, email: 0 }) }}
        />
      </div>

      {output && (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2 text-sm">
            <span className="rounded-md border border-border bg-background px-2 py-1">SSN: {counts.ssn}</span>
            <span className="rounded-md border border-border bg-background px-2 py-1">Cards: {counts.cc}</span>
            <span className="rounded-md border border-border bg-background px-2 py-1">Phones: {counts.phone}</span>
            <span className="rounded-md border border-border bg-background px-2 py-1">Emails: {counts.email}</span>
            <span className="rounded-md border border-border bg-background px-2 py-1 font-medium">Total: {total}</span>
          </div>
          <pre className="max-h-72 overflow-auto rounded-lg border border-border bg-background p-3 text-sm whitespace-pre-wrap">
            {output}
          </pre>
          <div className="flex flex-wrap gap-3">
            <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(output)}>Copy</Button>
            <DownloadAllButton
              files={[{ name: 'scrubbed.txt', blob: new Blob([output], { type: 'text/plain' }) }]}
              archiveName="scrubbed-text.zip"
            />
          </div>
        </div>
      )}
    </div>
  )
}