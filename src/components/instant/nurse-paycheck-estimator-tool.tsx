'use client'

// Paycheck Estimator — estimates net pay per check from annual salary or
// hourly rate, pay frequency, and tax withholdings. All math runs locally.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  rate: '',
  mode: 'salary' as 'salary' | 'hourly',
  frequency: 'biweekly' as 'weekly' | 'biweekly' | 'semi-monthly',
  federalPct: 12,
  statePct: 5
}

const PAY_PERIODS = {
  weekly: 52,
  biweekly: 26,
  'semi-monthly': 24
}

export function NursePaycheckEstimatorTool() {
  const [settings, set] = useToolSettings('nurse-paycheck-estimator', DEFAULTS)
  const [gross, setGross] = useState(0)
  const [federal, setFederal] = useState(0)
  const [state, setState] = useState(0)
  const [net, setNet] = useState(0)

  const calculate = useCallback(() => {
    const rate = parseFloat(settings.rate)
    if (!rate || rate <= 0) {
      toast.error('Enter a valid salary or hourly rate.')
      return
    }

    const annual = settings.mode === 'salary' ? rate : rate * 2080
    const grossPay = annual / PAY_PERIODS[settings.frequency]
    const federalDed = grossPay * (settings.federalPct / 100)
    const stateDed = grossPay * (settings.statePct / 100)
    const netPay = grossPay - federalDed - stateDed

    setGross(grossPay)
    setFederal(federalDed)
    setState(stateDed)
    setNet(netPay)
  }, [settings])

  const statement = `Paycheck Estimate\n${settings.frequency === 'weekly' ? 'Weekly' : settings.frequency === 'biweekly' ? 'Biweekly' : 'Semi-monthly'} pay period\nGross pay: $${gross.toFixed(2)}\nFederal withholding: $${federal.toFixed(2)}\nState withholding: $${state.toFixed(2)}\nNet pay: $${net.toFixed(2)}`

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All calculations run in this tab — your numbers never leave your device." />

      <div className="space-y-2">
        <Label htmlFor="mode">Pay type</Label>
        <Select value={settings.mode} onValueChange={(v) => set({ mode: v as 'salary' | 'hourly' })}>
          <SelectTrigger id="mode" className="min-h-11 w-full">
            <span>{settings.mode === 'salary' ? 'Annual salary' : 'Hourly rate'}</span>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="salary">Annual salary</SelectItem>
            <SelectItem value="hourly">Hourly rate</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="rate">{settings.mode === 'salary' ? 'Annual salary ($)' : 'Hourly rate ($)'}</Label>
        <Input
          id="rate"
          type="number"
          min="0"
          step="0.01"
          placeholder={settings.mode === 'salary' ? '75000' : '35'}
          value={settings.rate}
          onChange={(e) => set({ rate: e.target.value })}
          className="min-h-11"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="frequency">Pay frequency</Label>
        <Select value={settings.frequency} onValueChange={(v) => set({ frequency: v as 'weekly' | 'biweekly' | 'semi-monthly' })}>
          <SelectTrigger id="frequency" className="min-h-11 w-full">
            <span>{settings.frequency === 'weekly' ? 'Weekly' : settings.frequency === 'biweekly' ? 'Biweekly' : 'Semi-monthly'}</span>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="weekly">Weekly (52/year)</SelectItem>
            <SelectItem value="biweekly">Biweekly (26/year)</SelectItem>
            <SelectItem value="semi-monthly">Semi-monthly (24/year)</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="federalPct">Federal %</Label>
          <Input
            id="federalPct"
            type="number"
            min="0"
            max="100"
            value={settings.federalPct}
            onChange={(e) => set({ federalPct: parseFloat(e.target.value) || 0 })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="statePct">State %</Label>
          <Input
            id="statePct"
            type="number"
            min="0"
            max="100"
            value={settings.statePct}
            onChange={(e) => set({ statePct: parseFloat(e.target.value) || 0 })}
            className="min-h-11"
          />
        </div>
      </div>

      <Button onClick={calculate} className="min-h-11 w-full sm:w-auto">
        Estimate paycheck
      </Button>

      {net > 0 && (
        <div className="space-y-3 rounded-md border border-border p-4">
          <div className="grid grid-cols-3 gap-2 text-center">
            <div>
              <p className="text-xs text-muted-foreground">Gross</p>
              <p className="text-sm font-semibold">${gross.toFixed(2)}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Federal</p>
              <p className="text-sm font-semibold">-${federal.toFixed(2)}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">State</p>
              <p className="text-sm font-semibold">-${state.toFixed(2)}</p>
            </div>
          </div>
          <div className="border-t border-border pt-3 text-center">
            <p className="text-xs text-muted-foreground">Net pay per check</p>
            <p className="text-2xl font-bold">${net.toFixed(2)}</p>
          </div>
          <Button
            variant="outline"
            className="min-h-11 w-full"
            onClick={() => copyWithFeedback(statement)}
          >
            Copy earning statement
          </Button>
        </div>
      )}
    </div>
  )
}
