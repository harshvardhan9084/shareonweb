'use client'

// Invoice Due Date Tracker — paste or enter invoice details, pick payment terms,
// and see due dates sorted in a timeline with overdue flags. All client-side.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { copyWithFeedback, PrivacyStrip, downloadBlob } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { terms: '30', dayOfMonth: '1' }

interface InvoiceRow {
  amount: string
  client: string
  issueDate: string
  terms: string
}

function parseDate(s: string): Date | null {
  const d = new Date(s)
  return isNaN(d.getTime()) ? null : d
}

function addDays(d: Date, days: number): Date {
  const r = new Date(d)
  r.setDate(r.getDate() + days)
  return r
}

function addMonths(d: Date, months: number): Date {
  const r = new Date(d)
  r.setMonth(r.getMonth() + months)
  return r
}

function setDayOfMonth(d: Date, day: number): Date {
  const r = new Date(d)
  r.setDate(1)
  const lastDay = new Date(r.getFullYear(), r.getMonth() + 1, 0).getDate()
  r.setDate(Math.min(day, lastDay))
  return r
}

function computeDueDate(issue: Date, terms: string, dayOfMonth: number): Date {
  if (terms === 'dom') return setDayOfMonth(addMonths(issue, 1), dayOfMonth)
  const net = parseInt(terms, 10)
  return addDays(issue, isNaN(net) ? 30 : net)
}

function daysLate(due: Date): number {
  const now = new Date()
  now.setHours(0, 0, 0, 0)
  const diff = now.getTime() - due.getTime()
  return Math.max(0, Math.floor(diff / 86400000))
}

function toCSV(rows: { amount: string; client: string; issue: string; due: string; daysLate: number }[]): string {
  const header = 'Amount,Client,Issue Date,Due Date,Days Late\n'
  const body = rows.map(r => `${r.amount},${r.client.replace(/,/g, ' ')}${r.issue},${r.due},${r.daysLate}`).join('\n')
  return header + body
}

export function InvoiceDueDateTrackerTool() {
  const [rows, setRows] = useState<InvoiceRow[]>([{ amount: '', client: '', issueDate: '', terms: '' }])
  const [settings, set] = useToolSettings('invoice-due-date-tracker', DEFAULTS)

  const updateRow = useCallback((index: number, field: keyof InvoiceRow, value: string) => {
    setRows(prev => prev.map((r, i) => (i === index ? { ...r, [field]: value } : r)))
  }, [])

  const addRow = useCallback(() => {
    setRows(prev => [...prev, { amount: '', client: '', issueDate: '', terms: '' }])
  }, [])

  const removeRow = useCallback((index: number) => {
    setRows(prev => prev.filter((_, i) => i !== index))
  }, [])

  const clearAll = useCallback(() => {
    setRows([{ amount: '', client: '', issueDate: '', terms: '' }])
    toast.success('All rows cleared.')
  }, [])

  const processed = useCallback(() => {
    const valid = rows
      .filter(r => r.amount.trim() && r.client.trim() && r.issueDate.trim())
      .map(r => {
        const issue = parseDate(r.issueDate)
        if (!issue) return null
        const terms = r.terms.trim() || settings.terms
        const due = computeDueDate(issue, terms, parseInt(settings.dayOfMonth, 10))
        return {
          amount: r.amount.trim(),
          client: r.client.trim(),
          issue: issue.toISOString().slice(0, 10),
          due,
          dueStr: due.toISOString().slice(0, 10),
          daysLate: daysLate(due),
        }
      })
      .filter((x): x is NonNullable<typeof x> => x !== null)
      .sort((a, b) => a.due.getTime() - b.due.getTime())
    return valid
  }, [rows, settings])

  const results = processed()

  const handleCopy = useCallback(async () => {
    if (!results.length) {
      toast.error('Add at least one complete invoice row first.')
      return
    }
    const text = results.map(r => `${r.amount} | ${r.client} | Due ${r.dueStr}${r.daysLate > 0 ? ` | ${r.daysLate}d late` : ''}`).join('\n')
    await copyWithFeedback(text)
  }, [results])

  const handleDownload = useCallback(() => {
    if (!results.length) {
      toast.error('Nothing to export yet.')
      return
    }
    const csv = toCSV(results.map(r => ({ amount: r.amount, client: r.client, issue: r.issue, due: r.dueStr, daysLate: r.daysLate })))
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
    downloadBlob(blob, 'invoice-due-dates.csv')
  }, [results])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your invoice data never leaves your device." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="terms-select">Default Payment Terms</Label>
          <Select value={settings.terms} onValueChange={(v) => set({ terms: v })}>
            <SelectTrigger id="terms-select" className="min-h-11 w-full">
              <SelectValue placeholder="Select terms" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="15">Net 15</SelectItem>
              <SelectItem value="30">Net 30</SelectItem>
              <SelectItem value="45">Net 45</SelectItem>
              <SelectItem value="60">Net 60</SelectItem>
              <SelectItem value="dom">Day of Month</SelectItem>
            </SelectContent>
          </Select>
        </div>
        {settings.terms === 'dom' && (
          <div className="space-y-2">
            <Label htmlFor="dom-input">Due Day of Month</Label>
            <Input
              id="dom-input"
              type="number"
              min={1}
              max={31}
              value={settings.dayOfMonth}
              onChange={(e) => set({ dayOfMonth: e.target.value })}
              className="min-h-11"
            />
          </div>
        )}
      </div>

      <div className="space-y-3">
        {rows.map((row, idx) => (
          <div key={idx} className="grid gap-2 rounded-md border border-border p-3 sm:grid-cols-[1fr_1fr_1fr_0.75fr_auto]">
            <div className="space-y-1">
              <Label htmlFor={`amount-${idx}`}>Amount</Label>
              <Input
                id={`amount-${idx}`}
                inputMode="decimal"
                placeholder="0.00"
                value={row.amount}
                onChange={(e) => updateRow(idx, 'amount', e.target.value)}
                className="min-h-11"
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor={`client-${idx}`}>Client</Label>
              <Input
                id={`client-${idx}`}
                placeholder="Client name"
                value={row.client}
                onChange={(e) => updateRow(idx, 'client', e.target.value)}
                className="min-h-11"
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor={`issue-${idx}`}>Issue Date</Label>
              <Input
                id={`issue-${idx}`}
                type="date"
                value={row.issueDate}
                onChange={(e) => updateRow(idx, 'issueDate', e.target.value)}
                className="min-h-11"
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor={`row-terms-${idx}`}>Terms</Label>
              <Select value={row.terms} onValueChange={(v) => updateRow(idx, 'terms', v)}>
                <SelectTrigger id={`row-terms-${idx}`} className="min-h-11 w-full">
                  <SelectValue placeholder="Default" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">Default</SelectItem>
                  <SelectItem value="15">Net 15</SelectItem>
                  <SelectItem value="30">Net 30</SelectItem>
                  <SelectItem value="45">Net 45</SelectItem>
                  <SelectItem value="60">Net 60</SelectItem>
                  <SelectItem value="dom">Day of Month</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button
              variant="ghost"
              size="icon"
              className="mt-6 min-h-11 w-11"
              onClick={() => removeRow(idx)}
              aria-label={`Remove row ${idx + 1}`}
            >
              <span className="text-lg">×</span>
            </Button>
          </div>
        ))}
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={addRow} className="min-h-11">Add Row</Button>
          <TwoStepClear
            question="Clear all rows?"
            onErase={clearAll}
            confirmLabel="Clear All"
          />
        </div>
      </div>

      {results.length > 0 && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-semibold">Due Date Summary</h2>
            <div className="flex gap-2">
              <Button variant="outline" onClick={handleCopy} className="min-h-11">Copy Summary</Button>
              <Button variant="outline" onClick={handleDownload} className="min-h-11">Export CSV</Button>
            </div>
          </div>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Amount</TableHead>
                  <TableHead>Client</TableHead>
                  <TableHead>Issue Date</TableHead>
                  <TableHead>Due Date</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {results.map((r, i) => (
                  <TableRow key={i} className={r.daysLate > 0 ? 'bg-red-50 dark:bg-red-950/20' : ''}>
                    <TableCell className="font-medium">{r.amount}</TableCell>
                    <TableCell>{r.client}</TableCell>
                    <TableCell>{r.issue}</TableCell>
                    <TableCell>{r.dueStr}</TableCell>
                    <TableCell>
                      {r.daysLate > 0 ? (
                        <Badge variant="destructive">{r.daysLate}d late</Badge>
                      ) : (
                        <Badge variant="outline">Upcoming</Badge>
                      )}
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