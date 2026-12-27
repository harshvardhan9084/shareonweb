'use client'

// Grocery Unit Price Compare — compares product prices per unit weight/volume/count,
// converts mixed units to a user-selected base, ranks results, and highlights the best buy.
// All math happens in this tab; no data leaves the device.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { DownloadAllButton, copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = { baseUnit: 'g' }

const UNITS = [
  { value: 'g', label: 'grams (g)', group: 'weight', toBase: 1 },
  { value: 'kg', label: 'kilograms (kg)', group: 'weight', toBase: 1000 },
  { value: 'oz', label: 'ounces (oz)', group: 'weight', toBase: 28.3495 },
  { value: 'lb', label: 'pounds (lb)', group: 'weight', toBase: 453.592 },
  { value: 'ml', label: 'milliliters (ml)', group: 'volume', toBase: 1 },
  { value: 'l', label: 'liters (L)', group: 'volume', toBase: 1000 },
  { value: 'floz', label: 'fluid ounces (fl oz)', group: 'volume', toBase: 29.5735 },
  { value: 'gal', label: 'gallons (gal)', group: 'volume', toBase: 3785.41 },
  { value: 'count', label: 'count (items)', group: 'count', toBase: 1 },
]

interface ProductRow {
  id: number
  name: string
  price: string
  size: string
  unit: string
}

export function GroceryUnitPriceCompareTool() {
  const [settings, set] = useToolSettings('grocery-unit-price-compare', DEFAULTS)
  const [rows, setRows] = useState<ProductRow[]>([
    { id: Date.now(), name: '', price: '', size: '', unit: 'g' },
    { id: Date.now() + 1, name: '', price: '', size: '', unit: 'g' },
  ])

  const updateRow = useCallback((id: number, patch: Partial<ProductRow>) => {
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)))
  }, [])

  const addRow = useCallback(() => {
    setRows((prev) => [...prev, { id: Date.now() + Math.random(), name: '', price: '', size: '', unit: 'g' }])
  }, [])

  const removeRow = useCallback((id: number) => {
    setRows((prev) => prev.filter((r) => r.id !== id))
  }, [])

  const results = useMemo(() => {
    const base = UNITS.find((u) => u.value === settings.baseUnit)
    if (!base) return []
    const valid = rows
      .map((r) => {
        const price = parseFloat(r.price)
        const size = parseFloat(r.size)
        const unit = UNITS.find((u) => u.value === r.unit)
        if (!unit || isNaN(price) || isNaN(size) || price < 0 || size <= 0) return null
        const baseSize = size * unit.toBase
        if (baseSize <= 0) return null
        return {
          id: r.id,
          name: r.name.trim() || 'Unnamed product',
          price,
          size,
          unit: r.unit,
          baseSize,
          unitPrice: price / baseSize,
        }
      })
      .filter((x): x is NonNullable<typeof x> => x !== null)
    return valid.sort((a, b) => a.unitPrice - b.unitPrice)
  }, [rows, settings.baseUnit])

  const run = useCallback(() => {
    if (results.length < 2) {
      toast.error('Add at least two valid products with positive price and size.')
      return
    }
    if (results.length < rows.length) {
      toast.warning('Some entries were skipped because they were invalid.')
    }
  }, [results, rows])

  const copyTable = useCallback(async () => {
    if (results.length === 0) {
      toast.error('Nothing to copy yet.')
      return
    }
    const header = 'Product\tPrice\tSize\tUnit price (per ' + settings.baseUnit + ')\n'
    const body = results
      .map((r) => `${r.name}\t${r.price.toFixed(2)}\t${r.size} ${r.unit}\t${r.unitPrice.toFixed(4)}`)
      .join('\n')
    await copyWithFeedback(header + body)
  }, [results, settings.baseUnit])

  const downloadCsv = useCallback(() => {
    if (results.length === 0) {
      toast.error('Nothing to download yet.')
      return
    }
    const header = 'Product,Price,Size,Unit price (per ' + settings.baseUnit + ')\n'
    const body = results
      .map((r) => `${r.name},${r.price.toFixed(2)},${r.size} ${r.unit},${r.unitPrice.toFixed(4)}`)
      .join('\n')
    const blob = new Blob([header + body], { type: 'text/csv;charset=utf-8' })
    downloadBlob(blob, 'unit-price-comparison.csv')
  }, [results, settings.baseUnit])

  const downloadEntries = useMemo(() => {
    const header = 'Product,Price,Size,Unit price (per ' + settings.baseUnit + ')\n'
    const body = results
      .map((r) => `${r.name},${r.price.toFixed(2)},${r.size} ${r.unit},${r.unitPrice.toFixed(4)}`)
      .join('\n')
    return [{ name: 'unit-price-comparison.csv', blob: new Blob([header + body], { type: 'text/csv;charset=utf-8' }) }]
  }, [results, settings.baseUnit])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="All price math happens in this tab. Nothing is uploaded." />

      <div className="flex flex-wrap items-end gap-4">
        <div className="space-y-2">
          <Label htmlFor="base-unit">Compare prices per</Label>
          <Select value={settings.baseUnit} onValueChange={(v: string) => set({ baseUnit: v })}>
            <SelectTrigger id="base-unit" className="min-h-11 w-48">
              <span>{UNITS.find((u) => u.value === settings.baseUnit)?.label}</span>
            </SelectTrigger>
          </Select>
        </div>
        <Button variant="outline" className="min-h-11" onClick={addRow}>
          Add product
        </Button>
      </div>

      <div className="rounded-lg border p-4 space-y-4">
        {rows.map((row, idx) => (
          <div key={row.id} className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_110px_110px_140px_auto]">
            <div className="space-y-1">
              <Label htmlFor={`name-${row.id}`}>Product {idx + 1}</Label>
              <Input
                id={`name-${row.id}`}
                value={row.name}
                onChange={(e) => updateRow(row.id, { name: e.target.value })}
                placeholder="e.g. Peanut butter"
                className="min-h-11"
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor={`price-${row.id}`}>Price ($)</Label>
              <Input
                id={`price-${row.id}`}
                type="number"
                min="0"
                step="0.01"
                value={row.price}
                onChange={(e) => updateRow(row.id, { price: e.target.value })}
                placeholder="0.00"
                className="min-h-11"
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor={`size-${row.id}`}>Size</Label>
              <Input
                id={`size-${row.id}`}
                type="number"
                min="0"
                step="any"
                value={row.size}
                onChange={(e) => updateRow(row.id, { size: e.target.value })}
                placeholder="0"
                className="min-h-11"
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor={`unit-${row.id}`}>Unit</Label>
              <Select value={row.unit} onValueChange={(v: string) => updateRow(row.id, { unit: v })}>
                <SelectTrigger id={`unit-${row.id}`} className="min-h-11">
                  <span>{UNITS.find((u) => u.value === row.unit)?.label}</span>
                </SelectTrigger>
              </Select>
            </div>
            <div className="flex items-end">
              <Button
                variant="ghost"
                size="sm"
                className="min-h-11 text-destructive"
                onClick={() => removeRow(row.id)}
                aria-label={`Remove product ${idx + 1}`}
              >
                Remove
              </Button>
            </div>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-3">
        <Button className="min-h-11" onClick={run}>
          Compare
        </Button>
        <Button variant="outline" className="min-h-11" onClick={copyTable}>
          Copy table
        </Button>
        <DownloadAllButton files={downloadEntries} archiveName="unit-price-comparison.zip" />
        <Button variant="outline" className="min-h-11" onClick={downloadCsv}>
          Download CSV
        </Button>
      </div>

      {results.length > 0 && (
        <div className="rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Product</TableHead>
                <TableHead>Price</TableHead>
                <TableHead>Size</TableHead>
                <TableHead>Unit price (per {settings.baseUnit})</TableHead>
                <TableHead>Rank</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {results.map((r, i) => (
                <TableRow key={r.id} className={i === 0 ? 'bg-emerald-50 dark:bg-emerald-950/20' : ''}>
                  <TableCell className="font-medium">
                    {r.name}
                    {i === 0 && <Badge className="ml-2" variant="default">Best buy</Badge>}
                  </TableCell>
                  <TableCell>${r.price.toFixed(2)}</TableCell>
                  <TableCell>{r.size} {r.unit}</TableCell>
                  <TableCell>${r.unitPrice.toFixed(4)}</TableCell>
                  <TableCell>#{i + 1}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  )
}