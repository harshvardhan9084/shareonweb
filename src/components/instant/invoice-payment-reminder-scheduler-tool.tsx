'use client'

// Invoice Reminder Scheduler — plans a sequence of payment reminder emails for
// each invoice and generates .ics calendar files. All date math and file
// generation happen in the browser with the Intl and Blob APIs.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = {
  terms: 'net30',
  customDate: '',
  invoiceNumber: 'INV-2025-001',
  issueDate: '',
  amount: '$0.00',
  clientName: 'Client Name',
  gentleDays: 3,
  firmDays: 7,
  finalDays: 14,
}

const TERM_LABELS: Record<string, string> = {
  onreceipt: 'On receipt',
  net15: 'Net 15',
  net30: 'Net 30',
  net60: 'Net 60',
  custom: 'Custom date',
}

const HOLIDAYS_2025 = [
  new Date('2025-01-01'), new Date('2025-01-20'), new Date('2025-02-17'),
  new Date('2025-05-26'), new Date('2025-06-19'), new Date('2025-07-04'),
  new Date('2025-09-01'), new Date('2025-10-13'), new Date('2025-11-11'),
  new Date('2025-11-27'), new Date('2025-12-25'),
]

function isWeekend(d: Date) {
  const day = d.getDay()
  return day === 0 || day === 6
}

function isHoliday(d: Date) {
  return HOLIDAYS_2025.some((h) => h.toDateString() === d.toDateString())
}

function addDays(d: Date, days: number) {
  const r = new Date(d)
  r.setDate(r.getDate() + days)
  return r
}

function formatDate(d: Date) {
  return d.toLocaleDateString('en-US', { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' })
}

function toISODate(d: Date) {
  return d.toISOString().split('T')[0]
}

function makeICS(reminder: { date: Date; title: string; body: string }) {
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')
  const start = reminder.date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')
  const end = addDays(reminder.date, 1).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')
  const safeTitle = reminder.title.replace(/,/g, '\\,')
  const safeBody = reminder.body.replace(/\r?\n/g, '\\n').replace(/,/g, '\\,')
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//ShareOnWeb//InvoiceReminder//EN',
    'BEGIN:VEVENT',
    `UID:${stamp}@shareonweb`,
    `DTSTAMP:${stamp}`,
    `DTSTART;VALUE=DATE:${start.slice(0, 8)}`,
    `DTEND;VALUE=DATE:${end.slice(0, 8)}`,
    `SUMMARY:${safeTitle}`,
    `DESCRIPTION:${safeBody}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n')
}

export function InvoicePaymentReminderSchedulerTool() {
  const [settings, set] = useToolSettings('invoice-payment-reminder-scheduler', DEFAULTS)
  const [invoiceNumber, setInvoiceNumber] = useState(settings.invoiceNumber)
  const [issueDate, setIssueDate] = useState(settings.issueDate)
  const [amount, setAmount] = useState(settings.amount)
  const [clientName, setClientName] = useState(settings.clientName)
  const [bodies, setBodies] = useState<Record<string, string>>({})

  const dueDate = useMemo(() => {
    if (!issueDate) return null
    const issue = new Date(issueDate)
    if (isNaN(issue.getTime())) return null
    if (settings.terms === 'custom') {
      return settings.customDate ? new Date(settings.customDate) : null
    }
    const days = settings.terms === 'onreceipt' ? 0 : parseInt(settings.terms.replace('net', ''), 10)
    return addDays(issue, days)
  }, [issueDate, settings.terms, settings.customDate])

  const reminders = useMemo(() => {
    if (!dueDate) return []
    return [
      { key: 'gentle', label: 'Gentle', offset: settings.gentleDays, tone: 'A quick friendly nudge that the invoice is coming due.' },
      { key: 'firm', label: 'Firm', offset: settings.firmDays, tone: 'A clear, polite request for payment with the due date stated.' },
      { key: 'final', label: 'Final', offset: settings.finalDays, tone: 'A final notice with a firm deadline and next steps.' },
    ].map((r) => {
      const date = addDays(dueDate, r.offset)
      const warn = isWeekend(date) || isHoliday(date)
      const defaultBody = `Hi ${clientName},\n\nThis is a ${r.label.toLowerCase()} reminder for invoice ${invoiceNumber} (${amount}), which was due on ${formatDate(dueDate)}.\n\n${r.tone}\n\nPlease let me know if you have any questions.\n\nThanks,\n[Your Name]`
      return { ...r, date, warn, body: bodies[r.key] ?? defaultBody }
    })
  }, [dueDate, settings.gentleDays, settings.firmDays, settings.finalDays, clientName, invoiceNumber, amount, bodies])

  const run = useCallback(() => {
    if (!issueDate) {
      toast.error('Enter the invoice issue date.')
      return
    }
    if (!dueDate) {
      toast.error('Pick a valid payment term or custom date.')
      return
    }
    if (!invoiceNumber.trim()) {
      toast.error('Enter an invoice number.')
      return
    }
    toast.success('Reminder schedule is ready.')
  }, [issueDate, dueDate, invoiceNumber])

  const clear = useCallback(() => {
    setInvoiceNumber('')
    setIssueDate('')
    setAmount('')
    setClientName('')
    setBodies({})
    set({ customDate: '' })
  }, [set])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="All reminder dates and calendar files are generated in this tab. Nothing is uploaded." />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="invoice-number">Invoice number</Label>
          <Input id="invoice-number" value={invoiceNumber} onChange={(e) => setInvoiceNumber(e.target.value)} className="min-h-11" placeholder="INV-2025-001" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="issue-date">Issue date</Label>
          <Input id="issue-date" type="date" value={issueDate} onChange={(e) => setIssueDate(e.target.value)} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="amount">Amount</Label>
          <Input id="amount" value={amount} onChange={(e) => setAmount(e.target.value)} className="min-h-11" placeholder="$1,200.00" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="client-name">Client name</Label>
          <Input id="client-name" value={clientName} onChange={(e) => setClientName(e.target.value)} className="min-h-11" placeholder="Acme Studio" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="terms">Payment terms</Label>
          <Select value={settings.terms} onValueChange={(v) => set({ terms: v })}>
            <SelectTrigger id="terms" className="min-h-11"><SelectValue /></SelectTrigger>
            <SelectContent>
              {Object.entries(TERM_LABELS).map(([k, v]) => (
                <SelectItem key={k} value={k}>{v}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        {settings.terms === 'custom' && (
          <div className="space-y-2">
            <Label htmlFor="custom-date">Custom due date</Label>
            <Input id="custom-date" type="date" value={settings.customDate} onChange={(e) => set({ customDate: e.target.value })} className="min-h-11" />
          </div>
        )}
      </div>
      <div className="flex flex-wrap gap-3">
        <Button onClick={run} className="min-h-11">Generate schedule</Button>
        <TwoStepClear onErase={clear} question="Clear all fields?" />
      </div>
      {reminders.length > 0 && dueDate && (
        <div className="space-y-4">
          <Separator />
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-lg font-semibold">Reminder timeline</h3>
            <Badge variant="secondary">Due {formatDate(dueDate)}</Badge>
          </div>
          <div className="space-y-2">
            {reminders.map((r) => (
              <div key={r.key} className="flex flex-wrap items-center gap-2 rounded-md border bg-background p-3">
                <span className="font-medium min-w-16">{r.label}</span>
                <span className="text-sm text-muted-foreground">{formatDate(r.date)}</span>
                {r.warn && <Badge variant="destructive">Weekend / holiday</Badge>}
              </div>
            ))}
          </div>
          <Separator />
          {reminders.map((r) => (
            <div key={r.key} className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor={`body-${r.key}`}>{r.label} reminder</Label>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(r.body)}>Copy</Button>
                  <Button variant="outline" size="sm" className="min-h-11" onClick={() => {
                    const blob = new Blob([makeICS({ date: r.date, title: `${r.label} reminder ${invoiceNumber}`, body: r.body })], { type: 'text/calendar' })
                    downloadBlob(blob, `${r.label.toLowerCase()}-reminder-${invoiceNumber}.ics`)
                  }}>.ics</Button>
                </div>
              </div>
              <Textarea id={`body-${r.key}`} value={r.body} onChange={(e) => setBodies((prev) => ({ ...prev, [r.key]: e.target.value }))} rows={6} className="min-h-32" />
            </div>
          ))}
        </div>
      )}
    </div>
  )
}