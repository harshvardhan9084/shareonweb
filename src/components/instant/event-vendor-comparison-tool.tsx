'use client'

// Vendor Comparison Sheet — compare vendor quotes side-by-side, see the
// lowest price per service, and export as CSV or PDF. All data stays on
// this device.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { Plus, Trash2 } from 'lucide-react'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { PrivacyStrip, copyWithFeedback } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = { services: 'Photography\nCatering\nDJ' }

interface Quote {
  vendor: string
  service: string
  price: string
  notes: string
}

export function EventVendorComparisonTool() {
  const [settings, set] = useToolSettings('event-vendor-comparison', DEFAULTS)
  const [quotes, setQuotes] = useState<Quote[]>([])
  const [vendorName, setVendorName] = useState('')
  const [service, setService] = useState('Photography')
  const [price, setPrice] = useState('')
  const [notes, setNotes] = useState('')

  const serviceList = settings.services.split('\n').map(s => s.trim()).filter(Boolean)

  const addQuote = useCallback(() => {
    if (!vendorName.trim() || !price.trim() || isNaN(Number(price)) || Number(price) < 0) {
      toast.error('Enter a vendor name and a valid non-negative price.')
      return
    }
    setQuotes(prev => [...prev, { vendor: vendorName.trim(), service, price: price.trim(), notes: notes.trim() }])
    setVendorName('')
    setPrice('')
    setNotes('')
  }, [vendorName, price, service, notes])

  const removeQuote = useCallback((index: number) => {
    setQuotes(prev => prev.filter((_, i) => i !== index))
  }, [])

  const lowestPricePerService = useCallback((svc: string) => {
    const svcQuotes = quotes.filter(q => q.service === svc)
    if (!svcQuotes.length) return null
    return Math.min(...svcQuotes.map(q => Number(q.price)))
  }, [quotes])

  const combinations = useCallback(() => {
    if (!serviceList.length || !quotes.length) return []
    const perService = serviceList.map(svc => quotes.filter(q => q.service === svc))
    const nonEmpty = perService.filter(arr => arr.length > 0)
    if (!nonEmpty.length) return []
    let combos: Quote[][] = [[]]
    for (const arr of nonEmpty) {
      const next: Quote[][] = []
      for (const combo of combos) {
        for (const q of arr) {
          next.push([...combo, q])
        }
      }
      combos = next
    }
    return combos.map(combo => ({
      quotes: combo,
      total: combo.reduce((sum, q) => sum + Number(q.price), 0)
    })).sort((a, b) => a.total - b.total)
  }, [quotes, serviceList])

  const exportCSV = useCallback(() => {
    if (!quotes.length) {
      toast.error('Add at least one quote first.')
      return
    }
    const header = 'Vendor,Service,Price,Notes\n'
    const rows = quotes.map(q => {
      const esc = (s: string) => `"${s.replace(/"/g, '""')}"`
      return [esc(q.vendor), esc(q.service), esc(q.price), esc(q.notes)].join(',')
    }).join('\n')
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8' })
    downloadBlob(blob, 'vendor-comparison.csv')
  }, [quotes])

  const exportPDF = useCallback(() => {
    if (!quotes.length) {
      toast.error('Add at least one quote first.')
      return
    }
    const lines = [
      'Vendor Comparison Sheet',
      '',
      'Vendor, Service, Price, Notes',
      ...quotes.map(q => `${q.vendor}, ${q.service}, ${q.price}, ${q.notes}`),
      ''
    ]
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, 'vendor-comparison.txt')
  }, [quotes])

  const combos = combinations()

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All quotes are processed in your browser. Nothing is uploaded." />

      <div className="space-y-2">
        <Label htmlFor="services">Services (one per line)</Label>
        <Textarea
          id="services"
          value={settings.services}
          onChange={(e) => set({ services: e.target.value })}
          className="min-h-20"
          placeholder="Photography\nCatering\nDJ"
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="vendor">Vendor name</Label>
          <Input id="vendor" value={vendorName} onChange={(e) => setVendorName(e.target.value)} placeholder="Acme Photo" className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="service-select">Service</Label>
          <Select value={service} onValueChange={setService}>
            <SelectTrigger id="service-select" className="min-h-11 w-full">
              <span>{service}</span>
            </SelectTrigger>
            <SelectContent>
              {serviceList.map(s => (
                <SelectItem key={s} value={s}>{s}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="price">Price ($)</Label>
          <Input id="price" type="number" min="0" step="0.01" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="2500" className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="notes">Notes</Label>
          <Input id="notes" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Includes 4 hours" className="min-h-11" />
        </div>
      </div>

      <Button onClick={addQuote} className="min-h-11 w-full sm:w-auto">
        <Plus className="mr-2 h-4 w-4" /> Add Quote
      </Button>

      {quotes.length > 0 && (
        <>
          <div className="space-y-2">
            <h3 className="text-sm font-medium">Comparison</h3>
            <div className="overflow-x-auto rounded-md border">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-muted">
                    <th className="px-3 py-2 text-left font-medium">Service</th>
                    <th className="px-3 py-2 text-left font-medium">Vendor</th>
                    <th className="px-3 py-2 text-left font-medium">Price</th>
                    <th className="px-3 py-2 text-left font-medium">Notes</th>
                    <th className="px-3 py-2" />
                  </tr>
                </thead>
                <tbody>
                  {quotes.map((q, i) => {
                    const lowest = lowestPricePerService(q.service)
                    const isLowest = lowest !== null && Number(q.price) === lowest
                    return (
                      <tr key={i} className="border-b last:border-0">
                        <td className="px-3 py-2">{q.service}</td>
                        <td className="px-3 py-2">{q.vendor}</td>
                        <td className={`px-3 py-2 font-medium ${isLowest ? 'text-emerald-600' : ''}`}>
                          {'$'}{Number(q.price).toFixed(2)}{isLowest ? ' ✓' : ''}
                        </td>
                        <td className="px-3 py-2 text-muted-foreground">{q.notes || '—'}</td>
                        <td className="px-3 py-2 text-right">
                          <Button variant="ghost" size="sm" className="min-h-11" onClick={() => removeQuote(i)} aria-label={`Remove ${q.vendor}`}>
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {combos.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-sm font-medium">Cheapest Combinations</h3>
              <div className="space-y-1">
                {combos.slice(0, 3).map((combo, i) => (
                  <div key={i} className="flex items-center justify-between rounded-md border px-3 py-2 text-sm">
                    <span>{combo.quotes.map(q => `${q.vendor} (${q.service})`).join(' + ')}</span>
                    <span className="font-medium">{'$'}{combo.total.toFixed(2)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            <Button variant="outline" className="min-h-11" onClick={exportCSV}>Download CSV</Button>
            <Button variant="outline" className="min-h-11" onClick={exportPDF}>Download PDF</Button>
            <Button variant="outline" className="min-h-11" onClick={() => copyWithFeedback(JSON.stringify(quotes, null, 2))}>Copy JSON</Button>
            <TwoStepClear
              question="Clear all quotes?"
              onErase={() => { setQuotes([]); setVendorName(''); setPrice(''); setNotes('') }}
            />
          </div>
        </>
      )}
    </div>
  )
}