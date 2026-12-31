'use client'

// Bill Paycheck Mapper — assigns each bill to the paycheck that precedes its due
// date, highlights overloaded paychecks, and flags unallocated bills. All
// date math and mapping happen in this tab; nothing is sent anywhere.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { Plus, Trash2 } from 'lucide-react'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  frequency: 'biweekly' as 'biweekly' | 'monthly',
  startDate: '',
  numPaychecks: 6,
  bills: [] as { id: number; name: string; dueDate: string; amount: string }[],
}

export function BillPaycheckMapperTool() {
  const [settings, set] = useToolSettings('bill-paycheck-mapper', DEFAULTS)
  const [nextId, setNextId] = useState(1)

  const addBill = useCallback(() => {
    set({ bills: [...settings.bills, { id: nextId, name: '', dueDate: '', amount: '' }] })
    setNextId(nextId + 1)
  }, [settings.bills, nextId, set])

  const updateBill = useCallback(
    (id: number, patch: Partial<{ name: string; dueDate: string; amount: string }>) => {
      set({ bills: settings.bills.map((b) => (b.id === id ? { ...b, ...patch } : b)) })
    },
    [settings.bills, set],
  )

  const removeBill = useCallback(
    (id: number) => {
      set({ bills: settings.bills.filter((b) => b.id !== id) })
    },
    [settings.bills, set],
  )

  const result = useMemo(() => {
    if (!settings.startDate || settings.numPaychecks < 1) return null
    const start = new Date(settings.startDate)
    if (isNaN(start.getTime())) return null

    const checks: Date[] = []
    const step = settings.frequency === 'biweekly' ? 14 : 30
    for (let i = 0; i < settings.numPaychecks; i++) {
      const d = new Date(start)
      d.setDate(d.getDate() + i * step)
      checks.push(d)
    }

    const validBills = settings.bills.filter(
      (b) => b.name.trim() && b.dueDate && b.amount.trim() && !isNaN(parseFloat(b.amount)),
    )

    const assignments: { bill: (typeof validBills)[number]; checkIndex: number | null }[] = validBills.map((bill) => {
      const due = new Date(bill.dueDate)
      if (isNaN(due.getTime())) return { bill, checkIndex: null }
      let bestIndex: number | null = null
      for (let i = 0; i < checks.length; i++) {
        if (checks[i] < due) bestIndex = i
        else break
      }
      return { bill, checkIndex: bestIndex }
    })

    const totals = checks.map((_, i) =>
      assignments
        .filter((a) => a.checkIndex === i)
        .reduce((sum, a) => sum + parseFloat(a.bill.amount), 0),
    )

    return { checks, assignments, totals }
  }, [settings.startDate, settings.frequency, settings.numPaychecks, settings.bills])

  const copySummary = useCallback(() => {
    if (!result) {
      toast.error('Add a start date and at least one bill first.')
      return
    }
    const lines: string[] = ['Bill Paycheck Mapper Summary']
    result.checks.forEach((check, i) => {
      lines.push(`\nPaycheck ${i + 1}: ${check.toDateString()}`)
      const assigned = result.assignments.filter((a) => a.checkIndex === i)
      if (assigned.length === 0) {
        lines.push('  No bills assigned')
      } else {
        assigned.forEach((a) => lines.push(`  ${a.bill.name}: $${parseFloat(a.bill.amount).toFixed(2)}`))
      }
      lines.push(`  Total: $${result.totals[i].toFixed(2)}`)
    })
    const unallocated = result.assignments.filter((a) => a.checkIndex === null)
    if (unallocated.length > 0) {
      lines.push('\nUnallocated bills (due before first paycheck or after last):')
      unallocated.forEach((a) => lines.push(`  ${a.bill.name}: $${parseFloat(a.bill.amount).toFixed(2)} (due ${a.bill.dueDate})`))
    }
    copyWithFeedback(lines.join('\n'))
  }, [result])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Your pay dates and bills are processed only in this tab — nothing is sent anywhere." />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="frequency">Pay frequency</Label>
          <Select value={settings.frequency} onValueChange={(v: string) => set({ frequency: v as 'biweekly' | 'monthly' })}>
            <SelectTrigger id="frequency" className="min-h-11">
              <span>{settings.frequency === 'biweekly' ? 'Biweekly' : 'Monthly'}</span>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="biweekly">Biweekly</SelectItem>
              <SelectItem value="monthly">Monthly</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="start">First paycheck date</Label>
          <Input id="start" type="date" value={settings.startDate} onChange={(e) => set({ startDate: e.target.value })} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="num">Number of paychecks</Label>
          <Input id="num" type="number" min={1} max={26} value={settings.numPaychecks} onChange={(e) => set({ numPaychecks: Math.max(1, parseInt(e.target.value) || 1) })} className="min-h-11" />
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <Label className="text-base font-medium">Bills</Label>
          <Button variant="outline" size="sm" className="min-h-11" onClick={addBill}>
            <Plus className="mr-1 h-4 w-4" /> Add Bill
          </Button>
        </div>
        {settings.bills.length === 0 && (
          <p className="text-sm text-muted-foreground">No bills yet. Add one to start mapping.</p>
        )}
        {settings.bills.map((bill) => (
          <div key={bill.id} className="grid grid-cols-1 gap-2 rounded-md border p-3 sm:grid-cols-[1fr_auto_auto_auto]">
            <Input
              aria-label={`Bill name ${bill.id}`}
              placeholder="Bill name"
              value={bill.name}
              onChange={(e) => updateBill(bill.id, { name: e.target.value })}
              className="min-h-11"
            />
            <Input
              aria-label={`Due date for ${bill.name || 'bill'} ${bill.id}`}
              type="date"
              value={bill.dueDate}
              onChange={(e) => updateBill(bill.id, { dueDate: e.target.value })}
              className="min-h-11"
            />
            <Input
              aria-label={`Amount for ${bill.name || 'bill'} ${bill.id}`}
              type="number"
              min={0}
              step="0.01"
              placeholder="$0.00"
              value={bill.amount}
              onChange={(e) => updateBill(bill.id, { amount: e.target.value })}
              className="min-h-11 w-28"
            />
            <Button variant="ghost" size="sm" className="min-h-11" onClick={() => removeBill(bill.id)} aria-label={`Remove ${bill.name || 'bill'}`}>
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        ))}
      </div>

      {result && result.checks.length > 0 && (
        <div className="space-y-4">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="border-b">
                  <th className="px-3 py-2 text-left font-medium">Paycheck</th>
                  <th className="px-3 py-2 text-left font-medium">Date</th>
                  <th className="px-3 py-2 text-right font-medium">Assigned Bills</th>
                  <th className="px-3 py-2 text-right font-medium">Total</th>
                </tr>
              </thead>
              <tbody>
                {result.checks.map((check, i) => {
                  const assigned = result.assignments.filter((a) => a.checkIndex === i)
                  const overloaded = result.totals[i] > 0
                  return (
                    <tr key={i} className={`border-b ${overloaded ? 'bg-orange-100 dark:bg-orange-900/30' : ''}`}>
                      <td className="px-3 py-2">#{i + 1}</td>
                      <td className="px-3 py-2">{check.toDateString()}</td>
                      <td className="px-3 py-2 text-right">
                        {assigned.length === 0 ? (
                          <span className="text-muted-foreground">—</span>
                        ) : (
                          <span className="inline-block max-w-64 truncate align-middle">
                            {assigned.map((a) => a.bill.name).join(', ')}
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-2 text-right font-medium">${result.totals[i].toFixed(2)}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          {result.assignments.some((a) => a.checkIndex === null) && (
            <div className="rounded-md border border-dashed p-3">
              <p className="font-medium">Unallocated bills</p>
              <ul className="mt-1 list-inside list-disc text-sm text-muted-foreground">
                {result.assignments
                  .filter((a) => a.checkIndex === null)
                  .map((a, i) => (
                    <li key={i}>
                      {a.bill.name} — ${parseFloat(a.bill.amount).toFixed(2)} (due {a.bill.dueDate})
                    </li>
                  ))}
              </ul>
            </div>
          )}

          <Button onClick={copySummary} className="min-h-11 w-full sm:w-auto">Copy Summary</Button>
        </div>
      )}
    </div>
  )
}
