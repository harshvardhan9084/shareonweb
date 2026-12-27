'use client'

// Bar Stock Sheet — build a fillable inventory sheet with bottle sizes, counts,
// par levels, and value totals. All math and file handling happen in this tab.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { PrivacyStrip, safeFilename } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

interface Bottle {
  id: string
  name: string
  size: string
  count: number
  par: number
  cost: number
}

const DEFAULTS = {
  rows: [] as Bottle[],
  nextId: 1,
}

const emptyBottle = (id: number): Bottle => ({ id: String(id), name: '', size: '', count: 0, par: 0, cost: 0 })

export function BarStockSheetBuilderTool() {
  const [settings, set] = useToolSettings('bar-stock-sheet-builder', DEFAULTS)

  const addRow = useCallback(() => {
    set({ rows: [...settings.rows, emptyBottle(settings.nextId)], nextId: settings.nextId + 1 })
  }, [settings, set])

  const updateRow = useCallback((id: string, patch: Partial<Bottle>) => {
    set({ rows: settings.rows.map((r) => (r.id === id ? { ...r, ...patch } : r)) })
  }, [settings, set])

  const removeRow = useCallback((id: string) => {
    set({ rows: settings.rows.filter((r) => r.id !== id) })
  }, [settings, set])

  const totals = useMemo(() => {
    let value = 0
    let shortage = 0
    let surplus = 0
    for (const r of settings.rows) {
      value += r.count * r.cost
      shortage += Math.max(0, r.par - r.count)
      surplus += Math.max(0, r.count - r.par)
    }
    return { value, shortage, surplus }
  }, [settings.rows])

  const saveJson = useCallback(() => {
    if (settings.rows.length === 0) {
      toast.error('Add at least one bottle before saving.')
      return
    }
    const blob = new Blob([JSON.stringify({ rows: settings.rows }, null, 2)], { type: 'application/json' })
    downloadBlob(blob, safeFilename('bar-stock-sheet.json'))
  }, [settings.rows])

  const loadJson = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const data = JSON.parse(String(reader.result))
        if (!Array.isArray(data.rows)) throw new Error('bad')
        const rows = data.rows.map((r: { name?: unknown; size?: unknown; count?: unknown; par?: unknown; cost?: unknown }, i: number) => ({
          id: String(i + 1),
          name: String(r.name ?? ''),
          size: String(r.size ?? ''),
          count: Number(r.count) || 0,
          par: Number(r.par) || 0,
          cost: Number(r.cost) || 0,
        }))
        set({ rows, nextId: rows.length + 1 })
        toast.success('Sheet loaded.')
      } catch {
        toast.error('Invalid JSON file.')
      }
    }
    reader.readAsText(file)
  }, [set])

  const printSheet = useCallback(() => {
    if (settings.rows.length === 0) {
      toast.error('Add at least one bottle to print.')
      return
    }
    window.print()
  }, [settings.rows.length])

  const exportCsv = useCallback(() => {
    if (settings.rows.length === 0) {
      toast.error('Add at least one bottle to export.')
      return
    }
    const header = 'Name,Size,Count,Par,Cost,Value,Shortage,Surplus\n'
    const lines = settings.rows.map((r) => {
      const value = r.count * r.cost
      const shortage = Math.max(0, r.par - r.count)
      const surplus = Math.max(0, r.count - r.par)
      return [r.name, r.size, r.count, r.par, r.cost, value, shortage, surplus].join(',')
    })
    const blob = new Blob([header + lines.join('\n')], { type: 'text/csv' })
    downloadBlob(blob, safeFilename('bar-stock-sheet.csv'))
  }, [settings.rows])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your inventory never leaves this device." />

      <div className="flex flex-wrap items-end gap-2">
        <div className="space-y-2">
          <Label htmlFor="load-json">Load JSON</Label>
          <Input
            id="load-json"
            type="file"
            accept="application/json"
            onChange={(e) => {
              const f = e.target.files?.[0]
              if (f) loadJson([f])
            }}
            className="min-h-11 w-64"
          />
        </div>
        <Button variant="outline" className="min-h-11" onClick={saveJson}>
          Save JSON
        </Button>
        <Button variant="outline" className="min-h-11" onClick={exportCsv}>
          Export CSV
        </Button>
        <Button variant="outline" className="min-h-11" onClick={printSheet}>
          Print
        </Button>
        <Button className="min-h-11" onClick={addRow}>
          Add Bottle
        </Button>
      </div>

      {settings.rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">Add your first bottle to get started.</p>
      ) : (
        <div className="overflow-x-auto rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Bottle</TableHead>
                <TableHead>Size</TableHead>
                <TableHead>Count</TableHead>
                <TableHead>Par</TableHead>
                <TableHead>Cost</TableHead>
                <TableHead>Value</TableHead>
                <TableHead>Shortage</TableHead>
                <TableHead>Surplus</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {settings.rows.map((r) => {
                const value = r.count * r.cost
                const shortage = Math.max(0, r.par - r.count)
                const surplus = Math.max(0, r.count - r.par)
                return (
                  <TableRow key={r.id}>
                    <TableCell>
                      <Input
                        value={r.name}
                        onChange={(e) => updateRow(r.id, { name: e.target.value })}
                        placeholder="Vodka"
                        className="min-h-11 w-32"
                        aria-label="Bottle name"
                      />
                    </TableCell>
                    <TableCell>
                      <Input
                        value={r.size}
                        onChange={(e) => updateRow(r.id, { size: e.target.value })}
                        placeholder="750ml"
                        className="min-h-11 w-20"
                        aria-label="Bottle size"
                      />
                    </TableCell>
                    <TableCell>
                      <Input
                        type="number"
                        min={0}
                        value={r.count}
                        onChange={(e) => updateRow(r.id, { count: Number(e.target.value) || 0 })}
                        className="min-h-11 w-20"
                        aria-label="Current count"
                      />
                    </TableCell>
                    <TableCell>
                      <Input
                        type="number"
                        min={0}
                        value={r.par}
                        onChange={(e) => updateRow(r.id, { par: Number(e.target.value) || 0 })}
                        className="min-h-11 w-20"
                        aria-label="Par level"
                      />
                    </TableCell>
                    <TableCell>
                      <Input
                        type="number"
                        min={0}
                        step="0.01"
                        value={r.cost}
                        onChange={(e) => updateRow(r.id, { cost: Number(e.target.value) || 0 })}
                        className="min-h-11 w-24"
                        aria-label="Cost per bottle"
                      />
                    </TableCell>
                    <TableCell className="text-sm tabular-nums">{`$${value.toFixed(2)}`}</TableCell>
                    <TableCell className="text-sm tabular-nums text-destructive">{shortage || '—'}</TableCell>
                    <TableCell className="text-sm tabular-nums text-emerald-600">{surplus || '—'}</TableCell>
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="min-h-11"
                        onClick={() => removeRow(r.id)}
                        aria-label={`Remove ${r.name || 'bottle'}`}
                      >
                        Remove
                      </Button>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </div>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-md border p-3">
          <p className="text-xs text-muted-foreground">Total Value</p>
          <p className="text-lg font-semibold tabular-nums">{`$${totals.value.toFixed(2)}`}</p>
        </div>
        <div className="rounded-md border p-3">
          <p className="text-xs text-muted-foreground">Total Shortage</p>
          <p className="text-lg font-semibold tabular-nums text-destructive">{totals.shortage}</p>
        </div>
        <div className="rounded-md border p-3">
          <p className="text-xs text-muted-foreground">Total Surplus</p>
          <p className="text-lg font-semibold tabular-nums text-emerald-600">{totals.surplus}</p>
        </div>
      </div>
    </div>
  )
}
