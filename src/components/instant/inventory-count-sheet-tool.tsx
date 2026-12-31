'use client'

// Inventory Count Sheet — paste a product list, enter physical counts, and
// export the completed count with variance as CSV. All processing happens in
// this tab using plain browser APIs; nothing is uploaded.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { downloadBlob, safeFilename } from '@/lib/download'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { sortBy: 'sku' }

interface Item { sku: string; name: string; stock: number; count: string }

function parseList(text: string): Item[] {
  const lines = text.split(/\r?\n/)
  const items: Item[] = []
  for (const line of lines) {
    const trimmed = line.trim()
    if (!trimmed) continue
    const parts = trimmed.split(/[\t,]/).map((s) => s.trim())
    const sku = parts[0] || ''
    const name = parts[1] || ''
    const stock = parseInt(parts[2] || '0', 10)
    if (isNaN(stock)) continue
    items.push({ sku, name, stock, count: '' })
  }
  return items
}

function varianceOf(item: Item): number {
  const c = item.count.trim()
  if (!c) return 0
  const n = parseInt(c, 10)
  return isNaN(n) ? 0 : n - item.stock
}

export function InventoryCountSheetTool() {
  const [paste, setPaste] = useState('')
  const [items, setItems] = useState<Item[]>([])
  const [settings, set] = useToolSettings('inventory-count-sheet', DEFAULTS)

  const build = useCallback(() => {
    if (!paste.trim()) {
      toast.error('Paste a product list first.')
      return
    }
    const parsed = parseList(paste)
    if (parsed.length === 0) {
      toast.error('No valid lines. Use SKU, name, stock per line.')
      return
    }
    setItems(parsed)
    toast.success(`Loaded ${parsed.length} items.`)
  }, [paste])

  const setCount = useCallback((idx: number, value: string) => {
    setItems((prev) => prev.map((item, i) => (i === idx ? { ...item, count: value } : item)))
  }, [])

  const sorted = useMemo(() => {
    const arr = [...items]
    if (settings.sortBy === 'name') {
      arr.sort((a, b) => a.name.localeCompare(b.name))
    } else if (settings.sortBy === 'stock') {
      arr.sort((a, b) => a.stock - b.stock)
    } else {
      arr.sort((a, b) => a.sku.localeCompare(b.sku))
    }
    return arr
  }, [items, settings.sortBy])

  const exportCsv = useCallback(() => {
    if (items.length === 0) {
      toast.error('Nothing to export yet.')
      return
    }
    const header = ['SKU', 'Name', 'System Stock', 'Physical Count', 'Variance']
    const rows = sorted.map((item) => [
      item.sku,
      item.name,
      String(item.stock),
      item.count.trim(),
      String(varianceOf(item)),
    ])
    const csv = [header, ...rows].map((row) => row.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
    downloadBlob(blob, safeFilename('inventory-count.csv'))
  }, [items, sorted])

  const copyCsv = useCallback(() => {
    if (items.length === 0) {
      toast.error('Nothing to copy yet.')
      return
    }
    const header = ['SKU', 'Name', 'System Stock', 'Physical Count', 'Variance']
    const rows = sorted.map((item) => [
      item.sku,
      item.name,
      String(item.stock),
      item.count.trim(),
      String(varianceOf(item)),
    ])
    const csv = [header, ...rows].map((row) => row.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(',')).join('\n')
    copyWithFeedback(csv)
  }, [items, sorted])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your product list and counts are processed entirely in this tab." />
      <div className="space-y-2">
        <Label htmlFor="paste-list">Paste product list (SKU, Name, Current Stock per line)</Label>
        <Input
          id="paste-list"
          value={paste}
          onChange={(e) => setPaste(e.target.value)}
          placeholder="SKU-001, Widget, 25"
          className="min-h-11"
        />
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={build} className="min-h-11">Build Count Sheet</Button>
        <TwoStepClear
          question="Clear all items and counts?"
          onErase={() => { setItems([]); setPaste('') }}
          className="min-h-11"
        />
      </div>
      {items.length > 0 && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <Label htmlFor="sort-select" className="text-sm">Sort by</Label>
            <Select value={settings.sortBy} onValueChange={(v) => set({ sortBy: v })}>
              <SelectTrigger id="sort-select" className="w-40 min-h-11">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="sku">SKU</SelectItem>
                <SelectItem value="name">Name</SelectItem>
                <SelectItem value="stock">System Stock</SelectItem>
              </SelectContent>
            </Select>
            <Button variant="outline" className="min-h-11" onClick={copyCsv}>Copy CSV</Button>
            <Button variant="outline" className="min-h-11" onClick={exportCsv}>Download CSV</Button>
          </div>
          <div className="overflow-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>SKU</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead className="text-right">System Stock</TableHead>
                  <TableHead className="text-right">Physical Count</TableHead>
                  <TableHead className="text-right">Variance</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sorted.map((item, idx) => (
                  <TableRow key={`${item.sku}-${idx}`}>
                    <TableCell className="font-mono text-sm">{item.sku}</TableCell>
                    <TableCell>{item.name}</TableCell>
                    <TableCell className="text-right">{item.stock}</TableCell>
                    <TableCell className="text-right">
                      <Input
                        type="number"
                        value={item.count}
                        onChange={(e) => setCount(idx, e.target.value)}
                        className="w-24 ml-auto min-h-11 text-right"
                        aria-label={`Physical count for ${item.name}`}
                      />
                    </TableCell>
                    <TableCell className="text-right">
                      <span className={varianceOf(item) === 0 ? 'text-muted-foreground' : varianceOf(item) > 0 ? 'text-green-600' : 'text-red-600'}>
                        {item.count.trim() === '' ? '—' : varianceOf(item) > 0 ? `+${varianceOf(item)}` : String(varianceOf(item))}
                      </span>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>
      )}
    </div>
  )
}
