'use client'

// Utility Bill Allocator — split a utility bill among tenants by room count,
// square footage, or custom shares. All math happens in this tab.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { copyWithFeedback, downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { Plus, Trash2 } from 'lucide-react'

const DEFAULTS = {
  method: 'rooms',
  total: '150',
}

interface Tenant {
  id: number
  name: string
  factor: string
}

export function UtilityBillAllocatorTool() {
  const [settings, set] = useToolSettings('utility-bill-allocator', DEFAULTS)
  const [tenants, setTenants] = useState<Tenant[]>([
    { id: 1, name: 'Tenant 1', factor: '1' },
    { id: 2, name: 'Tenant 2', factor: '1' },
  ])

  const addTenant = useCallback(() => {
    setTenants((prev) => [
      ...prev,
      { id: Date.now(), name: `Tenant ${prev.length + 1}`, factor: '1' },
    ])
  }, [])

  const removeTenant = useCallback((id: number) => {
    setTenants((prev) => {
      if (prev.length <= 1) {
        toast.error('Need at least one tenant.')
        return prev
      }
      return prev.filter((t) => t.id !== id)
    })
  }, [])

  const updateTenant = useCallback((id: number, key: 'name' | 'factor', value: string) => {
    setTenants((prev) => prev.map((t) => (t.id === id ? { ...t, [key]: value } : t)))
  }, [])

  const parsedTotal = useMemo(() => {
    const n = parseFloat(settings.total)
    return Number.isFinite(n) && n > 0 ? n : null
  }, [settings.total])

  const factors = useMemo(() => {
    return tenants.map((t) => {
      const f = parseFloat(t.factor)
      return Number.isFinite(f) && f > 0 ? f : 0
    })
  }, [tenants])

  const totalFactor = useMemo(() => factors.reduce((a, b) => a + b, 0), [factors])

  const rows = useMemo(() => {
    if (!parsedTotal || totalFactor <= 0) return []
    return tenants.map((t, i) => {
      const amount = (parsedTotal * factors[i]) / totalFactor
      const pct = totalFactor > 0 ? (factors[i] / totalFactor) * 100 : 0
      return { name: t.name.trim() || `Tenant ${i + 1}`, factor: factors[i], amount, pct }
    })
  }, [parsedTotal, totalFactor, tenants, factors])

  const sumPct = useMemo(() => rows.reduce((a, r) => a + r.pct, 0), [rows])

  const run = useCallback(() => {
    if (!parsedTotal) {
      toast.error('Enter a valid total amount.')
      return
    }
    if (totalFactor <= 0) {
      toast.error('Each tenant needs a factor greater than zero.')
      return
    }
  }, [parsedTotal, totalFactor])

  const copyBreakdown = useCallback(() => {
    if (rows.length === 0) {
      toast.error('Nothing to copy yet.')
      return
    }
    const lines = [
      `Utility Bill Split — Total ${parsedTotal?.toFixed(2)}`,
      '',
      ...rows.map((r) => `${r.name}: ${r.amount.toFixed(2)} (${r.pct.toFixed(1)}%)`),
      '',
      `Sum: ${sumPct.toFixed(1)}%`,
    ]
    copyWithFeedback(lines.join('\n'))
  }, [rows, parsedTotal, sumPct])

  const exportCsv = useCallback(() => {
    if (rows.length === 0) {
      toast.error('Nothing to export yet.')
      return
    }
    const csvLines = ['Tenant,Factor,Amount,Percentage']
    rows.forEach((r) => {
      csvLines.push(`${r.name},${r.factor.toFixed(2)},${r.amount.toFixed(2)},${r.pct.toFixed(1)}%`)
    })
    csvLines.push(`Total,,${parsedTotal?.toFixed(2)},${sumPct.toFixed(1)}%`)
    const blob = new Blob([csvLines.join('\n')], { type: 'text/csv;charset=utf-8' })
    downloadBlob(blob, 'utility-bill-split.csv')
  }, [rows, parsedTotal, sumPct])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab — your bill and tenant data never leave your device." />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="total">Total bill amount</Label>
          <Input
            id="total"
            type="number"
            min="0"
            step="0.01"
            value={settings.total}
            onChange={(e) => set({ total: e.target.value })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="method">Allocation method</Label>
          <Select value={settings.method} onValueChange={(v) => set({ method: v })}>
            <SelectTrigger id="method" className="min-h-11 w-full">
              <SelectValue placeholder="Select method" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="rooms">By room count</SelectItem>
              <SelectItem value="sqft">By square footage</SelectItem>
              <SelectItem value="custom">Custom shares</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="space-y-2">
        <Label>Tenants</Label>
        <div className="space-y-2">
          {tenants.map((t, i) => (
            <div key={t.id} className="flex items-end gap-2">
              <div className="flex-1 space-y-1">
                <Label htmlFor={`name-${t.id}`} className="text-xs">Name</Label>
                <Input
                  id={`name-${t.id}`}
                  value={t.name}
                  onChange={(e) => updateTenant(t.id, 'name', e.target.value)}
                  className="min-h-11"
                />
              </div>
              <div className="w-24 space-y-1">
                <Label htmlFor={`factor-${t.id}`} className="text-xs">
                  {settings.method === 'rooms' ? 'Rooms' : settings.method === 'sqft' ? 'Sq ft' : 'Share'}
                </Label>
                <Input
                  id={`factor-${t.id}`}
                  type="number"
                  min="0"
                  step="0.01"
                  value={t.factor}
                  onChange={(e) => updateTenant(t.id, 'factor', e.target.value)}
                  className="min-h-11"
                />
              </div>
              <Button
                variant="ghost"
                size="icon"
                className="min-h-11 min-w-11"
                onClick={() => removeTenant(t.id)}
                aria-label={`Remove ${t.name}`}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          ))}
        </div>
        <Button variant="outline" className="min-h-11 w-full sm:w-auto" onClick={addTenant}>
          <Plus className="mr-2 h-4 w-4" /> Add tenant
        </Button>
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={run} className="min-h-11 w-full sm:w-auto">Calculate</Button>
        <Button variant="outline" className="min-h-11 w-full sm:w-auto" onClick={copyBreakdown} disabled={rows.length === 0}>
          Copy breakdown
        </Button>
        <Button variant="outline" className="min-h-11 w-full sm:w-auto" onClick={exportCsv} disabled={rows.length === 0}>
          Export CSV
        </Button>
      </div>
      {rows.length > 0 && (
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Tenant</TableHead>
                <TableHead className="text-right">Factor</TableHead>
                <TableHead className="text-right">Amount</TableHead>
                <TableHead className="text-right">%</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((r, i) => (
                <TableRow key={i}>
                  <TableCell>{r.name}</TableCell>
                  <TableCell className="text-right">{r.factor.toFixed(2)}</TableCell>
                  <TableCell className="text-right">${r.amount.toFixed(2)}</TableCell>
                  <TableCell className="text-right">{r.pct.toFixed(1)}%</TableCell>
                </TableRow>
              ))}
              <TableRow>
                <TableCell className="font-medium">Total</TableCell>
                <TableCell className="text-right">{totalFactor.toFixed(2)}</TableCell>
                <TableCell className="text-right">${parsedTotal?.toFixed(2)}</TableCell>
                <TableCell className="text-right">{sumPct.toFixed(1)}%</TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  )
}
