'use client'

// CAC Calculator — computes customer acquisition cost from total spend and
// new signups. All math happens in the browser; nothing is sent anywhere.

import { useCallback, useState } from 'react'
import { Calculator, Copy, Download } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function CacCalcTool() {
  const [settings, setSettings] = useToolSettings('cac-calc', {})
  const [spend, setSpend] = useState('')
  const [signups, setSignups] = useState('')
  const [cac, setCac] = useState<number | null>(null)

  const calculate = useCallback(() => {
    const spendNum = parseFloat(spend)
    const signupsNum = parseFloat(signups)

    if (spend.trim() === '' || isNaN(spendNum) || spendNum < 0) {
      toast.error('Enter a valid spend amount.')
      setCac(null)
      return
    }
    if (signups.trim() === '' || isNaN(signupsNum) || signupsNum <= 0) {
      toast.error('Signups must be a positive number.')
      setCac(null)
      return
    }
    if (!isFinite(spendNum) || !isFinite(signupsNum) || spendNum > 1e12 || signupsNum > 1e9) {
      toast.error('Numbers are too large to calculate.')
      setCac(null)
      return
    }

    setCac(spendNum / signupsNum)
  }, [spend, signups])

  const resultText = cac !== null
    ? `CAC: $${cac.toFixed(2)} per new customer ($${parseFloat(spend).toFixed(2)} ÷ ${parseFloat(signups).toFixed(0)} signups)`
    : ''

  const handleDownload = useCallback(() => {
    if (!resultText) return
    const blob = new Blob([resultText], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, safeFilename('cac-result.txt'))
  }, [resultText])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="spend">Total spend ($)</Label>
        <Input
          id="spend"
          type="number"
          min="0"
          step="0.01"
          placeholder="e.g. 2500"
          value={spend}
          onChange={(e) => setSpend(e.target.value)}
          className="min-h-11"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="signups">New signups</Label>
        <Input
          id="signups"
          type="number"
          min="1"
          step="1"
          placeholder="e.g. 120"
          value={signups}
          onChange={(e) => setSignups(e.target.value)}
          className="min-h-11"
        />
      </div>
      <Button onClick={calculate} className="min-h-11 w-full sm:w-auto">
        <Calculator className="mr-2 h-4 w-4" />
        Calculate CAC
      </Button>
      {cac !== null && (
        <div className="space-y-3 rounded-md border bg-background p-4">
          <div className="text-sm text-muted-foreground">Customer acquisition cost</div>
          <div className="text-3xl font-bold">${cac.toFixed(2)}</div>
          <div className="text-xs text-muted-foreground">
            ${parseFloat(spend).toFixed(2)} ÷ {parseFloat(signups).toFixed(0)} signups
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" className="min-h-11 flex-1" onClick={() => copyWithFeedback(resultText)}>
              <Copy className="mr-2 h-4 w-4" />
              Copy
            </Button>
            <Button variant="outline" size="sm" className="min-h-11 flex-1" onClick={handleDownload}>
              <Download className="mr-2 h-4 w-4" />
              Download
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
