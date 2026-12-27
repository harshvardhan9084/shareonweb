'use client'

// Suspension Sag Setup — computes target sag distance and starting spring rate / air pressure.
// All calculations happen locally in the browser; nothing is uploaded.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = {
  frontSag: '25',
  rearSag: '30',
  springType: 'coil',
}

export function BikeSuspensionSagSetupTool() {
  const [settings, set] = useToolSettings('bike-suspension-sag-setup', DEFAULTS)
  const [riderWeight, setRiderWeight] = useState('')
  const [bikeWeight, setBikeWeight] = useState('')
  const [result, setResult] = useState<{ frontSagMm: string; rearSagMm: string; frontRate: string; rearRate: string } | null>(null)

  const compute = useCallback(() => {
    const rider = parseFloat(riderWeight)
    const bike = parseFloat(bikeWeight)
    if (!rider || rider <= 0 || !bike || bike <= 0) {
      toast.error('Enter valid rider and bike weights.')
      return
    }
    const total = rider + bike
    const frontPct = parseFloat(settings.frontSag) / 100
    const rearPct = parseFloat(settings.rearSag) / 100
    if (!frontPct || frontPct <= 0 || !rearPct || rearPct <= 0) {
      toast.error('Sag percentages must be positive numbers.')
      return
    }
    const frontSagMm = total * frontPct * 10
    const rearSagMm = total * rearPct * 10
    let frontRate = ''
    let rearRate = ''
    if (settings.springType === 'coil') {
      frontRate = (total * 0.045).toFixed(1)
      rearRate = (total * 0.055).toFixed(1)
    } else {
      frontRate = (total * 0.18).toFixed(0)
      rearRate = (total * 0.22).toFixed(0)
    }
    setResult({ frontSagMm: frontSagMm.toFixed(1), rearSagMm: rearSagMm.toFixed(1), frontRate, rearRate })
  }, [riderWeight, bikeWeight, settings])

  const downloadLog = useCallback(() => {
    if (!result) return
    const text = `Suspension Sag Setup Log\nDate: ${new Date().toLocaleDateString()}\n\nRider weight: ${riderWeight} kg\nBike weight: ${bikeWeight} kg\nTotal weight: ${(parseFloat(riderWeight) + parseFloat(bikeWeight)).toFixed(1)} kg\n\nFront sag target: ${result.frontSagMm} mm (${settings.frontSag}%)\nRear sag target: ${result.rearSagMm} mm (${settings.rearSag}%)\n\nSpring type: ${settings.springType}\nFront starting point: ${result.frontRate} ${settings.springType === 'coil' ? 'lb/in' : 'psi'}\nRear starting point: ${result.rearRate} ${settings.springType === 'coil' ? 'lb/in' : 'psi'}\n\nMeasuring routine:\n1. Set sag to zero (fully extended).\n2. Sit in riding position with full gear.\n3. Measure distance from seal to a fixed point.\n4. Get off the bike and measure again.\n5. The difference is your sag.\n6. Adjust until it matches the target.\n`
    downloadBlob(new Blob([text], { type: 'text/plain' }), 'suspension-sag-setup-log.txt')
  }, [result, riderWeight, bikeWeight, settings])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All calculations run in this tab on your device. Nothing leaves your browser." />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="rider-weight">Total rider weight (kg, with gear)</Label>
          <Input id="rider-weight" type="number" inputMode="decimal" placeholder="e.g. 85" value={riderWeight} onChange={(e) => setRiderWeight(e.target.value)} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="bike-weight">Bike weight (kg)</Label>
          <Input id="bike-weight" type="number" inputMode="decimal" placeholder="e.g. 13" value={bikeWeight} onChange={(e) => setBikeWeight(e.target.value)} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="front-sag">Front sag (%)</Label>
          <Input id="front-sag" type="number" inputMode="decimal" value={settings.frontSag} onChange={(e) => set({ frontSag: e.target.value })} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="rear-sag">Rear sag (%)</Label>
          <Input id="rear-sag" type="number" inputMode="decimal" value={settings.rearSag} onChange={(e) => set({ rearSag: e.target.value })} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="spring-type">Spring type</Label>
          <Select value={settings.springType} onValueChange={(v) => set({ springType: v })}>
            <SelectTrigger id="spring-type" className="min-h-11">
              <span>{settings.springType === 'coil' ? 'Coil' : 'Air'}</span>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="coil">Coil</SelectItem>
              <SelectItem value="air">Air</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
      <Button onClick={compute} className="min-h-11 w-full sm:w-auto">Calculate sag</Button>
      {result && (
        <div className="space-y-4 rounded-md border bg-background p-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <p className="text-sm font-medium text-muted-foreground">Front target sag</p>
              <p className="text-2xl font-bold">{result.frontSagMm} mm</p>
              <p className="text-sm text-muted-foreground">Starting point: {result.frontRate} {settings.springType === 'coil' ? 'lb/in' : 'psi'}</p>
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">Rear target sag</p>
              <p className="text-2xl font-bold">{result.rearSagMm} mm</p>
              <p className="text-sm text-muted-foreground">Starting point: {result.rearRate} {settings.springType === 'coil' ? 'lb/in' : 'psi'}</p>
            </div>
          </div>
          <div className="space-y-2 rounded-md bg-muted p-3 text-sm">
            <p className="font-semibold">Measuring routine</p>
            <ol className="list-inside list-decimal space-y-1">
              <li>Set suspension to fully extended (sag zero).</li>
              <li>Sit on the bike in riding position with full gear.</li>
              <li>Measure from the seal to a fixed point on the fork or shock.</li>
              <li>Get off the bike carefully without moving the suspension.</li>
              <li>Measure again — the difference is your sag.</li>
              <li>Adjust preload or pressure until it matches the target.</li>
            </ol>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button variant="outline" className="min-h-11 flex-1" onClick={downloadLog}>Download setup log</Button>
            <Button variant="outline" className="min-h-11 flex-1" onClick={() => copyWithFeedback(`Front sag: ${result.frontSagMm} mm, Rear sag: ${result.rearSagMm} mm`)}>Copy results</Button>
          </div>
        </div>
      )}
    </div>
  )
}
