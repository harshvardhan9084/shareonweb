'use client'

// Rent Escrow Calculator — computes escrow owed, interest, and a payment plan
// entirely in the browser. No data ever leaves this device.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Slider } from '@/components/ui/slider'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  rent: '1800',
  months: '3',
  partial: '0',
  rate: 5,
  depositDeduction: true,
  deposit: '0',
  installments: '1',
}

export function RentEscrowCalculatorTool() {
  const [settings, set] = useToolSettings('rent-escrow-calculator', DEFAULTS)
  const [result, setResult] = useState<null | {
    principal: number
    interest: number
    total: number
    deposit: number
    net: number
    perPayment: number
  }>(null)

  const run = useCallback(() => {
    const rent = parseFloat(settings.rent)
    const months = parseFloat(settings.months)
    const partial = parseFloat(settings.partial) || 0
    const deposit = settings.depositDeduction ? parseFloat(settings.deposit) || 0 : 0

    if (!rent || rent <= 0) {
      toast.error('Enter a valid monthly rent.')
      return
    }
    if (!months || months <= 0) {
      toast.error('Enter a positive number of months.')
      return
    }

    const principal = Math.max(0, rent * months - partial)
    const annualRate = settings.rate / 100
    const interest = principal * annualRate * (months / 12)
    const total = principal + interest
    const net = Math.max(0, total - deposit)
    const installments = Math.max(1, parseInt(settings.installments, 10) || 1)
    const perPayment = net / installments

    setResult({ principal, interest, total, deposit, net, perPayment })
  }, [settings])

  const letter = useCallback(() => {
    if (!result) return ''
    const date = new Date().toLocaleDateString()
    return `Date: ${date}\n\nTo: Landlord / Property Management\n\nSubject: Escrow Deposit for Uninhabitable Conditions\n\nDear Landlord,\n\nThis letter is formal notice that I am depositing ${result.net.toFixed(2)} USD into an escrow account due to unresolved maintenance issues. This amount represents ${settings.months} month(s) of rent, less any partial payments and applicable security deposit deduction.\n\nPer state law, this escrow deposit will be held until the necessary repairs are completed. I have attached the breakdown and will release these funds once the property is restored to a habitable condition.\n\nSincerely,\nTenant Signature`
  }, [result, settings.months])

  const copyLetter = useCallback(() => {
    const text = letter()
    if (text) copyWithFeedback(text)
  }, [letter])

  const formatMoney = (n: number) =>
    n.toLocaleString('en-US', { style: 'currency', currency: 'USD' })

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All calculations run in this tab. Your numbers never leave your device." />

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Rent &amp; Repair Details</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="rent">Monthly rent (USD)</Label>
              <Input
                id="rent"
                type="number"
                min="0"
                step="0.01"
                value={settings.rent}
                onChange={(e) => set({ rent: e.target.value })}
                className="min-h-11"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="months">Months of non-repair</Label>
              <Input
                id="months"
                type="number"
                min="0"
                step="0.5"
                value={settings.months}
                onChange={(e) => set({ months: e.target.value })}
                className="min-h-11"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="partial">Partial payments already made (USD)</Label>
            <Input
              id="partial"
              type="number"
              min="0"
              step="0.01"
              value={settings.partial}
              onChange={(e) => set({ partial: e.target.value })}
              className="min-h-11"
            />
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label htmlFor="rate">Annual interest rate: {settings.rate}%</Label>
            </div>
            <Slider
              id="rate"
              min={0}
              max={12}
              step={0.5}
              value={[settings.rate]}
              onValueChange={(v) => set({ rate: v[0] })}
              className="py-2"
            />
          </div>

          <div className="flex items-center justify-between rounded-lg border p-3">
            <div className="space-y-1">
              <Label htmlFor="deposit-switch" className="text-sm font-medium">
                Security deposit deduction
              </Label>
              <p className="text-xs text-muted-foreground">
                Subtract an existing deposit from the total.
              </p>
            </div>
            <Switch
              id="deposit-switch"
              checked={settings.depositDeduction}
              onCheckedChange={(v) => set({ depositDeduction: v })}
            />
          </div>

          {settings.depositDeduction && (
            <div className="space-y-2">
              <Label htmlFor="deposit">Security deposit amount (USD)</Label>
              <Input
                id="deposit"
                type="number"
                min="0"
                step="0.01"
                value={settings.deposit}
                onChange={(e) => set({ deposit: e.target.value })}
                className="min-h-11"
              />
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="installments">Payment plan installments</Label>
            <Select
              value={settings.installments}
              onValueChange={(v) => set({ installments: v })}
            >
              <SelectTrigger id="installments" className="min-h-11">
                {settings.installments} payment{settings.installments === '1' ? '' : 's'}
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="1">1 payment</SelectItem>
                <SelectItem value="2">2 payments</SelectItem>
                <SelectItem value="3">3 payments</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <Button onClick={run} className="min-h-11 w-full sm:w-auto">
            Calculate escrow
          </Button>
        </CardContent>
      </Card>

      {result && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              Breakdown
              <Badge variant="secondary" className="text-xs">
                Live
              </Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="space-y-2 rounded-lg border p-3">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Principal owed (rent × months − partial)</span>
                <span className="font-medium">{formatMoney(result.principal)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Interest accrued ({settings.rate}% annual)</span>
                <span className="font-medium">{formatMoney(result.interest)}</span>
              </div>
              <Separator />
              <div className="flex justify-between text-sm font-medium">
                <span>Total before deposit</span>
                <span>{formatMoney(result.total)}</span>
              </div>
              {result.deposit > 0 && (
                <div className="flex justify-between text-sm text-green-600">
                  <span>Security deposit deduction</span>
                  <span>−{formatMoney(result.deposit)}</span>
                </div>
              )}
              <Separator />
              <div className="flex justify-between text-base font-semibold">
                <span>Net escrow due</span>
                <span>{formatMoney(result.net)}</span>
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-sm font-medium">Suggested payment plan</p>
              <div className="rounded-lg border p-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">
                    {settings.installments} payment{settings.installments === '1' ? '' : 's'}
                  </span>
                  <span className="font-medium">
                    {formatMoney(result.perPayment)} each
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row">
              <Button
                variant="outline"
                onClick={copyLetter}
                className="min-h-11 flex-1"
              >
                Copy letter template
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
