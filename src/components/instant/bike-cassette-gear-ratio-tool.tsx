'use client'

// Cassette Gear Ratio — calculates gear ratios, gear inches, and speed for
// a bike drivetrain. All math happens in the browser in this tab.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  chainring: 50,
  cadence: 90,
  wheel: 700,
  sprockets: [11, 12, 13, 14, 15, 17, 19, 21, 23, 25, 27, 30] as number[],
}

const WHEEL_FACTOR = 25.4 // mm per inch
const MINUTES_PER_HOUR = 60

function gearInches(chainring: number, sprocket: number, wheelMm: number): number {
  return (chainring / sprocket) * (wheelMm / WHEEL_FACTOR)
}

function speedKph(chainring: number, sprocket: number, cadence: number, wheelMm: number): number {
  const wheelCircM = (wheelMm / 1000) * Math.PI
  return (chainring / sprocket) * cadence * wheelCircM * MINUTES_PER_HOUR / 1000
}

export function BikeCassetteGearRatioTool() {
  const [settings, set] = useToolSettings('bike-cassette-gear-ratio', DEFAULTS)
  const [chainring, setChainring] = useState(String(settings.chainring))
  const [cadence, setCadence] = useState(String(settings.cadence))
  const [wheel, setWheel] = useState(String(settings.wheel))
  const [sprockets, setSprockets] = useState<string[]>(settings.sprockets.map(String))

  const setSprocket = useCallback((i: number, v: string) => {
    setSprockets(prev => {
      const next = [...prev]
      next[i] = v
      return next
    })
  }, [])

  const parsed = useMemo(() => {
    const cr = Number(chainring)
    const cad = Number(cadence)
    const wh = Number(wheel)
    const sp = sprockets.map(Number)
    return { cr, cad, wh, sp }
  }, [chainring, cadence, wheel, sprockets])

  const rows = useMemo(() => {
    const { cr, cad, wh, sp } = parsed
    if (!cr || !cad || !wh || cr <= 0 || cad <= 0 || wh <= 0) return []
    return sp
      .filter(s => s && s > 0)
      .map((s, i) => ({
        index: i,
        sprocket: s,
        ratio: cr / s,
        inches: gearInches(cr, s, wh),
        speed: speedKph(cr, s, cad, wh),
      }))
  }, [parsed])

  const maxRatio = useMemo(() => rows.reduce((m, r) => Math.max(m, r.ratio), 0), [rows])

  const copyTable = useCallback(async () => {
    if (!rows.length) {
      toast.error('Enter valid teeth and wheel values first.')
      return
    }
    const header = 'Sprocket\tRatio\tGear inches\tSpeed (km/h)\n'
    const body = rows.map(r => `${r.sprocket}\t${r.ratio.toFixed(2)}\t${r.inches.toFixed(1)}\t${r.speed.toFixed(1)}`).join('\n')
    await copyWithFeedback(header + body)
  }, [rows])

  const addSprocket = useCallback(() => {
    setSprockets(prev => prev.length >= 12 ? prev : [...prev, ''])
  }, [])

  const removeSprocket = useCallback((i: number) => {
    setSprockets(prev => prev.length <= 1 ? prev : prev.filter((_, j) => j !== i))
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All calculations happen in this tab — nothing leaves your device." />

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="chainring">Chainring teeth</Label>
          <Input
            id="chainring"
            type="number"
            min="1"
            value={chainring}
            onChange={(e) => setChainring(e.target.value)}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="cadence">Cadence (rpm)</Label>
          <Input
            id="cadence"
            type="number"
            min="1"
            value={cadence}
            onChange={(e) => setCadence(e.target.value)}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="wheel">Wheel diameter (mm)</Label>
          <Input
            id="wheel"
            type="number"
            min="1"
            value={wheel}
            onChange={(e) => setWheel(e.target.value)}
            className="min-h-11"
          />
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label>Cassette sprocket teeth</Label>
          <Button variant="outline" size="sm" className="min-h-11" onClick={addSprocket} disabled={sprockets.length >= 12}>
            Add sprocket
          </Button>
        </div>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
          {sprockets.map((s, i) => (
            <div key={i} className="flex items-center gap-1">
              <Input
                type="number"
                min="1"
                placeholder={`#${i + 1}`}
                value={s}
                onChange={(e) => setSprocket(i, e.target.value)}
                className="min-h-11"
                aria-label={`Sprocket ${i + 1} teeth`}
              />
              {sprockets.length > 1 && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="min-h-11 px-2"
                  onClick={() => removeSprocket(i)}
                  aria-label={`Remove sprocket ${i + 1}`}
                >
                  ×
                </Button>
              )}
            </div>
          ))}
        </div>
      </div>

      {rows.length > 0 && (
        <div className="space-y-4">
          <div className="rounded-lg border p-4">
            <h3 className="mb-3 text-sm font-medium">Gear steps</h3>
            <div className="flex h-32 items-end gap-1">
              {rows.map((r) => (
                <div
                  key={r.index}
                  className="flex-1 rounded-t bg-primary transition-all"
                  style={{ height: `${(r.ratio / maxRatio) * 100}%` }}
                  title={`${r.sprocket}t — ratio ${r.ratio.toFixed(2)}`}
                />
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="py-2 text-left font-medium">Sprocket</th>
                  <th className="py-2 text-right font-medium">Ratio</th>
                  <th className="py-2 text-right font-medium">Gear inches</th>
                  <th className="py-2 text-right font-medium">Speed (km/h)</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.index} className="border-b">
                    <td className="py-2">{r.sprocket}t</td>
                    <td className="py-2 text-right">{r.ratio.toFixed(2)}</td>
                    <td className="py-2 text-right">{r.inches.toFixed(1)}</td>
                    <td className="py-2 text-right">{r.speed.toFixed(1)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <Button onClick={copyTable} className="min-h-11 w-full sm:w-auto">
            Copy full table
          </Button>
        </div>
      )}
    </div>
  )
}
