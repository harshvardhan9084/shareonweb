'use client'

// SPF UV Advisor — calculates SPF, reapplication interval, and sunscreen amount
// based on Fitzpatrick skin type, UV index, and activity. All on this device.

import { useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import {
  copyWithFeedback,
  PrivacyStrip,
} from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  skinType: 'II',
  uvIndex: 6,
  activity: 'beach',
}

const SKIN_INFO: Record<string, { name: string; baseSpf: number; mineral: string; chemical: string; texture: string }> = {
  I: { name: 'Type I — always burns', baseSpf: 50, mineral: 'Mineral (zinc oxide) — most gentle for reactive skin', chemical: 'Chemical — can irritate sensitive skin', texture: 'Cream or lotion — soothing, hydrating base' },
  II: { name: 'Type II — usually burns', baseSpf: 50, mineral: 'Mineral (titanium dioxide) — broad-spectrum, gentle', chemical: 'Chemical — lightweight, comfortable', texture: 'Lotion or fluid — easy to spread' },
  III: { name: 'Type III — sometimes burns', baseSpf: 30, mineral: 'Mineral — good for all-day wear', chemical: 'Chemical — cosmetically elegant, invisible', texture: 'Fluid or gel — fast absorbing' },
  IV: { name: 'Type IV — rarely burns', baseSpf: 30, mineral: 'Mineral — matte finish option', chemical: 'Chemical — very lightweight', texture: 'Gel or spray — refreshing, non-greasy' },
  V: { name: 'Type V — very rarely burns', baseSpf: 30, mineral: 'Mineral — tinted options available', chemical: 'Chemical — invisible, no white cast', texture: 'Gel or mist — light, breathable' },
  VI: { name: 'Type VI — never burns', baseSpf: 30, mineral: 'Mineral — tinted for deeper skin tones', chemical: 'Chemical — invisible, silky', texture: 'Gel or spray — weightless' },
}

const ACTIVITY_INFO: Record<string, { name: string; multiplier: number; interval: number; note: string }> = {
  beach: { name: 'Beach / pool', multiplier: 1.3, interval: 80, note: 'Water and sand reflect UV — reapply sooner.' },
  city: { name: 'City commute', multiplier: 1, interval: 120, note: 'Shade between buildings helps, but UV still reaches you.' },
  sports: { name: 'Outdoor sports', multiplier: 1.2, interval: 90, note: 'Sweat reduces protection — reapply more often.' },
  office: { name: 'Office indoors', multiplier: 0.6, interval: 240, note: 'Windows let UVA through — a daily base layer is wise.' },
}

const AMOUNTS = { face: 0.5, arms: 1, body: 2.5 }

function computeUvLevel(uv: number): { label: string; color: string } {
  if (uv <= 2) return { label: 'Low', color: 'bg-green-100 text-green-800' }
  if (uv <= 5) return { label: 'Moderate', color: 'bg-yellow-100 text-yellow-800' }
  if (uv <= 7) return { label: 'High', color: 'bg-orange-100 text-orange-800' }
  if (uv <= 10) return { label: 'Very high', color: 'bg-red-100 text-red-800' }
  return { label: 'Extreme', color: 'bg-purple-100 text-purple-800' }
}

export function SpfUvIndexAdvisorTool() {
  const [settings, set] = useToolSettings('spf-uv-index-advisor', DEFAULTS)
  const [showResult, setShowResult] = useState(false)
  const [printable, setPrintable] = useState(false)

  const skin = SKIN_INFO[settings.skinType]
  const activity = ACTIVITY_INFO[settings.activity]
  const uvLevel = computeUvLevel(settings.uvIndex)

  const spf = Math.min(50, Math.round(skin.baseSpf * activity.multiplier * (1 + Math.max(0, settings.uvIndex - 3) * 0.1)))
  const intervalMin = Math.round(activity.interval * (1 + (settings.uvIndex - 3) * 0.02))
  const intervalHours = Math.max(1, Math.round((intervalMin / 60) * 10) / 10)

  const faceTeaspoons = AMOUNTS.face
  const armsTeaspoons = AMOUNTS.arms
  const bodyTeaspoons = AMOUNTS.body
  const faceGrams = Math.round(faceTeaspoons * 5)
  const armsGrams = Math.round(armsTeaspoons * 5)
  const bodyGrams = Math.round(bodyTeaspoons * 5)

  const peakHours = settings.uvIndex >= 7 ? '10:00 – 16:00' : settings.uvIndex >= 4 ? '11:00 – 15:00' : 'No peak hours — still wear daily SPF'

  const run = () => {
    if (!settings.skinType || !settings.activity) {
      toast.error('Please select a skin type and activity.')
      return
    }
    setShowResult(true)
    setPrintable(true)
  }

  const copyPlan = async () => {
    const text = [
      '☀️ SPF UV Advisor — Personal Plan',
      '─────────────────────────────',
      `Skin type: ${skin.name}`,
      `UV index: ${settings.uvIndex} (${uvLevel.label})`,
      `Activity: ${activity.name}`,
      '',
      `Recommended SPF: ${spf}`,
      `Reapply every: ${intervalHours} hour${intervalHours === 1 ? '' : 's'}`,
      `Peak hours: ${peakHours}`,
      '',
      'Sunscreen amounts:',
      `  Face: ${faceTeaspoons} tsp (${faceGrams} g)`,
      `  Arms: ${armsTeaspoons} tsp (${armsGrams} g)`,
      `  Body: ${bodyTeaspoons} tsp (${bodyGrams} g)`,
      '',
      `Filter type: ${settings.skinType === 'I' || settings.skinType === 'II' ? skin.mineral : skin.chemical}`,
      `Best texture: ${skin.texture}`,
      '',
      `Activity note: ${activity.note}`,
    ].join('\n')
    await copyWithFeedback(text)
  }

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All calculations happen right here on this device — nothing is uploaded." />

      <div className="space-y-2">
        <Label htmlFor="skin-type">Skin type (Fitzpatrick scale)</Label>
        <Select value={settings.skinType} onValueChange={(v) => set({ skinType: v })}>
          <SelectTrigger id="skin-type" className="min-h-11 w-full">
            <SelectValue placeholder="Select skin type" />
          </SelectTrigger>
          <SelectContent>
            {Object.entries(SKIN_INFO).map(([key, info]) => (
              <SelectItem key={key} value={key}>{info.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="uv-index">Current UV index (0–11+)</Label>
        <Select value={String(settings.uvIndex)} onValueChange={(v) => set({ uvIndex: Number(v) })}>
          <SelectTrigger id="uv-index" className="min-h-11 w-full">
            <SelectValue placeholder="Select UV index" />
          </SelectTrigger>
          <SelectContent>
            {Array.from({ length: 12 }, (_, i) => (
              <SelectItem key={i} value={String(i)}>{i} — {computeUvLevel(i).label}</SelectItem>
            ))}
            <SelectItem value="11">11+ — Extreme</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="activity">Activity</Label>
        <Select value={settings.activity} onValueChange={(v) => set({ activity: v })}>
          <SelectTrigger id="activity" className="min-h-11 w-full">
            <SelectValue placeholder="Select activity" />
          </SelectTrigger>
          <SelectContent>
            {Object.entries(ACTIVITY_INFO).map(([key, info]) => (
              <SelectItem key={key} value={key}>{info.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={run} className="min-h-11 flex-1">Get my plan</Button>
        <TwoStepClear
          onErase={() => {
            set(DEFAULTS)
            setShowResult(false)
            setPrintable(false)
          }}
          question="Clear your UV plan?"
          className="min-h-11"
        />
      </div>

      {showResult && (
        <Card className="print:border-2 print:shadow-none">
          <CardHeader>
            <CardTitle className="text-lg">Your personal UV plan</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex flex-wrap gap-2">
              <Badge className="min-h-6">SPF {spf}</Badge>
              <Badge variant="secondary" className="min-h-6">Reapply every {intervalHours} hr{intervalHours === 1 ? '' : 's'}</Badge>
              <Badge className={uvLevel.color + ' min-h-6'}>{uvLevel.label} UV</Badge>
            </div>

            <Separator />

            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-md border p-2">
                <p className="text-xs text-muted-foreground">Face</p>
                <p className="text-sm font-semibold">{faceTeaspoons} tsp</p>
                <p className="text-xs text-muted-foreground">{faceGrams} g</p>
              </div>
              <div className="rounded-md border p-2">
                <p className="text-xs text-muted-foreground">Arms</p>
                <p className="text-sm font-semibold">{armsTeaspoons} tsp</p>
                <p className="text-xs text-muted-foreground">{armsGrams} g</p>
              </div>
              <div className="rounded-md border p-2">
                <p className="text-xs text-muted-foreground">Body</p>
                <p className="text-sm font-semibold">{bodyTeaspoons} tsp</p>
                <p className="text-xs text-muted-foreground">{bodyGrams} g</p>
              </div>
            </div>

            <Separator />

            <div className="space-y-1 text-sm">
              <p><strong>Filter:</strong> {settings.skinType === 'I' || settings.skinType === 'II' ? skin.mineral : skin.chemical}</p>
              <p><strong>Best texture:</strong> {skin.texture}</p>
              <p><strong>Peak hours:</strong> {peakHours}</p>
              <p className="text-muted-foreground">{activity.note}</p>
            </div>

            <div className="flex flex-col gap-2 pt-2 sm:flex-row">
              <Button variant="outline" onClick={copyPlan} className="min-h-11 flex-1">Copy plan</Button>
              <Button variant="outline" onClick={() => window.print()} className="min-h-11 flex-1">Print reminder card</Button>
            </div>
          </CardContent>
        </Card>
      )}

      {printable && (
        <div className="hidden print:block">
          <div className="rounded-lg border-2 border-primary p-4">
            <h3 className="text-lg font-bold">☀️ Daily UV Reminder</h3>
            <p>Skin: {skin.name} · UV {settings.uvIndex} · {activity.name}</p>
            <p>SPF {spf} · reapply every {intervalHours} hr · peak {peakHours}</p>
            <p>Face {faceTeaspoons} tsp · arms {armsTeaspoons} tsp · body {bodyTeaspoons} tsp</p>
          </div>
        </div>
      )}
    </div>
  )
}