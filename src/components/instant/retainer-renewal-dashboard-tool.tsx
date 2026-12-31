'use client'

// Retainer Renewal Dashboard — tracks client retainer renewal dates, shows
// countdowns, highlights upcoming renewals, and generates reminder text.
// All data stays in this browser tab.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger, SelectContent, SelectItem } from '@/components/ui/select'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = { showAll: true }

interface Client {
  name: string
  amount: number
  period: 'monthly' | 'quarterly'
  startDate: string
}

function parseDate(value: string): Date | null {
  const d = new Date(value + 'T00:00:00')
  return isNaN(d.getTime()) ? null : d
}

function nextRenewal(client: Client): Date | null {
  const start = parseDate(client.startDate)
  if (!start) return null
  const now = new Date()
  now.setHours(0, 0, 0, 0)
  const months = client.period === 'monthly' ? 1 : 3
  const candidate = new Date(start)
  let guard = 0
  while (candidate < now && guard < 1200) {
    candidate.setMonth(candidate.getMonth() + months)
    guard++
  }
  return guard >= 1200 ? null : candidate
}

function daysUntil(date: Date): number {
  const now = new Date()
  now.setHours(0, 0, 0, 0)
  return Math.round((date.getTime() - now.getTime()) / 86400000)
}

function formatDate(date: Date): string {
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

export function RetainerRenewalDashboardTool() {
  const [clients, setClients] = useState<Client[]>([])
  const [name, setName] = useState('')
  const [amount, setAmount] = useState('')
  const [period, setPeriod] = useState<'monthly' | 'quarterly'>('monthly')
  const [startDate, setStartDate] = useState('')
  const [settings, set] = useToolSettings('retainer-renewal-dashboard', DEFAULTS)

  const addClient = useCallback(() => {
    const trimmedName = name.trim()
    const parsedAmount = parseFloat(amount)
    if (!trimmedName) {
      toast.error('Enter a client name.')
      return
    }
    if (trimmedName.length > 100) {
      toast.error('Client name is too long (max 100 characters).')
      return
    }
    if (isNaN(parsedAmount) || parsedAmount <= 0 || parsedAmount > 1e9) {
      toast.error('Enter a valid retainer amount.')
      return
    }
    if (!parseDate(startDate)) {
      toast.error('Enter a valid start date.')
      return
    }
    setClients((prev) => {
      const existing = prev.find((c) => c.name.toLowerCase() === trimmedName.toLowerCase())
      if (existing) {
        toast.info('Client already exists — merged with new details.')
        return prev.map((c) =>
          c.name.toLowerCase() === trimmedName.toLowerCase()
            ? { name: trimmedName, amount: parsedAmount, period, startDate }
            : c
        )
      }
      return [...prev, { name: trimmedName, amount: parsedAmount, period, startDate }]
    })
    setName('')
    setAmount('')
    setStartDate('')
  }, [name, amount, period, startDate])

  const rows = useMemo(() => {
    return clients.map((client) => {
      const renewal = nextRenewal(client)
      const days = renewal ? daysUntil(renewal) : null
      return { client, renewal, days }
    })
  }, [clients])

  const visibleRows = settings.showAll ? rows : rows.filter((r) => r.days !== null && r.days <= 30)

  const reminderText = useCallback((client: Client, renewal: Date) => {
    return `Hi ${client.name}, this is a friendly reminder that your retainer renews on ${formatDate(renewal)}. Amount: $${client.amount.toFixed(2)}. Let me know if you have any questions!`
  }, [])

  const exportCsv = useCallback(() => {
    if (rows.length === 0) {
      toast.error('Add at least one client first.')
      return
    }
    const sanitize = (value: string) => {
      if (/[",\n]/.test(value)) {
        return '"' + value.replace(/"/g, '""') + '"'
      }
      return value
    }
    const header = 'Client,Amount,Period,Start Date,Next Renewal,Days Until\n'
    const body = rows
      .map((r) =>
        [sanitize(r.client.name), r.client.amount.toFixed(2), r.client.period, r.client.startDate, r.renewal ? formatDate(r.renewal) : '', r.days ?? ''].join(',')
      )
      .join('\n')
    const blob = new Blob([header + body], { type: 'text/csv' })
    downloadBlob(blob, 'retainer-renewals.csv')
    toast.success('CSV downloaded.')
  }, [rows])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="All client data stays in this tab — nothing is sent anywhere." />
      <Card>
        <CardContent className="space-y-4 p-4">
          <div className="space-y-2">
            <Label htmlFor="client-name">Client Name</Label>
            <Input id="client-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Acme Corp" className="min-h-11" />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="space-y-2">
              <Label htmlFor="retainer-amount">Retainer Amount</Label>
              <Input id="retainer-amount" type="number" min="0" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="500.00" className="min-h-11" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="billing-period">Billing Period</Label>
              <Select value={period} onValueChange={(v) => setPeriod(v as 'monthly' | 'quarterly')}>
                <SelectTrigger id="billing-period" className="min-h-11">
                  <span>{period === 'monthly' ? 'Monthly' : 'Quarterly'}</span>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="monthly">Monthly</SelectItem>
                  <SelectItem value="quarterly">Quarterly</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="start-date">Start Date</Label>
              <Input id="start-date" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="min-h-11" />
            </div>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <Button onClick={addClient} className="min-h-11 flex-1 sm:flex-none">Add Client</Button>
            <TwoStepClear question="Are you sure you want to clear all clients?" onErase={() => setClients([])} />
            <Button variant="outline" onClick={exportCsv} className="min-h-11 flex-1 sm:flex-none">Export CSV</Button>
          </div>
          <div className="flex items-center gap-2">
            <input id="show-all" type="checkbox" checked={settings.showAll} onChange={(e) => set({ showAll: e.target.checked })} className="h-4 w-4" />
            <Label htmlFor="show-all">Show all clients (uncheck to show only next 30 days)</Label>
          </div>
        </CardContent>
      </Card>
      {visibleRows.length === 0 ? (
        <p className="text-sm text-muted-foreground">No clients yet. Add one above to see renewals.</p>
      ) : (
        <div className="space-y-3">
          {visibleRows.map(({ client, renewal, days }) => (
            <Card key={client.name}>
              <CardContent className="p-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="space-y-1">
                    <p className="font-medium">{client.name}</p>
                    <p className="text-sm text-muted-foreground">
                      ${client.amount.toFixed(2)} / {client.period} · Next: {renewal ? formatDate(renewal) : '—'}
                    </p>
                    {days !== null && (
                      <div className="flex flex-wrap gap-2">
                        <Badge variant={days <= 7 ? 'destructive' : days <= 14 ? 'default' : 'secondary'}>
                          {days === 0 ? 'Due today' : `${days} day${days === 1 ? '' : 's'} left`}
                        </Badge>
                        {days <= 30 && <Badge variant="outline">In 30 days</Badge>}
                      </div>
                    )}
                  </div>
                  {renewal && (
                    <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(reminderText(client, renewal))}>
                      Copy Reminder
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}