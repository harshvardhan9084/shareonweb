'use client'

// Vacuum Gauge Decoder — interprets manifold vacuum readings against classic
// engine condition patterns. All logic runs locally in the browser.

import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { reading: 18, load: 'idle' }

interface Condition {
  name: string
  confidence: number
  check: string
}

function getConditions(reading: number, load: string): { conditions: Condition[], note?: string } {
  const conditions: Condition[] = []
  let note: string | undefined

  if (reading === 0) {
    note = 'Shut off the engine and inspect the vacuum hose and connections — zero vacuum is dangerous.'
    conditions.push({ name: 'Vacuum hose disconnected or split', confidence: 90, check: 'Inspect the hose clamps and line for cracks.' })
    conditions.push({ name: 'Intake manifold leak', confidence: 75, check: 'Check the manifold gasket for leaks with carb cleaner.' })
    return { conditions, note }
  }

  if (load === 'idle') {
    if (reading >= 22) {
      note = 'High-altitude engines may show elevated idle vacuum — normal if steady and consistent.'
    }
    if (reading >= 18 && reading <= 22) {
      conditions.push({ name: 'Normal operation', confidence: 85, check: 'No action needed if the needle is steady.' })
    }
    if (reading < 18 && reading > 8) {
      conditions.push({ name: 'Clogged air filter', confidence: 65, check: 'Replace the air filter and re-test.' })
      conditions.push({ name: 'Timing retarded', confidence: 55, check: 'Check ignition timing with a timing light.' })
      conditions.push({ name: 'Intake manifold leak', confidence: 50, check: 'Spray carb cleaner around the manifold gasket.' })
    }
    if (reading <= 8 && reading > 0) {
      conditions.push({ name: 'Vacuum leak', confidence: 80, check: 'Inspect all vacuum lines and fittings.' })
      conditions.push({ name: 'Worn valve guides', confidence: 60, check: 'Perform a cylinder leak-down test.' })
      conditions.push({ name: 'Sticking valve', confidence: 55, check: 'Check valve clearance and valve train.' })
    }
  } else if (load === 'cruise') {
    if (reading >= 15) {
      conditions.push({ name: 'Normal operation', confidence: 85, check: 'No action needed if steady.' })
    }
    if (reading < 15 && reading > 6) {
      conditions.push({ name: 'Clogged exhaust', confidence: 70, check: 'Check the catalytic converter and muffler restriction.' })
      conditions.push({ name: 'Carburetor mixture lean', confidence: 55, check: 'Adjust idle mixture screws and re-test.' })
    }
    if (reading <= 6 && reading > 0) {
      conditions.push({ name: 'Severe exhaust restriction', confidence: 85, check: 'Inspect the catalytic converter for blockage.' })
      conditions.push({ name: 'Valve timing off', confidence: 70, check: 'Verify cam timing marks.' })
    }
  } else {
    if (reading >= 20) {
      conditions.push({ name: 'Normal deceleration', confidence: 80, check: 'No action needed if it recovers smoothly.' })
    }
    if (reading < 20 && reading > 8) {
      conditions.push({ name: 'Carburetor accelerator pump', confidence: 60, check: 'Test accelerator pump shot and diaphragm.' })
      conditions.push({ name: 'Intake manifold leak', confidence: 55, check: 'Check manifold gasket and vacuum ports.' })
    }
    if (reading <= 8 && reading > 0) {
      conditions.push({ name: 'Leaking intake valve', confidence: 75, check: 'Perform a cylinder leak-down test.' })
      conditions.push({ name: 'Weak valve springs', confidence: 60, check: 'Check spring height and tension.' })
    }
  }

  if (conditions.length === 0) {
    conditions.push({ name: 'No match found', confidence: 0, check: 'Re-test with a gauge known to be accurate.' })
  }

  return { conditions, note }
}

export function ClassicCarEngineVacuumDecoderTool() {
  const [settings, set] = useToolSettings('classic-car-engine-vacuum-decoder', DEFAULTS)
  const { conditions, note } = useMemo(() => getConditions(settings.reading, settings.load), [settings.reading, settings.load])

  const summary = useMemo(() => {
    const lines = [`Vacuum ${settings.reading} inHg @ ${settings.load}`]
    if (note) lines.push(note)
    conditions.forEach(c => lines.push(`${c.name} — ${c.confidence}% confidence. ${c.check}`))
    return lines.join('\n')
  }, [settings.reading, settings.load, conditions, note])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All decoding happens on this device — no readings are sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="vacuum-reading">Vacuum reading: {settings.reading} inHg</Label>
        <Slider
          id="vacuum-reading"
          min={0}
          max={30}
          step={1}
          value={[settings.reading]}
          onValueChange={(v) => set({ reading: v[0] })}
          className="min-h-11"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="load-condition">Engine load condition</Label>
        <Select value={settings.load} onValueChange={(v) => set({ load: v })}>
          <SelectTrigger id="load-condition" className="min-h-11 w-full">
            <SelectValue placeholder="Select condition" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="idle">Idle</SelectItem>
            <SelectItem value="cruise">Steady Cruise</SelectItem>
            <SelectItem value="decel">Deceleration</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {note && (
        <Card className="border-amber-500/50">
          <CardContent className="p-3 text-sm text-amber-600">{note}</CardContent>
        </Card>
      )}

      <Card>
        <CardContent className="space-y-3 p-4">
          <h3 className="text-sm font-medium">Likely conditions</h3>
          {conditions.map((c) => (
            <div key={c.name} className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium">{c.name}</span>
                  <Badge variant="secondary" className="text-xs">{c.confidence}%</Badge>
                </div>
                <p className="text-xs text-muted-foreground">{c.check}</p>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Button
          className="min-h-11 flex-1"
          onClick={async () => { const ok = await copyWithFeedback(summary); if (!ok) toast.error('Copy failed — try again.') }}
        >
          Copy summary
        </Button>
      </div>
    </div>
  )
}
