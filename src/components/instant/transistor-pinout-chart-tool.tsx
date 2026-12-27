'use client'

// Transistor Pinout Chart — looks up pinouts for common transistors by package
// and part number, drawing an SVG diagram with labeled pins. All data is
// embedded in this component and rendered on-device; nothing leaves the tab.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { package: 'TO-92' }

const PACKAGES: Record<string, { pins: string[]; label: string }> = {
  'TO-92': { pins: ['1', '2', '3'], label: 'Flat side facing you, pins down' },
  'TO-220': { pins: ['1', '2', '3'], label: 'Metal tab facing away, pins down' },
  'SOT-23': { pins: ['1', '2', '3'], label: 'Marking dot at top-left' },
  'DPAK': { pins: ['1', '2', '3'], label: 'Tab on left, pins down' },
}

const TRANSISTORS: Record<string, { package: string; type: string; pins: string[]; desc: string }> = {
  '2N2222': { package: 'TO-92', type: 'NPN', pins: ['Emitter', 'Base', 'Collector'], desc: 'General-purpose NPN BJT. Base controls current flow from collector to emitter.' },
  'BC547': { package: 'TO-92', type: 'NPN', pins: ['Collector', 'Base', 'Emitter'], desc: 'Low-power NPN BJT for switching and amplification. Base is the control pin.' },
  'BC557': { package: 'TO-92', type: 'PNP', pins: ['Collector', 'Base', 'Emitter'], desc: 'Low-power PNP BJT. Current flows from emitter to collector when base is pulled low.' },
  '2N3904': { package: 'TO-92', type: 'NPN', pins: ['Emitter', 'Base', 'Collector'], desc: 'Small-signal NPN BJT. Common in low-current switching circuits.' },
  '2N3906': { package: 'TO-92', type: 'PNP', pins: ['Emitter', 'Base', 'Collector'], desc: 'Small-signal PNP BJT. Complements the 2N3904.' },
  'IRF520': { package: 'TO-220', type: 'N-channel', pins: ['Gate', 'Drain', 'Source'], desc: 'N-channel power MOSFET. Gate voltage controls current from drain to source.' },
  'IRF540': { package: 'TO-220', type: 'N-channel', pins: ['Gate', 'Drain', 'Source'], desc: 'N-channel power MOSFET for higher-current switching applications.' },
  'IRF9540': { package: 'TO-220', type: 'P-channel', pins: ['Gate', 'Drain', 'Source'], desc: 'P-channel power MOSFET. Gate controls current from source to drain.' },
  '2N7000': { package: 'TO-92', type: 'N-channel', pins: ['Source', 'Gate', 'Drain'], desc: 'N-channel enhancement-mode MOSFET. Logic-level gate drive.' },
  '2N7002': { package: 'SOT-23', type: 'N-channel', pins: ['Gate', 'Source', 'Drain'], desc: 'N-channel MOSFET in SOT-23 package. Common for load switching.' },
  'BS170': { package: 'TO-92', type: 'N-channel', pins: ['Source', 'Gate', 'Drain'], desc: 'N-channel MOSFET. Gate threshold is low enough for 5V logic.' },
  'TIP120': { package: 'TO-220', type: 'NPN', pins: ['Base', 'Collector', 'Emitter'], desc: 'Darlington NPN transistor. High current gain for motor and relay drivers.' },
  'TIP122': { package: 'TO-220', type: 'NPN', pins: ['Base', 'Collector', 'Emitter'], desc: 'Darlington NPN transistor. Similar to TIP120 but with higher voltage rating.' },
  'TIP127': { package: 'TO-220', type: 'PNP', pins: ['Base', 'Collector', 'Emitter'], desc: 'Darlington PNP transistor. Complementary to TIP122.' },
}

function PinDiagram({ packageName, pins }: { packageName: string; pins: string[] }) {
  const isSot23 = packageName === 'SOT-23'
  const isDpak = packageName === 'DPAK'
  const width = 280
  const height = 200
  const bodyY = isSot23 ? 60 : 40
  const bodyH = isSot23 ? 60 : 100
  const pinLength = 35
  const pinY = bodyY + bodyH
  const pinXs = [80, 140, 200]

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="w-full max-w-sm" role="img" aria-label={`${packageName} pinout diagram`}>
      {/* Package body */}
      <rect x="50" y={bodyY} width="180" height={bodyH} rx="6" fill="var(--color-background)" stroke="var(--color-foreground)" strokeWidth="2" />
      {isSot23 && <circle cx="65" cy={bodyY + 12} r="4" fill="var(--color-foreground)" />}
      {isDpak && <rect x="50" y={bodyY - 20} width="50" height="20" fill="var(--color-background)" stroke="var(--color-foreground)" strokeWidth="2" />}
      {/* Pins */}
      {pins.map((pin, i) => (
        <g key={pin}>
          <rect x={pinXs[i] - 6} y={pinY} width="12" height={pinLength} fill="var(--color-muted)" stroke="var(--color-foreground)" strokeWidth="1.5" />
          <text x={pinXs[i]} y={pinY + pinLength + 18} textAnchor="middle" fontSize="12" fill="var(--color-foreground)">{pin}</text>
          <text x={pinXs[i]} y={pinY - 8} textAnchor="middle" fontSize="11" fontWeight="600" fill="var(--color-foreground)">{i + 1}</text>
        </g>
      ))}
      {/* Package label */}
      <text x="140" y={bodyY + bodyH / 2 + 4} textAnchor="middle" fontSize="14" fontWeight="700" fill="var(--color-foreground)">{packageName}</text>
    </svg>
  )
}

export function TransistorPinoutChartTool() {
  const [settings, set] = useToolSettings('transistor-pinout-chart', DEFAULTS)
  const [part, setPart] = useState('2N2222')

  const normalizedPart = part.trim().toUpperCase().replace(/\s+/g, '')
  const match = TRANSISTORS[normalizedPart]
  const pkg = match ? match.package : settings.package
  const pins = match ? match.pins : PACKAGES[pkg].pins
  const type = match ? match.type : '—'
  const desc = match ? match.desc : 'Unknown part number. Showing generic pinout for this package — the built-in database is not exhaustive.'

  const diagram = useMemo(() => <PinDiagram packageName={pkg} pins={pins} />, [pkg, pins])

  const copySummary = useCallback(() => {
    const text = `${normalizedPart || 'Generic'} (${pkg}) — ${type}\nPins: ${pins.join(', ')}\n${desc}`
    copyWithFeedback(text)
  }, [normalizedPart, pkg, type, pins, desc])

  const handlePartChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setPart(e.target.value)
    if (!e.target.value.trim()) toast.info('Type a part number to look it up.')
  }, [])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="All pinout data is embedded in this page and rendered locally. Nothing leaves this tab." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="part-number">Part number</Label>
          <Input
            id="part-number"
            value={part}
            onChange={handlePartChange}
            placeholder="e.g. 2N2222, BC547, IRF520"
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="package-select">Package</Label>
          <Select value={settings.package} onValueChange={(v) => set({ package: v })}>
            <SelectTrigger id="package-select" className="min-h-11 w-full">
              <SelectValue placeholder="Select package" />
            </SelectTrigger>
            <SelectContent>
              {Object.keys(PACKAGES).map((p) => (
                <SelectItem key={p} value={p}>{p}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="rounded-lg border bg-card p-4 sm:p-6">
        <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-start sm:gap-6">
          <div className="flex-1">{diagram}</div>
          <div className="flex-1 space-y-3">
            <div>
              <span className="text-sm font-medium text-muted-foreground">Part: </span>
              <span className="text-lg font-bold">{normalizedPart || 'Generic'}</span>
            </div>
            <div>
              <span className="text-sm font-medium text-muted-foreground">Type: </span>
              <span className="font-semibold">{type}</span>
            </div>
            <div className="rounded-md bg-muted p-3 text-sm">
              <p className="font-medium">Pin functions</p>
              <ul className="mt-1 list-inside list-disc space-y-0.5">
                {pins.map((pin, i) => (
                  <li key={pin}>Pin {i + 1} — {pin}</li>
                ))}
              </ul>
            </div>
            <p className="text-sm text-muted-foreground">{desc}</p>
            <p className="text-xs text-muted-foreground">{PACKAGES[pkg].label}</p>
            <Button variant="outline" size="sm" className="min-h-11" onClick={copySummary}>
              Copy summary
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
