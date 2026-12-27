'use client'

// Bike Fitting Reach Calculator — calculates saddle setback, reach, and stack
// from torso, arm, and inseam measurements plus riding style. All math runs
// in the browser, and the result is a scaled silhouette plus a printable card.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  torso: '58',
  arm: '63',
  inseam: '82',
  style: 'endurance',
}

const STYLE_FACTORS = {
  race: { setback: 0.16, reach: 0.42, stack: 0.55 },
  endurance: { setback: 0.14, reach: 0.38, stack: 0.62 },
  touring: { setback: 0.12, reach: 0.34, stack: 0.68 },
}

function computeFit(torso: number, arm: number, inseam: number, style: 'race' | 'endurance' | 'touring') {
  const f = STYLE_FACTORS[style]
  const saddleSetback = inseam * f.setback
  const reach = (torso + arm) * f.reach
  const stack = inseam * f.stack
  return { saddleSetback, reach, stack, inseam }
}

export function BikeFittingReachCalculatorTool() {
  const [settings, set] = useToolSettings('bike-fitting-reach-calculator', DEFAULTS)
  const [stem, setStem] = useState(90)
  const [spacers, setSpacers] = useState(15)

  const style = (['race', 'endurance', 'touring'].includes(settings.style) ? settings.style : 'endurance') as 'race' | 'endurance' | 'touring'

  const fit = useMemo(() => {
    const torso = parseFloat(settings.torso)
    const arm = parseFloat(settings.arm)
    const inseam = parseFloat(settings.inseam)
    if (isNaN(torso) || isNaN(arm) || isNaN(inseam) || torso <= 0 || arm <= 0 || inseam <= 0) {
      return null
    }
    return computeFit(torso, arm, inseam, style)
  }, [settings.torso, settings.arm, settings.inseam, style])

  const adjustedReach = fit ? fit.reach + (stem - 90) : 0
  const adjustedStack = fit ? fit.stack + spacers : 0

  const handleRun = useCallback(() => {
    if (!fit) {
      toast.error('Enter positive numbers for torso, arm, and inseam.')
      return
    }
    toast.success('Fit calculated — see the silhouette and card below.')
  }, [fit])

  const handleDownload = useCallback(() => {
    if (!fit) return
    const lines = [
      'BIKE FIT MEASUREMENT CARD',
      `Style: ${style}`,
      `Torso: ${settings.torso} cm`,
      `Arm: ${settings.arm} cm`,
      `Inseam: ${settings.inseam} cm`,
      '',
      `Saddle setback: ${fit.saddleSetback.toFixed(1)} cm`,
      `Reach to bars: ${adjustedReach.toFixed(1)} cm`,
      `Stack height: ${adjustedStack.toFixed(1)} cm`,
      `Stem: ${stem} mm`,
      `Spacers: ${spacers} mm`,
    ]
    const blob = new Blob([lines.join('\n')], { type: 'text/plain' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'bike-fit-card.txt'
    a.click()
    URL.revokeObjectURL(url)
    toast.success('Measurement card downloaded.')
  }, [fit, style, settings.torso, settings.arm, settings.inseam, adjustedReach, adjustedStack, stem, spacers])

  const silhouette = useMemo(() => {
    if (!fit) return null
    const height = 180
    const width = 140
    const bottom = 160
    const top = bottom - fit.stack - spacers
    const seatX = 40
    const barX = seatX + adjustedReach
    const seatY = bottom - fit.inseam * 0.9
    const barY = top
    return { width, height, seatX, seatY, barX, barY, bottom }
  }, [fit, adjustedReach, spacers])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Your measurements stay in this tab — nothing is sent anywhere." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="torso">Torso length (cm)</Label>
          <Input id="torso" type="number" inputMode="decimal" min="1" value={settings.torso} onChange={(e) => set({ torso: e.target.value })} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="arm">Arm length (cm)</Label>
          <Input id="arm" type="number" inputMode="decimal" min="1" value={settings.arm} onChange={(e) => set({ arm: e.target.value })} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="inseam">Inseam (cm)</Label>
          <Input id="inseam" type="number" inputMode="decimal" min="1" value={settings.inseam} onChange={(e) => set({ inseam: e.target.value })} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="style">Riding style</Label>
          <Select value={style} onValueChange={(v) => set({ style: v })}>
            <SelectTrigger id="style" className="min-h-11">
              <SelectValue placeholder="Select style" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="race">Race</SelectItem>
              <SelectItem value="endurance">Endurance</SelectItem>
              <SelectItem value="touring">Touring</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <Button onClick={handleRun} className="min-h-11 w-full sm:w-auto">Calculate fit</Button>

      {fit && silhouette && (
        <>
          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Recommended position</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                <p><span className="text-muted-foreground">Saddle setback:</span> <strong>{fit.saddleSetback.toFixed(1)} cm</strong></p>
                <p><span className="text-muted-foreground">Reach to bars:</span> <strong>{adjustedReach.toFixed(1)} cm</strong></p>
                <p><span className="text-muted-foreground">Stack height:</span> <strong>{adjustedStack.toFixed(1)} cm</strong></p>
                <Separator />
                <p className="text-xs text-muted-foreground">Adjust stem or spacers below to see how reach and stack shift.</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Silhouette</CardTitle>
              </CardHeader>
              <CardContent>
                <svg viewBox={`0 0 ${silhouette.width} ${silhouette.height}`} className="w-full max-w-[220px] mx-auto">
                  <line x1="20" y1={silhouette.bottom} x2={silhouette.width - 20} y2={silhouette.bottom} stroke="currentColor" strokeWidth="2" className="text-muted-foreground" />
                  <line x1={silhouette.seatX} y1={silhouette.seatY} x2={silhouette.seatX} y2={silhouette.bottom} stroke="currentColor" strokeWidth="3" className="text-muted-foreground" />
                  <line x1={silhouette.seatX} y1={silhouette.seatY} x2={silhouette.barX} y2={silhouette.barY} stroke="currentColor" strokeWidth="3" />
                  <circle cx={silhouette.seatX} cy={silhouette.seatY} r="5" fill="currentColor" />
                  <circle cx={silhouette.barX} cy={silhouette.barY} r="4" fill="currentColor" />
                  <text x="30" y={silhouette.bottom + 14} fontSize="9" className="fill-muted-foreground">Seat</text>
                  <text x={silhouette.barX - 20} y={silhouette.barY - 8} fontSize="9" className="fill-muted-foreground">Bars</text>
                </svg>
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="stem">Stem length: {stem} mm</Label>
              <Input id="stem" type="range" min="60" max="130" value={stem} onChange={(e) => setStem(parseInt(e.target.value, 10))} className="min-h-11" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="spacers">Spacers: {spacers} mm</Label>
              <Input id="spacers" type="range" min="0" max="50" step="5" value={spacers} onChange={(e) => setSpacers(parseInt(e.target.value, 10))} className="min-h-11" />
            </div>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Bike shop card</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <p><span className="text-muted-foreground">Style:</span> {style}</p>
              <p><span className="text-muted-foreground">Saddle setback:</span> {fit.saddleSetback.toFixed(1)} cm</p>
              <p><span className="text-muted-foreground">Reach:</span> {adjustedReach.toFixed(1)} cm</p>
              <p><span className="text-muted-foreground">Stack:</span> {adjustedStack.toFixed(1)} cm</p>
              <p><span className="text-muted-foreground">Stem:</span> {stem} mm</p>
              <p><span className="text-muted-foreground">Spacers:</span> {spacers} mm</p>
              <div className="flex flex-wrap gap-2 pt-2">
                <Button variant="outline" size="sm" className="min-h-11" onClick={handleDownload}>Download card</Button>
                <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(`Bike fit — ${style}: setback ${fit.saddleSetback.toFixed(1)} cm, reach ${adjustedReach.toFixed(1)} cm, stack ${adjustedStack.toFixed(1)} cm`)}>Copy</Button>
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  )
}
