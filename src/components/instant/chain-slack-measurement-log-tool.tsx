'use client'

// Chain Slack Logger — track your bike chain's slack over time, see the trend,
// and get a heads-up when you're approaching the manufacturer's upper limit.
// All data lives in this tab; no server, no upload.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { PrivacyStrip, downloadBlob, safeFilename } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { upperLimit: 15, bikeModel: 'Default Bike' }

interface Entry {
  date: string
  odometer: string
  slack: number
}

export function ChainSlackMeasurementLogTool() {
  const [settings, set] = useToolSettings('chain-slack-measurement-log', DEFAULTS)
  const [entries, setEntries] = useState<Entry[]>([])
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10))
  const [odometer, setOdometer] = useState('')
  const [slack, setSlack] = useState('')

  const addEntry = useCallback(() => {
    const slackNum = parseFloat(slack)
    if (!date) {
      toast.error('Pick a date first.')
      return
    }
    if (!odometer.trim()) {
      toast.error('Enter an odometer reading.')
      return
    }
    if (isNaN(slackNum) || slackNum < 0) {
      toast.error('Slack must be a positive number in mm.')
      return
    }
    setEntries((prev) => [...prev, { date, odometer: odometer.trim(), slack: slackNum }])
    setSlack('')
    toast.success('Measurement logged.')
  }, [date, odometer, slack])

  const csv = useMemo(() => {
    const header = 'Date,Odometer,Slack (mm),Upper Limit (mm),Flag\n'
    const rows = entries
      .map((e) => `${e.date},${e.odometer},${e.slack},${settings.upperLimit},${e.slack >= settings.upperLimit ? 'AT LIMIT' : e.slack >= settings.upperLimit * 0.8 ? 'Approaching' : 'OK'}`)
      .join('\n')
    return header + rows
  }, [entries, settings.upperLimit])

  const exportCsv = useCallback(() => {
    if (entries.length === 0) {
      toast.error('No measurements to export yet.')
      return
    }
    downloadBlob(new Blob([csv], { type: 'text/csv' }), safeFilename('chain-slack-log.csv'))
  }, [csv, entries.length])

  const clearAll = useCallback(() => {
    setEntries([])
    toast.success('History cleared.')
  }, [])

  const maxSlack = useMemo(() => Math.max(...entries.map((e) => e.slack), settings.upperLimit * 1.1), [entries, settings.upperLimit])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="All entries are stored in this browser tab and never leave your device." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="bike-model">Bike Model</Label>
          <Input
            id="bike-model"
            value={settings.bikeModel}
            onChange={(e) => set({ bikeModel: e.target.value })}
            placeholder="e.g. Trek FX 3"
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="upper-limit">Upper Limit (mm)</Label>
          <Input
            id="upper-limit"
            type="number"
            value={settings.upperLimit}
            onChange={(e) => set({ upperLimit: parseFloat(e.target.value) || 15 })}
            className="min-h-11"
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="log-date">Date</Label>
          <Input id="log-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="odometer">Odometer (km)</Label>
          <Input id="odometer" type="number" value={odometer} onChange={(e) => setOdometer(e.target.value)} placeholder="e.g. 1250" className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="slack">Slack (mm)</Label>
          <Input id="slack" type="number" step="0.1" value={slack} onChange={(e) => setSlack(e.target.value)} placeholder="e.g. 12.5" className="min-h-11" />
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        <Button onClick={addEntry} className="min-h-11">Log Measurement</Button>
        <Button variant="outline" onClick={exportCsv} className="min-h-11">Export CSV</Button>
        <TwoStepClear
          question="Clear all measurements?"
          onErase={clearAll}
          confirmLabel="Clear all"
        />
      </div>

      {entries.length > 0 && (
        <div className="space-y-4">
          <div className="rounded-lg border p-4">
            <p className="mb-2 text-sm font-medium">Slack Trend (mm)</p>
            <div className="flex h-40 items-end gap-1">
              {entries.map((e, i) => (
                <div key={i} className="flex flex-1 flex-col items-center gap-1">
                  <div
                    className={`w-full rounded-t ${e.slack >= settings.upperLimit ? 'bg-red-500' : e.slack >= settings.upperLimit * 0.8 ? 'bg-amber-500' : 'bg-primary'}`}
                    style={{ height: `${(e.slack / maxSlack) * 100}%` }}
                    title={`${e.date}: ${e.slack} mm`}
                  />
                </div>
              ))}
            </div>
            <div className="mt-1 flex justify-between text-xs text-muted-foreground">
              <span>{entries[0].date}</span>
              <span>{entries[entries.length - 1].date}</span>
            </div>
          </div>

          <div className="overflow-x-auto rounded-lg border">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/50">
                  <th className="px-3 py-2 text-left font-medium">Date</th>
                  <th className="px-3 py-2 text-left font-medium">Odometer</th>
                  <th className="px-3 py-2 text-left font-medium">Slack</th>
                  <th className="px-3 py-2 text-left font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {entries.map((e, i) => (
                  <tr key={i} className="border-b last:border-0">
                    <td className="px-3 py-2">{e.date}</td>
                    <td className="px-3 py-2">{e.odometer} km</td>
                    <td className="px-3 py-2">{e.slack} mm</td>
                    <td className="px-3 py-2">
                      <span className={`text-xs font-medium ${e.slack >= settings.upperLimit ? 'text-red-600' : e.slack >= settings.upperLimit * 0.8 ? 'text-amber-600' : 'text-green-600'}`}>
                        {e.slack >= settings.upperLimit ? 'AT LIMIT' : e.slack >= settings.upperLimit * 0.8 ? 'Approaching' : 'OK'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {entries.length === 0 && (
        <p className="text-sm text-muted-foreground">No measurements yet. Log your first one above.</p>
      )}
    </div>
  )
}
