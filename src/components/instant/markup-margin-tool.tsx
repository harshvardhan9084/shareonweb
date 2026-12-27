'use client'

// Markup & Margin — convert between markup and margin percentages using cost and price.
// All math happens in this tab with plain number arithmetic — nothing leaves the device.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  mode: 'markup-to-margin' as 'markup-to-margin' | 'margin-to-markup',
  input: 'percent' as 'percent' | 'price',
}

export function MarkupMarginTool() {
  const [cost, setCost] = useState('')
  const [value, setValue] = useState('')
  const [result, setResult] = useState<{ markup: string; margin: string; price: string } | null>(null)
  const [settings, set] = useToolSettings('markup-margin', DEFAULTS)

  const run = useCallback(() => {
    const costNum = parseFloat(cost)
    const valueNum = parseFloat(value)

    if (cost === '' || value === '' || isNaN(costNum) || isNaN(valueNum)) {
      toast.error('Enter both cost and value.')
      setResult(null)
      return
    }
    if (costNum <= 0) {
      toast.error('Cost must be greater than zero.')
      setResult(null)
      return
    }

    let markup = 0
    let margin = 0
    let price = 0

    if (settings.input === 'price') {
      if (valueNum <= 0) {
        toast.error('Price must be greater than zero.')
        setResult(null)
        return
      }
      price = valueNum
      markup = ((price - costNum) / costNum) * 100
      margin = ((price - costNum) / price) * 100
    } else {
      if (settings.mode === 'markup-to-margin') {
        markup = valueNum
        price = costNum * (1 + markup / 100)
        margin = ((price - costNum) / price) * 100
      } else {
        margin = valueNum
        price = costNum / (1 - margin / 100)
        markup = ((price - costNum) / costNum) * 100
      }
    }

    if (markup < 0 || margin < 0 || price <= 0 || !isFinite(price)) {
      toast.error('Check your numbers — margin must be under 100%.')
      setResult(null)
      return
    }

    setResult({
      markup: markup.toFixed(2),
      margin: margin.toFixed(2),
      price: price.toFixed(2),
    })
  }, [cost, value, settings.mode, settings.input])

  const clear = useCallback(() => {
    setCost('')
    setValue('')
    setResult(null)
  }, [])

  const copyResult = useCallback(() => {
    if (!result) return
    const text = `Markup: ${result.markup}% | Margin: ${result.margin}% | Price: $${result.price}`
    copyWithFeedback(text)
  }, [result])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your numbers never leave your device." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="cost">Cost</Label>
          <Input
            id="cost"
            type="number"
            min="0"
            step="0.01"
            placeholder="0.00"
            value={cost}
            onChange={(e) => setCost(e.target.value)}
            className="min-h-11"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="value">{settings.input === 'price' ? 'Price' : settings.mode === 'markup-to-margin' ? 'Markup %' : 'Margin %'}</Label>
          <Input
            id="value"
            type="number"
            min="0"
            step="0.01"
            placeholder="0"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            className="min-h-11"
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="mode">Convert</Label>
          <Select
            value={settings.mode}
            onValueChange={(v) => set({ mode: v as 'markup-to-margin' | 'margin-to-markup' })}
          >
            <SelectTrigger id="mode" className="min-h-11 w-full">
              <SelectValue placeholder="Select direction" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="markup-to-margin">Markup → Margin</SelectItem>
              <SelectItem value="margin-to-markup">Margin → Markup</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="input">I have</Label>
          <Select
            value={settings.input}
            onValueChange={(v) => set({ input: v as 'percent' | 'price' })}
          >
            <SelectTrigger id="input" className="min-h-11 w-full">
              <SelectValue placeholder="Select input type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="percent">A percentage</SelectItem>
              <SelectItem value="price">A price</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={run} className="min-h-11">Calculate</Button>
        <TwoStepClear question="Clear all inputs?" onErase={clear} />
      </div>

      {result && (
        <div className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-md border bg-background p-3">
              <div className="text-sm text-muted-foreground">Markup</div>
              <div className="text-lg font-semibold">{result.markup}%</div>
            </div>
            <div className="rounded-md border bg-background p-3">
              <div className="text-sm text-muted-foreground">Margin</div>
              <div className="text-lg font-semibold">{result.margin}%</div>
            </div>
            <div className="rounded-md border bg-background p-3">
              <div className="text-sm text-muted-foreground">Price</div>
              <div className="text-lg font-semibold">${result.price}</div>
            </div>
          </div>
          <Button variant="outline" className="min-h-11" onClick={copyResult}>
            Copy results
          </Button>
        </div>
      )}
    </div>
  )
}
