'use client'

// Receipt Tax Allocator — splits sales tax proportionally across receipt items,
// supports category-level rates (food vs. alcohol), and suggests a tip from the
// pre-tax total. All math happens in this tab with plain browser APIs.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { copyWithFeedback, DownloadAllButton, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  taxRateFood: 8.5,
  taxRateAlcohol: 10,
  tipPercent: 18,
  category: 'food',
}

const CATEGORIES = [
  { value: 'food', label: 'Food' },
  { value: 'alcohol', label: 'Alcohol' },
]

interface LineItem {
  id: number
  name: string
  price: number
  category: 'food' | 'alcohol'
}

interface AllocatedItem {
  name: string
  price: number
  category: string
  tax: number
  total: number
}

export function PosReceiptTaxAnalyzerTool() {
  const [settings, set] = useToolSettings('pos-receipt-tax-analyzer', DEFAULTS)
  const [lines, setLines] = useState<LineItem[]>([
    { id: 1, name: '', price: 0, category: 'food' },
    { id: 2, name: '', price: 0, category: 'food' },
  ])
  const [nextId, setNextId] = useState(3)
  const [rawText, setRawText] = useState('')

  const parseCSV = useCallback((text: string): LineItem[] => {
    const rows = text.trim().split(/\r?\n/)
    const parsed: LineItem[] = []
    let id = 1
    for (const row of rows) {
      const parts = row.split(',').map((s) => s.trim())
      if (parts.length < 2) continue
      const name = parts[0]
      const price = parseFloat(parts[1])
      const cat = parts[2]?.toLowerCase().startsWith('alc') ? 'alcohol' : 'food'
      if (!name || isNaN(price) || price < 0) continue
      parsed.push({ id: id++, name, price, category: cat })
    }
    return parsed
  }, [])

  const handleImport = useCallback(
    (files: File[]) => {
      const file = files[0]
      if (!file) return
      const reader = new FileReader()
      reader.onload = () => {
        const text = String(reader.result ?? '')
        const parsed = parseCSV(text)
        if (parsed.length === 0) {
          toast.error('Could not parse any valid lines from the CSV.')
          return
        }
        setLines(parsed)
        setNextId(parsed.length + 1)
        toast.success(`Imported ${parsed.length} item${parsed.length === 1 ? '' : 's'} from ${file.name}.`)
      }
      reader.readAsText(file)
    },
    [parseCSV]
  )

  const handlePaste = useCallback((text: string) => {
    setRawText(text)
    const parsed = parseCSV(text)
    if (parsed.length > 0) {
      setLines(parsed)
      setNextId(parsed.length + 1)
      toast.success(`Parsed ${parsed.length} item${parsed.length === 1 ? '' : 's'} from paste.`)
    } else {
      toast.error('No valid lines found. Use CSV format: name, price, category (food/alcohol).')
    }
  }, [parseCSV])

  const updateLine = useCallback((id: number, patch: Partial<LineItem>) => {
    setLines((prev) => prev.map((line) => (line.id === id ? { ...line, ...patch } : line)))
  }, [])

  const addLine = useCallback(() => {
    setLines((prev) => [...prev, { id: nextId, name: '', price: 0, category: 'food' }])
    setNextId((id) => id + 1)
  }, [nextId])

  const removeLine = useCallback((id: number) => {
    setLines((prev) => prev.filter((line) => line.id !== id))
  }, [])

  const clearAll = useCallback(() => {
    setLines([{ id: 1, name: '', price: 0, category: 'food' }])
    setNextId(2)
    setRawText('')
  }, [])

  const validLines = useMemo(() => lines.filter((l) => l.name.trim() && l.price > 0), [lines])

  const result = useMemo(() => {
    if (validLines.length === 0) return null
    const taxRate = (cat: 'food' | 'alcohol') =>
      cat === 'alcohol' ? settings.taxRateAlcohol : settings.taxRateFood

    const items: AllocatedItem[] = validLines.map((l) => {
      const rate = taxRate(l.category)
      const tax = (l.price * rate) / 100
      return {
        name: l.name.trim(),
        price: l.price,
        category: l.category,
        tax,
        total: l.price + tax,
      }
    })

    const preTax = items.reduce((sum, i) => sum + i.price, 0)
    const totalTax = items.reduce((sum, i) => sum + i.tax, 0)
    const postTax = preTax + totalTax
    const tip = (preTax * settings.tipPercent) / 100
    const grandTotal = postTax + tip

    return { items, preTax, totalTax, postTax, tip, grandTotal }
  }, [validLines, settings])

  const buildReport = useCallback(() => {
    if (!result) return ''
    const header = 'Receipt Tax Allocation'
    const sep = '—'.repeat(40)
    const itemLines = result.items
      .map(
        (i) =>
          `${i.name} | ${i.category} | $${i.price.toFixed(2)} | tax $${i.tax.toFixed(2)} | total $${i.total.toFixed(2)}`
      )
      .join('\n')
    return [
      header,
      sep,
      ...itemLines.split('\n'),
      sep,
      `Pre-tax subtotal: $${result.preTax.toFixed(2)}`,
      `Total tax: $${result.totalTax.toFixed(2)}`,
      `Post-tax subtotal: $${result.postTax.toFixed(2)}`,
      `Suggested tip (${settings.tipPercent}%): $${result.tip.toFixed(2)}`,
      `Grand total: $${result.grandTotal.toFixed(2)}`,
    ].join('\n')
  }, [result, settings.tipPercent])

  const handleCopy = useCallback(() => {
    const report = buildReport()
    if (!report) {
      toast.error('Add at least one item with a price first.')
      return
    }
    copyWithFeedback(report)
  }, [buildReport])

  const handleDownload = useCallback(() => {
    if (!result) {
      toast.error('Add at least one item with a price first.')
      return
    }
    const report = buildReport()
    const blob = new Blob([report], { type: 'text/plain;charset=utf-8' })
    return { blob, name: 'receipt-tax-breakdown.txt' }
  }, [result, buildReport])

  const handlePrint = useCallback(() => {
    if (!result) {
      toast.error('Add at least one item with a price first.')
      return
    }
    const win = window.open('', '_blank')
    if (!win) {
      toast.error('Pop-up blocked. Allow pop-ups to print.')
      return
    }
    win.document.write(`<html><head><title>Receipt Tax Breakdown</title><style>body{font-family:monospace;padding:24px}table{border-collapse:collapse;width:100%}td,th{border:1px solid #ccc;padding:6px;text-align:left}th{background:#f5f5f5}</style></head><body>`)
    win.document.write(`<h2>Receipt Tax Allocation</h2>`)
    win.document.write(`<table><thead><tr><th>Item</th><th>Category</th><th>Price</th><th>Tax</th><th>Total</th></tr></thead><tbody>`)
    result.items.forEach((i) => {
      win.document.write(
        `<tr><td>${i.name}</td><td>${i.category}</td><td>$${i.price.toFixed(2)}</td><td>$${i.tax.toFixed(2)}</td><td>$${i.total.toFixed(2)}</td></tr>`
      )
    })
    win.document.write(`</tbody></table>`)
    win.document.write(`<p><strong>Pre-tax subtotal:</strong> $${result.preTax.toFixed(2)}</p>`)
    win.document.write(`<p><strong>Total tax:</strong> $${result.totalTax.toFixed(2)}</p>`)
    win.document.write(`<p><strong>Post-tax subtotal:</strong> $${result.postTax.toFixed(2)}</p>`)
    win.document.write(`<p><strong>Suggested tip (${settings.tipPercent}%):</strong> $${result.tip.toFixed(2)}</p>`)
    win.document.write(`<p><strong>Grand total:</strong> $${result.grandTotal.toFixed(2)}</p>`)
    win.document.write(`</body></html>`)
    win.document.close()
    win.print()
  }, [result, settings.tipPercent])

  const downloadData = handleDownload()

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything runs in this tab. Your receipt data never leaves your device." />

      <div className="space-y-2">
        <Label htmlFor="paste-area">Paste CSV (name, price, category)</Label>
        <textarea
          id="paste-area"
          value={rawText}
          onChange={(e) => setRawText(e.target.value)}
          placeholder="Burger, 12.50, food\nBeer, 6.00, alcohol"
          className="min-h-24 w-full rounded-md border bg-background p-3 text-sm"
        />
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            className="min-h-11"
            onClick={() => handlePaste(rawText)}
          >
            Parse pasted text
          </Button>
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <Label>Items</Label>
          <Button variant="outline" size="sm" className="min-h-11" onClick={addLine}>
            + Add item
          </Button>
        </div>
        {lines.map((line) => (
          <div key={line.id} className="grid grid-cols-1 gap-2 rounded-md border p-3 sm:grid-cols-[1fr_100px_120px_auto]">
            <div className="space-y-1">
              <Label htmlFor={`name-${line.id}`} className="text-xs">Item name</Label>
              <Input
                id={`name-${line.id}`}
                value={line.name}
                onChange={(e) => updateLine(line.id, { name: e.target.value })}
                placeholder="Item"
                className="min-h-11"
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor={`price-${line.id}`} className="text-xs">Price ($)</Label>
              <Input
                id={`price-${line.id}`}
                type="number"
                min="0"
                step="0.01"
                value={line.price || ''}
                onChange={(e) => updateLine(line.id, { price: parseFloat(e.target.value) || 0 })}
                placeholder="0.00"
                className="min-h-11"
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor={`cat-${line.id}`} className="text-xs">Category</Label>
              <Select
                value={line.category}
                onValueChange={(v) => updateLine(line.id, { category: v as 'food' | 'alcohol' })}
              >
                <SelectTrigger id={`cat-${line.id}`} className="min-h-11">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CATEGORIES.map((c) => (
                    <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Button
              variant="ghost"
              size="sm"
              className="self-end min-h-11 text-muted-foreground"
              onClick={() => removeLine(line.id)}
              aria-label={`Remove ${line.name || 'item'}`}
            >
              ✕
            </Button>
          </div>
        ))}
        <TwoStepClear
          question="Clear all items?"
          onErase={clearAll}
          confirmLabel="Clear"
          keepLabel="Cancel"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="tax-food">Food tax rate (%)</Label>
          <Input
            id="tax-food"
            type="number"
            min="0"
            step="0.1"
            value={settings.taxRateFood}
            onChange={(e) => set({ taxRateFood: parseFloat(e.target.value) || 0 })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="tax-alcohol">Alcohol tax rate (%)</Label>
          <Input
            id="tax-alcohol"
            type="number"
            min="0"
            step="0.1"
            value={settings.taxRateAlcohol}
            onChange={(e) => set({ taxRateAlcohol: parseFloat(e.target.value) || 0 })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="tip-percent">Tip suggestion (%)</Label>
          <Input
            id="tip-percent"
            type="number"
            min="0"
            step="1"
            value={settings.tipPercent}
            onChange={(e) => set({ tipPercent: parseFloat(e.target.value) || 0 })}
            className="min-h-11"
          />
        </div>
      </div>

      {result && (
        <div className="space-y-4 rounded-md border bg-background p-4">
          <h3 className="text-base font-semibold">Itemized Tax Allocation</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-muted-foreground">
                  <th className="py-2 pr-4 font-medium">Item</th>
                  <th className="py-2 pr-4 font-medium">Category</th>
                  <th className="py-2 pr-4 text-right font-medium">Price</th>
                  <th className="py-2 pr-4 text-right font-medium">Tax</th>
                  <th className="py-2 text-right font-medium">Total</th>
                </tr>
              </thead>
              <tbody>
                {result.items.map((i, idx) => (
                  <tr key={idx} className="border-b last:border-0">
                    <td className="py-2 pr-4">{i.name}</td>
                    <td className="py-2 pr-4 capitalize">{i.category}</td>
                    <td className="py-2 pr-4 text-right">${i.price.toFixed(2)}</td>
                    <td className="py-2 pr-4 text-right">${i.tax.toFixed(2)}</td>
                    <td className="py-2 text-right font-medium">${i.total.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="space-y-1 text-sm">
            <p className="flex justify-between"><span className="text-muted-foreground">Pre-tax subtotal</span><span>${result.preTax.toFixed(2)}</span></p>
            <p className="flex justify-between"><span className="text-muted-foreground">Total tax</span><span>${result.totalTax.toFixed(2)}</span></p>
            <p className="flex justify-between"><span className="text-muted-foreground">Post-tax subtotal</span><span className="font-medium">${result.postTax.toFixed(2)}</span></p>
            <p className="flex justify-between"><span className="text-muted-foreground">Suggested tip ({settings.tipPercent}%)</span><span>${result.tip.toFixed(2)}</span></p>
            <p className="flex justify-between border-t pt-2"><span className="font-medium">Grand total</span><span className="font-semibold">${result.grandTotal.toFixed(2)}</span></p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" className="min-h-11" onClick={handleCopy}>
              Copy report
            </Button>
            <Button variant="outline" className="min-h-11" onClick={handlePrint}>
              Print
            </Button>
            {downloadData && (
              <DownloadAllButton
                files={[{ name: downloadData.name, blob: downloadData.blob }]}
                archiveName="receipt-tax-breakdown.zip"
              />
            )}
          </div>
        </div>
      )}
    </div>
  )
}