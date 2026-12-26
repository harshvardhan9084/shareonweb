'use client'

// Runway Calculator — computes months of runway from cash balance and monthly burn.
// All math happens locally in the browser; no data is sent anywhere.

import { useCallback, useMemo, useState } from 'react'
import { Copy, Download } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function CashRunwayTool() {
  const [balance, setBalance] = useState('')
  const [burn, setBurn] = useState('')
  const [income, setIncome] = useState('')
  const [settings, setSettings] = useToolSettings('cash-runway', { includeIncome: false })

  const runway = useMemo(() => {
    const bal = parseFloat(balance)
    const burnRate = parseFloat(burn)
    if (!isFinite(bal) || !isFinite(burnRate) || burnRate <= 0) return null
    const monthlyNet = settings.includeIncome ? burnRate - (parseFloat(income) || 0) : burnRate
    if (monthlyNet <= 0) return { months: Infinity, weeks: Infinity, days: Infinity }
    const months = bal / monthlyNet
    return {
      months,
      weeks: months * 4.345,
      days: months * 30.44,
    }
  }, [balance, burn, income, settings.includeIncome])

  const formatted = useMemo(() => {
    if (!runway) return ''
    if (runway.months === Infinity) return 'No burn (income covers expenses)'
    const m = Math.floor(runway.months)
    const w = Math.floor((runway.months - m) * 4.345)
    const d = Math.round(((runway.months - m) * 4.345 - w) * 7)
    return `${m} mo ${w} wk ${d} days`
  }, [runway])

  const handleCopy = useCallback(() => {
    if (!formatted) {
      toast.error('Enter a balance and burn rate first.')
      return
    }
    copyWithFeedback(`Runway: ${formatted}`)
  }, [formatted])

  const handleDownload = useCallback(() => {
    if (!formatted) {
      toast.error('Enter a balance and burn rate first.')
      return
    }
    const text = `Runway Calculator Result\nBalance: $${balance}\nMonthly Burn: $${burn}\n${settings.includeIncome ? `Monthly Income: $${income || '0'}\n` : ''}Runway: ${formatted}`
    downloadBlob(new Blob([text], { type: 'text/plain' }), safeFilename('runway-result.txt'))
  }, [formatted, balance, burn, income, settings.includeIncome])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="balance">Cash Balance ($)</Label>
          <Input
            id="balance"
            type="number"
            min="0"
            inputMode="decimal"
            placeholder="250000"
            value={balance}
            onChange={(e) => setBalance(e.target.value)}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="burn">Monthly Burn ($)</Label>
          <Input
            id="burn"
            type="number"
            min="0"
            inputMode="decimal"
            placeholder="20000"
            value={burn}
            onChange={(e) => setBurn(e.target.value)}
            className="min-h-11"
          />
        </div>
      </div>
      <div className="flex items-center gap-3">
        <Switch
          id="include-income"
          checked={settings.includeIncome}
          onCheckedChange={(val) => setSettings(val)}
        />
        <Label htmlFor="include-income" className="cursor-pointer">Add monthly income</Label>
      </div>
      {settings.includeIncome && (
        <div className="space-y-2">
          <Label htmlFor="income">Monthly Income ($)</Label>
          <Input
            id="income"
            type="number"
            min="0"
            inputMode="decimal"
            placeholder="5000"
            value={income}
            onChange={(e) => setIncome(e.target.value)}
            className="min-h-11"
          />
        </div>
      )}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm text-muted-foreground">Estimated Runway</p>
              <p className="mt-1 text-2xl font-semibold">{formatted || '—'}</p>
            </div>
            {runway && runway.months !== Infinity && (
              <Badge variant="secondary" className="min-h-11 inline-flex items-center">
                {runway.months.toFixed(1)} months
              </Badge>
            )}
          </div>
        </CardContent>
      </Card>
      <div className="flex flex-wrap gap-2">
        <Button onClick={handleCopy} className="min-h-11">
          <Copy className="mr-2 h-4 w-4" /> Copy
        </Button>
        <Button onClick={handleDownload} variant="outline" className="min-h-11">
          <Download className="mr-2 h-4 w-4" /> Download
        </Button>
      </div>
    </div>
  )
}
