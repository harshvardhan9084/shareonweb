'use client'

// Utility Escrow Ledger — track monthly utility payments and reimbursements
// per roommate. All math happens locally in the browser; nothing is sent
// anywhere.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger } from '@/components/ui/select'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { copyWithFeedback, PrivacyStrip, downloadBlob } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { Plus, Download, Copy } from 'lucide-react'

interface Bill {
  id: number
  amount: number
  payer: string
  split: 'equal' | 'custom'
  customPct: number
  dueDate: string
}

interface Roommate {
  name: string
  paid: number
  share: number
}

const DEFAULTS = {
  billAmount: '',
  payer: '',
  roommate1: '',
  roommate2: '',
  roommate3: '',
  split: 'equal' as 'equal' | 'custom',
  customPct: '50',
  dueDate: '',
}

export function RoommateUtilityEscrowTool() {
  const [settings, set] = useToolSettings('roommate-utility-escrow', DEFAULTS)
  const [bills, setBills] = useState<Bill[]>([])
  const [nextId, setNextId] = useState(1)

  const roommates = useMemo(() => {
    return [settings.roommate1, settings.roommate2, settings.roommate3].filter(Boolean)
  }, [settings.roommate1, settings.roommate2, settings.roommate3])

  const addBill = useCallback(() => {
    const amount = parseFloat(settings.billAmount)
    const payer = settings.payer.trim()
    if (!amount || amount <= 0 || !isFinite(amount)) {
      toast.error('Enter a valid bill amount.')
      return
    }
    if (!payer) {
      toast.error('Enter who paid the bill.')
      return
    }
    if (!roommates.includes(payer)) {
      toast.error('Payer must be a listed roommate.')
      return
    }
    const customPct = settings.split === 'custom' ? parseFloat(settings.customPct) : 0
    if (settings.split === 'custom' && (!customPct || customPct < 0 || customPct > 100 || !isFinite(customPct))) {
      toast.error('Custom split must be between 0 and 100.')
      return
    }
    const bill: Bill = {
      id: nextId,
      amount,
      payer,
      split: settings.split,
      customPct: settings.split === 'custom' ? customPct : 0,
      dueDate: settings.dueDate,
    }
    setBills((prev) => [...prev, bill])
    setNextId((id) => id + 1)
    set({ billAmount: '', payer: '', dueDate: '' })
    toast.success('Bill added.')
  }, [settings, roommates, nextId, set])

  const balances = useMemo(() => {
    const map = new Map<string, Roommate>()
    roommates.forEach((name) => map.set(name, { name, paid: 0, share: 0 }))
    bills.forEach((bill) => {
      const payer = map.get(bill.payer)
      if (payer) payer.paid += bill.amount
      if (bill.split === 'equal') {
        const share = bill.amount / roommates.length
        roommates.forEach((name) => {
          const r = map.get(name)
          if (r) r.share += share
        })
      } else {
        const pct = bill.customPct / 100
        roommates.forEach((name, idx) => {
          const r = map.get(name)
          if (!r) return
          const share = idx === 0 ? bill.amount * pct : bill.amount * (1 - pct) / (roommates.length - 1)
          r.share += share
        })
      }
    })
    return Array.from(map.values())
  }, [bills, roommates])

  const settleSummary = useMemo(() => {
    const lines: string[] = []
    lines.push('Utility Escrow Settle-Up Summary')
    lines.push('==============================')
    balances.forEach((r) => {
      const diff = r.paid - r.share
      lines.push(`${r.name}: paid $${r.paid.toFixed(2)}, share $${r.share.toFixed(2)}, balance $${diff.toFixed(2)}`)
    })
    lines.push('')
    lines.push('Who owes whom:')
    const creditors = balances.filter((r) => r.paid > r.share)
    const debtors = balances.filter((r) => r.paid < r.share)
    debtors.forEach((d) => {
      let owed = d.share - d.paid
      creditors.forEach((c) => {
        const available = c.paid - c.share
        if (available > 0 && owed > 0) {
          const pay = Math.min(owed, available)
          lines.push(`${d.name} owes $${pay.toFixed(2)} to ${c.name}`)
          owed -= pay
        }
      })
    })
    return lines.join('\n')
  }, [balances])

  const downloadCsv = useCallback(() => {
    const header = 'Roommate,Paid,Share,Balance\n'
    const rows = balances
      .map((r) => `${r.name},${r.paid.toFixed(2)},${r.share.toFixed(2)},${(r.paid - r.share).toFixed(2)}`)
      .join('\n')
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8' })
    downloadBlob(blob, 'utility-escrow.csv')
  }, [balances])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All bills and balances are computed locally on this device." />
      <Card>
        <CardContent className="space-y-4 pt-4">
          <div className="space-y-2">
            <Label htmlFor="roommate1">Roommate 1</Label>
            <Input id="roommate1" value={settings.roommate1} onChange={(e) => set({ roommate1: e.target.value })} placeholder="e.g. Alex" className="min-h-11" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="roommate2">Roommate 2</Label>
            <Input id="roommate2" value={settings.roommate2} onChange={(e) => set({ roommate2: e.target.value })} placeholder="e.g. Jordan" className="min-h-11" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="roommate3">Roommate 3 (optional)</Label>
            <Input id="roommate3" value={settings.roommate3} onChange={(e) => set({ roommate3: e.target.value })} placeholder="e.g. Sam" className="min-h-11" />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="space-y-4 pt-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="billAmount">Bill amount ($)</Label>
              <Input id="billAmount" type="number" min="0" step="0.01" value={settings.billAmount} onChange={(e) => set({ billAmount: e.target.value })} className="min-h-11" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="payer">Paid by</Label>
              <Select value={settings.payer} onValueChange={(v) => set({ payer: v })}>
                <SelectTrigger id="payer" className="min-h-11">
                  <span>{settings.payer || 'Select roommate'}</span>
                </SelectTrigger>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="split">Split method</Label>
              <Select value={settings.split} onValueChange={(v) => set({ split: v as 'equal' | 'custom' })}>
                <SelectTrigger id="split" className="min-h-11">
                  <span>{settings.split === 'equal' ? 'Equal' : 'Custom'}</span>
                </SelectTrigger>
              </Select>
            </div>
            {settings.split === 'custom' && (
              <div className="space-y-2">
                <Label htmlFor="customPct">First roommate's share (%)</Label>
                <Input id="customPct" type="number" min="0" max="100" step="1" value={settings.customPct} onChange={(e) => set({ customPct: e.target.value })} className="min-h-11" />
              </div>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="dueDate">Due date</Label>
            <Input id="dueDate" type="date" value={settings.dueDate} onChange={(e) => set({ dueDate: e.target.value })} className="min-h-11" />
          </div>
          <Button onClick={addBill} className="min-h-11 w-full">
            <Plus className="mr-2 h-4 w-4" /> Add Bill
          </Button>
        </CardContent>
      </Card>

      {bills.length > 0 && (
        <Card>
          <CardContent className="space-y-4 pt-4">
            <h3 className="text-lg font-semibold">Ledger</h3>
            <div className="space-y-2">
              {bills.map((bill) => (
                <div key={bill.id} className="flex flex-wrap items-center justify-between gap-2 rounded-md border p-3 text-sm">
                  <span>${bill.amount.toFixed(2)} — {bill.payer}</span>
                  <Badge variant="outline">{bill.split === 'equal' ? 'Equal' : `${bill.customPct}% / ${100 - bill.customPct}%`}</Badge>
                  {bill.dueDate && <span className="text-muted-foreground">{bill.dueDate}</span>}
                </div>
              ))}
            </div>
            <div className="space-y-1">
              {balances.map((r) => {
                const diff = r.paid - r.share
                return (
                  <div key={r.name} className="flex items-center justify-between text-sm">
                    <span>{r.name}</span>
                    <span className={diff >= 0 ? 'text-green-600' : 'text-red-600'}>
                      {diff >= 0 ? `+$${diff.toFixed(2)}` : `-$${Math.abs(diff).toFixed(2)}`}
                    </span>
                  </div>
                )
              })}
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button variant="outline" className="min-h-11 flex-1" onClick={() => copyWithFeedback(settleSummary)}>
                <Copy className="mr-2 h-4 w-4" /> Copy Summary
              </Button>
              <Button variant="outline" className="min-h-11 flex-1" onClick={downloadCsv}>
                <Download className="mr-2 h-4 w-4" /> Download CSV
              </Button>
            </div>
            <TwoStepClear
              question="Clear the entire ledger?"
              onErase={() => { setBills([]); setNextId(1); toast.success('Ledger cleared.') }}
            />
          </CardContent>
        </Card>
      )}
    </div>
  )
}
