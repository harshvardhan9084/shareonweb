'use client'

// SIP Calculator — projects monthly investment growth with an optional annual
// step-up. All math is done locally in this tab; no data leaves your device.

import { useCallback, useMemo, useState } from 'react'
import { Copy, Download } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Card, CardContent } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function SipCalcTool() {
  const [settings, setSettings] = useToolSettings('sip-calc', {
    amount: '5000',
    rate: 12,
    years: 10,
    stepUp: 0,
  })

  const [amount, setAmount] = useState(settings.amount)
  const [rate, setRate] = useState(settings.rate)
  const [years, setYears] = useState(settings.years)
  const [stepUp, setStepUp] = useState(settings.stepUp)
  const [copied, setCopied] = useState(false)

  const monthlyRate = rate / 100 / 12
  const months = years * 12

  const result = useMemo(() => {
    const monthly = parseFloat(amount)
    if (isNaN(monthly) || monthly <= 0 || years <= 0) return null

    const step = stepUp / 100
    let invested = 0
    let futureValue = 0

    for (let y = 0; y < years; y++) {
      const yrMonthly = monthly * Math.pow(1 + step, y)
      for (let m = 0; m < 12; m++) {
        futureValue += yrMonthly * Math.pow(1 + monthlyRate, months - (y * 12 + m))
        invested += yrMonthly
      }
    }

    const roundedFV = Math.round(futureValue)
    const roundedInvested = Math.round(invested)
    return {
      futureValue: roundedFV,
      invested: roundedInvested,
      gain: roundedFV - roundedInvested,
      totalMonths: months,
    }
  }, [amount, rate, years, stepUp, monthlyRate, months])

  const formatINR = useCallback((n: number) => {
    if (!isFinite(n)) return '0'
    return new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(n)
  }, [])

  const handleAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const v = e.target.value
    if (/^\d*\.?\d*$/.test(v)) setAmount(v)
  }

  const handleRateChange = (v: number[]) => {
    setRate(v[0])
    settings.rate = v[0]
  }

  const handleYearsChange = (v: number[]) => {
    setYears(v[0])
    settings.years = v[0]
  }

  const handleStepUpChange = (v: number[]) => {
    setStepUp(v[0])
    settings.stepUp = v[0]
  }

  const handleCopy = useCallback(() => {
    if (!result) {
      toast.error('Enter a valid monthly amount first.')
      return
    }
    const text = `SIP Projection\nMonthly: ₹${formatINR(parseFloat(amount))}\nReturn: ${rate}% p.a.\nTenure: ${years} years\nStep-up: ${stepUp}% yearly\nTotal invested: ₹${formatINR(result.invested)}\nEst. gain: ₹${formatINR(result.gain)}\nMaturity value: ₹${formatINR(result.futureValue)}`
    copyWithFeedback(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }, [result, amount, rate, years, stepUp, formatINR])

  const handleDownload = useCallback(() => {
    if (!result) {
      toast.error('Enter a valid monthly amount first.')
      return
    }
    const text = `SIP Calculator Projection\n==============================\nMonthly investment: ₹${formatINR(parseFloat(amount))}\nExpected annual return: ${rate}%\nTenure: ${years} years\nAnnual step-up: ${stepUp}%\n\nTotal amount invested: ₹${formatINR(result.invested)}\nEstimated gain: ₹${formatINR(result.gain)}\nProjected maturity value: ₹${formatINR(result.futureValue)}\n\nGenerated locally in your browser.`
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, safeFilename(`sip-projection-${years}y.txt`))
  }, [result, amount, rate, years, stepUp, formatINR])

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="This runs entirely on your device. Your numbers never leave this tab." />

      <div className="space-y-2">
        <Label htmlFor="sip-amount">Monthly investment (₹)</Label>
        <Input
          id="sip-amount"
          type="text"
          inputMode="decimal"
          value={amount}
          onChange={handleAmountChange}
          placeholder="5000"
          className="min-h-11"
        />
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label htmlFor="sip-rate">Expected annual return</Label>
          <span className="text-sm font-medium text-muted-foreground">{rate}%</span>
        </div>
        <Slider
          id="sip-rate"
          min={1}
          max={20}
          step={0.5}
          value={[rate]}
          onValueChange={handleRateChange}
          className="py-2"
        />
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label htmlFor="sip-years">Tenure</Label>
          <span className="text-sm font-medium text-muted-foreground">{years} years</span>
        </div>
        <Slider
          id="sip-years"
          min={1}
          max={40}
          step={1}
          value={[years]}
          onValueChange={handleYearsChange}
          className="py-2"
        />
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label htmlFor="sip-step">Annual step-up</Label>
          <span className="text-sm font-medium text-muted-foreground">{stepUp}%</span>
        </div>
        <Slider
          id="sip-step"
          min={0}
          max={20}
          step={1}
          value={[stepUp]}
          onValueChange={handleStepUpChange}
          className="py-2"
        />
      </div>

      {result ? (
        <Card>
          <CardContent className="space-y-3 p-4">
            <div className="grid grid-cols-3 gap-3 text-center">
              <div>
                <p className="text-xs text-muted-foreground">Total invested</p>
                <p className="text-sm font-semibold">₹{formatINR(result.invested)}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Est. gain</p>
                <p className="text-sm font-semibold text-emerald-600">₹{formatINR(result.gain)}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Maturity value</p>
                <p className="text-sm font-semibold">₹{formatINR(result.futureValue)}</p>
              </div>
            </div>
            <Separator />
            <div className="flex gap-2">
              <Button variant="outline" size="sm" className="min-h-11 flex-1" onClick={handleCopy}>
                <Copy className="mr-2 h-4 w-4" /> {copied ? 'Copied' : 'Copy'}
              </Button>
              <Button variant="outline" size="sm" className="min-h-11 flex-1" onClick={handleDownload}>
                <Download className="mr-2 h-4 w-4" /> Download
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <p className="text-sm text-muted-foreground">Enter a valid monthly amount to see your projection.</p>
      )}
    </div>
  )
}