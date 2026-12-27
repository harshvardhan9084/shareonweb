'use client'

// Shared Grocery Splitter — paste a receipt, assign items to roommates,
// and get per-person totals, a CSV, and a chat-ready summary. All parsing
// and math happen in this tab with plain browser APIs.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { TwoStepClear } from '@/components/instant/two-step-clear'

const DEFAULTS = { names: '' }

interface ReceiptItem {
  name: string
  price: number
  line: string
  assigned: number[]
}

function parseReceipt(text: string): { items: ReceiptItem[]; skipped: string[] } {
  const items: ReceiptItem[] = []
  const skipped: string[] = []
  const lines = text.split(/\r?\n/)
  const priceRe = /([$€£¥]?)\s*(\d+(?:\.\d{1,2})?)\s*([$€£¥]?)/

  for (const raw of lines) {
    const line = raw.trim()
    if (!line) continue
    const match = line.match(priceRe)
    if (!match || !match[2]) {
      skipped.push(line)
      continue
    }
    const price = parseFloat(match[2])
    if (isNaN(price) || price <= 0) {
      skipped.push(line)
      continue
    }
    const name = line.replace(match[0], '').trim() || 'Item'
    items.push({ name, price, line, assigned: [] })
  }
  return { items, skipped }
}

export function SharedGroceryReceiptSplitterTool() {
  const [receiptText, setReceiptText] = useState('')
  const [items, setItems] = useState<ReceiptItem[]>([])
  const [skippedLines, setSkippedLines] = useState<string[]>([])
  const [settings, set] = useToolSettings('shared-grocery-receipt-splitter', DEFAULTS)

  const names = useMemo(
    () => settings.names.split(',').map((n) => n.trim()).filter(Boolean),
    [settings.names]
  )

  const parseReceiptText = useCallback(() => {
    if (!receiptText.trim()) {
      toast.error('Paste a receipt first.')
      return
    }
    if (names.length === 0) {
      toast.error('Add at least one roommate name.')
      return
    }
    const { items: parsed, skipped } = parseReceipt(receiptText)
    if (parsed.length === 0) {
      toast.error('No valid items found in that text.')
      return
    }
    setItems(parsed)
    setSkippedLines(skipped)
    if (skipped.length > 0) {
      toast.info(`${skipped.length} line${skipped.length === 1 ? '' : 's'} skipped (no price found).`)
    }
  }, [receiptText, names])

  const toggleAssignment = useCallback((itemIdx: number, personIdx: number) => {
    setItems((prev) =>
      prev.map((item, i) => {
        if (i !== itemIdx) return item
        const assigned = item.assigned.includes(personIdx)
          ? item.assigned.filter((p) => p !== personIdx)
          : [...item.assigned, personIdx]
        return { ...item, assigned }
      })
    )
  }, [])

  const assignAll = useCallback((itemIdx: number) => {
    setItems((prev) =>
      prev.map((item, i) =>
        i === itemIdx ? { ...item, assigned: names.map((_, idx) => idx) } : item
      )
    )
  }, [names])

  const totals = useMemo(() => {
    const t = names.map(() => 0)
    for (const item of items) {
      if (item.assigned.length === 0) continue
      const share = item.price / item.assigned.length
      for (const idx of item.assigned) {
        t[idx] += share
      }
    }
    return t.map((v) => Math.round(v * 100) / 100)
  }, [items, names])

  const csvSummary = useMemo(() => {
    if (items.length === 0) return ''
    const header = ['Item', 'Price', ...names].join(',')
    const rows = items.map((item) => {
      const cells = [
        `"${item.name.replace(/"/g, '""')}"`,
        item.price.toFixed(2),
        ...names.map((_, i) => (item.assigned.includes(i) ? 'x' : ''))
      ]
      return cells.join(',')
    })
    const totalRow = ['Total', '', ...totals.map((t) => t.toFixed(2))]
    return [header, ...rows, totalRow].join('\n')
  }, [items, names, totals])

  const chatBlurb = useMemo(() => {
    if (names.length === 0) return ''
    const parts = names.map((name, i) => `${name} owes $${totals[i].toFixed(2)}`)
    return parts.join(' · ')
  }, [names, totals])

  const clearAll = useCallback(() => {
    setReceiptText('')
    setItems([])
    setSkippedLines([])
    set({ names: '' })
  }, [set])

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="Everything runs in this tab — your receipt and names never leave your device." />

      <div className="space-y-2">
        <Label htmlFor="receipt-input">Paste grocery receipt</Label>
        <textarea
          id="receipt-input"
          className="min-h-28 w-full rounded-md border bg-background p-3 text-sm"
          placeholder="e.g. Apples 3.50\nMilk 2.99\nBread $1.80"
          value={receiptText}
          onChange={(e) => setReceiptText(e.target.value)}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="names-input">Roommate names (comma-separated)</Label>
        <Input
          id="names-input"
          className="min-h-11"
          placeholder="Alex, Sam, Jordan"
          value={settings.names}
          onChange={(e) => set({ names: e.target.value })}
        />
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={parseReceiptText} className="min-h-11">Parse receipt</Button>
        <TwoStepClear
          question="Clear all receipt data?"
          onErase={clearAll}
        />
      </div>

      {items.length > 0 && (
        <div className="space-y-4">
          <div className="overflow-x-auto rounded-md border">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/50">
                  <th className="p-2 text-left">Item</th>
                  <th className="p-2 text-right">Price</th>
                  {names.map((name) => (
                    <th key={name} className="p-2 text-center">{name}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {items.map((item, idx) => (
                  <tr key={idx} className="border-b">
                    <td className="p-2">{item.name}</td>
                    <td className="p-2 text-right">${item.price.toFixed(2)}</td>
                    {names.map((_, personIdx) => (
                      <td key={personIdx} className="p-2 text-center">
                        <Checkbox
                          checked={item.assigned.includes(personIdx)}
                          onCheckedChange={() => toggleAssignment(idx, personIdx)}
                          className="h-5 w-5"
                        />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="font-medium">
                  <td className="p-2" colSpan={2}>Total</td>
                  {totals.map((t, i) => (
                    <td key={i} className="p-2 text-center">${t.toFixed(2)}</td>
                  ))}
                </tr>
              </tfoot>
            </table>
          </div>

          <Button variant="outline" size="sm" className="min-h-11" onClick={() => assignAll(0)}>
            Assign all to everyone
          </Button>

          <div className="space-y-2 rounded-md border p-3">
            <Label>Chat summary</Label>
            <div className="flex items-center gap-2">
              <code className="flex-1 break-all text-sm">{chatBlurb}</code>
              <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(chatBlurb)}>
                Copy
              </Button>
            </div>
          </div>

          <div className="space-y-2 rounded-md border p-3">
            <Label>CSV summary</Label>
            <div className="flex items-center gap-2">
              <code className="flex-1 break-all whitespace-pre-wrap text-xs">{csvSummary}</code>
              <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(csvSummary)}>
                Copy CSV
              </Button>
            </div>
          </div>

          {skippedLines.length > 0 && (
            <div className="rounded-md border border-dashed p-3 text-sm text-muted-foreground">
              <p className="font-medium">Skipped {skippedLines.length} line{skippedLines.length === 1 ? '' : 's'}:</p>
              <ul className="mt-1 list-inside list-disc">
                {skippedLines.slice(0, 5).map((line, i) => (
                  <li key={i}>{line}</li>
                ))}
                {skippedLines.length > 5 && <li>…and {skippedLines.length - 5} more</li>}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  )
}