'use client'

// Tent Pitch Guide — generates step-by-step pitching instructions for a
// selected tent type and ground conditions, entirely on this device.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Label } from '@/components/ui/label'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { tentType: 'dome', ground: 'grass' }

const TENT_LABELS: Record<string, string> = {
  dome: 'Dome',
  tunnel: 'Tunnel',
  geodesic: 'Geodesic',
  tarp: 'Tarp',
}

const GROUND_LABELS: Record<string, string> = {
  grass: 'Grass',
  sand: 'Sand',
  rock: 'Rock',
  snow: 'Snow',
}

const TENT_STEPS: Record<string, string[]> = {
  dome: [
    'Lay out the tent body flat, door downwind.',
    'Insert the two crossing poles through the sleeves.',
    'Stand the poles up, forming the dome.',
    'Stake the four corners at 45° angles outward.',
    'Attach the fly, pulling the guylines taut.',
    'Stake the guylines at 90° from the tent sides.',
  ],
  tunnel: [
    'Lay out the tent body flat, door downwind.',
    'Insert the arch poles into their sleeves or clips.',
    'Stake the back corners first, then the front.',
    'Raise the poles and stake the center loops.',
    'Attach the fly and tighten the end guylines.',
    'Stake side guylines at 45° outward angles.',
  ],
  geodesic: [
    'Lay out the tent body flat, door downwind.',
    'Identify the color-coded pole sets.',
    'Insert the three main poles through their sleeves.',
    'Stake the base corners in a triangle pattern.',
    'Cross the poles at the hubs to form the dome.',
    'Attach the fly and stake all guylines at 60° angles.',
  ],
  tarp: [
    'Choose a flat spot and orient the tarp ridge into the wind.',
    'Lay the tarp flat and stake two corners upwind.',
    'Raise the ridge with a trekking pole or branch.',
    'Stake the remaining corners at 45° angles.',
    'Tighten the ridge line between the two poles.',
    'Adjust the guylines so the tarp is taut.',
  ],
}

const GROUND_EXTRA: Record<string, string[]> = {
  grass: [
    'Use standard stakes; they hold well in soft soil.',
    'Angle stakes 45° away from the tent for maximum grip.',
  ],
  sand: [
    'Use sand stakes or long nails; standard stakes pull out.',
    'Bury stakes at a 45° angle, deeper than usual.',
  ],
  rock: [
    'Use rock anchors instead of stakes: stack rocks on guylines.',
    'Place a rock on the line, then another on top to pinch it.',
  ],
  snow: [
    'Use deadman anchors: bury a stake or bag in the snow.',
    'Tie the guying to the buried anchor, then pack snow over it.',
  ],
}

const GEAR_CHECKLIST: Record<string, string[]> = {
  dome: ['2 crossing poles', '4 corner stakes', '4 guying stakes', 'Fly sheet', '15–25 min setup time'],
  tunnel: ['3–4 arch poles', '6–8 stakes', '4 guying stakes', 'Fly sheet', '20–30 min setup time'],
  geodesic: ['3–4 main poles', '6–8 corner stakes', '6 guying stakes', 'Fly sheet', '25–40 min setup time'],
  tarp: ['Tarp', '2 trekking poles or branches', '6–8 stakes', 'Ridge line', '10–15 min setup time'],
}

export function TentPitchGuideTool() {
  const [settings, set] = useToolSettings('tent-pitch-guide', DEFAULTS)
  const [printScale, setPrintScale] = useState(100)

  const run = useCallback(() => {
    if (!settings.tentType || !settings.ground) {
      toast.error('Select both tent type and ground conditions.')
      return
    }
    window.print()
  }, [settings])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your selections never leave your device." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="tent-type">Tent type</Label>
          <Select value={settings.tentType} onValueChange={(v) => set({ tentType: v })}>
            <SelectTrigger id="tent-type" className="min-h-11">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(TENT_LABELS).map(([value, label]) => (
                <SelectItem key={value} value={value}>{label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="ground">Ground conditions</Label>
          <Select value={settings.ground} onValueChange={(v) => set({ ground: v })}>
            <SelectTrigger id="ground" className="min-h-11">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(GROUND_LABELS).map(([value, label]) => (
                <SelectItem key={value} value={value}>{label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="print-scale">Print scale (% of tent footprint)</Label>
        <select
          id="print-scale"
          value={printScale}
          onChange={(e) => setPrintScale(Number(e.target.value))}
          className="min-h-11 w-full rounded-md border bg-background px-3 text-sm"
        >
          <option value={50}>50%</option>
          <option value={75}>75%</option>
          <option value={100}>100%</option>
          <option value={125}>125%</option>
          <option value={150}>150%</option>
        </select>
      </div>

      <Button onClick={run} className="min-h-11 w-full sm:w-auto">Print Guide</Button>

      <div className="rounded-md border bg-background p-4 space-y-4">
        <div>
          <h3 className="font-semibold">Pitching steps — {TENT_LABELS[settings.tentType]}</h3>
          <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm">
            {TENT_STEPS[settings.tentType].map((step, i) => (
              <li key={i}>{step}</li>
            ))}
          </ol>
        </div>

        <div>
          <h3 className="font-semibold">{GROUND_LABELS[settings.ground]} tips</h3>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
            {GROUND_EXTRA[settings.ground].map((tip, i) => (
              <li key={i}>{tip}</li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="font-semibold">Gear checklist</h3>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
            {GEAR_CHECKLIST[settings.tentType].map((item, i) => (
              <li key={i}>{item}</li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  )
}
