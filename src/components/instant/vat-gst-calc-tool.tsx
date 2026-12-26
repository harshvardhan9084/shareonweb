'use client'

// GST Calculator — adds or extracts GST/VAT at any slab with a CGST/SGST split.
// All math is done in the browser; nothing leaves this device.

import { useCallback, useMemo, useState } from 'react'
import { Calculator, Copy, Download } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import {
  PrivacyStrip,
  copyWithFeedback,
  downloadBlob,
  safeFilename,
} from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const SLABS = [
  { value: '5', label: '5%' },
  { value: '12', label: '12%' },
  { value: '18', label: '18%' },
  { value: '28', label: '28%' },
  { value: 'custom', label: 'Custom' },
]

export function VatGstCalcTool() {
  const settings = useToolSettings('vat-gst-calc-settings-v1', {
    mode: 'add',
    slab: '18',
    customRate: '18',
  })

  const [amount, setAmount] = useState('')
  const [error, setError] = useState('')

  const rate = settings.slab === 'custom' ? Number(settings.customRate) : Number(settings.slab)

  const result = useMemo(() => {
    const amt = Number(amount)
    if (!amount || Number.isNaN(amt) || !Number.isFinite(amt) || amt <= 0) return null
    if (rate < 0 || rate > 100 || Number.isNaN(rate) || !Number.isFinite(rate)) return null
    const tax = settings.mode === 'add' ? (amt * rate) / 100 : amt - amt / (1 + rate / 100)
    const base = settings.mode === 'add' ? amt : amt - tax
    const total = settings.mode === 'add' ? amt + tax : amt
    return {
      base,
      tax,
      total,
      cgst: tax / 2,
      sgst: tax / 2,
    }
  }, [amount, rate, settings.mode])

  const run = useCallback(() => {
    const amt = Number(amount)
    if (!amount || Number.isNaN(amt) || !Number.isFinite(amt) || amt <= 0) {
      toast.error('Enter a valid amount greater than zero.')
      setError('Enter a valid amount greater than zero.')
      return
    }
    if (rate < 0 || rate > 100 || Number.isNaN(rate) || !Number.isFinite(rate)) {
      toast.error('Rate must be between 0 and 100.')
      setError('Rate must be between 0 and 100.')
      return
    }
    setError('')
    if (!result) return
    const modeLabel = settings.mode === 'add' ? 'Add' : 'Extract'
    const lines = [
      `${modeLabel} GST @ ${rate}%`,
      `Base: ${result.base.toFixed(2)}`,
      `Tax: ${result.tax.toFixed(2)}`,
      `CGST: ${result.cgst.toFixed(2)}`,
      `SGST: ${result.sgst.toFixed(2)}`,
      `Total: ${result.total.toFixed(2)}`,
    ]
    const text = lines.join('\n')
    downloadBlob(text, safeFilename('gst-calculation') + '.txt', 'text/plain')
    toast.success('Calculation downloaded.')
  }, [amount, rate, result, settings.mode])

  const copyResult = useCallback(() => {
    if (!result) return
    const text = `Base: ${result.base.toFixed(2)}\nTax: ${result.tax.toFixed(2)}\nCGST: ${result.cgst.toFixed(2)}\nSGST: ${result.sgst.toFixed(2)}\nTotal: ${result.total.toFixed(2)}`
    copyWithFeedback(text)
  }, [result])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="gst-amount">Amount</Label>
        <Input
          id="gst-amount"
          type="number"
          min="0"
          step="0.01"
          placeholder="Enter amount"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          className="min-h-11"
        />
        {error && <p className="text-sm text-destructive">{error}</p>}
      </div>

      <div className="space-y-2">
        <Label>Mode</Label>
        <RadioGroup
          value={settings.mode}
          onValueChange={(v) => settings.set({ mode: v as 'add' | 'extract' })}
          className="flex flex-col gap-2 sm:flex-row sm:gap-4"
        >
          <div className="flex items-center gap-2">
            <RadioGroupItem value="add" id="mode-add" className="h-5 w-5" />
            <Label htmlFor="mode-add" className="font-normal">Add GST</Label>
          </div>
          <div className="flex items-center gap-2">
            <RadioGroupItem value="extract" id="mode-extract" className="h-5 w-5" />
            <Label htmlFor="mode-extract" className="font-normal">Extract GST</Label>
          </div>
        </RadioGroup>
      </div>

      <div className="space-y-2">
        <Label htmlFor="gst-slab">Rate</Label>
        <Select
          value={settings.slab}
          onValueChange={(v) => settings.set({ slab: v })}
        >
          <SelectTrigger id="gst-slab" className="min-h-11 w-full">
            <SelectValue placeholder="Select slab" />
          </SelectTrigger>
          <SelectContent>
            {SLABS.map((s) => (
              <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        {settings.slab === 'custom' && (
          <div className="space-y-2 pt-2">
            <Label htmlFor="gst-custom-rate">Custom rate (%)</Label>
            <Input
              id="gst-custom-rate"
              type="number"
              min="0"
              max="100"
              step="0.01"
              value={settings.customRate}
              onChange={(e) => settings.set({ customRate: e.target.value })}
              className="min-h-11"
            />
          </div>
        )}
      </div>

      <Button onClick={run} className="min-h-11 w-full sm:w-auto">
        <Calculator className="mr-2 h-4 w-4" />
        Calculate
      </Button>

      {result && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center justify-between">
              <span>Result</span>
              <Badge variant="secondary">{rate}%</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Base amount</span>
              <span className="font-medium">{result.base.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">GST / VAT</span>
              <span className="font-medium">{result.tax.toFixed(2)}</span>
            </div>
            <Separator />
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">CGST</span>
              <span className="font-medium">{result.cgst.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">SGST</span>
              <span className="font-medium">{result.sgst.toFixed(2)}</span>
            </div>
            <Separator />
            <div className="flex justify-between text-base font-semibold">
              <span>Total</span>
              <span>{result.total.toFixed(2)}</span>
            </div>
            <div className="flex flex-col gap-2 pt-2 sm:flex-row">
              <Button variant="outline" size="sm" className="min-h-11 flex-1" onClick={copyResult}>
                <Copy className="mr-2 h-4 w-4" />
                Copy
              </Button>
              <Button variant="outline" size="sm" className="min-h-11 flex-1" onClick={run}>
                <Download className="mr-2 h-4 w-4" />
                Download
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
