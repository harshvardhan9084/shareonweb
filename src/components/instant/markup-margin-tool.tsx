'use client'

// Markup & Margin — converts between markup and margin percentages using cost and
// price. All math happens in this tab; nothing leaves your device.

import { useCallback, useMemo, useState } from 'react'
import { ArrowRightLeft, Copy, Download } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function MarkupMarginTool() {
  const [settings, setSettings] = useToolSettings('markup-margin', { mode: 'markup-to-margin' })
  const [cost, setCost] = useState('')
  const [price, setPrice] = useState('')
  const [percent, setPercent] = useState('')

  const mode = settings.mode === 'markup-to-margin' ? 'markup-to-margin' : 'margin-to-markup'

  const parseNum = (s: string): number | null => {
    const n = parseFloat(s)
    return isFinite(n) && n > 0 ? n : null
  }

  const result = useMemo(() => {
    const c = parseNum(cost)
    const p = parseNum(price)
    const pc = parseNum(percent)

    if (mode === 'markup-to-margin') {
      if (c && p) {
        const markup = ((p - c) / c) * 100
        const margin = ((p - c) / p) * 100
        return { markup, margin, profit: p - c, missing: '' }
      }
      if (c && pc) {
        const p2 = c * (1 + pc / 100)
        const margin = (pc / (100 + pc)) * 100
        return { markup: pc, margin, profit: p2 - c, missing: `Selling price: ${p2.toFixed(2)}` }
      }
      if (p && pc) {
        const c2 = p / (1 + pc / 100)
        const margin = (pc / (100 + pc)) * 100
        return { markup: pc, margin, profit: p - c2, missing: `Cost: ${c2.toFixed(2)}` }
      }
    } else {
      if (c && p) {
        const markup = ((p - c) / c) * 100
        const margin = ((p - c) / p) * 100
        return { markup, margin, profit: p - c, missing: '' }
      }
      if (c && pc) {
        const p2 = c / (1 - pc / 100)
        const markup = (pc / (100 - pc)) * 100
        return { markup, margin: pc, profit: p2 - c, missing: `Selling price: ${p2.toFixed(2)}` }
      }
      if (p && pc) {
        const c2 = p * (1 - pc / 100)
        const markup = (pc / (100 - pc)) * 100
        return { markup, margin: pc, profit: p - c2, missing: `Cost: ${c2.toFixed(2)}` }
      }
    }
    return null
  }, [cost, price, percent, mode])

  const handleModeChange = (value: string) => {
    settings.update({ mode: value })
  }

  const handleCopy = useCallback(() => {
    if (!result) {
      toast.error('Enter cost and price (or one plus a percentage) first.')
      return
    }
    const text = `Markup: ${result.markup.toFixed(2)}%\nMargin: ${result.margin.toFixed(2)}%\nProfit: ${result.profit.toFixed(2)}`
    copyWithFeedback(text)
  }, [result])

  const handleDownload = useCallback(() => {
    if (!result) {
      toast.error('Nothing to download yet.')
      return
    }
    const text = `Markup & Margin Result\nMarkup: ${result.markup.toFixed(2)}%\nMargin: ${result.margin.toFixed(2)}%\nProfit: ${result.profit.toFixed(2)}`
    const blob = new Blob([text], { type: 'text/plain' })
    downloadBlob(blob, safeFilename('markup-margin-result.txt'))
  }, [result])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="mode">Conversion direction</Label>
        <Select id="mode" value={mode} onValueChange={handleModeChange} className="min-h-11">
          <option value="markup-to-margin">Markup → Margin</option>
          <option value="margin-to-markup">Margin → Markup</option>
        </Select>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="cost">Cost ($)</Label>
          <Input
            id="cost"
            type="number"
            inputMode="decimal"
            min="0"
            step="0.01"
            placeholder="0.00"
            value={cost}
            onChange={(e) => setCost(e.target.value)}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="price">Selling price ($)</Label>
          <Input
            id="price"
            type="number"
            inputMode="decimal"
            min="0"
            step="0.01"
            placeholder="0.00"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            className="min-h-11"
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="percent">{mode === 'markup-to-margin' ? 'Markup %' : 'Margin %'} (optional)</Label>
        <Input
          id="percent"
          type="number"
          inputMode="decimal"
          min="0"
          step="0.1"
          placeholder="e.g. 25"
          value={percent}
          onChange={(e) => setPercent(e.target.value)}
          className="min-h-11"
        />
        <p className="text-xs text-muted-foreground">
          Enter cost + price, or cost + percentage, or price + percentage.
        </p>
      </div>

      {result && (
        <div className="space-y-3 rounded-lg border p-4">
          <div className="flex items-center gap-2">
            <ArrowRightLeft className="h-4 w-4 text-primary" />
            <h3 className="text-sm font-medium">Result</h3>
          </div>
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div>
              <p className="text-muted-foreground">Markup</p>
              <p className="text-lg font-semibold">{result.markup.toFixed(2)}%</p>
            </div>
            <div>
              <p className="text-muted-foreground">Margin</p>
              <p className="text-lg font-semibold">{result.margin.toFixed(2)}%</p>
            </div>
            <div>
              <p className="text-muted-foreground">Profit</p>
              <p className="text-lg font-semibold">${result.profit.toFixed(2)}</p>
            </div>
            {result.missing && (
              <div className="col-span-2">
                <p className="text-muted-foreground">Missing value</p>
                <p className="text-sm font-medium">{result.missing}</p>
              </div>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" className="min-h-11" onClick={handleCopy}>
              <Copy className="mr-2 h-4 w-4" /> Copy
            </Button>
            <Button variant="outline" size="sm" className="min-h-11" onClick={handleDownload}>
              <Download className="mr-2 h-4 w-4" /> Download
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
