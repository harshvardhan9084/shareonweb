'use client'

// Tire Size Upgrade — compares two tire sizes (metric or inch) and reports
// diameter change, speedometer error, rolling circumference, and safe-zone
// flags. All math happens locally in the browser.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { copyWithFeedback, downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { sizeFormat: 'metric' }

type ParsedSize = { width: number; aspect: number; rim: number; type: 'metric' | 'inch' }

function parseTireSize(input: string, format: string): ParsedSize | null {
  const s = input.trim().toUpperCase()
  if (!s) return null

  if (format === 'metric') {
    const m = s.match(/^(\d{3})\/(\d{2,3})R(\d{2})$/)
    if (!m) return null
    const width = Number(m[1])
    const aspect = Number(m[2])
    const rim = Number(m[3])
    if (width < 100 || width > 400 || aspect < 20 || aspect > 90 || rim < 10 || rim > 30) return null
    return { width, aspect, rim, type: 'metric' }
  }

  const m = s.match(/^(\d{2})\.(\d{2})X(\d{2})\.(\d{2})R(\d{2})$/)
  if (!m) return null
  const width = Number(m[1] + '.' + m[2])
  const aspect = Number(m[3] + '.' + m[4])
  const rim = Number(m[5])
  if (width < 5 || width > 16 || aspect < 30 || aspect > 90 || rim < 10 || rim > 30) return null
  return { width, aspect, rim, type: 'inch' }
}

function diameterInches(t: ParsedSize): number {
  if (t.type === 'metric') {
    return t.rim + (2 * t.width * (t.aspect / 100)) / 25.4
  }
  return t.rim + 2 * (t.width * (t.aspect / 100))
}

function circumferenceInches(d: number): number {
  return Math.PI * d
}

function formatInches(v: number): string {
  return v.toFixed(2) + ' in'
}

export function CarTireSizeUpgradeTool() {
  const [current, setCurrent] = useState('')
  const [upgrade, setUpgrade] = useState('')
  const [settings, set] = useToolSettings('car-tire-size-upgrade', DEFAULTS)

  const currentSize = useMemo(() => parseTireSize(current, settings.sizeFormat), [current, settings.sizeFormat])
  const upgradeSize = useMemo(() => parseTireSize(upgrade, settings.sizeFormat), [upgrade, settings.sizeFormat])

  const result = useMemo(() => {
    if (!currentSize || !upgradeSize) return null
    const dCurrent = diameterInches(currentSize)
    const dUpgrade = diameterInches(upgradeSize)
    const pct = ((dUpgrade - dCurrent) / dCurrent) * 100
    const speedometer = 60 * (dUpgrade / dCurrent)
    const cCurrent = circumferenceInches(dCurrent)
    const cUpgrade = circumferenceInches(dUpgrade)
    const safe = Math.abs(pct) <= 3
    return { dCurrent, dUpgrade, pct, speedometer, cCurrent, cUpgrade, safe }
  }, [currentSize, upgradeSize])

  const run = useCallback(() => {
    if (!current.trim() || !upgrade.trim()) {
      toast.error('Enter both tire sizes first.')
      return
    }
    if (!currentSize) {
      toast.error('Current tire size is invalid for the selected format.')
      return
    }
    if (!upgradeSize) {
      toast.error('Upgrade tire size is invalid for the selected format.')
      return
    }
    if (!result) {
      toast.error('Could not compute results.')
      return
    }
  }, [current, upgrade, currentSize, upgradeSize, result])

  const download = useCallback(() => {
    if (!result) return
    const lines = [
      'Tire Size Upgrade Results',
      'Current diameter: ' + formatInches(result.dCurrent),
      'Upgrade diameter: ' + formatInches(result.dUpgrade),
      'Diameter change: ' + result.pct.toFixed(2) + '%',
      'Speedometer at 60 mph: ' + result.speedometer.toFixed(1) + ' mph',
      'Current circumference: ' + formatInches(result.cCurrent),
      'Upgrade circumference: ' + formatInches(result.cUpgrade),
      'Safe zone (±3%): ' + (result.safe ? 'Yes' : 'No'),
      'Pressure note: ' + (result.safe ? 'Keep manufacturer-recommended pressure.' : 'Adjust pressure by ±2 PSI.'),
    ]
    const blob = new Blob([lines.join('\n')], { type: 'text/plain' })
    downloadBlob(blob, 'tire-size-upgrade.txt')
  }, [result])

  const copy = useCallback(() => {
    if (!result) return
    const text = `Tire Size Upgrade\nCurrent diameter: ${formatInches(result.dCurrent)}\nUpgrade diameter: ${formatInches(result.dUpgrade)}\nDiameter change: ${result.pct.toFixed(2)}%\nSpeedometer at 60 mph: ${result.speedometer.toFixed(1)} mph\nCurrent circumference: ${formatInches(result.cCurrent)}\nUpgrade circumference: ${formatInches(result.cUpgrade)}\nSafe zone (±3%): ${result.safe ? 'Yes' : 'No'}\nPressure note: ${result.safe ? 'Keep manufacturer-recommended pressure.' : 'Adjust pressure by ±2 PSI.'}`
    copyWithFeedback(text)
  }, [result])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. No tire data ever leaves your device." />

      <div className="space-y-2">
        <Label htmlFor="size-format">Size format</Label>
        <Select value={settings.sizeFormat} onValueChange={(v) => set({ sizeFormat: v })}>
          <SelectTrigger id="size-format" className="min-h-11">
            <SelectValue placeholder="Select format" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="metric">Metric (e.g. 205/55R16)</SelectItem>
            <SelectItem value="inch">Inch (e.g. 31x10.50R15)</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="current-size">Current tire size</Label>
          <Input
            id="current-size"
            value={current}
            onChange={(e) => setCurrent(e.target.value)}
            placeholder={settings.sizeFormat === 'metric' ? '205/55R16' : '31x10.50R15'}
            className="min-h-11 font-mono"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="upgrade-size">Upgrade tire size</Label>
          <Input
            id="upgrade-size"
            value={upgrade}
            onChange={(e) => setUpgrade(e.target.value)}
            placeholder={settings.sizeFormat === 'metric' ? '225/45R17' : '33x12.50R15'}
            className="min-h-11 font-mono"
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={run} className="min-h-11 flex-1 sm:flex-none">Compare sizes</Button>
        <TwoStepClear
          question="Clear both tire sizes?"
          onErase={() => { setCurrent(''); setUpgrade('') }}
          className="min-h-11"
        />
      </div>

      {result && (
        <Card>
          <CardContent className="space-y-3 pt-6">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-medium">Diameter change</h3>
              <Badge variant={result.safe ? 'default' : 'destructive'}>
                {result.pct.toFixed(2)}% {result.safe ? '(safe)' : '(over ±3%)'}
              </Badge>
            </div>
            <div className="space-y-1 text-sm">
              <p>Current diameter: <span className="font-mono">{formatInches(result.dCurrent)}</span></p>
              <p>Upgrade diameter: <span className="font-mono">{formatInches(result.dUpgrade)}</span></p>
            </div>
            <Separator />
            <div className="space-y-1 text-sm">
              <p>Speedometer at 60 mph: <span className="font-mono">{result.speedometer.toFixed(1)} mph</span></p>
              <p>Current circumference: <span className="font-mono">{formatInches(result.cCurrent)}</span></p>
              <p>Upgrade circumference: <span className="font-mono">{formatInches(result.cUpgrade)}</span></p>
            </div>
            <Separator />
            <p className="text-sm text-muted-foreground">
              {result.safe
                ? 'Keep the manufacturer-recommended tire pressure.'
                : 'Diameter change exceeds ±3% — adjust pressure by ±2 PSI and check clearance.'}
            </p>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" className="min-h-11" onClick={copy}>Copy</Button>
              <Button variant="outline" size="sm" className="min-h-11" onClick={download}>Download</Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}