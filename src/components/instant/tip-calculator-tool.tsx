'use client'

// Tip Calculator — a fully client-side tool for computing tips and splitting
// bills. Everything runs in the browser; no data is sent anywhere.

import { useState, useCallback } from 'react'
import { Copy, Check } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Card, CardContent } from '@/components/ui/card'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function TipCalculatorTool() {
  const [settings, setSettings] = useToolSettings('tip-calculator', { tipPercent: 15, roundUp: false })
  const [bill, setBill] = useState('')
  const [tipPercent, setTipPercent] = useState(settings.tipPercent)
  const [customTip, setCustomTip] = useState('')
  const [people, setPeople] = useState('2')
  const [roundUp, setRoundUp] = useState(settings.roundUp)
  const [copied, setCopied] = useState<string | null>(null)

  const billNum = bill === '' ? 0 : parseFloat(bill)
  const peopleNum = parseInt(people, 10)
  const valid = !isNaN(billNum) && billNum > 0 && !isNaN(peopleNum) && peopleNum > 0
  const tipPct = customTip !== '' ? parseFloat(customTip) : tipPercent
  const tipPctValid = !isNaN(tipPct) && tipPct >= 0 && tipPct <= 1000
  const tipAmount = valid && tipPctValid ? billNum * (tipPct / 100) : 0
  const total = valid && tipPctValid ? billNum + tipAmount : 0
  const perPerson = valid && tipPctValid ? total / peopleNum : 0
  const perPersonRounded = roundUp ? Math.ceil(perPerson) : perPerson

  const fmt = (n: number) => n.toLocaleString('en-US', { style: 'currency', currency: 'USD' })

  const handleCopy = useCallback(async (text: string, key: string) => {
    await copyWithFeedback(text)
    setCopied(key)
    setTimeout(() => setCopied(null), 1500)
  }, [])

  const handleTipChange = useCallback((value: number[]) => {
    const v = value[0]
    setTipPercent(v)
    setCustomTip('')
    settings.tipPercent = v
  }, [settings])

  const handlePeopleChange = useCallback((value: string) => {
    const n = parseInt(value, 10)
    if (isNaN(n) || n < 1) {
      toast.error('Number of people must be at least 1.')
      return
    }
    setPeople(value)
  }, [])

  const handleBillChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const v = e.target.value
    if (v !== '' && (isNaN(parseFloat(v)) || parseFloat(v) < 0)) {
      toast.error('Bill amount must be a positive number.')
      return
    }
    setBill(v)
  }, [])

  const handleCustomTipChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const v = e.target.value
    if (v !== '' && (isNaN(parseFloat(v)) || parseFloat(v) < 0 || parseFloat(v) > 1000)) {
      toast.error('Tip percentage must be between 0 and 1000.')
      return
    }
    setCustomTip(v)
  }, [])

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="Everything runs in this tab. Your bill and tip data never leave your device." />

      <div className="space-y-2">
        <Label htmlFor="bill-amount">Bill amount</Label>
        <Input
          id="bill-amount"
          type="number"
          min="0"
          step="0.01"
          placeholder="0.00"
          value={bill}
          onChange={handleBillChange}
          className="min-h-11"
        />
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label htmlFor="tip-slider">Tip: {customTip !== '' ? `${customTip}%` : `${tipPercent}%`}</Label>
          {customTip !== '' && (
            <Button variant="ghost" size="sm" className="min-h-11" onClick={() => setCustomTip('')}>
              Reset
            </Button>
          )}
        </div>
        <Slider
          id="tip-slider"
          min={5}
          max={30}
          step={1}
          value={[customTip !== '' ? Math.min(parseFloat(customTip), 30) : tipPercent]}
          onValueChange={handleTipChange}
          className="py-2"
        />
        <div className="flex items-center gap-2">
          <Label htmlFor="custom-tip" className="text-xs text-muted-foreground">Custom %</Label>
          <Input
            id="custom-tip"
            type="number"
            min="0"
            step="0.5"
            placeholder="15"
            value={customTip}
            onChange={handleCustomTipChange}
            className="min-h-11 w-24"
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="people-select">Split between</Label>
        <Select value={people} onValueChange={handlePeopleChange}>
          <SelectTrigger id="people-select" className="min-h-11 w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
              <SelectItem key={n} value={String(n)}>{n} {n === 1 ? 'person' : 'people'}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="flex items-center gap-2">
        <input
          id="round-up"
          type="checkbox"
          checked={roundUp}
          onChange={(e) => {
            setRoundUp(e.target.checked)
            settings.roundUp = e.target.checked
          }}
          className="h-5 w-5 shrink-0 rounded border-border"
        />
        <Label htmlFor="round-up" className="text-sm">Round per-person amount up to the nearest dollar</Label>
      </div>

      {bill !== '' && (isNaN(billNum) || billNum <= 0) && (
        <p className="text-sm text-destructive">Enter a positive bill amount.</p>
      )}
      {valid && customTip !== '' && !tipPctValid && (
        <p className="text-sm text-destructive">Tip percentage must be between 0 and 1000.</p>
      )}

      {valid && tipPctValid && (
        <Card>
          <CardContent className="space-y-3 pt-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm text-muted-foreground">Tip ({tipPct}%)</span>
              <span className="font-medium">{fmt(tipAmount)}</span>
              <Button variant="ghost" size="icon" className="min-h-11 min-w-11" onClick={() => handleCopy(fmt(tipAmount), 'tip')}>
                {copied === 'tip' ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              </Button>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm text-muted-foreground">Total</span>
              <span className="font-medium">{fmt(total)}</span>
              <Button variant="ghost" size="icon" className="min-h-11 min-w-11" onClick={() => handleCopy(fmt(total), 'total')}>
                {copied === 'total' ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              </Button>
            </div>
            <div className="flex items-center justify-between gap-2 border-t pt-3">
              <span className="text-sm font-medium">Per person</span>
              <span className="text-lg font-semibold">{fmt(perPersonRounded)}</span>
              <Button variant="ghost" size="icon" className="min-h-11 min-w-11" onClick={() => handleCopy(fmt(perPersonRounded), 'per')}>
                {copied === 'per' ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
