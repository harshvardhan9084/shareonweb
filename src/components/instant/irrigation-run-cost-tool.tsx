'use client'

// Irrigation Run Cost — calculates water volume, pump energy, and dollar cost
// per irrigation run. All math happens in the browser; no data ever leaves
// this tab.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Copy, Download } from 'lucide-react'
import { copyWithFeedback, PrivacyStrip, safeFilename } from '@/components/instant/instant-kit'
import { downloadBlob } from '@/lib/download'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  flow: 15,
  pressure: 40,
  rate: 0.15,
  hours: 1,
}

type Session = { flow: number; pressure: number; hours: number; cost: number; energy: number; volume: number }

export function IrrigationRunCostTool() {
  const [settings, set] = useToolSettings('irrigation-run-cost', DEFAULTS)
  const [sessions, setSessions] = useState<Session[]>([])

  const flow = Number(settings.flow) || 0
  const pressure = Number(settings.pressure) || 0
  const rate = Number(settings.rate) || 0
  const hours = Number(settings.hours) || 0

  const volume = flow * 60 * hours
  const energy = flow * pressure * 0.000746 * hours
  const cost = energy * rate

  const addSession = useCallback(() => {
    if (!flow || !pressure || !rate || !hours) {
      toast.error('Fill in all inputs first.')
      return
    }
    setSessions((prev) => [
      ...prev,
      { flow, pressure, hours, cost, energy, volume },
    ])
    toast.success('Session added to table.')
  }, [flow, pressure, rate, hours, cost, energy, volume])

  const clearSessions = useCallback(() => {
    setSessions([])
    toast.success('All sessions cleared.')
  }, [])

  const totalCost = sessions.reduce((sum, s) => sum + s.cost, 0)
  const totalVolume = sessions.reduce((sum, s) => sum + s.volume, 0)
  const totalEnergy = sessions.reduce((sum, s) => sum + s.energy, 0)

  const exportCsv = useCallback(() => {
    if (sessions.length === 0) {
      toast.error('Add at least one session first.')
      return
    }
    const header = 'Flow (gal/min),Pressure (psi),Duration (hr),Volume (gal),Energy (kWh),Cost ($)'
    const rows = sessions.map((s) =>
      [s.flow, s.pressure, s.hours, s.volume.toFixed(1), s.energy.toFixed(2), s.cost.toFixed(2)].join(',')
    )
    const csv = [header, ...rows].join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    downloadBlob(blob, safeFilename('irrigation-run-cost.csv'))
  }, [sessions])

  const copySummary = useCallback(() => {
    const text = `Irrigation Run Summary\nWater Volume: ${volume.toFixed(0)} gal\nEnergy Use: ${energy.toFixed(2)} kWh\nCost per Run: $${cost.toFixed(2)}`
    copyWithFeedback(text)
  }, [volume, energy, cost])

  const inputCls = 'min-h-11'

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="All calculations happen in this tab — nothing is sent anywhere." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="flow">Pump flow rate (gal/min)</Label>
          <Input id="flow" type="number" min="0" step="0.1" value={settings.flow} className={inputCls} onChange={(e) => set({ flow: Number(e.target.value) })} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="pressure">System pressure (psi)</Label>
          <Input id="pressure" type="number" min="0" step="1" value={settings.pressure} className={inputCls} onChange={(e) => set({ pressure: Number(e.target.value) })} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="rate">Cost per kWh ($)</Label>
          <Input id="rate" type="number" min="0" step="0.01" value={settings.rate} className={inputCls} onChange={(e) => set({ rate: Number(e.target.value) })} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="hours">Run duration (hours)</Label>
          <Input id="hours" type="number" min="0" step="0.25" value={settings.hours} className={inputCls} onChange={(e) => set({ hours: Number(e.target.value) })} />
        </div>
      </div>

      <div className="rounded-lg border bg-card p-4">
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <p className="text-sm text-muted-foreground">Water volume</p>
            <p className="text-2xl font-semibold">{volume.toFixed(0)} <span className="text-sm font-normal text-muted-foreground">gal</span></p>
          </div>
          <div>
            <p className="text-sm text-muted-foreground">Energy use</p>
            <p className="text-2xl font-semibold">{energy.toFixed(2)} <span className="text-sm font-normal text-muted-foreground">kWh</span></p>
          </div>
          <div>
            <p className="text-sm text-muted-foreground">Cost per run</p>
            <p className="text-2xl font-semibold">${cost.toFixed(2)}</p>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button onClick={addSession} className="min-h-11">Add session</Button>
          <Button variant="outline" onClick={copySummary} className="min-h-11"><Copy className="mr-2 h-4 w-4" />Copy summary</Button>
          <Button variant="outline" onClick={exportCsv} className="min-h-11"><Download className="mr-2 h-4 w-4" />Export CSV</Button>
          <TwoStepClear onErase={clearSessions} question="Clear all sessions?" confirmLabel="Clear" keepLabel="Cancel" />
        </div>
      </div>

      {sessions.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-lg font-medium">Session history</h3>
          <div className="rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Flow</TableHead>
                  <TableHead>Pressure</TableHead>
                  <TableHead>Hours</TableHead>
                  <TableHead>Volume</TableHead>
                  <TableHead>Energy</TableHead>
                  <TableHead>Cost</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sessions.map((s, i) => (
                  <TableRow key={i}>
                    <TableCell>{s.flow} gpm</TableCell>
                    <TableCell>{s.pressure} psi</TableCell>
                    <TableCell>{s.hours} hr</TableCell>
                    <TableCell>{s.volume.toFixed(0)} gal</TableCell>
                    <TableCell>{s.energy.toFixed(2)} kWh</TableCell>
                    <TableCell>${s.cost.toFixed(2)}</TableCell>
                  </TableRow>
                ))}
                <TableRow className="font-semibold">
                  <TableCell colSpan={3}>Total</TableCell>
                  <TableCell>{totalVolume.toFixed(0)} gal</TableCell>
                  <TableCell>{totalEnergy.toFixed(2)} kWh</TableCell>
                  <TableCell>${totalCost.toFixed(2)}</TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </div>
        </div>
      )}
    </div>
  )
}
