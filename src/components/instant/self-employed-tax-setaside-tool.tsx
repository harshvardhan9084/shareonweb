'use client'

// Self-Employed Tax Set-Aside — calculates how much to set aside from freelance
// payments based on income, tax percentage, and quarterly estimated tax mode.
// Everything runs in this tab using plain browser APIs.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Slider } from '@/components/ui/slider'
import { Badge } from '@/components/ui/badge'
import {
  copyWithFeedback,
  downloadBlob,
  PrivacyStrip
} from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  monthlyIncome: 3200,
  taxPercent: 25,
  quarterly: true
}

function parseCSV(text: string): number[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const numeric = line.match(/-?\d+(\.\d+)?/)
      return numeric ? parseFloat(numeric[0]) : NaN
    })
    .filter((n) => !Number.isNaN(n) && n > 0)
}

export function SelfEmployedTaxSetasideTool() {
  const [settings, set] = useToolSettings('self-employed-tax-setaside', DEFAULTS)
  const [csvText, setCsvText] = useState('')
  const [payments, setPayments] = useState<number[]>([])

  const handleCsvPaste = useCallback((text: string) => {
    const nums = parseCSV(text)
    if (nums.length === 0) {
      toast.error('No valid amounts found in that CSV.')
      setPayments([])
      return
    }
    setPayments(nums)
    setCsvText(text)
    toast.success(`Imported ${nums.length} payment(s).`)
  }, [])

  const totalIncome = useMemo(() => {
    if (payments.length > 0) {
      return payments.reduce((a, b) => a + b, 0)
    }
    return settings.monthlyIncome
  }, [payments, settings.monthlyIncome])

  const setAside = useMemo(() => totalIncome * (settings.taxPercent / 100), [totalIncome, settings.taxPercent])

  const goal = useMemo(() => {
    if (settings.quarterly) {
      return setAside / 3
    }
    return setAside / 12
  }, [setAside, settings.quarterly])

  const status = useMemo(() => {
    if (setAside >= goal * 0.99) return 'on-track'
    if (setAside > goal * 0.75) return 'close'
    return 'under'
  }, [setAside, goal])

  const handlePrint = useCallback(() => {
    const lines = [
      'Self-Employed Tax Set-Aside Summary',
      '-----------------------------------',
      `Monthly income: ${totalIncome.toFixed(2)}`,
      `Tax percentage: ${settings.taxPercent}%`,
      `Quarterly estimated: ${settings.quarterly ? 'Yes' : 'No'}`,
      `Total set-aside: ${setAside.toFixed(2)}`,
      `Monthly goal: ${goal.toFixed(2)}`,
      `Status: ${status === 'on-track' ? 'On track' : status === 'close' ? 'Close to goal' : 'Under goal'}`,
      '',
      'Monthly set-aside amounts:',
      ...(payments.length > 0
        ? payments.map((p, i) => `  Payment ${i + 1}: ${p.toFixed(2)} -> ${(p * (settings.taxPercent / 100)).toFixed(2)}`)
        : [`  ${totalIncome.toFixed(2)} -> ${setAside.toFixed(2)}`])
    ]
    const blob = new Blob([lines.join('\n')], { type: 'text/plain' })
    downloadBlob(blob, 'tax-setaside-summary.txt')
  }, [totalIncome, settings, setAside, goal, status, payments])

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="Your income and tax settings never leave this tab — everything is calculated on your device." />

      <div className="space-y-2">
        <Label htmlFor="monthly-income">Monthly freelance income</Label>
        <div className="flex gap-2">
          <Input
            id="monthly-income"
            type="number"
            min="0"
            value={settings.monthlyIncome}
            onChange={(e) => set({ monthlyIncome: Math.max(0, parseFloat(e.target.value) || 0) })}
            className="min-h-11"
          />
          <TwoStepClear
            question="Clear all input data?"
            onErase={() => {
              set({ monthlyIncome: 0 })
              setPayments([])
              setCsvText('')
            }}
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="csv-paste">Or paste CSV of payments</Label>
        <Input
          id="csv-paste"
          placeholder="e.g. 1200, 850, 2100"
          value={csvText}
          onChange={(e) => setCsvText(e.target.value)}
          onBlur={() => {
            if (csvText.trim()) handleCsvPaste(csvText)
          }}
          className="min-h-11"
        />
        <p className="text-xs text-muted-foreground">Rows without amounts are ignored. Paste and leave the field to import.</p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="tax-percent">Tax percentage: {settings.taxPercent}%</Label>
        <Slider
          id="tax-percent"
          min={0}
          max={100}
          step={1}
          value={[settings.taxPercent]}
          onValueChange={([v]) => set({ taxPercent: v })}
          className="w-full"
        />
      </div>

      <div className="flex items-center justify-between gap-4">
        <Label htmlFor="quarterly-toggle" className="text-sm">Make quarterly estimated tax payments</Label>
        <Switch
          id="quarterly-toggle"
          checked={settings.quarterly}
          onCheckedChange={(v) => set({ quarterly: v })}
        />
      </div>

      <div className="rounded-lg border bg-background p-4 space-y-2">
        <p className="text-sm text-muted-foreground">Total income (this month)</p>
        <p className="text-2xl font-semibold">{totalIncome.toFixed(2)}</p>
        <div className="h-px bg-border" />
        <p className="text-sm text-muted-foreground">Set aside from each payment</p>
        <p className="text-2xl font-semibold text-green-600">{setAside.toFixed(2)}</p>
        <p className="text-sm text-muted-foreground">Monthly savings goal</p>
        <p className="text-xl font-medium">{goal.toFixed(2)}</p>
        <div className="flex items-center gap-2">
          <Badge
            variant={status === 'on-track' ? 'default' : status === 'close' ? 'secondary' : 'destructive'}
          >
            {status === 'on-track' ? 'On track' : status === 'close' ? 'Close to goal' : 'Under goal'}
          </Badge>
          {payments.length > 0 && <span className="text-xs text-muted-foreground">{payments.length} payments imported</span>}
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-2">
        <Button onClick={handlePrint} className="min-h-11 flex-1">
          Print / Download summary
        </Button>
        <Button
          variant="outline"
          className="min-h-11 flex-1"
          onClick={() => copyWithFeedback(`Tax set-aside summary:\nIncome: ${totalIncome.toFixed(2)}\nSet aside: ${setAside.toFixed(2)}\nGoal: ${goal.toFixed(2)}\nStatus: ${status}`)}
        >
          Copy summary
        </Button>
      </div>
    </div>
  )
}