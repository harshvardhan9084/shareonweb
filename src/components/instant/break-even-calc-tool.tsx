'use client'

// Break Even Calculator — computes units needed to break even from fixed cost,
// price per unit, and variable cost per unit. All math happens in this tab.

import { useCallback, useState } from 'react'
import { Calculator, Copy, Download, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function BreakEvenCalcTool() {
  const [fixedCost, setFixedCost] = useState('12000')
  const [price, setPrice] = useState('50')
  const [varCost, setVarCost] = useState('30')
  const [result, setResult] = useState<{ units: number; revenue: number; margin: number } | null>(null)
  const [settings, setSettings] = useToolSettings('break-even-calc', { decimalPlaces: 0 })

  const run = useCallback(() => {
    const f = parseFloat(fixedCost)
    const p = parseFloat(price)
    const v = parseFloat(varCost)

    if (isNaN(f) || isNaN(p) || isNaN(v)) {
      toast.error('Enter valid numbers in all fields.')
      return
    }
    if (f < 0 || p < 0 || v < 0) {
      toast.error('Values must be zero or positive.')
      return
    }
    if (p <= v) {
      toast.error('Price must be greater than variable cost.')
      return
    }

    const margin = p - v
    const units = Math.ceil(f / margin)
    const revenue = units * p
    setResult({ units, revenue, margin })
  }, [fixedCost, price, varCost])

  const clear = useCallback(() => {
    setFixedCost('')
    setPrice('')
    setVarCost('')
    setResult(null)
  }, [])

  const download = useCallback(() => {
    if (!result) return
    const text = [
      'Break-Even Analysis',
      '------------------',
      `Fixed costs: $${fixedCost}`,
      `Price per unit: $${price}`,
      `Variable cost per unit: $${varCost}`,
      `Contribution margin per unit: $${result.margin.toFixed(2)}`,
      `Break-even units: ${result.units}`,
      `Break-even revenue: $${result.revenue.toFixed(2)}`,
    ].join('\n')
    downloadBlob(text, safeFilename('break-even-analysis.txt'), 'text/plain')
  }, [result, fixedCost, price, varCost])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="fixed-cost">Fixed Cost ($)</Label>
          <Input
            id="fixed-cost"
            type="number"
            min="0"
            step="any"
            value={fixedCost}
            onChange={(e) => setFixedCost(e.target.value)}
            placeholder="e.g. 12000"
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="price">Price per Unit ($)</Label>
          <Input
            id="price"
            type="number"
            min="0"
            step="any"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            placeholder="e.g. 50"
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="var-cost">Variable Cost per Unit ($)</Label>
          <Input
            id="var-cost"
            type="number"
            min="0"
            step="any"
            value={varCost}
            onChange={(e) => setVarCost(e.target.value)}
            placeholder="e.g. 30"
            className="min-h-11"
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={run} className="min-h-11">
          <Calculator className="mr-2 h-4 w-4" />
          Calculate
        </Button>
        <Button variant="outline" onClick={clear} className="min-h-11">
          <Trash2 className="mr-2 h-4 w-4" />
          Clear
        </Button>
      </div>

      {result && (
        <div className="rounded-md border bg-background p-4 space-y-3">
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <p className="text-sm text-muted-foreground">Break-Even Units</p>
              <p className="text-2xl font-semibold">{result.units}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Break-Even Revenue</p>
              <p className="text-2xl font-semibold">${result.revenue.toFixed(2)}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Contribution Margin</p>
              <p className="text-2xl font-semibold">${result.margin.toFixed(2)}</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(`${result.units} units ($${result.revenue.toFixed(2)} revenue)`)}>
              <Copy className="mr-2 h-4 w-4" />
              Copy Result
            </Button>
            <Button variant="outline" size="sm" className="min-h-11" onClick={download}>
              <Download className="mr-2 h-4 w-4" />
              Download
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
