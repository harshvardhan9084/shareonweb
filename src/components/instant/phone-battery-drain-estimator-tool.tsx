'use client'

// Battery Drain Estimator — estimates remaining battery time from current
// percent, screen-on time, and heavy app count. All math happens locally.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { Card, CardContent } from '@/components/ui/card'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { screenOn: '2', heavyApps: '1' }

export function PhoneBatteryDrainEstimatorTool() {
  const [percent, setPercent] = useState('80')
  const [result, setResult] = useState<{ timeStr: string; tips: string[] } | null>(null)
  const [settings, set] = useToolSettings('phone-battery-drain-estimator', DEFAULTS)

  const run = useCallback(() => {
    const trimmed = percent.trim()
    if (trimmed === '') {
      toast.error('Enter your current battery percent.')
      return
    }
    const pct = Number(trimmed)
    if (!Number.isFinite(pct)) {
      toast.error('Enter a valid number for battery percent.')
      return
    }
    if (pct <= 0) {
      toast.error('Battery percent must be greater than 0.')
      return
    }
    if (pct > 100) {
      toast.error('Battery percent cannot exceed 100.')
      return
    }

    const screenHrs = parseFloat(settings.screenOn)
    const heavy = parseInt(settings.heavyApps, 10)
    const heavyFactor = 1 + heavy * 0.15
    const drainPerHr = (100 / Math.max(screenHrs, 0.5)) * heavyFactor
    const hoursLeft = pct / drainPerHr
    const hours = Math.floor(hoursLeft)
    const mins = Math.round((hoursLeft - hours) * 60)
    const timeStr = hours > 0 ? `${hours} hr ${mins} min` : `${mins} min`

    const tips: string[] = []
    if (heavy > 2) tips.push('Close background apps to slow drain.')
    if (screenHrs > 4) tips.push('Lower screen brightness below 50%.')
    if (pct < 30) tips.push('Turn on Low Power Mode if available.')
    if (pct < 15) tips.push('Disable push notifications and location services.')
    if (tips.length === 0) tips.push('You are in good shape — keep current usage patterns.')

    setResult({ timeStr, tips })
  }, [percent, settings])

  const summary = result
    ? `Battery at ${percent}% with ~${settings.screenOn} hr screen-on and ${settings.heavyApps} heavy app(s): about ${result.timeStr} remaining. Tips: ${result.tips.join(' ')}`
    : ''

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="This estimate is computed entirely on this device — no data is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="battery-percent">Current battery percent</Label>
        <Input
          id="battery-percent"
          type="number"
          min={1}
          max={100}
          value={percent}
          onChange={(e) => setPercent(e.target.value)}
          className="min-h-11"
          placeholder="e.g. 80"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="screen-on-time">Screen-on time estimate (hours)</Label>
        <Select value={settings.screenOn} onValueChange={(v) => set({ screenOn: v })}>
          <SelectTrigger id="screen-on-time" className="min-h-11 w-full">
            <span>{settings.screenOn} hours</span>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="1">1 hour</SelectItem>
            <SelectItem value="2">2 hours</SelectItem>
            <SelectItem value="3">3 hours</SelectItem>
            <SelectItem value="4">4 hours</SelectItem>
            <SelectItem value="5">5 hours</SelectItem>
            <SelectItem value="6">6 hours</SelectItem>
            <SelectItem value="8">8 hours</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-2">
        <Label htmlFor="heavy-apps">Heavy apps in use</Label>
        <Select value={settings.heavyApps} onValueChange={(v) => set({ heavyApps: v })}>
          <SelectTrigger id="heavy-apps" className="min-h-11 w-full">
            <span>{settings.heavyApps}</span>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="0">0</SelectItem>
            <SelectItem value="1">1</SelectItem>
            <SelectItem value="2">2</SelectItem>
            <SelectItem value="3">3</SelectItem>
            <SelectItem value="4">4</SelectItem>
            <SelectItem value="5">5</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <Button onClick={run} className="min-h-11 w-full sm:w-auto">
        Estimate time remaining
      </Button>
      {result && (
        <Card>
          <CardContent className="space-y-3 p-4">
            <div className="text-lg font-semibold">
              About {result.timeStr} left
            </div>
            <div className="text-sm text-muted-foreground">
              At {percent}% with ~{settings.screenOn} hr of screen-on and {settings.heavyApps} heavy app(s).
            </div>
            <ul className="list-disc space-y-1 pl-5 text-sm">
              {result.tips.map((tip) => (
                <li key={tip}>{tip}</li>
              ))}
            </ul>
            <Button
              variant="outline"
              size="sm"
              className="min-h-11"
              onClick={() => copyWithFeedback(summary)}
            >
              Copy summary
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
