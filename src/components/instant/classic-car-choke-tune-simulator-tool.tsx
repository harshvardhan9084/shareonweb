'use client'

// Choke Tune Simulator — simulates a classic carburetor choke tuning
// sequence with a pass/fail verdict. All logic runs on this device.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Copy, Download, Check } from 'lucide-react'
import { copyWithFeedback, PrivacyStrip, downloadBlob, safeFilename } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { TwoStepClear } from '@/components/instant/two-step-clear'

const DEFAULTS = { temp: '68', gap: '3', rpm: '1500', type: 'manual' }

type ChokeType = 'electric' | 'manual'

export function ClassicCarChokeTuneSimulatorTool() {
  const [settings, set] = useToolSettings('classic-car-choke-tune-simulator', DEFAULTS)
  const [temp, setTemp] = useState(settings.temp)
  const [gap, setGap] = useState(settings.gap)
  const [rpm, setRpm] = useState(settings.rpm)
  const [chokeType, setChokeType] = useState<ChokeType>(settings.type as ChokeType)

  const tempNum = parseFloat(temp)
  const gapNum = parseFloat(gap)
  const rpmNum = parseFloat(rpm)

  const saveSettings = useCallback(() => {
    set({ temp, gap, rpm, type: chokeType })
  }, [temp, gap, rpm, chokeType, set])

  const run = useCallback(() => {
    if (temp.trim() === '' || gap.trim() === '' || rpm.trim() === '') {
      toast.error('Fill in all three fields before running.')
      return
    }
    if (isNaN(tempNum) || isNaN(gapNum) || isNaN(rpmNum)) {
      toast.error('Enter valid numbers for temperature, gap, and RPM.')
      return
    }
    if (tempNum < -40 || tempNum > 300) {
      toast.error('Temperature should be between -40 and 300°F.')
      return
    }
    if (gapNum < 0 || gapNum > 20) {
      toast.error('Gap should be between 0 and 20 mm.')
      return
    }
    if (rpmNum < 0 || rpmNum > 6000) {
      toast.error('RPM should be between 0 and 6000.')
      return
    }
    saveSettings()
  }, [temp, gap, rpm, tempNum, gapNum, rpmNum, saveSettings])

  const checklist = useMemo(() => {
    const items: { label: string; pass: boolean }[] = []
    const cold = tempNum < 100
    const warm = tempNum >= 180
    const plateClosed = gapNum <= 0.5
    const plateOpen = gapNum >= 3 && gapNum <= 5
    const rpmOk = rpmNum >= 1200 && rpmNum <= 2000
    const stuck = gapNum > 8

    if (chokeType === 'manual') {
      items.push({ label: 'Manual choke: close plate fully on cold engine', pass: cold ? plateClosed : true })
      items.push({ label: 'Manual choke: open 3-5 mm when warm', pass: warm ? plateOpen : true })
    } else {
      items.push({ label: 'Electric choke: heater should open plate as engine warms', pass: warm ? plateOpen : true })
      items.push({ label: 'Electric choke: plate fully closed below 100°F', pass: cold ? plateClosed : true })
    }

    items.push({ label: 'Fast idle RPM between 1200 and 2000', pass: rpmOk })
    if (stuck) {
      items.push({ label: 'Plate gap under 8 mm (not stuck open)', pass: false })
    } else {
      items.push({ label: 'Plate gap under 8 mm (not stuck open)', pass: true })
    }

    return items
  }, [tempNum, gapNum, rpmNum, chokeType])

  const verdict = useMemo(() => {
    if (isNaN(tempNum) || isNaN(gapNum) || isNaN(rpmNum)) return null
    if (gapNum > 8) return 'Suspicion: plate stuck open — adjust choke plate.'
    const allPass = checklist.every((i) => i.pass)
    return allPass ? 'Pass — leave the choke as is.' : 'Fail — adjust the choke per the checklist.'
  }, [checklist, gapNum, tempNum, rpmNum])

  const angle = useMemo(() => {
    if (isNaN(gapNum)) return 0
    return Math.max(0, Math.min(90, (gapNum / 10) * 90))
  }, [gapNum])

  const download = useCallback(() => {
    if (!verdict) return
    const text = `Choke Tune Simulator Results\nTemp: ${temp}°F\nGap: ${gap} mm\nRPM: ${rpm}\nType: ${chokeType}\n\nChecklist:\n${checklist.map((i) => `${i.pass ? '[✓]' : '[✗]'} ${i.label}`).join('\n')}\n\nVerdict: ${verdict}`
    const blob = new Blob([text], { type: 'text/plain' })
    downloadBlob(blob, safeFilename('choke-tune-results.txt'))
  }, [temp, gap, rpm, chokeType, checklist, verdict])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything runs in this tab. No data leaves your device." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="temp">Engine Temperature (°F)</Label>
          <Input id="temp" type="number" value={temp} onChange={(e) => setTemp(e.target.value)} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="gap">Choke Plate Gap (mm)</Label>
          <Input id="gap" type="number" step="0.1" value={gap} onChange={(e) => setGap(e.target.value)} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="rpm">Fast Idle RPM</Label>
          <Input id="rpm" type="number" value={rpm} onChange={(e) => setRpm(e.target.value)} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label>Choke Type</Label>
          <div className="flex items-center gap-3">
            <span className="text-sm text-muted-foreground">Manual</span>
            <Switch checked={chokeType === 'electric'} onCheckedChange={(checked) => setChokeType(checked ? 'electric' : 'manual')} aria-label="Electric choke toggle" />
            <span className="text-sm text-muted-foreground">Electric</span>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        <Button onClick={run} className="min-h-11">Run Simulation</Button>
        <TwoStepClear
          question="Reset all fields to defaults?"
          onErase={() => { setTemp('68'); setGap('3'); setRpm('1500'); setChokeType('manual') }}
        />
      </div>

      {verdict && (
        <div className="space-y-4">
          <Card className="p-4">
            <div className="flex items-center gap-2">
              <Badge variant={verdict.startsWith('Pass') ? 'default' : 'destructive'}>{verdict.startsWith('Pass') ? 'Pass' : 'Fail'}</Badge>
              <span className="text-sm">{verdict}</span>
            </div>
          </Card>

          <Card className="p-4">
            <h3 className="mb-2 text-sm font-semibold">Choke Blade Angle</h3>
            <svg viewBox="0 0 100 100" className="h-24 w-24" aria-label="Choke blade angle diagram">
              <rect x="10" y="25" width="80" height="50" fill="none" stroke="currentColor" strokeWidth="2" />
              <line x1="50" y1="25" x2="50" y2="75" stroke="currentColor" strokeWidth="2" />
              <line x1="50" y1="50" x2={50 + 40 * Math.cos((angle * Math.PI) / 180)} y2={50 - 40 * Math.sin((angle * Math.PI) / 180)} stroke="currentColor" strokeWidth="3" />
              <text x="50" y="95" textAnchor="middle" className="fill-current text-xs">{Math.round(angle)}°</text>
            </svg>
          </Card>

          <Card className="p-4">
            <h3 className="mb-3 text-sm font-semibold">Checklist</h3>
            <ul className="space-y-2">
              {checklist.map((item, i) => (
                <li key={i} className="flex items-start gap-2 text-sm">
                  {item.pass ? <Check className="mt-0.5 h-4 w-4 text-green-500" /> : <span className="mt-0.5 h-4 w-4 text-red-500">✗</span>}
                  <span className={item.pass ? '' : 'text-muted-foreground'}>{item.label}</span>
                </li>
              ))}
            </ul>
          </Card>

          <div className="flex flex-wrap gap-3">
            <Button variant="outline" className="min-h-11" onClick={() => copyWithFeedback(`Choke Tune Results\n${checklist.map((i) => `${i.pass ? '[✓]' : '[✗]'} ${i.label}`).join('\n')}\n${verdict}`)}>
              <Copy className="mr-2 h-4 w-4" /> Copy Results
            </Button>
            <Button variant="outline" className="min-h-11" onClick={download}>
              <Download className="mr-2 h-4 w-4" /> Download
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}