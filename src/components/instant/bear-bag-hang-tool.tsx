'use client'

// Bear Bag Hang — calculates rope length for a PCT-style bear bag hang.
// All math runs in this tab; nothing leaves the device.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { unit: 'ft' as 'ft' | 'm' }

const FEET_PER_METER = 3.28084

function formatFeet(ft: number): string {
  return `${ft.toFixed(1)} ft`
}

function formatMeters(m: number): string {
  return `${m.toFixed(1)} m`
}

function drawDiagram(treeSpan: number, hangHeight: number): string {
  const width = Math.max(20, Math.min(60, Math.round(treeSpan * 2)))
  const trunk = '|'
  const rope = '~'
  const bag = 'B'
  const ground = '='

  const lines: string[] = []
  lines.push('  ' + trunk + ' '.repeat(width - 2) + trunk)
  lines.push('  ' + trunk + ' '.repeat(width - 2) + trunk)
  lines.push('  ' + trunk + ' ' + rope.repeat(Math.floor(width / 2) - 2) + ' ' + trunk)
  lines.push('  ' + trunk + ' '.repeat(Math.floor(width / 2) - 2) + ' ' + bag + ' ' + trunk)
  lines.push('  ' + trunk + ' ' + rope.repeat(Math.floor(width / 2) - 2) + ' ' + trunk)
  lines.push('  ' + trunk + ' '.repeat(width - 2) + trunk)
  lines.push('  ' + trunk + ' '.repeat(width - 2) + trunk)
  lines.push('  ' + ground.repeat(width))
  lines.push(`  Span: ${formatFeet(treeSpan)}  Hang height: ${formatFeet(hangHeight)}`)
  return lines.join('\n')
}

export function BearBagHangTool() {
  const [distance, setDistance] = useState('')
  const [height, setHeight] = useState('')
  const [result, setResult] = useState('')
  const [diagram, setDiagram] = useState('')
  const [settings, set] = useToolSettings('bear-bag-hang', DEFAULTS)

  const run = useCallback(() => {
    const d = parseFloat(distance)
    const h = parseFloat(height)

    if (isNaN(d) || isNaN(h) || d <= 0 || h <= 0) {
      toast.error('Enter positive numbers for both distance and height.')
      return
    }

    const dFt = settings.unit === 'ft' ? d : d * FEET_PER_METER
    const hFt = settings.unit === 'ft' ? h : h * FEET_PER_METER

    if (dFt < 10 || dFt > 40) {
      toast.warning('Distance should be between 10 and 40 feet. Consider a bear canister instead.')
      return
    }

    // PCT-style hang: rope goes up to branch, down to bag, then back up.
    // Total rope = (height to branch) + (height to bag) + (span) + slack.
    const branchHeight = hFt + 8 // assume branch is 8 ft above bag
    const loopLength = branchHeight + hFt + dFt + 6 // 6 ft slack for tying
    const loopMeters = loopLength / FEET_PER_METER

    const out = `Rope length needed: ${formatFeet(loopLength)} (${formatMeters(loopMeters)})`
    setResult(out)
    setDiagram(drawDiagram(dFt, hFt))
  }, [distance, height, settings.unit])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All calculations run in this tab. Nothing is sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="distance">Distance between trees</Label>
        <div className="flex gap-2">
          <Input
            id="distance"
            type="number"
            min="0"
            step="0.1"
            placeholder="e.g. 20"
            value={distance}
            onChange={(e) => setDistance(e.target.value)}
            className="min-h-11 flex-1"
          />
          <Select value={settings.unit} onValueChange={(v) => set({ unit: v as 'ft' | 'm' })}>
            <SelectTrigger className="min-h-11 w-24" aria-label="Unit">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ft">Feet</SelectItem>
              <SelectItem value="m">Meters</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="height">Desired hang height off ground</Label>
        <Input
          id="height"
          type="number"
          min="0"
          step="0.1"
          placeholder="e.g. 6"
          value={height}
          onChange={(e) => setHeight(e.target.value)}
          className="min-h-11"
        />
      </div>

      <Button onClick={run} className="min-h-11 w-full sm:w-auto">
        Calculate
      </Button>

      {result && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <code className="flex-1 break-all rounded-md border bg-background p-3 text-sm">{result}</code>
            <Button
              variant="outline"
              size="sm"
              className="min-h-11"
              onClick={() => copyWithFeedback(result)}
            >
              Copy
            </Button>
          </div>
          {diagram && (
            <pre className="overflow-x-auto rounded-md border bg-background p-3 text-xs leading-tight">
              {diagram}
            </pre>
          )}
        </div>
      )}
    </div>
  )
}
