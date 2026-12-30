'use client'

// Harvest Crew Payroll — calculates gross pay, overtime, withholdings, and net pay
// for a harvest crew. Everything runs on this device using plain browser APIs.

import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = { withholdingRate: 15, overtimeThreshold: 40, overtimeMultiplier: 1.5 }

interface Worker {
  id: number
  name: string
  rate: string
  hours: string
  bonusPerBin: string
  bins: string
}

let nextId = 1

const emptyWorker = (): Worker => ({ id: nextId++, name: '', rate: '', hours: '', bonusPerBin: '', bins: '' })

const toNum = (s: string) => {
  const n = parseFloat(s)
  return isNaN(n) ? 0 : n
}

const formatMoney = (n: number) =>
  n.toLocaleString('en-US', { style: 'currency', currency: 'USD' })

function SortButton({ label, k, sortKey, sortDir, onToggle }: { label: string; k: string; sortKey: string; sortDir: 'asc' | 'desc'; onToggle: (key: string) => void }) {
  return (
    <Button variant="ghost" size="sm" className="min-h-11 px-2 text-xs" onClick={() => onToggle(k)}>
      {label}
      {sortKey === k ? (sortDir === 'asc' ? ' ↑' : ' ↓') : ''}
    </Button>
  )
}

export function HarvestCrewPayrollTool() {
  const [workers, setWorkers] = useState<Worker[]>([emptyWorker()])
  const [sortKey, setSortKey] = useState('name')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc')
  const [settings, set] = useToolSettings('harvest-crew-payroll', DEFAULTS)

  const updateWorker = (id: number, patch: Partial<Worker>) => {
    setWorkers((ws) => ws.map((w) => (w.id === id ? { ...w, ...patch } : w)))
  }

  const addWorker = () => {
    setWorkers((ws) => [...ws, emptyWorker()])
  }

  const removeWorker = (id: number) => {
    setWorkers((ws) => {
      const next = ws.filter((w) => w.id !== id)
      return next.length === 0 ? [emptyWorker()] : next
    })
  }

  const clearAll = () => {
    setWorkers([emptyWorker()])
    toast.success('All workers cleared.')
  }

  const rows = useMemo(() => {
    const threshold = toNum(String(settings.overtimeThreshold)) || 40
    const multiplier = toNum(String(settings.overtimeMultiplier)) || 1.5
    const withholding = toNum(String(settings.withholdingRate)) / 100

    return workers.map((w) => {
      const rate = toNum(w.rate)
      const hours = toNum(w.hours)
      const bonusPerBin = toNum(w.bonusPerBin)
      const bins = toNum(w.bins)
      const regularHours = Math.min(hours, threshold)
      const overtimeHours = Math.max(0, hours - threshold)
      const regularPay = regularHours * rate
      const overtimePay = overtimeHours * rate * multiplier
      const bonusPay = bonusPerBin * bins
      const gross = regularPay + overtimePay + bonusPay
      const withheld = gross * withholding
      const net = gross - withheld
      return { ...w, rate, hours, regularPay, overtimePay, bonusPay, gross, withheld, net, valid: w.name.trim() !== '' && hours > 0 && rate > 0 }
    })
  }, [workers, settings])

  const sorted = useMemo(() => {
    const arr = [...rows]
    arr.sort((a, b) => {
      const key = sortKey as keyof typeof a
      const av = typeof a[key] === 'string' ? String(a[key]).toLowerCase() : (a[key] as number)
      const bv = typeof b[key] === 'string' ? String(b[key]).toLowerCase() : (b[key] as number)
      if (av < bv) return sortDir === 'asc' ? -1 : 1
      if (av > bv) return sortDir === 'asc' ? 1 : -1
      return 0
    })
    return arr
  }, [rows, sortKey, sortDir])

  const toggleSort = (key: string) => {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortKey(key)
      setSortDir('asc')
    }
  }

  const totals = useMemo(() => {
    return rows.reduce(
      (acc, r) => ({
        hours: acc.hours + r.hours,
        gross: acc.gross + r.gross,
        withheld: acc.withheld + r.withheld,
        net: acc.net + r.net,
      }),
      { hours: 0, gross: 0, withheld: 0, net: 0 }
    )
  }, [rows])

  const downloadCsv = () => {
    const valid = rows.filter((r) => r.valid)
    if (valid.length === 0) {
      toast.error('Add at least one worker with a name, rate, and hours.')
      return
    }
    const header = ['Name', 'Rate', 'Hours', 'Regular Pay', 'Overtime Pay', 'Bonus', 'Gross', 'Withheld', 'Net']
    const lines = valid.map((r) =>
      [r.name, r.rate.toFixed(2), r.hours.toFixed(2), r.regularPay.toFixed(2), r.overtimePay.toFixed(2), r.bonusPay.toFixed(2), r.gross.toFixed(2), r.withheld.toFixed(2), r.net.toFixed(2)].join(',')
    )
    const csv = [header.join(','), ...lines].join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    downloadBlob(blob, 'harvest-crew-payroll.csv')
    toast.success('Payroll CSV downloaded.')
  }

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All payroll math happens in this tab. No data leaves your device." />

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="withholding">Withholding %</Label>
          <Input id="withholding" type="number" inputMode="decimal" min="0" max="100" className="min-h-11" value={String(settings.withholdingRate)} onChange={(e) => set({ withholdingRate: toNum(e.target.value) })} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="threshold">Overtime threshold (hrs)</Label>
          <Input id="threshold" type="number" inputMode="decimal" min="0" className="min-h-11" value={String(settings.overtimeThreshold)} onChange={(e) => set({ overtimeThreshold: toNum(e.target.value) })} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="multiplier">Overtime multiplier</Label>
          <Input id="multiplier" type="number" inputMode="decimal" min="1" step="0.1" className="min-h-11" value={String(settings.overtimeMultiplier)} onChange={(e) => set({ overtimeMultiplier: toNum(e.target.value) })} />
        </div>
      </div>

      <div className="space-y-3">
        {workers.map((w) => (
          <div key={w.id} className="rounded-lg border p-3 space-y-3">
            <div className="grid gap-2 sm:grid-cols-2">
              <div className="space-y-1">
                <Label htmlFor={`name-${w.id}`}>Worker name</Label>
                <Input id={`name-${w.id}`} className="min-h-11" placeholder="e.g. Maria" value={w.name} onChange={(e) => updateWorker(w.id, { name: e.target.value })} />
              </div>
              <div className="space-y-1">
                <Label htmlFor={`rate-${w.id}`}>Hourly rate ($)</Label>
                <Input id={`rate-${w.id}`} type="number" inputMode="decimal" min="0" step="0.01" className="min-h-11" placeholder="15.00" value={w.rate} onChange={(e) => updateWorker(w.id, { rate: e.target.value })} />
              </div>
            </div>
            <div className="grid gap-2 sm:grid-cols-3">
              <div className="space-y-1">
                <Label htmlFor={`hours-${w.id}`}>Total hours</Label>
                <Input id={`hours-${w.id}`} type="number" inputMode="decimal" min="0" step="0.5" className="min-h-11" placeholder="40" value={w.hours} onChange={(e) => updateWorker(w.id, { hours: e.target.value })} />
              </div>
              <div className="space-y-1">
                <Label htmlFor={`bonus-${w.id}`}>Bonus per bin ($)</Label>
                <Input id={`bonus-${w.id}`} type="number" inputMode="decimal" min="0" step="0.01" className="min-h-11" placeholder="2.50" value={w.bonusPerBin} onChange={(e) => updateWorker(w.id, { bonusPerBin: e.target.value })} />
              </div>
              <div className="space-y-1">
                <Label htmlFor={`bins-${w.id}`}>Bins harvested</Label>
                <Input id={`bins-${w.id}`} type="number" inputMode="numeric" min="0" step="1" className="min-h-11" placeholder="0" value={w.bins} onChange={(e) => updateWorker(w.id, { bins: e.target.value })} />
              </div>
            </div>
            <div className="flex justify-end">
              <Button variant="outline" size="sm" className="min-h-11" onClick={() => removeWorker(w.id)}>Remove</Button>
            </div>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-2">
        <Button className="min-h-11" onClick={addWorker}>Add worker</Button>
        <TwoStepClear question="Clear all workers?" onErase={clearAll} />
      </div>

      {sorted.length > 0 && (
        <div className="rounded-lg border overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead><SortButton label="Name" k="name" sortKey={sortKey} sortDir={sortDir} onToggle={toggleSort} /></TableHead>
                <TableHead><SortButton label="Hours" k="hours" sortKey={sortKey} sortDir={sortDir} onToggle={toggleSort} /></TableHead>
                <TableHead><SortButton label="Gross" k="gross" sortKey={sortKey} sortDir={sortDir} onToggle={toggleSort} /></TableHead>
                <TableHead><SortButton label="Withheld" k="withheld" sortKey={sortKey} sortDir={sortDir} onToggle={toggleSort} /></TableHead>
                <TableHead><SortButton label="Net" k="net" sortKey={sortKey} sortDir={sortDir} onToggle={toggleSort} /></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sorted.map((r) => (
                <TableRow key={r.id}>
                  <TableCell className="font-medium">{r.name || '—'}</TableCell>
                  <TableCell>{r.hours.toFixed(1)}</TableCell>
                  <TableCell>{formatMoney(r.gross)}</TableCell>
                  <TableCell>{formatMoney(r.withheld)}</TableCell>
                  <TableCell className="font-semibold">{formatMoney(r.net)}</TableCell>
                </TableRow>
              ))}
              <TableRow>
                <TableCell className="font-semibold">Totals</TableCell>
                <TableCell className="font-semibold">{totals.hours.toFixed(1)}</TableCell>
                <TableCell className="font-semibold">{formatMoney(totals.gross)}</TableCell>
                <TableCell className="font-semibold">{formatMoney(totals.withheld)}</TableCell>
                <TableCell className="font-semibold">{formatMoney(totals.net)}</TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        <Button variant="outline" className="min-h-11" onClick={downloadCsv}>Download CSV</Button>
      </div>
    </div>
  )
}