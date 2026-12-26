'use client'

// LTV Calculator — estimates customer lifetime value from ARPU, retention,
// and gross margin. All math happens locally in this tab; no data leaves
// the device.

import { useCallback, useState } from 'react'
import { Copy } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function LtvCalcTool() {
  const settings = useToolSettings('sow-ltv-calc-settings-v1', {
    arpu: '50',
    retention: '90',
    margin: '70',
  })

  const [arpu, setArpu] = useState<string>(settings.arpu)
  const [retention, setRetention] = useState<string>(settings.retention)
  const [margin, setMargin] = useState<string>(settings.margin)
  const [result, setResult] = useState<{ ltv: number; profit: number; months: number } | null>(null)

  const run = useCallback(() => {
    const a = parseFloat(arpu)
    const r = parseFloat(retention)
    const m = parseFloat(margin)

    if (!arpu.trim() || !retention.trim() || !margin.trim()) {
      toast.error('Fill in all three fields first.')
      setResult(null)
      return
    }
    if (!isFinite(a) || !isFinite(r) || !isFinite(m)) {
      toast.error('Enter valid numbers.')
      setResult(null)
      return
    }
    if (a <= 0) {
      toast.error('ARPU must be greater than zero.')
      setResult(null)
      return
    }
    if (r <= 0 || r > 100) {
      toast.error('Retention must be between 0 and 100 percent.')
      setResult(null)
      return
    }
    if (m < 0 || m > 100) {
      toast.error('Gross margin must be between 0 and 100 percent.')
      setResult(null)
      return
    }

    const churnRate = 1 - r / 100
    const avgLifespan = 1 / churnRate
    const ltv = a * avgLifespan
    const profit = ltv * (m / 100)

    setResult({ ltv, profit, months: avgLifespan })
  }, [arpu, retention, margin])

  const formatCurrency = (n: number) =>
    n.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })

  const resultText = result
    ? `LTV: ${formatCurrency(result.ltv)} | Gross profit per customer: ${formatCurrency(result.profit)} | Avg lifespan: ${result.months.toFixed(1)} months`
    : ''

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="ltv-arpu">ARPU ($/month)</Label>
          <Input
            id="ltv-arpu"
            type="number"
            inputMode="decimal"
            min="0"
            step="0.01"
            placeholder="50"
            value={arpu}
            onChange={(e) => setArpu(e.target.value)}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="ltv-retention">Monthly retention (%)</Label>
          <Input
            id="ltv-retention"
            type="number"
            inputMode="decimal"
            min="0"
            max="100"
            step="0.1"
            placeholder="90"
            value={retention}
            onChange={(e) => setRetention(e.target.value)}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="ltv-margin">Gross margin (%)</Label>
          <Input
            id="ltv-margin"
            type="number"
            inputMode="decimal"
            min="0"
            max="100"
            step="0.1"
            placeholder="70"
            value={margin}
            onChange={(e) => setMargin(e.target.value)}
            className="min-h-11"
          />
        </div>
      </div>

      <Button onClick={run} className="min-h-11 w-full sm:w-auto">
        Calculate LTV
      </Button>

      {result && (
        <div className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-md border border-border bg-background p-4">
              <p className="text-sm text-muted-foreground">Lifetime Value</p>
              <p className="text-2xl font-semibold">{formatCurrency(result.ltv)}</p>
            </div>
            <div className="rounded-md border border-border bg-background p-4">
              <p className="text-sm text-muted-foreground">Gross Profit / Customer</p>
              <p className="text-2xl font-semibold">{formatCurrency(result.profit)}</p>
            </div>
            <div className="rounded-md border border-border bg-background p-4">
              <p className="text-sm text-muted-foreground">Avg Customer Lifespan</p>
              <p className="text-2xl font-semibold">{result.months.toFixed(1)} mo</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <code className="flex-1 break-all rounded-md border border-border bg-background p-3 text-sm">
              {resultText}
            </code>
            <Button
              variant="outline"
              size="sm"
              className="min-h-11"
              onClick={() => copyWithFeedback(resultText)}
            >
              <Copy className="mr-2 h-4 w-4" />
              Copy
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
