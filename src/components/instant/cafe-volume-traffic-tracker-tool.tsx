'use client'

// Daily Sales Tracker — logs hourly revenue, customers, and items sold in a
// 12-hour grid. Computes averages, busiest hour, exports CSV, prints a chart.
// All math happens in this tab via plain browser APIs.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { downloadBlob } from '@/lib/download'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const HOURS = [8,9,10,11,12,13,14,15,16,17,18,19]

const DEFAULTS = {
  hours: HOURS.map(() => ({ revenue: '', customers: '', items: '' }))
}

export function CafeVolumeTrafficTrackerTool() {
  const [settings, set] = useToolSettings('cafe-volume-traffic-tracker', DEFAULTS)
  const [showChart, setShowChart] = useState(false)

  const updateHour = useCallback((idx: number, field: 'revenue' | 'customers' | 'items', value: string) => {
    const hours = settings.hours.map((h, i) => i === idx ? { ...h, [field]: value } : h)
    set({ hours })
  }, [settings.hours, set])

  const totals = useMemo(() => {
    let revenue = 0, customers = 0, items = 0, busyIdx = -1, busyRev = -1
    settings.hours.forEach((h, i) => {
      const r = parseFloat(h.revenue) || 0
      const c = parseInt(h.customers) || 0
      const it = parseInt(h.items) || 0
      revenue += r; customers += c; items += it
      if (r > busyRev) { busyRev = r; busyIdx = i }
    })
    return { revenue, customers, items, busyIdx, avgTicket: customers > 0 ? revenue / customers : 0 }
  }, [settings.hours])

  const hasData = useMemo(() => settings.hours.some(h => parseFloat(h.revenue) > 0 || parseInt(h.customers) > 0 || parseInt(h.items) > 0), [settings.hours])

  const exportCsv = useCallback(() => {
    if (!hasData) { toast.error('Add at least one hour of data first.'); return }
    const header = 'Hour,Revenue,Customers,Items,Avg Ticket\n'
    const rows = settings.hours.map((h, i) => {
      const r = parseFloat(h.revenue) || 0
      const c = parseInt(h.customers) || 0
      const it = parseInt(h.items) || 0
      const avg = c > 0 ? (r / c).toFixed(2) : '0'
      return `${HOURS[i]}:00,${r.toFixed(2)},${c},${it},${avg}`
    }).join('\n')
    const summary = `\nTOTAL,${totals.revenue.toFixed(2)},${totals.customers},${totals.items},${totals.avgTicket.toFixed(2)}\n`
    const csv = header + rows + summary
    downloadBlob(new Blob([csv], { type: 'text/csv' }), 'daily-sales-summary.csv')
    toast.success('CSV downloaded.')
  }, [hasData, settings.hours, totals])

  const printChart = useCallback(() => {
    if (!hasData) { toast.error('Add at least one hour of data first.'); return }
    setShowChart(true)
    setTimeout(() => window.print(), 100)
  }, [hasData])

  const clearAll = useCallback(() => {
    set({ hours: HOURS.map(() => ({ revenue: '', customers: '', items: '' })) })
    setShowChart(false)
    toast.success('All entries cleared.')
  }, [set])

  const maxRev = Math.max(...settings.hours.map(h => parseFloat(h.revenue) || 0), 1)

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="All entries stay in this browser tab. Nothing is sent anywhere." />

      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] border-collapse text-sm">
          <thead>
            <tr className="border-b">
              <th className="text-left py-2 pr-2 font-medium">Hour</th>
              <th className="text-left py-2 pr-2 font-medium">Revenue ($)</th>
              <th className="text-left py-2 pr-2 font-medium">Customers</th>
              <th className="text-left py-2 pr-2 font-medium">Items</th>
              <th className="text-left py-2 font-medium">Avg Ticket</th>
            </tr>
          </thead>
          <tbody>
            {HOURS.map((hour, i) => {
              const h = settings.hours[i]
              const rev = parseFloat(h.revenue) || 0
              const cust = parseInt(h.customers) || 0
              const avg = cust > 0 ? (rev / cust).toFixed(2) : '—'
              return (
                <tr key={hour} className={`border-b ${i === totals.busyIdx && hasData ? 'bg-muted/50' : ''}`}>
                  <td className="py-2 pr-2 whitespace-nowrap">{hour}:00</td>
                  <td className="py-2 pr-2">
                    <Input
                      type="number"
                      inputMode="decimal"
                      min="0"
                      step="0.01"
                      value={h.revenue}
                      onChange={(e) => updateHour(i, 'revenue', e.target.value)}
                      aria-label={`Revenue at ${hour}:00`}
                      className="min-h-11 w-24"
                    />
                  </td>
                  <td className="py-2 pr-2">
                    <Input
                      type="number"
                      inputMode="numeric"
                      min="0"
                      step="1"
                      value={h.customers}
                      onChange={(e) => updateHour(i, 'customers', e.target.value)}
                      aria-label={`Customers at ${hour}:00`}
                      className="min-h-11 w-20"
                    />
                  </td>
                  <td className="py-2 pr-2">
                    <Input
                      type="number"
                      inputMode="numeric"
                      min="0"
                      step="1"
                      value={h.items}
                      onChange={(e) => updateHour(i, 'items', e.target.value)}
                      aria-label={`Items sold at ${hour}:00`}
                      className="min-h-11 w-20"
                    />
                  </td>
                  <td className="py-2 pr-2 whitespace-nowrap">{avg}</td>
                </tr>
              )
            })}
          </tbody>
          <tfoot>
            <tr className="border-t-2 font-medium">
              <td className="py-2 pr-2">Total</td>
              <td className="py-2 pr-2">${totals.revenue.toFixed(2)}</td>
              <td className="py-2 pr-2">{totals.customers}</td>
              <td className="py-2 pr-2">{totals.items}</td>
              <td className="py-2">${totals.avgTicket.toFixed(2)}</td>
            </tr>
          </tfoot>
        </table>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-md border p-3">
          <p className="text-muted-foreground text-xs">Busiest hour</p>
          <p className="text-lg font-semibold">{totals.busyIdx >= 0 && hasData ? `${HOURS[totals.busyIdx]}:00` : '—'}</p>
        </div>
        <div className="rounded-md border p-3">
          <p className="text-muted-foreground text-xs">Revenue per customer</p>
          <p className="text-lg font-semibold">${totals.avgTicket.toFixed(2)}</p>
        </div>
        <div className="rounded-md border p-3">
          <p className="text-muted-foreground text-xs">Items per customer</p>
          <p className="text-lg font-semibold">{totals.customers > 0 ? (totals.items / totals.customers).toFixed(2) : '—'}</p>
        </div>
      </div>

      {showChart && hasData && (
        <div className="rounded-md border p-4 print:block">
          <h2 className="text-sm font-semibold mb-3">Hourly Revenue</h2>
          <div className="flex items-end gap-1 h-40">
            {settings.hours.map((h, i) => {
              const rev = parseFloat(h.revenue) || 0
              const pct = (rev / maxRev) * 100
              return (
                <div key={HOURS[i]} className="flex-1 flex flex-col items-center gap-1">
                  <div
                    className="w-full rounded-t bg-primary"
                    style={{ height: `${Math.max(pct, 1)}%` }}
                    title={`${HOURS[i]}:00 — $${rev.toFixed(2)}`}
                  />
                  <span className="text-[10px] text-muted-foreground">{HOURS[i]}</span>
                </div>
              )
            })}
          </div>
        </div>
      )}

      <div className="flex flex-wrap gap-3">
        <Button onClick={exportCsv} className="min-h-11">Download CSV</Button>
        <Button onClick={printChart} variant="outline" className="min-h-11">Print Chart</Button>
        <TwoStepClear
          question="Clear all entries?"
          onErase={clearAll}
          trigger="Clear all"
          confirmLabel="Yes, clear"
          keepLabel="Cancel"
        />
      </div>
    </div>
  )
}
