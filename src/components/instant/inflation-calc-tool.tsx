'use client'

// Inflation Calculator — computes the real value of money across years using
// compound inflation. All math happens locally in this tab; nothing is sent
// anywhere.

import { useCallback, useState } from 'react'
import { Copy, Download } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function InflationCalcTool() {
  const [settings, setSettings] = useToolSettings('inflation-calc', {
    startYear: 2000,
    endYear: 2025,
    rate: 3,
  })

  const [amount, setAmount] = useState('1000')
  const [startYear, setStartYear] = useState(settings.startYear)
  const [endYear, setEndYear] = useState(settings.endYear)
  const [rate, setRate] = useState(settings.rate)
  const [result, setResult] = useState<number | null>(null)

  const currentYear = new Date().getFullYear()

  const run = useCallback(() => {
    const value = parseFloat(amount)
    if (!amount.trim() || isNaN(value) || value < 0 || !isFinite(value)) {
      toast.error('Enter a valid positive amount.')
      setResult(null)
      return
    }
    if (!Number.isInteger(startYear) || !Number.isInteger(endYear) || startYear < 1900 || endYear < 1900 || startYear > currentYear + 50 || endYear > currentYear + 50) {
      toast.error('Enter valid years between 1900 and ' + (currentYear + 50) + '.')
      setResult(null)
      return
    }
    if (startYear === endYear) {
      toast.error('Start and end years must differ.')
      setResult(null)
      return
    }
    const years = Math.abs(endYear - startYear)
    const adjusted = value * Math.pow(1 + rate / 100, years)
    if (!isFinite(adjusted)) {
      toast.error('Result is too large to display.')
      setResult(null)
      return
    }
    setResult(adjusted)
  }, [amount, startYear, endYear, rate, currentYear])

  const download = useCallback(() => {
    if (result === null) return
    const text = `Inflation Calculator Result\nAmount: $${amount}\nFrom ${startYear} to ${endYear}\nRate: ${rate}% per year\nAdjusted value: $${result.toFixed(2)}\nGenerated on this device.`
    downloadBlob(new Blob([text], { type: 'text/plain' }), safeFilename('inflation-result.txt'))
  }, [result, amount, startYear, endYear, rate])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="amount">Amount</Label>
        <Input
          id="amount"
          type="number"
          min="0"
          step="any"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder="e.g. 1000"
          className="min-h-11"
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="start-year">Start year</Label>
          <Input
            id="start-year"
            type="number"
            min="1900"
            max={currentYear + 50}
            value={startYear}
            onChange={(e) => setStartYear(parseInt(e.target.value) || 0)}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="end-year">End year</Label>
          <Input
            id="end-year"
            type="number"
            min="1900"
            max={currentYear + 50}
            value={endYear}
            onChange={(e) => setEndYear(parseInt(e.target.value) || 0)}
            className="min-h-11"
          />
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label htmlFor="rate">Inflation rate</Label>
          <span className="text-sm text-muted-foreground">{rate}% per year</span>
        </div>
        <Slider
          id="rate"
          min={0}
          max={20}
          step={0.5}
          value={[rate]}
          onValueChange={(v) => setRate(v[0])}
          className="py-3"
        />
      </div>

      <Button onClick={run} className="min-h-11 w-full sm:w-auto">
        Calculate
      </Button>

      {result !== null && (
        <div className="space-y-3 rounded-lg border bg-background p-4">
          <div className="space-y-1">
            <p className="text-sm text-muted-foreground">
              ${amount} in {startYear} is worth about
            </p>
            <p className="text-2xl font-bold">${result.toFixed(2)}</p>
            <p className="text-sm text-muted-foreground">
              in {endYear} at {rate}% inflation.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              size="sm"
              className="min-h-11"
              onClick={() => copyWithFeedback(result.toFixed(2))}
            >
              <Copy className="mr-2 h-4 w-4" />
              Copy
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="min-h-11"
              onClick={download}
            >
              <Download className="mr-2 h-4 w-4" />
              Download
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
