'use client'

// First Aid Kit Builder — generates a tailored first-aid item list based on trip
// length, group size, and activity. All logic runs on-device.

import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Checkbox } from '@/components/ui/checkbox'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { downloadBlob } from '@/lib/download'
import { safeFilename } from '@/lib/download'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  days: 3,
  people: 2,
  activity: 'hiking',
  lastReviewed: '',
}

interface KitItem {
  name: string
  qty: number
  weightG: number
}

const ACTIVITIES: Record<string, { label: string; bag: string; items: KitItem[] }> = {
  hiking: {
    label: 'Hiking',
    bag: 'Lightweight hip pack or daypack pouch',
    items: [
      { name: 'Adhesive bandages (assorted)', qty: 10, weightG: 30 },
      { name: 'Antiseptic wipes', qty: 10, weightG: 20 },
      { name: 'Moleskin (blister pads)', qty: 4, weightG: 40 },
      { name: 'Gauze pads 4x4', qty: 4, weightG: 20 },
      { name: 'Medical tape', qty: 1, weightG: 30 },
      { name: 'Tweezers', qty: 1, weightG: 15 },
      { name: 'Pain reliever (ibuprofen)', qty: 10, weightG: 20 },
      { name: 'Antihistamine', qty: 6, weightG: 10 },
      { name: 'Elastic bandage (ACE)', qty: 1, weightG: 60 },
      { name: 'Instant cold pack', qty: 1, weightG: 200 },
      { name: 'Emergency blanket', qty: 1, weightG: 60 },
      { name: 'Nitrile gloves (pair)', qty: 1, weightG: 10 },
    ],
  },
  paddling: {
    label: 'Paddling',
    bag: 'Dry bag with clear organizer',
    items: [
      { name: 'Adhesive bandages (waterproof)', qty: 12, weightG: 40 },
      { name: 'Antiseptic wipes', qty: 12, weightG: 24 },
      { name: 'Gauze pads 4x4', qty: 6, weightG: 30 },
      { name: 'Medical tape (waterproof)', qty: 1, weightG: 40 },
      { name: 'Tweezers', qty: 1, weightG: 15 },
      { name: 'Pain reliever (ibuprofen)', qty: 12, weightG: 24 },
      { name: 'Antihistamine', qty: 8, weightG: 14 },
      { name: 'Elastic bandage (ACE)', qty: 1, weightG: 60 },
      { name: 'Instant cold pack', qty: 2, weightG: 400 },
      { name: 'Emergency whistle', qty: 1, weightG: 15 },
      { name: 'Nitrile gloves (pair)', qty: 2, weightG: 20 },
      { name: 'Burn gel sachets', qty: 4, weightG: 30 },
    ],
  },
  winter: {
    label: 'Winter',
    bag: 'Insulated compact bag with frost-resistant zippers',
    items: [
      { name: 'Adhesive bandages (assorted)', qty: 10, weightG: 30 },
      { name: 'Antiseptic wipes', qty: 10, weightG: 20 },
      { name: 'Gauze pads 4x4', qty: 6, weightG: 30 },
      { name: 'Medical tape', qty: 1, weightG: 30 },
      { name: 'Moleskin (blister pads)', qty: 4, weightG: 40 },
      { name: 'Tweezers', qty: 1, weightG: 15 },
      { name: 'Pain reliever (ibuprofen)', qty: 10, weightG: 20 },
      { name: 'Antihistamine', qty: 6, weightG: 10 },
      { name: 'Elastic bandage (ACE)', qty: 1, weightG: 60 },
      { name: 'Instant heat packs', qty: 4, weightG: 200 },
      { name: 'Emergency blanket (heavy)', qty: 1, weightG: 120 },
      { name: 'Nitrile gloves (pair)', qty: 2, weightG: 20 },
      { name: 'Burn gel sachets', qty: 2, weightG: 15 },
    ],
  },
  climbing: {
    label: 'Climbing',
    bag: 'Compact climbing pack with clip-on pouch',
    items: [
      { name: 'Adhesive bandages (assorted)', qty: 8, weightG: 24 },
      { name: 'Antiseptic wipes', qty: 8, weightG: 16 },
      { name: 'Gauze pads 4x4', qty: 4, weightG: 20 },
      { name: 'Medical tape', qty: 1, weightG: 30 },
      { name: 'Moleskin (blister pads)', qty: 4, weightG: 40 },
      { name: 'Tweezers', qty: 1, weightG: 15 },
      { name: 'Pain reliever (ibuprofen)', qty: 8, weightG: 16 },
      { name: 'Antihistamine', qty: 6, weightG: 10 },
      { name: 'Elastic bandage (ACE)', qty: 1, weightG: 60 },
      { name: 'Instant cold pack', qty: 1, weightG: 200 },
      { name: 'Nitrile gloves (pair)', qty: 1, weightG: 10 },
      { name: 'Burn gel sachets', qty: 2, weightG: 15 },
      { name: 'Sterile eye wash', qty: 1, weightG: 50 },
    ],
  },
}

const KIT_ITEMS: KitItem[] = [
  { name: 'Adhesive bandages (assorted)', qty: 10, weightG: 30 },
  { name: 'Antiseptic wipes', qty: 10, weightG: 20 },
  { name: 'Gauze pads 4x4', qty: 4, weightG: 20 },
  { name: 'Medical tape', qty: 1, weightG: 30 },
  { name: 'Moleskin (blister pads)', qty: 4, weightG: 40 },
  { name: 'Tweezers', qty: 1, weightG: 15 },
  { name: 'Pain reliever (ibuprofen)', qty: 10, weightG: 20 },
  { name: 'Antihistamine', qty: 6, weightG: 10 },
  { name: 'Elastic bandage (ACE)', qty: 1, weightG: 60 },
  { name: 'Instant cold pack', qty: 1, weightG: 200 },
  { name: 'Emergency blanket', qty: 1, weightG: 60 },
  { name: 'Nitrile gloves (pair)', qty: 1, weightG: 10 },
]

export function FirstAidSaKitTool() {
  const [settings, set] = useToolSettings('first-aid-sa-kit', DEFAULTS)
  const [packed, setPacked] = useState<Record<string, boolean>>({})

  const days = Math.max(0, Math.floor(Number(settings.days) || 0))
  const people = Math.max(0, Math.floor(Number(settings.people) || 0))
  const activity = ACTIVITIES[settings.activity] ?? ACTIVITIES.hiking

  const items = useMemo(() => {
    if (days === 0 || people === 0) return []
    const multiplier = Math.max(1, Math.ceil(days / 3)) * people
    return activity.items.map((item) => ({
      ...item,
      qty: Math.max(1, Math.ceil(item.qty * multiplier / 2)),
    }))
  }, [days, people, activity])

  const totalWeightG = items.reduce((sum, item) => sum + item.qty * item.weightG, 0)
  const totalWeight = `${(totalWeightG / 1000).toFixed(2)} kg`

  const exportCsv = () => {
    if (items.length === 0) {
      toast.error('Add trip details to generate a list first.')
      return
    }
    const rows = [
      ['Item', 'Quantity', 'Weight (g)', 'Packed'],
      ...items.map((item) => [
        item.name,
        String(item.qty),
        String(item.weightG * item.qty),
        packed[item.name] ? 'Yes' : 'No',
      ]),
      ['', '', '', ''],
      ['Total weight (g)', '', String(totalWeightG), ''],
      ['Suggested bag', activity.bag, '', ''],
    ]
    const csv = rows.map((row) => row.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
    downloadBlob(blob, safeFilename(`first-aid-kit-${settings.activity}.csv`))
  }

  const exportPdf = () => {
    if (items.length === 0) {
      toast.error('Add trip details to generate a list first.')
      return
    }
    const lines = [
      'FIRST AID KIT CHECKLIST',
      `Trip: ${days} days, ${people} people — ${activity.label}`,
      `Suggested bag: ${activity.bag}`,
      `Total weight: ${totalWeight}`,
      '',
    ]
    items.forEach((item) => {
      lines.push(`${packed[item.name] ? '[x]' : '[ ]'} ${item.name} — ${item.qty}`)
    })
    lines.push('', `Last reviewed: ${settings.lastReviewed || 'Not set'}`)
    const text = lines.join('\n')
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, safeFilename(`first-aid-kit-${settings.activity}.txt`))
  }

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything runs in this tab. Your trip details never leave your device." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="days">Trip length (days)</Label>
          <Input
            id="days"
            type="number"
            min={0}
            value={settings.days}
            onChange={(e) => set({ days: Number(e.target.value) })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="people">Number of people</Label>
          <Input
            id="people"
            type="number"
            min={0}
            value={settings.people}
            onChange={(e) => set({ people: Number(e.target.value) })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="activity">Activity type</Label>
          <Select value={settings.activity} onValueChange={(v) => set({ activity: v })}>
            <SelectTrigger id="activity" className="min-h-11 w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(ACTIVITIES).map(([key, val]) => (
                <SelectItem key={key} value={key}>{val.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="lastReviewed">Last reviewed</Label>
          <Input
            id="lastReviewed"
            type="date"
            value={settings.lastReviewed}
            onChange={(e) => set({ lastReviewed: e.target.value })}
            className="min-h-11"
          />
        </div>
      </div>

      {days === 0 || people === 0 ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Kit required</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              A first-aid kit is still required for any outing. Add trip length and group size to generate a tailored list.
            </p>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <CardTitle className="text-base">Your kit</CardTitle>
            <Badge variant="secondary">{totalWeight}</Badge>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-muted-foreground">Suggested bag: {activity.bag}</p>
            <Separator />
            <ul className="space-y-2">
              {items.map((item) => (
                <li key={item.name} className="flex items-center gap-3">
                  <Checkbox
                    id={`packed-${item.name}`}
                    checked={!!packed[item.name]}
                    onCheckedChange={(checked) =>
                      setPacked((prev) => ({ ...prev, [item.name]: !!checked }))
                    }
                  />
                  <label
                    htmlFor={`packed-${item.name}`}
                    className="flex-1 text-sm cursor-pointer"
                  >
                    {item.name}
                  </label>
                  <span className="text-sm text-muted-foreground">× {item.qty}</span>
                </li>
              ))}
            </ul>
            <Separator />
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button onClick={exportPdf} className="min-h-11 flex-1">
                Download checklist
              </Button>
              <Button onClick={exportCsv} variant="outline" className="min-h-11 flex-1">
                Download CSV
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
