'use client'

// LTV Calculator — estimates customer lifetime value from ARPU and retention.
// All math runs locally in the browser; nothing is sent anywhere.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { copyWithFeedback, PrivacyStrip, DownloadAllButton } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { arpu: '50', retention: '80' }

export function LtvCalcTool() {
  const [settings, set] = useToolSettings('ltv-calc', DEFAULTS)
  const [result, setResult] = useState<{ arpu: number; retention: number; churn: number; ltv: number; averageLifespan: number } | null>(null)

  const arpu = parseFloat(settings.arpu)
  const retention = parseFloat(settings.retention)
  const valid = !isNaN(arpu) && arpu > 0 && !isNaN(retention) && retention > 0 && retention < 100

  const run = useCallback(() => {
    if (!valid) {
      toast.error('Enter positive numbers — retention under 100%.')
      return
    }
    const churn = 1 - retention / 100
    const ltv = arpu / churn
    const averageLifespan = 1 / churn
    setResult({ arpu, retention, churn, ltv, averageLifespan })
  }, [valid, arpu, retention])

  const summary = result
    ? `LTV: $${result.ltv.toFixed(2)}\nARPU: $${result.arpu.toFixed(2)}\nRetention: ${result.retention}%\nChurn: ${result.churn.toFixed(3)}\nAvg lifespan: ${result.averageLifespan.toFixed(1)} months`
    : ''

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="arpu">Average revenue per user ($)</Label>
        <Input
          id="arpu"
          type="number"
          min="0"
          step="0.01"
          value={settings.arpu}
          onChange={(e) => set({ arpu: e.target.value })}
          className="min-h-11"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="retention">Monthly retention (%)</Label>
        <Input
          id="retention"
          type="number"
          min="0"
          max="99.99"
          step="0.01"
          value={settings.retention}
          onChange={(e) => set({ retention: e.target.value })}
          className="min-h-11"
        />
      </div>
      <Button onClick={run} className="min-h-11 w-full sm:w-auto">Calculate LTV</Button>
      {result && (
        <div className="space-y-3 rounded-lg border bg-background p-4">
          <div className="text-sm font-medium">Lifetime value</div>
          <div className="text-3xl font-bold">${result.ltv.toFixed(2)}</div>
          <div className="grid grid-cols-2 gap-2 text-sm">
            <div>ARPU: ${result.arpu.toFixed(2)}</div>
            <div>Retention: {result.retention}%</div>
            <div>Churn: {result.churn.toFixed(3)}</div>
            <div>Avg lifespan: {result.averageLifespan.toFixed(1)} mo</div>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(summary)}>
              Copy summary
            </Button>
            <DownloadAllButton
              files={[{ name: 'ltv-result.txt', blob: new Blob([summary], { type: 'text/plain' }) }]}
              archiveName="ltv-result.zip"
            />
          </div>
        </div>
      )}
    </div>
  )
}
