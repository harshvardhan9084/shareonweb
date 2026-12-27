'use client'

// Receipt Line Item Mapper — parses pasted receipt text into an editable CSV
// table with running totals. All parsing, editing, and export happens locally
// in this tab using plain browser APIs.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = {
  delimiter: 'auto',
  merge: true,
  includeUnknown: false,
}

interface LineItem {
  id: string
  description: string
  qty: number
  unit: number
  total: number
  classified: boolean
}

function parseLines(text: string, delimiter: string): { items: LineItem[]; unknown: LineItem[] } {
  const items: LineItem[] = []
  const unknown: LineItem[] = []
  const lines = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean)

  const detectDelim = (line: string): string => {
    if (delimiter !== 'auto') return delimiter
    const spaceCount = (line.match(/\s+/g) || []).length
    const commaCount = (line.match(/,/g) || []).length
    const tabCount = (line.match(/\t/g) || []).length
    if (tabCount > spaceCount && tabCount >= commaCount) return 'tab'
    if (commaCount > spaceCount) return 'comma'
    return 'space'
  }

  for (const raw of lines) {
    const delim = detectDelim(raw)
    const parts = delim === 'tab' ? raw.split(/\t+/) : delim === 'comma' ? raw.split(/,+/) : raw.split(/\s+/)
    const qtyMatch = parts.find(p => /^\d+$/.test(p) || /^\d+\.\d+$/.test(p))
    const priceMatch = parts.find(p => /^\d+\.\d{2}$/.test(p))
    const desc = parts.filter(p => p !== qtyMatch && p !== priceMatch).join(' ')
    const qty = qtyMatch ? parseFloat(qtyMatch) : 1
    const unit = priceMatch ? parseFloat(priceMatch) : NaN
    if (isNaN(unit)) {
      unknown.push({ id: crypto.randomUUID(), description: raw, qty, unit: 0, total: 0, classified: false })
    } else {
      items.push({ id: crypto.randomUUID(), description: desc || raw, qty, unit, total: qty * unit, classified: true })
    }
  }
  return { items, unknown }
}

function mergeSimilar(items: LineItem[]): LineItem[] {
  const map = new Map<string, LineItem>()
  for (const item of items) {
    const key = item.description.toLowerCase()
    const existing = map.get(key)
    if (existing) {
      existing.qty += item.qty
      existing.unit = existing.unit || item.unit
      existing.total = existing.qty * existing.unit
    } else {
      map.set(key, { ...item })
    }
  }
  return Array.from(map.values())
}

export function ReceiptReceiptMapperTool() {
  const [text, setText] = useState('')
  const [items, setItems] = useState<LineItem[]>([])
  const [unknown, setUnknown] = useState<LineItem[]>([])
  const [parsed, setParsed] = useState(false)
  const [settings, set] = useToolSettings('receipt-receipt-mapper', DEFAULTS)

  const run = useCallback(() => {
    if (!text.trim()) {
      toast.error('Paste some receipt lines first.')
      return
    }
    const { items: parsedItems, unknown: unknownItems } = parseLines(text, settings.delimiter)
    const finalItems = settings.merge ? mergeSimilar(parsedItems) : parsedItems
    setItems(finalItems)
    setUnknown(unknownItems)
    setParsed(true)
    if (finalItems.length === 0 && unknownItems.length === 0) {
      toast.error('No line items found. Check your input format.')
    }
  }, [text, settings.delimiter, settings.merge])

  const updateItem = useCallback((id: string, field: keyof LineItem, value: number | string) => {
    setItems(prev => prev.map(item => {
      if (item.id !== id) return item
      const next = { ...item, [field]: value }
      if (field === 'qty' || field === 'unit') {
        next.total = (typeof next.qty === 'number' ? next.qty : parseFloat(String(next.qty)) || 0) * (typeof next.unit === 'number' ? next.unit : parseFloat(String(next.unit)) || 0)
      }
      return next
    }))
  }, [])

  const updateUnknown = useCallback((id: string, field: keyof LineItem, value: string) => {
    setUnknown(prev => prev.map(item => item.id === id ? { ...item, [field]: value } : item))
  }, [])

  const total = useMemo(() => {
    const classifiedTotal = items.reduce((sum, i) => sum + (i.total || 0), 0)
    const unknownTotal = settings.includeUnknown ? unknown.reduce((sum, i) => sum + (i.total || 0), 0) : 0
    return classifiedTotal + unknownTotal
  }, [items, unknown, settings.includeUnknown])

  const csv = useMemo(() => {
    if (!parsed) return ''
    const rows = [['Description', 'Quantity', 'Unit Price', 'Line Total']]
    for (const i of items) rows.push([i.description, String(i.qty), i.unit.toFixed(2), i.total.toFixed(2)])
    if (settings.includeUnknown) {
      for (const i of unknown) rows.push([i.description, String(i.qty), '0.00', '0.00'])
    }
    rows.push(['TOTAL', '', '', total.toFixed(2)])
    return rows.map(r => r.map(c => `"${c.replace(/"/g, '""')}"`).join(',')).join('\n')
  }, [parsed, items, unknown, settings.includeUnknown, total])

  const handleDownload = useCallback(() => {
    if (!csv) return
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
    downloadBlob(blob, 'receipt-items.csv')
  }, [csv])

  const clearAll = useCallback(() => {
    setText('')
    setItems([])
    setUnknown([])
    setParsed(false)
  }, [])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="All parsing and export happen in this tab. Nothing is uploaded." />

      <div className="space-y-2">
        <Label htmlFor="receipt-input">Paste receipt lines</Label>
        <textarea
          id="receipt-input"
          className="min-h-32 w-full rounded-md border border-border bg-background p-3 text-sm"
          placeholder="SKU-123 2 x 3.50&#10;SKU-456 1 x 12.00&#10;SKU-123 1 x 3.50"
          value={text}
          onChange={e => setText(e.target.value)}
        />
      </div>

      <div className="flex flex-wrap gap-4">
        <div className="space-y-2">
          <Label htmlFor="delimiter-select">Delimiter</Label>
          <Select value={settings.delimiter} onValueChange={v => set({ delimiter: v })}>
            <SelectTrigger id="delimiter-select" className="min-h-11 w-36">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="auto">Auto</SelectItem>
              <SelectItem value="space">Space</SelectItem>
              <SelectItem value="comma">Comma</SelectItem>
              <SelectItem value="tab">Tab</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="flex items-end gap-2">
          <div className="flex items-center gap-2">
            <Switch id="merge-switch" checked={settings.merge} onCheckedChange={v => set({ merge: v })} />
            <Label htmlFor="merge-switch">Merge similar lines</Label>
          </div>
        </div>
        <div className="flex items-end gap-2">
          <div className="flex items-center gap-2">
            <Switch id="include-switch" checked={settings.includeUnknown} onCheckedChange={v => set({ includeUnknown: v })} />
            <Label htmlFor="include-switch">Include unknown</Label>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={run} className="min-h-11">Parse lines</Button>
        <TwoStepClear
          question="Clear all parsed items?"
          onErase={clearAll}
        />
      </div>

      {parsed && (
        <div className="space-y-4">
          {items.length > 0 && (
            <div className="overflow-x-auto rounded-md border border-border">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-muted/50">
                    <th className="p-2 text-left font-medium">Description</th>
                    <th className="p-2 text-left font-medium">Qty</th>
                    <th className="p-2 text-left font-medium">Unit price</th>
                    <th className="p-2 text-left font-medium">Line total</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map(item => (
                    <tr key={item.id} className="border-b last:border-0">
                      <td className="p-2">
                        <Input
                          value={item.description}
                          onChange={e => updateItem(item.id, 'description', e.target.value)}
                          className="min-h-11 h-9"
                          aria-label="Item description"
                        />
                      </td>
                      <td className="p-2">
                        <Input
                          type="number"
                          value={item.qty}
                          onChange={e => updateItem(item.id, 'qty', parseFloat(e.target.value) || 0)}
                          className="min-h-11 h-9 w-20"
                          aria-label="Quantity"
                        />
                      </td>
                      <td className="p-2">
                        <Input
                          type="number"
                          step="0.01"
                          value={item.unit}
                          onChange={e => updateItem(item.id, 'unit', parseFloat(e.target.value) || 0)}
                          className="min-h-11 h-9 w-24"
                          aria-label="Unit price"
                        />
                      </td>
                      <td className="p-2 font-mono">{item.total.toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {unknown.length > 0 && settings.includeUnknown && (
            <div className="rounded-md border border-dashed border-border p-3">
              <p className="mb-2 text-sm font-medium">Unclassified lines (no price found)</p>
              {unknown.map(item => (
                <div key={item.id} className="flex items-center gap-2">
                  <Input
                    value={item.description}
                    onChange={e => updateUnknown(item.id, 'description', e.target.value)}
                    className="min-h-11 h-9 flex-1"
                    aria-label="Unclassified line"
                  />
                  <span className="text-xs text-muted-foreground">no price</span>
                </div>
              ))}
            </div>
          )}

          <div className="flex items-center justify-between rounded-md bg-muted/50 p-3">
            <span className="text-sm font-medium">Running total</span>
            <span className="font-mono text-lg font-semibold">${total.toFixed(2)}</span>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button variant="outline" className="min-h-11" onClick={() => copyWithFeedback(csv)}>Copy CSV</Button>
            <Button variant="outline" className="min-h-11" onClick={handleDownload}>Download CSV</Button>
          </div>
        </div>
      )}
    </div>
  )
}