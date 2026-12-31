'use client'

// Overtime Calculator — computes regular and overtime pay from an hourly rate,
// regular hours, and overtime hours, with a printable summary. All math happens
// in this tab; nothing leaves the device.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { Card, CardContent } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { rate: '', regularHours: '', overtimeHours: '', multiplier: '1.5' }

export function NurseOvertimeCalculatorTool() {
  const [settings, set] = useToolSettings('nurse-overtime-calculator', DEFAULTS)
  const [summary, setSummary] = useState('')

  const rate = parseFloat(settings.rate)
  const regularHours = parseFloat(settings.regularHours)
  const overtimeHours = parseFloat(settings.overtimeHours)
  const multiplier = parseFloat(settings.multiplier)

  const invalid = useMemo(
    () => !isFinite(rate) || rate <= 0 || !isFinite(regularHours) || regularHours < 0 || !isFinite(overtimeHours) || overtimeHours < 0,
    [rate, regularHours, overtimeHours]
  )

  const regularPay = useMemo(() => (invalid ? 0 : regularHours * rate), [invalid, regularHours, rate])
  const overtimePay = useMemo(() => (invalid ? 0 : overtimeHours * rate * multiplier), [invalid, overtimeHours, rate, multiplier])
  const total = regularPay + overtimePay

  const buildSummary = useCallback(() => {
    if (invalid) {
      toast.error('Enter a valid rate and non-negative hours.')
      return ''
    }
    const lines = [
      'Weekly Pay Summary',
      'Regular hours: ' + settings.regularHours,
      'Overtime hours: ' + settings.overtimeHours,
      'Rate: $' + settings.rate + '/hr',
      'Multiplier: ' + settings.multiplier + 'x',
      'Regular pay: $' + regularPay.toFixed(2),
      'Overtime pay: $' + overtimePay.toFixed(2),
      'Total: $' + total.toFixed(2),
    ]
    return lines.join('\n')
  }, [invalid, settings, regularPay, overtimePay, total])

  const handleCopy = useCallback(() => {
    const text = buildSummary()
    if (text) copyWithFeedback(text)
  }, [buildSummary])

  const handlePrint = useCallback(() => {
    const text = buildSummary()
    if (!text) return
    const win = window.open('', '_blank')
    if (!win) {
      toast.error('Pop-up blocked. Allow pop-ups to print.')
      return
    }
    win.document.write('<pre>' + text + '</pre>')
    win.document.close()
    win.print()
  }, [buildSummary])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All calculations happen in this tab. Your pay details never leave your device." />
      <div className="space-y-2">
        <Label htmlFor="rate">Hourly rate ($)</Label>
        <Input
          id="rate"
          type="number"
          min="0"
          step="0.01"
          inputMode="decimal"
          placeholder="25.00"
          value={settings.rate}
          onChange={(e) => set({ rate: e.target.value })}
          className="min-h-11"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="regular-hours">Regular hours this week</Label>
        <Input
          id="regular-hours"
          type="number"
          min="0"
          step="0.5"
          inputMode="decimal"
          placeholder="36"
          value={settings.regularHours}
          onChange={(e) => set({ regularHours: e.target.value })}
          className="min-h-11"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="overtime-hours">Overtime hours</Label>
        <Input
          id="overtime-hours"
          type="number"
          min="0"
          step="0.5"
          inputMode="decimal"
          placeholder="4"
          value={settings.overtimeHours}
          onChange={(e) => set({ overtimeHours: e.target.value })}
          className="min-h-11"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="multiplier">Overtime multiplier</Label>
        <Select value={settings.multiplier} onValueChange={(v) => set({ multiplier: v })}>
          <SelectTrigger id="multiplier" className="min-h-11 w-full">
            <span>{settings.multiplier}x</span>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="1.5">1.5x (time and a half)</SelectItem>
            <SelectItem value="2">2x (double time)</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <Card>
        <CardContent className="pt-6">
          <div className="space-y-1 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Regular pay</span>
              <span className="font-medium">${regularPay.toFixed(2)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Overtime pay ({settings.multiplier}x)</span>
              <span className="font-medium">${overtimePay.toFixed(2)}</span>
            </div>
            <Separator className="my-2" />
            <div className="flex justify-between text-base">
              <span className="font-semibold">Weekly total</span>
              <span className="font-bold">${total.toFixed(2)}</span>
            </div>
          </div>
        </CardContent>
      </Card>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={handleCopy} className="min-h-11 flex-1">Copy summary</Button>
        <Button variant="outline" onClick={handlePrint} className="min-h-11 flex-1">Print summary</Button>
      </div>
    </div>
  )
}
