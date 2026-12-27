'use client'

// Med Dose Calculator — calculates liquid or tablet doses from a prescribed
// mg/kg or mg/m2 basis and the patient's weight or BSA. All math happens in
// this tab; nothing is sent anywhere.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Card, CardContent } from '@/components/ui/card'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  basis: 'mg/kg',
  unit: 'kg',
  form: 'liquid',
  doubleCheck: false,
}

export function NurseMedDoseCalcTool() {
  const [settings, set] = useToolSettings('nurse-med-dose-calc', DEFAULTS)
  const [weight, setWeight] = useState('')
  const [bsa, setBsa] = useState('')
  const [dose, setDose] = useState('')
  const [conc, setConc] = useState('')
  const [result, setResult] = useState('')
  const [steps, setSteps] = useState<string[]>([])

  const run = useCallback(() => {
    const doseNum = parseFloat(dose)
    const concNum = parseFloat(conc)
    if (!dose || isNaN(doseNum) || doseNum <= 0) {
      toast.error('Enter a valid prescribed dose.')
      return
    }
    if (!conc || isNaN(concNum) || concNum <= 0) {
      toast.error('Concentration must be greater than zero.')
      return
    }

    let totalMg: number
    const stepLines: string[] = []

    if (settings.basis === 'mg/kg') {
      const weightNum = parseFloat(weight)
      if (!weight || isNaN(weightNum) || weightNum <= 0) {
        toast.error('Enter a valid weight.')
        return
      }
      const kg = settings.unit === 'lb' ? weightNum / 2.20462 : weightNum
      totalMg = doseNum * kg
      stepLines.push(`Dose = ${doseNum} mg/kg × ${kg.toFixed(2)} kg = ${totalMg.toFixed(2)} mg`)
    } else {
      const bsaNum = parseFloat(bsa)
      if (!bsa || isNaN(bsaNum) || bsaNum <= 0) {
        toast.error('Enter a valid body surface area.')
        return
      }
      totalMg = doseNum * bsaNum
      stepLines.push(`Dose = ${doseNum} mg/m² × ${bsaNum.toFixed(2)} m² = ${totalMg.toFixed(2)} mg`)
    }

    const amount = totalMg / concNum
    let finalText: string
    if (settings.form === 'liquid') {
      finalText = `Draw up ${amount.toFixed(2)} mL`
      stepLines.push(`Volume = ${totalMg.toFixed(2)} mg ÷ ${concNum} mg/mL = ${amount.toFixed(2)} mL`)
    } else {
      const tablets = Math.ceil(amount)
      finalText = `Give ${tablets} tablet${tablets !== 1 ? 's' : ''}`
      stepLines.push(`Tablets = ${totalMg.toFixed(2)} mg ÷ ${concNum} mg/tablet = ${amount.toFixed(2)} → round up to ${tablets}`)
    }

    setResult(finalText)
    setSteps(settings.doubleCheck ? stepLines : [])
  }, [dose, conc, weight, bsa, settings])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All math runs in this tab. Nothing is sent anywhere." />

      <div className="space-y-2">
        <Label>Dose basis</Label>
        <Select value={settings.basis} onValueChange={(v) => set({ basis: v })}>
          <SelectTrigger className="min-h-11 w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="mg/kg">mg/kg</SelectItem>
            <SelectItem value="mg/m2">mg/m²</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {settings.basis === 'mg/kg' ? (
        <div className="space-y-2">
          <Label htmlFor="weight">Weight</Label>
          <div className="flex gap-2">
            <Input
              id="weight"
              type="number"
              min="0"
              step="0.1"
              placeholder={settings.unit === 'kg' ? 'e.g. 70' : 'e.g. 154'}
              value={weight}
              onChange={(e) => setWeight(e.target.value)}
              className="min-h-11 flex-1"
            />
            <Select value={settings.unit} onValueChange={(v) => set({ unit: v })}>
              <SelectTrigger className="min-h-11 w-24">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="kg">kg</SelectItem>
                <SelectItem value="lb">lb</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      ) : (
        <div className="space-y-2">
          <Label htmlFor="bsa">Body Surface Area (m²)</Label>
          <Input
            id="bsa"
            type="number"
            min="0"
            step="0.01"
            placeholder="e.g. 1.73"
            value={bsa}
            onChange={(e) => setBsa(e.target.value)}
            className="min-h-11"
          />
        </div>
      )}

      <div className="space-y-2">
        <Label htmlFor="dose">Prescribed dose</Label>
        <Input
          id="dose"
          type="number"
          min="0"
          step="0.01"
          placeholder={settings.basis === 'mg/kg' ? 'mg per kg' : 'mg per m²'}
          value={dose}
          onChange={(e) => setDose(e.target.value)}
          className="min-h-11"
        />
      </div>

      <div className="space-y-2">
        <Label>Form</Label>
        <Select value={settings.form} onValueChange={(v) => set({ form: v })}>
          <SelectTrigger className="min-h-11 w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="liquid">Liquid</SelectItem>
            <SelectItem value="tablet">Tablet</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="conc">Available concentration</Label>
        <Input
          id="conc"
          type="number"
          min="0"
          step="0.01"
          placeholder={settings.form === 'liquid' ? 'mg per mL' : 'mg per tablet'}
          value={conc}
          onChange={(e) => setConc(e.target.value)}
          className="min-h-11"
        />
      </div>

      <div className="flex items-center justify-between gap-4">
        <Label htmlFor="double-check">Show dimensional analysis</Label>
        <Switch
          id="double-check"
          checked={settings.doubleCheck}
          onCheckedChange={(v) => set({ doubleCheck: v })}
        />
      </div>

      <Button onClick={run} className="min-h-11 w-full sm:w-auto">
        Calculate dose
      </Button>

      {result && (
        <Card>
          <CardContent className="space-y-3 p-4">
            <div className="flex items-center gap-2">
              <p className="flex-1 text-lg font-semibold">{result}</p>
              <Button
                variant="outline"
                size="sm"
                className="min-h-11"
                onClick={() => copyWithFeedback(result)}
              >
                Copy
              </Button>
            </div>
            {steps.length > 0 && (
              <ol className="list-decimal space-y-1 pl-5 text-sm text-muted-foreground">
                {steps.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ol>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  )
}
