'use client'

// Freelance Payment Tracker — tracks unpaid invoices with aging buckets,
// a dashboard summary, paid list, and CSV export. All data stays in this tab.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = { invoices: [] as { client: string; amount: number; issueDate: string; dueDate: string; paid: boolean }[] }

type Invoice = { client: string; amount: number; issueDate: string; dueDate: string; paid: boolean }

function daysFromToday(dateStr: string) {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const date = new Date(dateStr + 'T00:00:00')
  return Math.floor((date.getTime() - today.getTime()) / 86400000)
}

function bucketFor(dueDate: string) {
  const days = daysFromToday(dueDate)
  if (days > 0) return 'current'
  if (days > -30) return '30'
  if (days > -60) return '60'
  if (days > -90) return '90'
  return '90+'
}

function bucketStyle(bucket: string) {
  switch (bucket) {
    case 'current': return 'bg-emerald-50 border-emerald-200 text-emerald-700'
    case '30': return 'bg-yellow-50 border-yellow-200 text-yellow-700'
    case '60': return 'bg-orange-50 border-orange-200 text-orange-700'
    case '90': return 'bg-red-50 border-red-200 text-red-700'
    case '90+': return 'bg-red-100 border-red-300 text-red-800'
  }
}

export function FreelanceInvoicePaymentTrackerTool() {
  const [settings, set] = useToolSettings('freelance-invoice-payment-tracker', DEFAULTS)
  const [client, setClient] = useState('')
  const [amount, setAmount] = useState('')
  const [issueDate, setIssueDate] = useState('')
  const [dueDate, setDueDate] = useState('')

  const invoices = settings.invoices

  const addInvoice = useCallback(() => {
    const amt = parseFloat(amount)
    if (!client.trim()) {
      toast.error('Enter a client name.')
      return
    }
    if (!amt || amt <= 0) {
      toast.error('Enter a valid amount.')
      return
    }
    if (!issueDate || !dueDate) {
      toast.error('Pick both issue and due dates.')
      return
    }
    if (new Date(dueDate) < new Date(issueDate)) {
      toast.error('Due date must be after issue date.')
      return
    }
    const newInvoice: Invoice = { client: client.trim(), amount: amt, issueDate, dueDate, paid: false }
    set({ invoices: [...invoices, newInvoice] })
    setClient('')
    setAmount('')
    setIssueDate('')
    setDueDate('')
    toast.success('Invoice added.')
  }, [client, amount, issueDate, dueDate, invoices, set])

  const markPaid = useCallback((index: number) => {
    const updated = invoices.map((inv, i) => i === index ? { ...inv, paid: true } : inv)
    set({ invoices: updated })
    toast.success('Marked as paid.')
  }, [invoices, set])

  const unpaid = useMemo(() => invoices.filter(i => !i.paid), [invoices])
  const paid = useMemo(() => invoices.filter(i => i.paid), [invoices])

  const totalOutstanding = useMemo(() => unpaid.reduce((sum, i) => sum + i.amount, 0), [unpaid])

  const buckets = useMemo(() => {
    const map: Record<string, Invoice[]> = { current: [], '30': [], '60': [], '90': [], '90+': [] }
    unpaid.forEach(inv => {
      const b = bucketFor(inv.dueDate)
      map[b].push(inv)
    })
    return map
  }, [unpaid])

  const exportCsv = useCallback(() => {
    const header = 'Client,Amount,Issue Date,Due Date,Status\n'
    const rows = invoices.map(inv =>
      `${inv.client.replace(/,/g, ';')},${inv.amount.toFixed(2)},${inv.issueDate},${inv.dueDate},${inv.paid ? 'Paid' : 'Unpaid'}`
    ).join('\n')
    const blob = new Blob([header + rows], { type: 'text/csv' })
    downloadBlob(blob, 'invoice-tracker.csv')
  }, [invoices])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All invoice data stays in this tab's local storage." />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="client">Client</Label>
          <Input id="client" value={client} onChange={e => setClient(e.target.value)} placeholder="Acme Corp" className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="amount">Amount ($)</Label>
          <Input id="amount" type="number" min="0" step="0.01" value={amount} onChange={e => setAmount(e.target.value)} placeholder="0.00" className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="issue">Issue Date</Label>
          <Input id="issue" type="date" value={issueDate} onChange={e => setIssueDate(e.target.value)} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="due">Due Date</Label>
          <Input id="due" type="date" value={dueDate} onChange={e => setDueDate(e.target.value)} className="min-h-11" />
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={addInvoice} className="min-h-11">Add Invoice</Button>
        <Button variant="outline" onClick={exportCsv} className="min-h-11">Export CSV</Button>
        <TwoStepClear question="Clear all invoices?" onErase={() => set({ invoices: [] })} />
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-lg border p-3">
          <p className="text-sm text-muted-foreground">Total Outstanding</p>
          <p className="text-2xl font-bold">${totalOutstanding.toFixed(2)}</p>
        </div>
        <div className="rounded-lg border p-3">
          <p className="text-sm text-muted-foreground">Unpaid Invoices</p>
          <p className="text-2xl font-bold">{unpaid.length}</p>
        </div>
        <div className="rounded-lg border p-3">
          <p className="text-sm text-muted-foreground">Paid</p>
          <p className="text-2xl font-bold">{paid.length}</p>
        </div>
        <div className="rounded-lg border p-3">
          <p className="text-sm text-muted-foreground">90+ Days</p>
          <p className="text-2xl font-bold">{buckets['90+'].length}</p>
        </div>
      </div>
      <div className="space-y-3">
        <h3 className="font-semibold">Aging Buckets</h3>
        {(Object.keys(buckets) as Array<keyof typeof buckets>).map(bucketKey => {
          const bucketInvoices = buckets[bucketKey]
          if (bucketInvoices.length === 0) return null
          return (
            <div key={bucketKey} className={`rounded-lg border p-3 ${bucketStyle(String(bucketKey))}`}>
              <p className="font-medium">{bucketKey === 'current' ? 'Current' : bucketKey + ' days'}</p>
              <ul className="mt-2 space-y-1">
                {bucketInvoices.map((inv, i) => (
                  <li key={i} className="flex items-center justify-between gap-2 text-sm">
                    <span>{inv.client} — ${inv.amount.toFixed(2)}</span>
                    <span className="text-xs">Due {inv.dueDate}</span>
                    <Button size="sm" variant="secondary" className="min-h-9" onClick={() => markPaid(invoices.indexOf(inv))}>Mark Paid</Button>
                  </li>
                ))}
              </ul>
            </div>
          )
        })}
        {unpaid.length === 0 && <p className="text-sm text-muted-foreground">No unpaid invoices. Add one above.</p>}
      </div>
      {paid.length > 0 && (
        <div className="space-y-2">
          <h3 className="font-semibold">Paid Invoices</h3>
          <ul className="space-y-1">
            {paid.map((inv, i) => (
              <li key={i} className="flex items-center justify-between gap-2 rounded-md border bg-background p-2 text-sm">
                <span>{inv.client} — ${inv.amount.toFixed(2)}</span>
                <span className="text-xs text-muted-foreground">Paid</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}