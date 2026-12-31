'use client'

// Table Wait Time Estimator — estimates host stand wait times from
// occupancy, meal duration, and arrival rate. All math runs on-device.

import { useCallback, useMemo } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  occupiedTables: 8,
  mealMinutes: 45,
  partiesPerHour: 12,
  partySize: 2,
  serviceCutoff: 21
}

export function TableWaitTimeEstimatorTool() {
  const [settings, set] = useToolSettings('table-wait-time-estimator', DEFAULTS)

  const setNum = useCallback((key: string, value: number) => {
    const clamped = Math.max(0, Math.min(value, key === 'mealMinutes' ? 180 : 100))
    set({ [key]: clamped })
  }, [set])

  const result = useMemo(() => {
    const { occupiedTables, mealMinutes, partiesPerHour, partySize, serviceCutoff } = settings
    const totalTables = Math.max(10, occupiedTables + 5)
    const freeTables = Math.max(0, totalTables - occupiedTables)
    const turnoverPerHour = 60 / Math.max(1, mealMinutes)
    const tablesFreedPerHour = occupiedTables * turnoverPerHour
    const arrivalRatePerHour = Math.max(0, partiesPerHour)
    const netThroughput = Math.max(0, tablesFreedPerHour - arrivalRatePerHour)
    const waitMinutes = freeTables > 0 ? 0 : Math.round((partySize / Math.max(0.5, netThroughput)) * 60)
    const nextTableMinutes = Math.round(60 / Math.max(0.5, tablesFreedPerHour))
    return { waitMinutes, nextTableMinutes, freeTables, totalTables }
  }, [settings])

  const forecast = useMemo(() => {
    const rows: { hour: number; label: string; wait: number }[] = []
    const now = new Date()
    for (let i = 0; i < 6; i++) {
      const hour = (now.getHours() + i) % 24
      const isAfterCutoff = hour >= settings.serviceCutoff || hour < 8
      const wait = isAfterCutoff ? 0 : Math.max(0, result.waitMinutes - i * 5)
      rows.push({
        hour,
        label: `${String(hour).padStart(2, '0')}:00`,
        wait: isAfterCutoff ? 0 : wait
      })
    }
    return rows
  }, [result.waitMinutes, settings.serviceCutoff])

  const copySummary = useCallback(() => {
    const text = `Estimated wait: ${result.waitMinutes} min | Next table frees in ~${result.nextTableMinutes} min | Free tables: ${result.freeTables}/${result.totalTables}`
    copyWithFeedback(text)
  }, [result])

  const validate = useCallback(() => {
    if (settings.occupiedTables < 0 || settings.mealMinutes <= 0 || settings.partiesPerHour < 0) {
      toast.error('Please enter valid non-negative numbers.')
      return false
    }
    return true
  }, [settings])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All wait-time math runs in this browser tab — nothing is sent to a server." />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="occupied">Occupied tables</Label>
          <Input
            id="occupied"
            type="number"
            min={0}
            value={settings.occupiedTables}
            onChange={(e) => setNum('occupiedTables', Number(e.target.value))}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="meal">Average meal duration (min)</Label>
          <Input
            id="meal"
            type="number"
            min={1}
            value={settings.mealMinutes}
            onChange={(e) => setNum('mealMinutes', Number(e.target.value))}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="arrival">Parties per hour</Label>
          <Input
            id="arrival"
            type="number"
            min={0}
            value={settings.partiesPerHour}
            onChange={(e) => setNum('partiesPerHour', Number(e.target.value))}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label>Party size: {settings.partySize}</Label>
          <Slider
            min={1}
            max={12}
            step={1}
            value={[settings.partySize]}
            onValueChange={(v) => set({ partySize: v[0] })}
            className="py-4"
          />
        </div>
        <div className="space-y-2">
          <Label>Service cutoff: {settings.serviceCutoff}:00</Label>
          <Slider
            min={16}
            max={23}
            step={1}
            value={[settings.serviceCutoff]}
            onValueChange={(v) => set({ serviceCutoff: v[0] })}
            className="py-4"
          />
        </div>
      </div>

      <Button onClick={() => { if (validate()) copySummary() }} className="min-h-11 w-full sm:w-auto">
        Copy Summary
      </Button>

      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Estimated Wait</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-baseline gap-2">
              <span className="text-4xl font-bold">{result.waitMinutes}</span>
              <span className="text-muted-foreground">minutes</span>
            </div>
            <p className="mt-2 text-sm text-muted-foreground">
              Next table frees in ~{result.nextTableMinutes} min · {result.freeTables} free of {result.totalTables} tables
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Host Stand Status</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              <Badge variant="secondary">{result.freeTables} free</Badge>
              <Badge variant="secondary">{settings.occupiedTables} occupied</Badge>
              <Badge variant="outline">{settings.partiesPerHour}/hr arrival</Badge>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">6-Hour Forecast</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Hour</TableHead>
                <TableHead>Est. wait (min)</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {forecast.map((row) => (
                <TableRow key={row.hour}>
                  <TableCell>{row.label}</TableCell>
                  <TableCell>{row.wait}</TableCell>
                  <TableCell>
                    {row.wait === 0 ? (
                      <Badge variant="outline">No wait</Badge>
                    ) : row.wait > 20 ? (
                      <Badge>Long wait</Badge>
                    ) : (
                      <Badge variant="secondary">Short wait</Badge>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
