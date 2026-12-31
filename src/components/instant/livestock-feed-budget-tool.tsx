'use client'

// Livestock Feed Budget — calculates total feed needed, cost, and weekly
// requirements for a herd. All math happens in the browser.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { downloadBlob, copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  animalType: 'cattle',
  headCount: '50',
  dailyFeed: '20',
  costPerTon: '250',
  days: '30'
}

const PRESETS: Record<string, number> = {
  cattle: 20,
  sheep: 4,
  goats: 3,
  pigs: 6,
  poultry: 0.15,
  horses: 15
}

export function LivestockFeedBudgetTool() {
  const [settings, set] = useToolSettings('livestock-feed-budget', DEFAULTS)
  const [result, setResult] = useState<{ totalTons: number; totalCost: number; weekly: { week: number; tons: number; cost: number }[] } | null>(null)

  const run = useCallback(() => {
    const head = parseFloat(settings.headCount)
    const daily = parseFloat(settings.dailyFeed)
    const cost = parseFloat(settings.costPerTon)
    const days = parseFloat(settings.days)

    if (!head || head <= 0 || !daily || daily <= 0 || !cost || cost <= 0 || !days || days <= 0) {
      toast.error('Enter positive numbers for head count, daily feed, cost, and days.')
      return
    }

    const totalLbs = head * daily * days
    const totalTons = totalLbs / 2000
    const totalCost = totalTons * cost

    const weeks = Math.ceil(days / 7)
    const weekly = Array.from({ length: weeks }, (_, i) => {
      const weekDays = Math.min(7, days - i * 7)
      const tons = (head * daily * weekDays) / 2000
      return { week: i + 1, tons, cost: tons * cost }
    })

    setResult({ totalTons, totalCost, weekly })
  }, [settings])

  const csv = useMemo(() => {
    if (!result) return ''
    const rows = [
      ['Week', 'Tons Needed', 'Cost'],
      ...result.weekly.map(w => [String(w.week), w.tons.toFixed(2), w.cost.toFixed(2)])
    ]
    return rows.map(r => r.join(',')).join('\n')
  }, [result])

  const downloadCsv = useCallback(() => {
    if (!csv) return
    const blob = new Blob([csv], { type: 'text/csv' })
    downloadBlob(blob, 'feed-budget-weekly.csv')
  }, [csv])

  const copySummary = useCallback(() => {
    if (!result) return
    const text = `Total feed needed: ${result.totalTons.toFixed(2)} tons\nTotal cost: $${result.totalCost.toFixed(2)}`
    copyWithFeedback(text)
  }, [result])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="All calculations happen on this device. Nothing is sent anywhere." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="animal-type">Animal Type</Label>
          <Select
            value={settings.animalType}
            onValueChange={(v) => {
              set({ animalType: v, dailyFeed: String(PRESETS[v] ?? '') })
            }}
          >
            <SelectTrigger id="animal-type" className="min-h-11">
              <span>{settings.animalType}</span>
            </SelectTrigger>
            <SelectContent>
              {Object.keys(PRESETS).map(type => (
                <SelectItem key={type} value={type}>{type}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="head-count">Head Count</Label>
          <Input
            id="head-count"
            type="number"
            min="1"
            value={settings.headCount}
            onChange={(e) => set({ headCount: e.target.value })}
            className="min-h-11"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="daily-feed">Avg Daily Feed per Head (lbs)</Label>
          <Input
            id="daily-feed"
            type="number"
            min="0.01"
            step="0.01"
            value={settings.dailyFeed}
            onChange={(e) => set({ dailyFeed: e.target.value })}
            className="min-h-11"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="cost-per-ton">Feed Cost per Ton ($)</Label>
          <Input
            id="cost-per-ton"
            type="number"
            min="0.01"
            step="0.01"
            value={settings.costPerTon}
            onChange={(e) => set({ costPerTon: e.target.value })}
            className="min-h-11"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="days">Planning Period (days)</Label>
          <Input
            id="days"
            type="number"
            min="1"
            value={settings.days}
            onChange={(e) => set({ days: e.target.value })}
            className="min-h-11"
          />
        </div>
      </div>

      <Button onClick={run} className="min-h-11 w-full sm:w-auto">Calculate Budget</Button>

      {result && (
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Total Feed Needed</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">{result.totalTons.toFixed(2)} tons</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Total Cost</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">${result.totalCost.toFixed(2)}</p>
              </CardContent>
            </Card>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button variant="outline" className="min-h-11" onClick={copySummary}>Copy Summary</Button>
            <Button variant="outline" className="min-h-11" onClick={downloadCsv}>Download Weekly CSV</Button>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Projected Weekly Feed Requirements</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Week</TableHead>
                    <TableHead>Tons</TableHead>
                    <TableHead>Cost</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {result.weekly.map(w => (
                    <TableRow key={w.week}>
                      <TableCell>{w.week}</TableCell>
                      <TableCell>{w.tons.toFixed(2)}</TableCell>
                      <TableCell>${w.cost.toFixed(2)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}
