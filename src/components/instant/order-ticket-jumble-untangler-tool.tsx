'use client'

// Order Ticket Jumble Untangler — parses messy restaurant order ticket text into a
// clean table of items, quantities, and prices. All parsing happens in this tab;
// nothing is sent to a server.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { copyWithFeedback, PrivacyStrip, downloadBlob } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  expandAbbrev: true,
  sortBy: 'name'
}

const ABBREV: Record<string, string> = {
  app: 'appetizer',
  ent: 'entree',
  bev: 'beverage',
  h2o: 'water',
  appz: 'appetizer',
  entr: 'entree',
  sm: 'small',
  lg: 'large',
  xl: 'extra large',
  med: 'medium',
  hse: 'house',
  gtn: 'gratin',
  snd: 'sandwich',
  bgr: 'burger',
  fr: 'fries',
  sl: 'salad',
  sop: 'soup',
  des: 'dessert',
  brk: 'breakfast',
  lnc: 'lunch',
  dnr: 'dinner',
  ckn: 'chicken',
  bf: 'beef',
  pk: 'pork',
  fsh: 'fish',
  vg: 'veggie',
  vgn: 'vegan',
  gf: 'gluten free'
}

interface LineItem {
  qty: number
  name: string
  price: number | null
  unknown: boolean
}

function tokenize(text: string): string[] {
  return text
    .replace(/[\r\n]+/g, ' ')
    .replace(/[\s,;:]+/g, ' ')
    .trim()
    .split(' ')
    .filter(Boolean)
}

function parseLine(line: string): LineItem | null {
  const tokens = tokenize(line)
  if (!tokens.length) return null

  let qty = 1
  let price: number | null = null
  let nameTokens: string[] = []

  // Leading quantity like 2x, 3x, 4
  let idx = 0
  const qtyMatch = tokens[0]?.match(/^(\d+)\s*x?$/i)
  if (qtyMatch) {
    qty = parseInt(qtyMatch[1], 10)
    idx = 1
  }

  // Trailing price like $5.50 or 5.50
  const last = tokens[tokens.length - 1]
  const priceMatch = last?.match(/^\$?([\d]+\.?[\d]*)$/)
  if (priceMatch) {
    price = parseFloat(priceMatch[1])
    tokens.pop()
  }

  const name = tokens.slice(idx).join(' ').toLowerCase().trim()
  if (!name) return null

  const words = name.split(' ')
  const unknown = words.some((w) => !ABBREV[w] && w.length > 2 && !/^[a-z]+$/.test(w))

  return { qty, name, price, unknown }
}

function mergeItems(items: LineItem[]): LineItem[] {
  const map = new Map<string, LineItem>()
  for (const item of items) {
    const existing = map.get(item.name)
    if (existing) {
      existing.qty += item.qty
      if (item.price && !existing.price) existing.price = item.price
    } else {
      map.set(item.name, { ...item })
    }
  }
  return Array.from(map.values())
}

export function OrderTicketJumbleUntanglerTool() {
  const [input, setInput] = useState('')
  const [dictionary, setDictionary] = useState<Record<string, string>>({})
  const [settings, set] = useToolSettings('order-ticket-jumble-untangler', DEFAULTS)

  const items = useMemo(() => {
    if (!input.trim()) return []
    const lines = input.split(/[\r\n]+/).filter((l) => l.trim())
    const parsed = lines.map(parseLine).filter((l): l is LineItem => l !== null)
    const merged = mergeItems(parsed)

    if (settings.expandAbbrev) {
      for (const item of merged) {
        const words = item.name.split(' ')
        item.name = words.map((w) => dictionary[w] || ABBREV[w] || w).join(' ')
      }
    }

    if (settings.sortBy === 'name') {
      merged.sort((a, b) => a.name.localeCompare(b.name))
    } else if (settings.sortBy === 'qty') {
      merged.sort((a, b) => b.qty - a.qty)
    } else if (settings.sortBy === 'price') {
      merged.sort((a, b) => (a.price ?? 0) - (b.price ?? 0))
    }

    return merged
  }, [input, settings, dictionary])

  const run = useCallback(() => {
    if (!input.trim()) {
      toast.error('Paste an order ticket first.')
      return
    }
    if (!items.length) {
      toast.error("Couldn't find any line items in that text.")
      return
    }
    toast.success(`Parsed ${items.length} unique items.`)
  }, [input, items])

  const downloadCsv = useCallback(() => {
    if (!items.length) {
      toast.error('Nothing to download yet.')
      return
    }
    const header = 'Quantity,Item,Price\n'
    const rows = items
      .map((i) => `${i.qty},"${i.name.replace(/"/g, '""')}",${i.price ?? ''}`)
      .join('\n')
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8' })
    downloadBlob(blob, 'order-ticket.csv')
  }, [items])

  const addToDictionary = useCallback((abbrev: string) => {
    const expansion = window.prompt(`Expand "${abbrev}" to:`)
    if (expansion && expansion.trim()) {
      setDictionary((d) => ({ ...d, [abbrev]: expansion.trim() }))
      toast.success(`Added "${abbrev}" to dictionary.`)
    }
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your order text is parsed right here in this tab. Nothing is sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="ticket-input">Order ticket text</Label>
        <Textarea
          id="ticket-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="2x burger, 1x fries..."
          className="min-h-32"
        />
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="space-y-2">
          <Label htmlFor="sort-select">Sort by</Label>
          <Select value={settings.sortBy} onValueChange={(v) => set({ sortBy: v })}>
            <SelectTrigger id="sort-select" className="min-h-11 w-full sm:w-40">
              <SelectValue placeholder="Sort by" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="name">Name</SelectItem>
              <SelectItem value="qty">Quantity</SelectItem>
              <SelectItem value="price">Price</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <Button onClick={run} className="min-h-11 w-full sm:w-auto">
          Parse ticket
        </Button>
        <Button variant="outline" onClick={downloadCsv} className="min-h-11 w-full sm:w-auto">
          Download CSV
        </Button>
      </div>

      {items.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-medium">Line items</h3>
            <Badge variant="secondary">{items.length} unique</Badge>
          </div>
          <div className="overflow-x-auto rounded-md border">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/50">
                  <th className="px-3 py-2 text-left font-medium">Qty</th>
                  <th className="px-3 py-2 text-left font-medium">Item</th>
                  <th className="px-3 py-2 text-right font-medium">Price</th>
                  <th className="px-3 py-2"></th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item.name} className="border-b last:border-0">
                    <td className="px-3 py-2">{item.qty}</td>
                    <td className="px-3 py-2">
                      <span className="capitalize">{item.name}</span>
                      {item.unknown && (
                        <Badge variant="outline" className="ml-2 text-xs">
                          unknown
                        </Badge>
                      )}
                    </td>
                    <td className="px-3 py-2 text-right">
                      {item.price ? `$${item.price.toFixed(2)}` : '—'}
                    </td>
                    <td className="px-3 py-2 text-right">
                      {item.unknown && (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="min-h-11"
                          onClick={() => addToDictionary(item.name.split(' ')[0])}
                        >
                          Fix
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              className="min-h-11"
              onClick={() => copyWithFeedback(JSON.stringify(items, null, 2))}
            >
              Copy JSON
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
