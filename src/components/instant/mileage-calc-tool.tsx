'use client'

// Mileage Calculator — tracks real fuel efficiency from fill-up records.
// All computation happens in this tab; nothing is sent to any server.

import { useCallback, useState } from 'react'
import { Car, Copy, Download, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

interface FillRecord {
  id: number
  odometer: number
  fuel: number
  cost: number
}

export function MileageCalcTool() {
  const settings = useToolSettings('sow-mileage-calc-settings-v1', {
    unit: 'mpg',
    records: [] as FillRecord[],
    nextId: 1,
  })

  const [odometer, setOdometer] = useState('')
  const [fuel, setFuel] = useState('')
  const [cost, setCost] = useState('')

  const records: FillRecord[] = settings.records
  const unit = settings.unit
  const nextId = settings.nextId

  const addRecord = useCallback(() => {
    const odo = parseFloat(odometer)
    const fuelVal = parseFloat(fuel)
    const costVal = parseFloat(cost)

    if (isNaN(odo) || odo < 0) {
      toast.error('Enter a valid odometer reading.')
      return
    }
    if (isNaN(fuelVal) || fuelVal <= 0) {
      toast.error('Enter fuel added (greater than zero).')
      return
    }
    if (isNaN(costVal) || costVal < 0) {
      toast.error('Enter a valid cost.')
      return
    }

    const last = records[records.length - 1]
    if (last && odo <= last.odometer) {
      toast.error('Odometer must be greater than the previous fill.')
      return
    }

    const newRecord: FillRecord = { id: nextId, odometer: odo, fuel: fuelVal, cost: costVal }
    settings.set({ ...settings, records: [...records, newRecord], nextId: nextId + 1 })
    setOdometer('')
    setFuel('')
    setCost('')
    toast.success('Fill-up added.')
  }, [odometer, fuel, cost, records, nextId, settings])

  const removeRecord = useCallback((id: number) => {
    settings.set({ ...settings, records: records.filter(r => r.id !== id) })
  }, [records, settings])

  const clearAll = useCallback(() => {
    settings.set({ ...settings, records: [], nextId: 1 })
    toast.success('All records cleared.')
  }, [settings])

  const calculate = useCallback(() => {
    if (records.length < 2) {
      toast.error('Add at least two fill-ups to calculate mileage.')
      return null
    }

    let totalDistance = 0
    let totalFuel = 0
    let totalCost = 0

    for (let i = 1; i < records.length; i++) {
      const distance = records[i].odometer - records[i - 1].odometer
      if (distance > 0) {
        totalDistance += distance
        totalFuel += records[i].fuel
        totalCost += records[i].cost
      }
    }

    if (totalDistance <= 0 || totalFuel <= 0) {
      toast.error('Not enough valid data between fills.')
      return null
    }

    const efficiency = unit === 'mpg'
      ? totalDistance / totalFuel
      : (totalFuel / totalDistance) * 100

    const costPerUnit = unit === 'mpg'
      ? totalCost / totalDistance
      : totalCost / totalDistance

    return {
      totalDistance,
      totalFuel,
      totalCost,
      efficiency,
      costPerUnit,
    }
  }, [records, unit])

  const result = calculate()

  const downloadCSV = useCallback(() => {
    const header = 'Odometer,Fuel,Cost'
    const rows = records.map(r => `${r.odometer},${r.fuel},${r.cost}`).join('\n')
    const csv = `${header}\n${rows}`
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
    downloadBlob(blob, safeFilename('mileage-records.csv'))
  }, [records])

  const resultText = result
    ? unit === 'mpg'
      ? `${result.efficiency.toFixed(1)} mpg · $${result.costPerUnit.toFixed(2)}/mi`
      : `${result.efficiency.toFixed(1)} L/100km · $${result.costPerUnit.toFixed(2)}/km`
    : ''

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Your fill records stay in this browser. Nothing is uploaded." />

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Car className="h-4 w-4" /> Fill-Up Entry
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-2">
              <Label htmlFor="odometer">Odometer</Label>
              <Input
                id="odometer"
                type="number"
                inputMode="decimal"
                placeholder="e.g. 45000"
                value={odometer}
                onChange={e => setOdometer(e.target.value)}
                className="min-h-11"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="fuel">Fuel Added</Label>
              <Input
                id="fuel"
                type="number"
                inputMode="decimal"
                placeholder="gallons or liters"
                value={fuel}
                onChange={e => setFuel(e.target.value)}
                className="min-h-11"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="cost">Cost</Label>
              <Input
                id="cost"
                type="number"
                inputMode="decimal"
                placeholder="$ amount"
                value={cost}
                onChange={e => setCost(e.target.value)}
                className="min-h-11"
              />
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button onClick={addRecord} className="min-h-11">
              <Plus className="h-4 w-4" /> Add Fill-Up
            </Button>
            <Button variant="outline" onClick={clearAll} className="min-h-11" disabled={records.length === 0}>
              <Trash2 className="h-4 w-4" /> Clear All
            </Button>
          </div>
        </CardContent>
      </Card>

      {result && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Badge variant="secondary" className="min-h-11 flex items-center gap-2">
                <span className="text-lg font-bold">{result.efficiency.toFixed(1)}</span>
                <span className="text-sm">{unit === 'mpg' ? 'mpg' : 'L/100km'}</span>
              </Badge>
              <Badge variant="outline" className="min-h-11 flex items-center gap-2">
                <span className="text-lg font-bold">${result.costPerUnit.toFixed(2)}</span>
                <span className="text-sm">{unit === 'mpg' ? '/mi' : '/km'}</span>
              </Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-3 gap-2 text-center text-sm">
              <div className="rounded-md border p-2">
                <div className="text-muted-foreground">Distance</div>
                <div className="font-semibold">{result.totalDistance.toFixed(0)}</div>
              </div>
              <div className="rounded-md border p-2">
                <div className="text-muted-foreground">Fuel</div>
                <div className="font-semibold">{result.totalFuel.toFixed(1)}</div>
              </div>
              <div className="rounded-md border p-2">
                <div className="text-muted-foreground">Cost</div>
                <div className="font-semibold">${result.totalCost.toFixed(2)}</div>
              </div>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" className="min-h-11 flex-1" onClick={() => copyWithFeedback(resultText)}>
                <Copy className="h-4 w-4" /> Copy
              </Button>
              <Button variant="outline" size="sm" className="min-h-11 flex-1" onClick={downloadCSV}>
                <Download className="h-4 w-4" /> CSV
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Fill History</CardTitle>
        </CardHeader>
        <CardContent>
          {records.length === 0 ? (
            <p className="text-sm text-muted-foreground">No fill-ups recorded yet.</p>
          ) : (
            <div className="space-y-2">
              {records.map((r, i) => (
                <div key={r.id} className="flex items-center gap-3 rounded-md border p-3 text-sm">
                  <span className="w-6 text-muted-foreground">{i + 1}</span>
                  <span className="flex-1">
                    <span className="font-medium">{r.odometer.toFixed(0)}</span>
                    <span className="text-muted-foreground"> mi</span>
                  </span>
                  <span className="w-20 text-right">{r.fuel.toFixed(1)}</span>
                  <span className="w-20 text-right">${r.cost.toFixed(2)}</span>
                  <Button variant="ghost" size="sm" onClick={() => removeRecord(r.id)} className="min-h-11 h-11 w-11 p-0">
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Separator />
      <p className="text-xs text-muted-foreground">
        Results use all consecutive fill pairs. Records are stored locally in this browser.
      </p>
    </div>
  )
}
