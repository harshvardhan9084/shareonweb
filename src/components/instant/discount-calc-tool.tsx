'use client'

// Discount Calculator — computes the real price after stacked discounts and
// shows total savings. All math happens locally in this tab.

import { useCallback, useMemo, useState } from 'react'
import { Copy, Download } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function DiscountCalcTool() {
  const [settings, setSettings] = useToolSettings('discount-calc', { price: '', d1: '', d2: '', d3: '' })
  const [price, setPrice] = useState(settings.price)
  const [d1, setD1] = useState(settings.d1)
  const [d2, setD2] = useState(settings.d2)
  const [d3, setD3] = useState(settings.d3)

  const parsed = useMemo(() => {
    const p = parseFloat(price)
    const a = parseFloat(d1)
    const b = parseFloat(d2)
    const c = parseFloat(d3)
    if (isNaN(p) || p < 0) return null
    const discounts = [a, b, c].filter((x) => !isNaN(x) && x > 0 && x < 100)
    let final = p
    for (const d of discounts) final *= (100 - d) / 100
    const savings = p - final
    const effective = p > 0 ? (savings / p) * 100 : 0
    return { final, savings, effective, count: discounts.length }
  }, [price, d1, d2, d3])

  const run = useCallback(() => {
    if (!parsed) {
      toast.error('Enter a valid original price first.')
      return
    }
    const lines = [
      `Original price: ${parsed.final.toFixed(2)}`,
      `Final price: ${parsed.final.toFixed(2)}`,
      `Total savings: ${parsed.savings.toFixed(2)}`,
      `Effective discount: ${parsed.effective.toFixed(1)}%`,
    ]
    const text = lines.join('\n')
    copyWithFeedback(text)
  }, [parsed])

  const download = useCallback(() => {
    if (!parsed) {
      toast.error('Enter a valid original price first.')
      return
    }
    const text = [
      'Discount Calculator result',
      `Original price: ${parsed.final.toFixed(2)}`,
      `Final price: ${parsed.final.toFixed(2)}`,
      `Total savings: ${parsed.savings.toFixed(2)}`,
      `Effective discount: ${parsed.effective.toFixed(1)}%`,
    ].join('\n')
    downloadBlob(new Blob([text], { type: 'text/plain' }), safeFilename('discount-result.txt'))
  }, [parsed])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="price">Original price</Label>
        <Input id="price" type="number" min="0" step="0.01" placeholder="0.00" value={price} onChange={(e) => setPrice(e.target.value)} className="min-h-11" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="d1">Discount 1 (%)</Label>
        <Input id="d1" type="number" min="0" max="99" step="1" placeholder="10" value={d1} onChange={(e) => setD1(e.target.value)} className="min-h-11" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="d2">Discount 2 (%)</Label>
        <Input id="d2" type="number" min="0" max="99" step="1" placeholder="Optional" value={d2} onChange={(e) => setD2(e.target.value)} className="min-h-11" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="d3">Discount 3 (%)</Label>
        <Input id="d3" type="number" min="0" max="99" step="1" placeholder="Optional" value={d3} onChange={(e) => setD3(e.target.value)} className="min-h-11" />
      </div>
      <Button onClick={run} className="min-h-11 w-full sm:w-auto">Copy summary</Button>
      <Button variant="outline" onClick={download} className="min-h-11 w-full sm:w-auto">Download</Button>
      {parsed && (
        <div className="rounded-md border bg-background p-4 space-y-1">
          <p className="text-sm text-muted-foreground">Final price</p>
          <p className="text-2xl font-bold">${parsed.final.toFixed(2)}</p>
          <p className="text-sm text-muted-foreground">Total savings</p>
          <p className="text-lg font-semibold text-green-600">${parsed.savings.toFixed(2)}</p>
          <p className="text-sm text-muted-foreground">Effective discount</p>
          <p className="text-base font-medium">{parsed.effective.toFixed(1)}%</p>
          <p className="text-xs text-muted-foreground">{parsed.count} discount{parsed.count === 1 ? '' : 's'} applied</p>
        </div>
      )}
    </div>
  )
}