'use client'

// Delivery Route Log — logs each delivery stop and builds a running route timeline
// with totals, then exports as CSV. All processing happens in the browser.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Trash2, Plus, Download } from 'lucide-react'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { TwoStepClear } from '@/components/instant/two-step-clear'

interface Stop {
  id: string
  order: number
  address: string
  time: string
  packages: number
  signature: string
  distance: number
}

const DEFAULTS = { avgSpeed: 25 }

function formatDuration(minutes: number): string {
  if (minutes < 60) return `${Math.round(minutes)}m`
  const h = Math.floor(minutes / 60)
  const m = Math.round(minutes % 60)
  return m ? `${h}h ${m}m` : `${h}h`
}

export function DeliveryRouteLogTool() {
  const [stops, setStops] = useState<Stop[]>([])
  const [address, setAddress] = useState('')
  const [time, setTime] = useState('')
  const [packages, setPackages] = useState('')
  const [signature, setSignature] = useState('')
  const [distance, setDistance] = useState('')
  const [settings, set] = useToolSettings('delivery-route-log', DEFAULTS)

  const addStop = useCallback(() => {
    if (!address.trim()) {
      toast.error('Enter an address for the stop.')
      return
    }
    if (!time) {
      toast.error('Pick a time for the stop.')
      return
    }
    const pkg = parseInt(packages, 10)
    if (isNaN(pkg) || pkg < 0) {
      toast.error('Package count must be 0 or more.')
      return
    }
    const dist = parseFloat(distance) || 0
    if (dist < 0) {
      toast.error('Distance cannot be negative.')
      return
    }
    const newStop: Stop = {
      id: crypto.randomUUID(),
      order: stops.length + 1,
      address: address.trim(),
      time,
      packages: pkg,
      signature: signature.trim() || '—',
      distance: dist,
    }
    setStops((prev) => [...prev, newStop])
    setAddress('')
    setTime('')
    setPackages('')
    setSignature('')
    setDistance('')
  }, [address, time, packages, signature, distance, stops.length])

  const removeStop = useCallback((id: string) => {
    setStops((prev) => {
      const filtered = prev.filter((s) => s.id !== id)
      return filtered.map((s, i) => ({ ...s, order: i + 1 }))
    })
  }, [])

  const totalPackages = stops.reduce((sum, s) => sum + s.packages, 0)
  const totalDistance = stops.reduce((sum, s) => sum + s.distance, 0)
  const totalTime = stops.reduce((sum, s, i) => {
    if (i === 0) return sum
    const prev = stops[i - 1]
    const [ph, pm] = prev.time.split(':').map(Number)
    const [h, m] = s.time.split(':').map(Number)
    const diff = (h * 60 + m) - (ph * 60 + pm)
    return sum + (diff > 0 ? diff : 0)
  }, 0)

  const exportCsv = useCallback(() => {
    if (stops.length === 0) {
      toast.error('Add at least one stop first.')
      return
    }
    const header = 'Order,Address,Time,Packages,Signature,Distance (mi)'
    const rows = stops.map((s) =>
      [s.order, `"${s.address.replace(/"/g, '""')}"`, s.time, s.packages, `"${s.signature.replace(/"/g, '""')}"`, s.distance.toFixed(2)].join(',')
    )
    const csv = [header, ...rows].join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const filename = `delivery-route-${new Date().toISOString().slice(0, 10)}.csv`
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = filename
    link.click()
    URL.revokeObjectURL(link.href)
    toast.success('Route log exported as CSV.')
  }, [stops])

  const clearAll = useCallback(() => {
    setStops([])
    setAddress('')
    setTime('')
    setPackages('')
    setSignature('')
    setDistance('')
    toast.success('Route log cleared.')
  }, [])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="All route data stays in this browser tab. Nothing is uploaded." />

      <div className="space-y-4 rounded-lg border border-border p-4">
        <h2 className="text-lg font-semibold">Add Stop</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="stop-address">Address</Label>
            <Input id="stop-address" value={address} onChange={(e) => setAddress(e.target.value)} placeholder="123 Main St" className="min-h-11" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="stop-time">Time</Label>
            <Input id="stop-time" type="time" value={time} onChange={(e) => setTime(e.target.value)} className="min-h-11" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="stop-packages">Packages</Label>
            <Input id="stop-packages" type="number" min="0" value={packages} onChange={(e) => setPackages(e.target.value)} placeholder="0" className="min-h-11" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="stop-distance">Distance from previous (mi)</Label>
            <Input id="stop-distance" type="number" min="0" step="0.1" value={distance} onChange={(e) => setDistance(e.target.value)} placeholder="0.0" className="min-h-11" />
          </div>
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="stop-signature">Signature name</Label>
            <Input id="stop-signature" value={signature} onChange={(e) => setSignature(e.target.value)} placeholder="Customer name" className="min-h-11" />
          </div>
        </div>
        <Button onClick={addStop} className="min-h-11 w-full sm:w-auto">
          <Plus className="mr-2 h-4 w-4" /> Add Stop
        </Button>
      </div>

      {stops.length > 0 && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-md border border-border p-3">
              <p className="text-xs text-muted-foreground">Stops</p>
              <p className="text-2xl font-bold">{stops.length}</p>
            </div>
            <div className="rounded-md border border-border p-3">
              <p className="text-xs text-muted-foreground">Packages</p>
              <p className="text-2xl font-bold">{totalPackages}</p>
            </div>
            <div className="rounded-md border border-border p-3">
              <p className="text-xs text-muted-foreground">Distance</p>
              <p className="text-2xl font-bold">{totalDistance.toFixed(1)} mi</p>
            </div>
            <div className="rounded-md border border-border p-3">
              <p className="text-xs text-muted-foreground">Drive time</p>
              <p className="text-2xl font-bold">{formatDuration(totalTime)}</p>
            </div>
          </div>

          <div className="space-y-2">
            {stops.map((s, i) => (
              <div key={s.id} className="flex items-start gap-3 rounded-md border border-border p-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold">
                  {s.order}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-medium">{s.address}</p>
                  <p className="text-sm text-muted-foreground">
                    {s.time} · {s.packages} pkg · {s.distance.toFixed(1)} mi
                    {i > 0 && ` · ${formatDuration((new Date(`1970-01-01T${s.time}`).getTime() - new Date(`1970-01-01T${stops[i - 1].time}`).getTime()) / 60000)} leg`}
                  </p>
                  <p className="text-sm text-muted-foreground">Signed: {s.signature}</p>
                </div>
                <Button variant="ghost" size="icon" className="min-h-11 min-w-11" onClick={() => removeStop(s.id)} aria-label={`Remove stop ${s.order}`}>
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap gap-3">
            <Button onClick={exportCsv} className="min-h-11">
              <Download className="mr-2 h-4 w-4" /> Export CSV
            </Button>
            <TwoStepClear question="Clear the entire route log?" onErase={clearAll} />
          </div>
        </div>
      )}
    </div>
  )
}
