'use client'

// Float Level Shaker — compare a static carburetor float measurement to factory
// specs for common carb families. All calculations happen in this tab.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  family: 'holley',
  unit: 'in',
  value: '',
}

const FAMILY_SPECS: Record<string, { drop: [number, number]; level: [number, number] } | null> = {
  holley: { drop: [0.25, 0.3125], level: [0.1875, 0.25] },
  rochester: { drop: [0.125, 0.1875], level: [0.25, 0.3125] },
  carter: { drop: [0.1875, 0.25], level: [0.21875, 0.28125] },
  motorcraft: { drop: [0.15625, 0.21875], level: [0.21875, 0.28125] },
}

const FAMILY_LABELS: Record<string, string> = {
  holley: 'Holley',
  rochester: 'Rochester',
  carter: 'Carter',
  motorcraft: 'Motorcraft',
}

function inchesToMm(inches: number): number {
  return inches * 25.4
}

function mmToInches(mm: number): number {
  return mm / 25.4
}

export function ClassicCarFloatLevelMeasureTool() {
  const [settings, set] = useToolSettings('classic-car-float-level-measure', DEFAULTS)
  const [result, setResult] = useState<string | null>(null)
  const [verdict, setVerdict] = useState<string | null>(null)
  const [isOpen, setIsOpen] = useState<boolean | null>(null)

  const run = useCallback(() => {
    const raw = settings.value.trim()
    if (!raw) {
      toast.error('Enter a measurement first.')
      return
    }
    const num = parseFloat(raw)
    if (isNaN(num)) {
      toast.error('That is not a valid number.')
      return
    }

    let inches = settings.unit === 'mm' ? mmToInches(num) : num
    if (inches < 0 || inches > 1) {
      toast.error('Value must be between 0 and 1 inch (0–25.4 mm).')
      return
    }

    const spec = FAMILY_SPECS[settings.family]
    if (!spec) {
      const rule = 0.25
      const diff = inches - rule
      setResult(`Unknown carb — basic rule of thumb: ${rule.toFixed(3)} in (${inchesToMm(rule).toFixed(2)} mm) float drop.`)
      setVerdict(diff > 0.01 ? 'Float is too high — add a shim.' : diff < -0.01 ? 'Float is too low — bend the tang down.' : 'Float is right on the 1/4-inch rule.')
      setIsOpen(diff > 0.01 ? false : diff < -0.01 ? true : null)
      return
    }

    const [dropMin, dropMax] = spec.drop
    const [levelMin, levelMax] = spec.level
    const label = FAMILY_LABELS[settings.family] ?? settings.family
    const dropIn = `${dropMin.toFixed(3)}–${dropMax.toFixed(3)} in (${inchesToMm(dropMin).toFixed(2)}–${inchesToMm(dropMax).toFixed(2)} mm)`
    const levelIn = `${levelMin.toFixed(3)}–${levelMax.toFixed(3)} in (${inchesToMm(levelMin).toFixed(2)}–${inchesToMm(levelMax).toFixed(2)} mm)`
    setResult(`${label} — float drop: ${dropIn}; float level: ${levelIn}`)

    const isWithinDrop = inches >= dropMin && inches <= dropMax
    const isWithinLevel = inches >= levelMin && inches <= levelMax
    if (isWithinDrop || isWithinLevel) {
      setVerdict('Within factory spec — no adjustment needed.')
      setIsOpen(null)
    } else if (inches < Math.min(dropMin, levelMin)) {
      setVerdict('Float sits too low — bend the tang down to raise it.')
      setIsOpen(true)
    } else {
      setVerdict('Float sits too high — add a shim or bend the tang up.')
      setIsOpen(false)
    }
  }, [settings.family, settings.unit, settings.value])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your measurements never leave your device." />
      <div className="space-y-2">
        <Label htmlFor="family-select">Carburetor family</Label>
        <Select value={settings.family} onValueChange={(v) => set({ family: v })}>
          <SelectTrigger id="family-select" className="min-h-11 w-full">
            <SelectValue placeholder="Select family" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="holley">Holley</SelectItem>
            <SelectItem value="rochester">Rochester</SelectItem>
            <SelectItem value="carter">Carter</SelectItem>
            <SelectItem value="motorcraft">Motorcraft</SelectItem>
            <SelectItem value="unknown">Unknown / Other</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-2">
        <Label htmlFor="measurement">Distance from float top to gasket surface</Label>
        <div className="flex gap-2">
          <Input
            id="measurement"
            type="number"
            step="0.01"
            min="0"
            max={settings.unit === 'mm' ? '25.4' : '1'}
            placeholder={settings.unit === 'mm' ? 'e.g. 6.4' : 'e.g. 0.25'}
            value={settings.value}
            onChange={(e) => set({ value: e.target.value })}
            className="min-h-11 flex-1"
          />
          <Select value={settings.unit} onValueChange={(v) => set({ unit: v })}>
            <SelectTrigger className="min-h-11 w-24">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="in">in</SelectItem>
              <SelectItem value="mm">mm</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <p className="text-xs text-muted-foreground">Tip: place the float on a flat surface and measure from the top of the float to the gasket surface with a steel ruler or caliper.</p>
      </div>
      <Button onClick={run} className="min-h-11 w-full sm:w-auto">Check float level</Button>
      {result && (
        <Card>
          <CardContent className="space-y-3 pt-6">
            <p className="text-sm break-words">{result}</p>
            {verdict && (
              <div className="flex items-center gap-2">
                <Badge variant={isOpen === null ? 'secondary' : isOpen ? 'destructive' : 'default'} className="min-h-8">
                  {isOpen === null ? 'In spec' : isOpen ? 'Open' : 'Closed'}
                </Badge>
                <p className="text-sm text-muted-foreground">{verdict}</p>
              </div>
            )}
            <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(`${result} ${verdict ?? ''}`)}>
              Copy result
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
