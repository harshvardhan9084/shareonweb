'use client'

// Cash Drawer Count — guides the user through counting bills and coins in a
// cash drawer, compares the total to the expected POS amount, shows the
// over/short difference, and generates a printable count sheet. Everything
// runs on-device with plain browser APIs — nothing is uploaded.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { downloadBlob, safeFilename } from '@/lib/download'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { operator: '' }

const DENOMS = [
  { label: '$100 bills', value: 100, type: 'bill' },
  { label: '$50 bills', value: 50, type: 'bill' },
  { label: '$20 bills', value: 20, type: 'bill' },
  { label: '$10 bills', value: 10, type: 'bill' },
  { label: '$5 bills', value: 5, type: 'bill' },
  { label: '$1 bills', value: 1, type: 'bill' },
  { label: 'Quarters', value: 0.25, type: 'coin' },
  { label: 'Dimes', value: 0.1, type: 'coin' },
  { label: 'Nickels', value: 0.05, type: 'coin' },
  { label: 'Pennies', value: 0.01, type: 'coin' },
]

export function CashRegisterCountTool() {
  const [settings, set] = useToolSettings('cash-register-count', DEFAULTS)
  const [expected, setExpected] = useState('')
  const [counts, setCounts] = useState<Record<string, string>>({})
  const [showSheet, setShowSheet] = useState(false)

  const expectedNum = parseFloat(expected) || 0

  const total = useMemo(() => {
    return DENOMS.reduce((sum, d) => {
      const qty = parseInt(counts[d.label] || '0', 10)
      return sum + (isNaN(qty) ? 0 : qty * d.value)
    }, 0)
  }, [counts])

  const diff = total - expectedNum
  const diffAbs = Math.abs(diff)

  const updateCount = useCallback((label: string, value: string) => {
    setCounts(prev => ({ ...prev, [label]: value }))
  }, [])

  const run = useCallback(() => {
    if (!expected || parseFloat(expected) < 0 || isNaN(parseFloat(expected))) {
      toast.error('Enter a valid expected amount from your POS.')
      return
    }
    if (total === 0) {
      toast.error('Enter at least one denomination count.')
      return
    }
    setShowSheet(true)
    toast.success('Count sheet generated.')
  }, [expected, total])

  const generateSheetText = useCallback(() => {
    const date = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
    const lines = [
      'CASH DRAWER COUNT SHEET',
      '========================',
      `Date: ${date}`,
      `Operator: ${settings.operator || '—'}`,
      `Expected (POS): $${expectedNum.toFixed(2)}`,
      '',
      'Denomination          Qty       Value',
      '-------------------------------------',
    ]
    DENOMS.forEach(d => {
      const qty = parseInt(counts[d.label] || '0', 10)
      const qtyStr = isNaN(qty) ? '0' : String(qty)
      const val = (isNaN(qty) ? 0 : qty * d.value).toFixed(2)
      lines.push(`${d.label.padEnd(20)} ${qtyStr.padStart(4)}   $${val.padStart(9)}`)
    })
    lines.push('-------------------------------------')
    lines.push(`TOTAL COUNTED: $${total.toFixed(2)}`)
    lines.push(`EXPECTED:      $${expectedNum.toFixed(2)}`)
    lines.push(`DIFFERENCE:     $${diff.toFixed(2)} (${diff >= 0 ? 'OVER' : 'SHORT'})`)
    lines.push('')
    lines.push('Operator signature: ______________________')
    lines.push('Manager signature:  ______________________')
    return lines.join('\n')
  }, [counts, expectedNum, total, diff, settings.operator])

  const downloadSheet = useCallback(() => {
    const blob = new Blob([generateSheetText()], { type: 'text/plain' })
    const name = safeFilename(`cash-count-${settings.operator || 'operator'}-${new Date().toISOString().slice(0, 10)}.txt`)
    downloadBlob(blob, name)
  }, [generateSheetText, settings.operator])

  const printSheet = useCallback(() => {
    const win = window.open('', '_blank')
    if (!win) {
      toast.error('Pop-up blocked. Allow pop-ups to print.')
      return
    }
    win.document.write(`<pre style="font-family:monospace;font-size:14px;line-height:1.5;">${generateSheetText().replace(/</g, '&lt;')}</pre>`)
    win.document.close()
    win.print()
  }, [generateSheetText])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />

      <div className="grid gap-6 md:grid-cols-2">
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="expected">Expected amount from POS</Label>
            <Input
              id="expected"
              type="number"
              inputMode="decimal"
              min="0"
              step="0.01"
              placeholder="0.00"
              value={expected}
              onChange={(e) => setExpected(e.target.value)}
              className="min-h-11"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="operator">Operator name</Label>
            <Input
              id="operator"
              type="text"
              placeholder="Your name"
              value={settings.operator}
              onChange={(e) => set({ operator: e.target.value })}
              className="min-h-11"
            />
          </div>
        </div>

        <Card>
          <CardContent className="pt-6 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Total counted</span>
              <span className="text-2xl font-bold">${total.toFixed(2)}</span>
            </div>
            <Separator />
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Expected</span>
              <span className="text-lg font-semibold">${expectedNum.toFixed(2)}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Difference</span>
              <Badge variant={diff >= 0 ? 'default' : 'destructive'} className="min-h-8">
                {diff >= 0 ? 'OVER' : 'SHORT'} ${diffAbs.toFixed(2)}
              </Badge>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {DENOMS.map(d => (
          <div key={d.label} className="space-y-2">
            <Label htmlFor={`count-${d.label.replace(/[^a-z0-9]/gi, '')}`}>{d.label}</Label>
            <Input
              id={`count-${d.label.replace(/[^a-z0-9]/gi, '')}`}
              type="number"
              inputMode="numeric"
              min="0"
              step="1"
              placeholder="0"
              value={counts[d.label] || ''}
              onChange={(e) => updateCount(d.label, e.target.value)}
              className="min-h-11"
            />
          </div>
        ))}
      </div>

      <Button onClick={run} className="min-h-11 w-full sm:w-auto">Generate count sheet</Button>

      {showSheet && (
        <Card>
          <CardContent className="pt-6 space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="text-lg font-semibold">Count sheet preview</h2>
              <Button variant="outline" size="sm" className="min-h-11" onClick={printSheet}>Print</Button>
              <Button variant="outline" size="sm" className="min-h-11" onClick={downloadSheet}>Download</Button>
              <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(generateSheetText())}>Copy</Button>
            </div>
            <pre className="rounded-md border bg-muted p-4 text-xs overflow-x-auto whitespace-pre-wrap">
              {generateSheetText()}
            </pre>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
