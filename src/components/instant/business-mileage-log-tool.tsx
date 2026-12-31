'use client'

// Business Mileage Log — record trips, track miles and deductions, export CSV or print a monthly summary.
// Everything runs in the browser; no data leaves this device.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger } from '@/components/ui/select'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { downloadBlob, safeFilename } from '@/lib/download'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { TwoStepClear } from '@/components/instant/two-step-clear'

interface Trip {
  id: string
  date: string
  start: number
  end: number
  purpose: string
  destination: string
}

const DEFAULTS = { rate: 0.67 }

const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December']

export function BusinessMileageLogTool() {
  const [settings, set] = useToolSettings('business-mileage-log', DEFAULTS)
  const [trips, setTrips] = useState<Trip[]>([])
  const [date, setDate] = useState('')
  const [start, setStart] = useState('')
  const [end, setEnd] = useState('')
  const [purpose, setPurpose] = useState('')
  const [destination, setDestination] = useState('')
  const [monthFilter, setMonthFilter] = useState('all')

  const filteredTrips = useMemo(() => {
    if (monthFilter === 'all') return trips
    return trips.filter(t => t.date.slice(0, 7) === monthFilter)
  }, [trips, monthFilter])

  const totalMiles = useMemo(() => filteredTrips.reduce((sum, t) => sum + (t.end - t.start), 0), [filteredTrips])
  const totalDeduction = useMemo(() => totalMiles * settings.rate, [totalMiles, settings.rate])

  const addTrip = useCallback(() => {
    if (!date) { toast.error('Pick a date for the trip.'); return }
    const s = Number(start)
    const e = Number(end)
    if (!start || !end || isNaN(s) || isNaN(e)) { toast.error('Enter valid odometer readings.'); return }
    if (e < s) { toast.error('Ending odometer must be greater than starting.'); return }
    if (!purpose.trim()) { toast.error('Enter a purpose for the trip.'); return }
    if (!destination.trim()) { toast.error('Enter a destination.'); return }
    const trip: Trip = { id: crypto.randomUUID(), date, start: s, end: e, purpose: purpose.trim(), destination: destination.trim() }
    setTrips(prev => [...prev, trip])
    setStart(''); setEnd(''); setPurpose(''); setDestination('')
    toast.success('Trip added.')
  }, [date, start, end, purpose, destination])

  const removeTrip = useCallback((id: string) => {
    setTrips(prev => prev.filter(t => t.id !== id))
  }, [])

  const exportCSV = useCallback(() => {
    if (trips.length === 0) { toast.error('No trips to export yet.'); return }
    const header = 'Date,Start Odometer,End Odometer,Miles,Purpose,Destination\n'
    const rows = trips.map(t => `${t.date},${t.start},${t.end},${t.end - t.start},"${t.purpose.replace(/"/g, '""')}","${t.destination.replace(/"/g, '""')}"`).join('\n')
    const csv = header + rows + `\nTotal Miles,${trips.reduce((s,t)=>s+(t.end-t.start),0)}\n`
    downloadBlob(new Blob([csv], { type: 'text/csv' }), safeFilename('business-mileage-log.csv'))
    toast.success('CSV downloaded.')
  }, [trips])

  const printSummary = useCallback(() => {
    if (filteredTrips.length === 0) { toast.error('No trips in this month to print.'); return }
    const win = window.open('', '_blank')
    if (!win) { toast.error('Pop-up blocked. Allow pop-ups to print.'); return }
    const monthLabel = monthFilter === 'all' ? 'All Months' : `${MONTHS[Number(monthFilter.slice(5)) - 1]} ${monthFilter.slice(0,4)}`
    win.document.write(`<!doctype html><html><head><title>Mileage Summary</title><style>body{font-family:system-ui,sans-serif;padding:40px;color:#111}h1{font-size:24px;margin-bottom:4px}p{color:#555;margin:0 0 20px}table{width:100%;border-collapse:collapse}th,td{text-align:left;padding:8px 12px;border-bottom:1px solid #ddd}th{background:#f3f4f6}.total{font-weight:bold;background:#f9fafb}@media print{body{padding:0}}</style></head><body><h1>Business Mileage Summary</h1><p>${monthLabel}</p><table><thead><tr><th>Date</th><th>Miles</th><th>Purpose</th><th>Destination</th></tr></thead><tbody>`)
    filteredTrips.forEach(t => {
      win.document.write(`<tr><td>${t.date}</td><td>${t.end - t.start}</td><td>${t.purpose}</td><td>${t.destination}</td></tr>`)
    })
    win.document.write(`<tr class="total"><td>Total Miles</td><td>${totalMiles}</td><td></td><td></td></tr><tr class="total"><td>Deduction @ $${settings.rate.toFixed(2)}/mi</td><td>$${totalDeduction.toFixed(2)}</td><td></td><td></td></tr></tbody></table><script>window.onload=()=>setTimeout(()=>window.print(),200)</script></body></html>`)
    win.document.close()
  }, [filteredTrips, totalMiles, totalDeduction, settings.rate, monthFilter])

  const monthOptions = useMemo(() => {
    const months = new Set(trips.map(t => t.date.slice(0, 7)))
    return Array.from(months).sort().reverse()
  }, [trips])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Your trips and settings stay on this device; nothing is uploaded." />

      <Card className="p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <Label htmlFor="rate">IRS rate ($/mile)</Label>
            <Input id="rate" type="number" min="0" step="0.01" value={settings.rate} onChange={e => set({ rate: Number(e.target.value) })} className="min-h-11 w-32" />
          </div>
          <Badge variant="outline" className="text-sm">${totalDeduction.toFixed(2)} deductible</Badge>
        </div>
        <Separator />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="space-y-2">
            <Label htmlFor="trip-date">Date</Label>
            <Input id="trip-date" type="date" value={date} onChange={e => setDate(e.target.value)} className="min-h-11" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="trip-start">Starting odometer</Label>
            <Input id="trip-start" type="number" min="0" placeholder="e.g. 45210" value={start} onChange={e => setStart(e.target.value)} className="min-h-11" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="trip-end">Ending odometer</Label>
            <Input id="trip-end" type="number" min="0" placeholder="e.g. 45284" value={end} onChange={e => setEnd(e.target.value)} className="min-h-11" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="trip-purpose">Purpose</Label>
            <Input id="trip-purpose" placeholder="Client meeting" value={purpose} onChange={e => setPurpose(e.target.value)} className="min-h-11" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="trip-destination">Destination</Label>
            <Input id="trip-destination" placeholder="Downtown office" value={destination} onChange={e => setDestination(e.target.value)} className="min-h-11" />
          </div>
          <div className="flex items-end">
            <Button onClick={addTrip} className="min-h-11 w-full">Add trip</Button>
          </div>
        </div>
      </Card>

      <Card className="p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">Trip log</h2>
          <div className="flex items-center gap-2">
            <Select value={monthFilter} onValueChange={setMonthFilter}>
              <SelectTrigger id="month-filter" className="min-h-11 w-40">
                <span>{monthFilter === 'all' ? 'All months' : `${MONTHS[Number(monthFilter.slice(5)) - 1]} ${monthFilter.slice(0,4)}`}</span>
              </SelectTrigger>
            </Select>
            <Button variant="outline" size="sm" onClick={exportCSV} className="min-h-11">Export CSV</Button>
            <Button variant="outline" size="sm" onClick={printSummary} className="min-h-11">Print summary</Button>
            <TwoStepClear question="Clear all trips?" onErase={() => setTrips([])} />
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="rounded-lg border bg-background p-3">
            <p className="text-sm text-muted-foreground">Trips</p>
            <p className="text-2xl font-bold">{filteredTrips.length}</p>
          </div>
          <div className="rounded-lg border bg-background p-3">
            <p className="text-sm text-muted-foreground">Miles</p>
            <p className="text-2xl font-bold">{totalMiles.toFixed(1)}</p>
          </div>
          <div className="rounded-lg border bg-background p-3">
            <p className="text-sm text-muted-foreground">Deduction</p>
            <p className="text-2xl font-bold">${totalDeduction.toFixed(2)}</p>
          </div>
          <div className="rounded-lg border bg-background p-3">
            <p className="text-sm text-muted-foreground">Rate</p>
            <p className="text-2xl font-bold">${settings.rate.toFixed(2)}</p>
          </div>
        </div>

        {filteredTrips.length === 0 ? (
          <p className="text-center text-muted-foreground py-8">No trips yet. Add your first trip above.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="text-left font-medium py-2 pr-4">Date</th>
                  <th className="text-left font-medium py-2 pr-4">Start</th>
                  <th className="text-left font-medium py-2 pr-4">End</th>
                  <th className="text-left font-medium py-2 pr-4">Miles</th>
                  <th className="text-left font-medium py-2 pr-4">Purpose</th>
                  <th className="text-left font-medium py-2 pr-4">Destination</th>
                  <th className="text-right font-medium py-2"></th>
                </tr>
              </thead>
              <tbody>
                {filteredTrips.map(trip => (
                  <tr key={trip.id} className="border-b">
                    <td className="py-2 pr-4">{trip.date}</td>
                    <td className="py-2 pr-4">{trip.start}</td>
                    <td className="py-2 pr-4">{trip.end}</td>
                    <td className="py-2 pr-4 font-medium">{trip.end - trip.start}</td>
                    <td className="py-2 pr-4">{trip.purpose}</td>
                    <td className="py-2 pr-4">{trip.destination}</td>
                    <td className="py-2 text-right">
                      <Button variant="ghost" size="sm" onClick={() => removeTrip(trip.id)} className="min-h-11 min-w-11" aria-label={`Remove trip on ${trip.date}`}>
                        ✕
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  )
}