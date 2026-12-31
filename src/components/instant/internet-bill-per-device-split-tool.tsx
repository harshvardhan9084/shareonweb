'use client'

// Fair Bandwidth Splitter — splits a monthly internet bill proportionally
// by each roommate's daily usage. Runs entirely in the browser.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table'
import { DownloadAllButton, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = { flatMode: false, unit: 'gb' }

const VIDEO_HOURS_TO_GB = 1.5

interface Roommate {
  id: number
  name: string
  usage: string
}

function toGB(value: string, unit: string): number {
  const n = parseFloat(value)
  if (isNaN(n) || n < 0) return 0
  return unit === 'hours' ? n * VIDEO_HOURS_TO_GB : n
}

export function InternetBillPerDeviceSplitTool() {
  const [settings, set] = useToolSettings('internet-bill-per-device-split', DEFAULTS)
  const [monthlyCost, setMonthlyCost] = useState('80')
  const [roommates, setRoommates] = useState<Roommate[]>([
    { id: 1, name: '', usage: '' },
    { id: 2, name: '', usage: '' },
    { id: 3, name: '', usage: '' },
    { id: 4, name: '', usage: '' },
  ])

  const updateRoommate = useCallback((id: number, field: 'name' | 'usage', value: string) => {
    setRoommates((prev) => prev.map((r) => (r.id === id ? { ...r, [field]: value } : r)))
  }, [])

  const addRoommate = useCallback(() => {
    setRoommates((prev) => [...prev, { id: Date.now(), name: '', usage: '' }])
  }, [])

  const removeRoommate = useCallback((id: number) => {
    setRoommates((prev) => prev.filter((r) => r.id !== id))
  }, [])

  const parsed = useMemo(() => {
    const cost = parseFloat(monthlyCost)
    const validCost = !isNaN(cost) && cost > 0
    const entries = roommates.map((r) => ({
      id: r.id,
      name: r.name.trim() || `Roommate ${r.id}`,
      usageGB: toGB(r.usage, settings.unit),
      hasUsage: r.usage.trim() !== '',
    }))
    const anyUsage = entries.some((e) => e.hasUsage)
    const totalUsage = entries.reduce((sum, e) => sum + e.usageGB, 0)
    return { cost, validCost, entries, anyUsage, totalUsage }
  }, [monthlyCost, roommates, settings.unit])

  const results = useMemo(() => {
    const { cost, validCost, entries, anyUsage, totalUsage } = parsed
    if (!validCost || entries.length === 0) return null
    const equalShare = cost / entries.length
    const perGB = totalUsage > 0 ? cost / totalUsage : 0
    const rows = entries.map((e) => {
      let amount: number
      let basis: string
      if (!anyUsage || !e.hasUsage) {
        amount = equalShare
        basis = 'equal'
      } else if (settings.flatMode) {
        amount = equalShare
        basis = 'flat'
      } else {
        amount = totalUsage > 0 ? (e.usageGB / totalUsage) * cost : equalShare
        basis = 'proportional'
      }
      return {
        name: e.name,
        usageGB: e.usageGB,
        amount,
        basis,
      }
    })
    return { rows, perGB, equalShare }
  }, [parsed, settings.flatMode])

  const exportCSV = useCallback(() => {
    if (!results) return
    const header = 'Name,Usage (GB),Amount ($),Basis\n'
    const lines = results.rows
      .map((r) => `${r.name},${r.usageGB.toFixed(2)},${r.amount.toFixed(2)},${r.basis}`)
      .join('\n')
    const blob = new Blob([header + lines], { type: 'text/csv;charset=utf-8' })
    downloadBlob(blob, 'internet-bill-split.csv')
    toast.success('CSV downloaded')
  }, [results])

  const handleRun = useCallback(() => {
    if (!parsed.validCost) {
      toast.error('Enter a valid monthly internet cost.')
      return
    }
    if (parsed.entries.length === 0) {
      toast.error('Add at least one roommate.')
      return
    }
    if (!parsed.anyUsage) {
      toast.warning('No usage entered — splitting equally.')
    } else if (parsed.entries.some((e) => !e.hasUsage)) {
      toast.warning('Some usage fields are empty — those get equal shares.')
    }
  }, [parsed])

  const files = useMemo(() => {
    if (!results) return []
    const csv = 'Name,Usage (GB),Amount ($),Basis\n' + results.rows
      .map((r) => `${r.name},${r.usageGB.toFixed(2)},${r.amount.toFixed(2)},${r.basis}`)
      .join('\n')
    return [{ name: 'internet-bill-split.csv', blob: new Blob([csv], { type: 'text/csv;charset=utf-8' }) }]
  }, [results])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="All calculations run in this tab — nothing is uploaded, stored, or shared." />

      <div className="space-y-2">
        <Label htmlFor="monthly-cost">Monthly internet cost ($)</Label>
        <Input
          id="monthly-cost"
          type="number"
          min="0"
          step="0.01"
          value={monthlyCost}
          onChange={(e) => setMonthlyCost(e.target.value)}
          className="min-h-11"
        />
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <div className="space-y-2">
          <Label htmlFor="unit-select">Usage unit</Label>
          <Select value={settings.unit} onValueChange={(v) => set({ unit: v })}>
            <SelectTrigger id="unit-select" className="min-h-11 w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="gb">GB per day</SelectItem>
              <SelectItem value="hours">Video hours per day</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="flex items-center gap-2 pt-6">
          <Switch id="flat-mode" checked={settings.flatMode} onCheckedChange={(v) => set({ flatMode: v })} />
          <Label htmlFor="flat-mode">Flat-equal mode</Label>
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-medium">Roommates</h3>
          <Button variant="outline" size="sm" className="min-h-11" onClick={addRoommate}>
            Add roommate
          </Button>
        </div>
        <div className="space-y-3">
          {roommates.map((r) => (
            <div key={r.id} className="flex flex-col gap-2 sm:flex-row sm:items-end">
              <div className="flex-1 space-y-2">
                <Label htmlFor={`name-${r.id}`}>Name</Label>
                <Input
                  id={`name-${r.id}`}
                  value={r.name}
                  placeholder="Name"
                  onChange={(e) => updateRoommate(r.id, 'name', e.target.value)}
                  className="min-h-11"
                />
              </div>
              <div className="flex-1 space-y-2">
                <Label htmlFor={`usage-${r.id}`}>Daily usage</Label>
                <Input
                  id={`usage-${r.id}`}
                  type="number"
                  min="0"
                  step="0.1"
                  value={r.usage}
                  placeholder={settings.unit === 'gb' ? 'e.g. 5' : 'e.g. 3'}
                  onChange={(e) => updateRoommate(r.id, 'usage', e.target.value)}
                  className="min-h-11"
                />
              </div>
              <Button
                variant="ghost"
                size="icon"
                className="min-h-11 min-w-11"
                onClick={() => removeRoommate(r.id)}
                aria-label={`Remove ${r.name || 'roommate'}`}
              >
                ×
              </Button>
            </div>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <Button onClick={handleRun} className="min-h-11 flex-1 sm:flex-none">
          Calculate split
        </Button>
        <TwoStepClear
          question="Clear all entries?"
          onErase={() => {
            setMonthlyCost('')
            setRoommates([{ id: 1, name: '', usage: '' }, { id: 2, name: '', usage: '' }, { id: 3, name: '', usage: '' }, { id: 4, name: '', usage: '' }])
          }}
        />
      </div>

      {results && (
        <Card>
          <CardContent className="space-y-4 pt-6">
            <div className="flex flex-wrap items-center gap-3">
              <Badge variant="secondary">Per GB: ${results.perGB.toFixed(2)}</Badge>
              <Badge variant="outline">Total: ${parsed.cost.toFixed(2)}</Badge>
            </div>
            <Separator />
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>GB</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Basis</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {results.rows.map((row) => (
                  <TableRow key={row.name}>
                    <TableCell>{row.name}</TableCell>
                    <TableCell>{row.usageGB.toFixed(2)}</TableCell>
                    <TableCell>${row.amount.toFixed(2)}</TableCell>
                    <TableCell className="capitalize">{row.basis}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <div className="flex flex-col gap-3 sm:flex-row">
              <DownloadAllButton files={files} archiveName="internet-bill-split.zip" />
              <Button variant="outline" onClick={exportCSV} className="min-h-11">
                Download CSV
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}