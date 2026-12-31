'use client'

// Nursing Unit Census Tracker — computes occupancy, projected end-of-shift census,
// and staffing ratio live on-device. No data leaves this tab.

import { useCallback, useMemo } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { AlertTriangle, Download } from 'lucide-react'
import { downloadBlob, copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  beds: '30',
  currentCensus: '24',
  admits: '3',
  discharges: '2',
  transfers: '1',
  nurses: '5',
}

export function NursingUnitCensusTrackerTool() {
  const [settings, set] = useToolSettings('nursing-unit-census-tracker', DEFAULTS)

  const nums = useMemo(() => ({
    beds: Math.max(0, Number(settings.beds) || 0),
    currentCensus: Math.max(0, Number(settings.currentCensus) || 0),
    admits: Math.max(0, Number(settings.admits) || 0),
    discharges: Math.max(0, Number(settings.discharges) || 0),
    transfers: Math.max(0, Number(settings.transfers) || 0),
    nurses: Math.max(0, Number(settings.nurses) || 0),
  }), [settings])

  const projected = nums.currentCensus + nums.admits - nums.discharges + nums.transfers
  const occupancy = nums.beds > 0 ? (projected / nums.beds) * 100 : 0
  const overflow = occupancy > 100
  const ratio = nums.nurses > 0 ? projected / nums.nurses : 0

  const setField = useCallback((field: string, value: string) => {
    set({ [field]: value })
  }, [set])

  const downloadCsv = useCallback(() => {
    const header = 'Metric,Value'
    const rows = [
      ['Beds in unit', nums.beds],
      ['Current patient count', nums.currentCensus],
      ['Admits', nums.admits],
      ['Discharges', nums.discharges],
      ['Transfers', nums.transfers],
      ['Nurses on shift', nums.nurses],
      ['Projected end-of-shift census', projected],
      ['Occupancy %', occupancy.toFixed(1)],
      ['Patients per nurse', ratio.toFixed(2)],
    ]
    const csv = [header, ...rows.map(r => r.join(','))].join('\n')
    downloadBlob(new Blob([csv], { type: 'text/csv' }), 'nursing-unit-census-log.csv')
    toast.success('Shift log downloaded')
  }, [nums, projected, occupancy, ratio])

  const copySummary = useCallback(() => {
    const summary = `Nursing Unit Census — Shift Summary\n` +
      `Beds: ${nums.beds}\n` +
      `Current census: ${nums.currentCensus}\n` +
      `Admits: ${nums.admits} | Discharges: ${nums.discharges} | Transfers: ${nums.transfers}\n` +
      `Projected end-of-shift census: ${projected}\n` +
      `Occupancy: ${occupancy.toFixed(1)}%${overflow ? ' (OVER CAPACITY)' : ''}\n` +
      `Staffing ratio: ${ratio.toFixed(2)} patients per nurse`
    copyWithFeedback(summary)
  }, [nums, projected, occupancy, ratio, overflow])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="All calculations run in this tab with plain JavaScript — no data leaves your device." />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="beds">Beds in unit</Label>
          <Input id="beds" type="number" min="0" value={settings.beds} onChange={(e) => setField('beds', e.target.value)} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="currentCensus">Current patient count</Label>
          <Input id="currentCensus" type="number" min="0" value={settings.currentCensus} onChange={(e) => setField('currentCensus', e.target.value)} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="admits">Admits (this shift)</Label>
          <Input id="admits" type="number" min="0" value={settings.admits} onChange={(e) => setField('admits', e.target.value)} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="discharges">Discharges (this shift)</Label>
          <Input id="discharges" type="number" min="0" value={settings.discharges} onChange={(e) => setField('discharges', e.target.value)} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="transfers">Transfers (this shift)</Label>
          <Input id="transfers" type="number" min="0" value={settings.transfers} onChange={(e) => setField('transfers', e.target.value)} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="nurses">Nurses on shift</Label>
          <Input id="nurses" type="number" min="0" value={settings.nurses} onChange={(e) => setField('nurses', e.target.value)} className="min-h-11" />
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Occupancy</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Projected census</span>
              <span className="text-2xl font-bold">{projected}</span>
            </div>
            <Progress value={Math.min(occupancy, 100)} className="h-3" />
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Occupancy</span>
              <span className={`text-xl font-semibold ${overflow ? 'text-destructive' : ''}`}>{occupancy.toFixed(1)}%</span>
            </div>
            {overflow && (
              <Alert variant="destructive">
                <AlertTriangle className="h-4 w-4" />
                <AlertTitle>Over capacity</AlertTitle>
                <AlertDescription>Projected census exceeds available beds by {(projected - nums.beds).toFixed(0)}.</AlertDescription>
              </Alert>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Staffing</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Patients per nurse</span>
              <Badge variant={ratio > 6 ? 'destructive' : 'default'} className="text-base">{ratio.toFixed(2)}</Badge>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" className="min-h-11 flex-1" onClick={copySummary}>Copy summary</Button>
              <Button variant="outline" size="sm" className="min-h-11 flex-1" onClick={downloadCsv}>
                <Download className="mr-2 h-4 w-4" />
                CSV log
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Shift summary</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          <p><span className="text-muted-foreground">Current:</span> {nums.currentCensus} patients</p>
          <p><span className="text-muted-foreground">Flow:</span> +{nums.admits} admits, -{nums.discharges} discharges, +{nums.transfers} transfers</p>
          <p><span className="text-muted-foreground">Projected end of shift:</span> {projected} patients</p>
          <p><span className="text-muted-foreground">Occupancy:</span> {occupancy.toFixed(1)}% {overflow && <Badge variant="destructive" className="ml-2">Over capacity</Badge>}</p>
          <p><span className="text-muted-foreground">Staffing:</span> {ratio.toFixed(2)} patients per nurse</p>
        </CardContent>
      </Card>
    </div>
  )
}
