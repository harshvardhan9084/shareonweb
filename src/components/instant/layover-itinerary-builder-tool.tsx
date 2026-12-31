'use client'

// Layover Activity Builder — builds a timed itinerary for a layover using a
// static, curated airport amenity database. Everything is computed locally.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { DownloadAllButton, PrivacyStrip, copyWithFeedback } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { safeFilename, downloadBlob } from '@/lib/download'

const DEFAULTS = { airport: 'JFK', duration: 180, pref: 'food' }

const AMENITIES: Record<string, { food: string[]; shopping: string[]; lounge: string[]; nap: string[] }> = {
  JFK: { food: ['Shake Shack (T4)', 'Blue Smoke BBQ (T4)'], shopping: ['Duty Free Americas (T4)', 'MAC Cosmetics (T4)'], lounge: ['Delta Sky Club (T4)', 'Wingtips Lounge (T4)'], nap: ['Quiet Room (T4)', 'Sleeping Pods (T4)'] },
  LAX: { food: ['Umami Burger (TB)', 'Chaya (T5)'], shopping: ['DFS Duty Free (TB)', 'Star Alliance Store (T6)'], lounge: ['Star Alliance Lounge (T6)', 'Qantas Lounge (TB)'], nap: ['Nap Pods (T5)', 'Quiet Zone (T6)'] },
  ORD: { food: ['Goose Island Brewpub (T1)', 'Tortas Frontera (T1)'], shopping: ['Duty Free (T1)', 'The Book Cellar (T2)'], lounge: ['United Club (T1)', 'American Airlines Admirals Club (T3)'], nap: ['Rest Zone (T1)', 'Quiet Room (T2)'] },
  SFO: { food: ['Boudin Bakery (T2)', 'Napa Farms Market (T2)'], shopping: ['Duty Free (T3)', 'Sports Illustrated Shop (T2)'], lounge: ['United Polaris Lounge (T3)', 'Air France Lounge (T1)'], nap: ['Yoga Room (T2)', 'Nap Pods (T3)'] },
  DFW: { food: ['Pappadeaux (Terminal D)', 'Dickey’s BBQ (Terminal B)'], shopping: ['Duty Free (Terminal D)', 'Texas Marketplace (Terminal A)'], lounge: ['American Airlines Admirals Club (Terminal D)', 'Delta Sky Club (Terminal E)'], nap: ['Quiet Room (Terminal D)', 'Sleeping Lounges (Terminal B)'] },
  ATL: { food: ['One Flew South (T E)', 'Sweet Auburn BBQ (T D)'], shopping: ['Duty Free (T E)', 'CNN Store (T A)'], lounge: ['Delta Sky Club (T E)', 'The Club ATL (T F)'], nap: ['Nap Pods (T E)', 'Quiet Zone (T B)'] },
  DEN: { food: ['New Belgium Brewing (C)', 'Root Down (C)'], shopping: ['Duty Free (A)', 'Colorado Marketplace (B)'], lounge: ['United Club (B)', 'Delta Sky Club (A)'], nap: ['Rest Area (C)', 'Quiet Room (B)'] },
  SEA: { food: ['Beecher’s Handmade Cheese (C)', 'Ivar’s (C)'], shopping: ['Duty Free (A)', 'Made in Washington (B)'], lounge: ['Alaska Lounge (D)', 'Delta Sky Club (A)'], nap: ['Nap Pods (C)', 'Quiet Zone (D)'] },
  MIA: { food: ['La Carreta (D)', 'Café Versailles (D)'], shopping: ['Duty Free (E)', 'Miami Marketplace (D)'], lounge: ['American Airlines Admirals Club (D)', 'Delta Sky Club (E)'], nap: ['Quiet Room (D)', 'Sleeping Pods (E)'] },
  EWR: { food: ['Garden State Diner (A)', 'Panda Express (C)'], shopping: ['Duty Free (B)', 'New Jersey Store (C)'], lounge: ['United Club (C)', 'Delta Sky Club (A)'], nap: ['Nap Pods (B)', 'Quiet Zone (C)'] },
  IAD: { food: ['Cava (B)', 'Five Guys (C)'], shopping: ['Duty Free (A)', 'Smithsonian Store (B)'], lounge: ['United Polaris Lounge (C)', 'Lufthansa Lounge (B)'], nap: ['Quiet Room (C)', 'Sleeping Lounges (A)'] },
  BOS: { food: ['Legal Sea Foods (B)', 'Harvest (C)'], shopping: ['Duty Free (E)', 'Boston Store (B)'], lounge: ['Delta Sky Club (E)', 'United Club (C)'], nap: ['Nap Pods (C)', 'Quiet Room (B)'] },
  PHX: { food: ['The Original Hamburger Works (4)', 'Cibo (3)'], shopping: ['Duty Free (4)', 'Arizona Store (3)'], lounge: ['American Airlines Admirals Club (4)', 'Delta Sky Club (3)'], nap: ['Quiet Room (4)', 'Sleeping Pods (3)'] },
  IAH: { food: ['Pappasito’s Cantina (C)', 'Empire Chinese Kitchen (D)'], shopping: ['Duty Free (E)', 'Houston Store (C)'], lounge: ['United Polaris Lounge (D)', 'Air France Lounge (E)'], nap: ['Nap Pods (E)', 'Quiet Zone (C)'] },
  MCO: { food: ['The Cove (A)', 'Moe’s Southwest Grill (B)'], shopping: ['Duty Free (A)', 'Florida Store (B)'], lounge: ['Delta Sky Club (B)', 'United Club (A)'], nap: ['Quiet Room (B)', 'Sleeping Pods (A)'] },
  CLT: { food: ['Carolina Kitchen (B)', 'Vine (D)'], shopping: ['Duty Free (E)', 'North Carolina Store (B)'], lounge: ['American Airlines Admirals Club (D)', 'Delta Sky Club (E)'], nap: ['Quiet Room (D)', 'Nap Pods (E)'] },
  FLL: { food: ['Primanti Bros (2)', 'Tropical Smoothie (1)'], shopping: ['Duty Free (2)', 'Florida Store (1)'], lounge: ['Delta Sky Club (2)', 'United Club (1)'], nap: ['Quiet Room (2)', 'Sleeping Pods (1)'] },
  LAS: { food: ['Carluccio’s (D)', 'The Original Farmers Market (C)'], shopping: ['Duty Free (D)', 'Vegas Store (C)'], lounge: ['Delta Sky Club (D)', 'United Club (C)'], nap: ['Nap Pods (D)', 'Quiet Room (C)'] },
  MSP: { food: ['Black Sheep Pizza (G)', 'Smack Shack (F)'], shopping: ['Duty Free (G)', 'Minnesota Store (F)'], lounge: ['Delta Sky Club (G)', 'United Club (F)'], nap: ['Quiet Room (G)', 'Sleeping Pods (F)'] },
  DTW: { food: ['American Coney Island (A)', 'Mity Nice Grill (B)'], shopping: ['Duty Free (A)', 'Michigan Store (B)'], lounge: ['Delta Sky Club (A)', 'United Club (B)'], nap: ['Nap Pods (B)', 'Quiet Room (A)'] },
  PHL: { food: ['Chickie’s & Pete’s (B)', 'Bistro 6 (C)'], shopping: ['Duty Free (A)', 'Pennsylvania Store (B)'], lounge: ['American Airlines Admirals Club (B)', 'Delta Sky Club (D)'], nap: ['Quiet Room (C)', 'Sleeping Pods (B)'] },
  LGA: { food: ['Bowl & Basket (B)', 'Famous Famiglia (C)'], shopping: ['Duty Free (B)', 'New York Store (C)'], lounge: ['Delta Sky Club (C)', 'United Club (B)'], nap: ['Nap Pods (C)', 'Quiet Room (B)'] },
  SAN: { food: ['Phil’s BBQ (2)', 'Puesto (2)'], shopping: ['Duty Free (2)', 'California Store (1)'], lounge: ['United Club (2)', 'Delta Sky Club (1)'], nap: ['Quiet Room (2)', 'Sleeping Pods (1)'] },
  PDX: { food: ['Pok Pok (C)', 'Pine State Biscuits (B)'], shopping: ['Duty Free (C)', 'Oregon Store (B)'], lounge: ['Alaska Lounge (C)', 'Delta Sky Club (B)'], nap: ['Nap Pods (C)', 'Quiet Room (B)'] },
  AUS: { food: ['Franklin BBQ (A)', 'Torchy’s Tacos (B)'], shopping: ['Duty Free (A)', 'Texas Store (B)'], lounge: ['United Club (A)', 'Delta Sky Club (B)'], nap: ['Quiet Room (A)', 'Sleeping Pods (B)'] }
}

const PREF_LABELS: Record<string, string> = { food: 'Food', shopping: 'Shopping', lounge: 'Lounge', nap: 'Nap' }

interface Activity {
  time: string
  label: string
  minutes: number
}

function buildTimeline(airport: string, minutes: number, pref: string): Activity[] {
  const data = AMENITIES[airport]
  if (!data) return []
  const picks = data[pref] || data.food
  const activities: Activity[] = []
  let elapsed = 0
  const start = new Date()
  start.setHours(12, 0, 0, 0)
  const fmt = (m: number) => {
    const d = new Date(start.getTime() + m * 60000)
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  }
  const walk = 15
  const buffer = Math.min(30, Math.floor(minutes * 0.2))
  const usable = minutes - buffer - walk
  if (usable <= 0) {
    return [{ time: fmt(0), label: 'Stay at gate', minutes }]
  }
  const perActivity = Math.max(45, Math.floor(usable / picks.length))
  picks.forEach((name, i) => {
    const dur = i === picks.length - 1 ? usable - perActivity * i : perActivity
    if (dur <= 0) return
    activities.push({ time: fmt(elapsed), label: name, minutes: dur })
    elapsed += dur
    if (i < picks.length - 1) {
      activities.push({ time: fmt(elapsed), label: 'Walk to next spot', minutes: walk })
      elapsed += walk
    }
  })
  activities.push({ time: fmt(elapsed), label: 'Security re-entry buffer', minutes: buffer })
  return activities
}

export function LayoverItineraryBuilderTool() {
  const [settings, set] = useToolSettings('layover-itinerary-builder', DEFAULTS)
  const [airportInput, setAirportInput] = useState(settings.airport)
  const [timeline, setTimeline] = useState<Activity[]>([])
  const [generated, setGenerated] = useState(false)

  const airportCode = useMemo(() => airportInput.trim().toUpperCase().slice(0, 3), [airportInput])
  const validAirport = AMENITIES[airportCode]

  const run = useCallback(() => {
    if (!airportCode) {
      toast.error('Enter an airport code.')
      return
    }
    if (!validAirport) {
      toast.error('Airport not in database. Try JFK, LAX, or ORD.')
      return
    }
    if (settings.duration < 30) {
      toast.error('Layover must be at least 30 minutes.')
      return
    }
    if (settings.duration > 720) {
      toast.error('Layover cannot exceed 12 hours.')
      return
    }
    const acts = buildTimeline(airportCode, settings.duration, settings.pref)
    setTimeline(acts)
    setGenerated(true)
    if (settings.duration < 60) {
      toast.info('Short layover — staying at the gate is safest.')
    }
  }, [airportCode, validAirport, settings.duration, settings.pref])

  const totalMinutes = useMemo(() => timeline.reduce((sum, a) => sum + a.minutes, 0), [timeline])

  const scheduleText = useMemo(() => {
    if (!generated) return ''
    const lines = [`${airportCode} Layover Schedule`, `Duration: ${settings.duration} min`, `Preference: ${PREF_LABELS[settings.pref]}`, '']
    timeline.forEach((a) => lines.push(`${a.time} — ${a.label} (${a.minutes} min)`))
    lines.push('', `Total: ${totalMinutes} min`)
    return lines.join('\n')
  }, [generated, timeline, airportCode, settings.duration, settings.pref, totalMinutes])

  const scheduleBlob = useMemo(() => new Blob([scheduleText], { type: 'text/plain' }), [scheduleText])

  const exportCard = useCallback(() => {
    if (!generated) return
    const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${airportCode} Layover Schedule</title><style>body{font-family:system-ui;padding:2rem;color:#111;background:#fff}h1{font-size:1.5rem;margin-bottom:0.5rem}.meta{color:#555;margin-bottom:1rem}ul{list-style:none;padding:0}li{padding:0.5rem 0;border-bottom:1px solid #eee}.total{margin-top:1rem;font-weight:bold}</style></head><body><h1>${airportCode} Layover Schedule</h1><div class="meta">${settings.duration} min • ${PREF_LABELS[settings.pref]}</div><ul>${timeline.map((a) => `<li><strong>${a.time}</strong> — ${a.label} (${a.minutes} min)</li>`).join('')}</ul><div class="total">Total: ${totalMinutes} min</div></body></html>`
    downloadBlob(new Blob([html], { type: 'text/html' }), safeFilename(`${airportCode}-layover-schedule`, 'schedule.html'))
  }, [generated, timeline, airportCode, settings.duration, settings.pref, totalMinutes])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Airport data is built into this page. Your itinerary is never sent anywhere." />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="airport">Airport code</Label>
          <Input id="airport" placeholder="JFK" maxLength={3} value={airportInput} onChange={(e) => setAirportInput(e.target.value)} className="min-h-11 uppercase" />
          {airportCode && !validAirport && <p className="text-sm text-muted-foreground">Not in database — try JFK, LAX, ORD.</p>}
        </div>
        <div className="space-y-2">
          <Label htmlFor="duration">Layover (minutes)</Label>
          <Input id="duration" type="number" min={30} max={720} step={15} value={settings.duration} onChange={(e) => set({ duration: Number(e.target.value) || 30 })} className="min-h-11" />
        </div>
      </div>
      <div className="space-y-2">
        <Label>Preference</Label>
        <Select value={settings.pref} onValueChange={(v) => set({ pref: v })}>
          <SelectTrigger id="pref" className="min-h-11 w-full sm:w-64"><SelectValue placeholder="Pick a preference" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="food">Food</SelectItem>
            <SelectItem value="shopping">Shopping</SelectItem>
            <SelectItem value="lounge">Lounge</SelectItem>
            <SelectItem value="nap">Nap</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="flex flex-col gap-3 sm:flex-row">
        <Button onClick={run} className="min-h-11 flex-1 sm:flex-none">Build itinerary</Button>
        {generated && (
          <>
            <Button variant="outline" className="min-h-11" onClick={exportCard}>Export card</Button>
            <Button variant="outline" className="min-h-11" onClick={() => copyWithFeedback(scheduleText)}>Copy text</Button>
            <DownloadAllButton files={[{ name: `${airportCode}-layover.txt`, blob: scheduleBlob }]} archiveName="layover.zip" />
          </>
        )}
      </div>
      {generated && timeline.length > 0 && (
        <Card>
          <CardContent className="pt-6">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-semibold">{airportCode} itinerary</h3>
              <Badge variant="secondary">{settings.duration} min</Badge>
            </div>
            <Separator className="mb-4" />
            <ul className="space-y-3">
              {timeline.map((a, i) => (
                <li key={i} className="flex items-start justify-between gap-4">
                  <div>
                    <span className="font-medium">{a.time}</span>
                    <span className="ml-2 text-muted-foreground">{a.label}</span>
                  </div>
                  <span className="shrink-0 text-sm text-muted-foreground">{a.minutes} min</span>
                </li>
              ))}
            </ul>
            <Separator className="my-4" />
            <p className="text-sm text-muted-foreground">Total planned: {totalMinutes} min</p>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
