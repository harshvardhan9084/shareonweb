'use client'

// GST Calculator — add or extract GST/VAT at any slab with CGST/SGST split.
// All math happens in the browser; no data leaves this tab.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  slab: '18',
  mode: 'add',
}

const SLABS = [
  { value: '5', label: '5%' },
  { value: '12', label: '12%' },
  { value: '18', label: '18%' },
  { value: '28', label: '28%' },
  { value: 'custom', label: 'Custom' },
]

export function VatGstCalcTool() {
  const [amount, setAmount] = useState('')
  const [customRate, setCustomRate] = useState('')
  const [settings, set] = useToolSettings('vat-gst-calc', DEFAULTS)

  const rate = useMemo(() => {
    if (settings.slab === 'custom') {
      const parsed = parseFloat(customRate)
      return isNaN(parsed) ? 0 : parsed
    }
    return parseFloat(settings.slab) || 0
  }, [settings.slab, customRate])

  const result = useMemo(() => {
    const base = parseFloat(amount)
    if (isNaN(base) || base < 0) return null
    const rateDecimal = rate / 100
    if (rateDecimal < 0) return null
    let net = 0
    let tax = 0
    if (settings.mode === 'add') {
      net = base
      tax = base * rateDecimal
    } else {
      net = base / (1 + rateDecimal)
      tax = base - net
    }
    const cgst = tax / 2
    const sgst = tax / 2
    return {
      net,
      tax,
      total: settings.mode === 'add' ? net + tax : base,
      cgst,
      sgst,
    }
  }, [amount, rate, settings.mode])

  const run = useCallback(() => {
    const base = parseFloat(amount)
    if (isNaN(base) || base < 0) {
      toast.error('Enter a valid amount.')
      return
    }
    if (rate <= 0) {
      toast.error('Enter a rate greater than 0.')
      return
    }
    if (!result) {
      toast.error('Could not calculate.')
      return
    }
    const modeLabel = settings.mode === 'add' ? 'GST added' : 'GST extracted'
    const lines = [
      `${modeLabel} at ${rate}%`,
      `Net amount: ₹${result.net.toFixed(2)}`,
      `Tax amount: ₹${result.tax.toFixed(2)}`,
      `Total: ₹${result.total.toFixed(2)}`,
    ]
    if (rate >= 5) {
      lines.push(`CGST: ₹${result.cgst.toFixed(2)}`)
      lines.push(`SGST: ₹${result.sgst.toFixed(2)}`)
    }
    copyWithFeedback(lines.join('\n'))
  }, [amount, rate, result, settings.mode])

  const showCustom = settings.slab === 'custom'

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your numbers never leave your browser." />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="amount">Amount</Label>
          <Input
            id="amount"
            type="number"
            min="0"
            step="0.01"
            placeholder="0.00"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="slab">GST slab</Label>
          <Select
            value={settings.slab}
            onValueChange={(v) => set({ slab: v })}
          >
            <SelectTrigger id="slab" className="min-h-11">
              <SelectValue placeholder="Select slab" />
            </SelectTrigger>
            <SelectContent>
              {SLABS.map((s) => (
                <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      {showCustom && (
        <div className="space-y-2">
          <Label htmlFor="custom-rate">Custom rate (%)</Label>
          <Input
            id="custom-rate"
            type="number"
            min="0"
            step="0.01"
            placeholder="e.g. 7.5"
            value={customRate}
            onChange={(e) => setCustomRate(e.target.value)}
            className="min-h-11"
          />
        </div>
      )}
      <div className="space-y-2">
        <Label>Mode</Label>
        <div className="flex gap-2">
          <Button
            variant={settings.mode === 'add' ? 'default' : 'outline'}
            className="min-h-11 flex-1"
            onClick={() => set({ mode: 'add' })}
          >
            Add GST
          </Button>
          <Button
            variant={settings.mode === 'extract' ? 'default' : 'outline'}
            className="min-h-11 flex-1"
            onClick={() => set({ mode: 'extract' })}
          >
            Extract GST
          </Button>
        </div>
      </div>
      {result && (
        <div className="rounded-lg border bg-background p-4 space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Net amount</span>
            <span className="font-medium">₹{result.net.toFixed(2)}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Tax amount ({rate}%)</span>
            <span className="font-medium">₹{result.tax.toFixed(2)}</span>
          </div>
          <div className="flex justify-between text-sm font-medium">
            <span>Total</span>
            <span>₹{result.total.toFixed(2)}</span>
          </div>
          {rate >= 5 && (
            <>
              <div className="border-t pt-2" />
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">CGST</span>
                <span>₹{result.cgst.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">SGST</span>
                <span>₹{result.sgst.toFixed(2)}</span>
              </div>
            </>
          )}
          <Button variant="outline" className="min-h-11 w-full" onClick={run}>
            Copy results
          </Button>
        </div>
      )}
    </div>
  )
}
