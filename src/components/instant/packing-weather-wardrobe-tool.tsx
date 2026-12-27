'use client'

// Packing Weather Wardrobe — builds a categorized packing list and daily
// layered-ensemble plan from trip details. All logic runs in this tab.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { copyWithFeedback, downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  climate: 'hot',
  activity: 'city',
  days: '3',
  sanitize: false,
}

const CLIMATE_ITEMS: Record<string, Record<string, { item: string; qty: number; optional: boolean }[]>> = {
  hot: {
    tops: [
      { item: 'T-shirts (cotton/linen)', qty: 3, optional: false },
      { item: 'Light tank tops', qty: 2, optional: true },
    ],
    bottoms: [
      { item: 'Shorts', qty: 2, optional: false },
      { item: 'Lightweight pants', qty: 1, optional: false },
      { item: 'Skirt (if desired)', qty: 1, optional: true },
    ],
    layers: [
      { item: 'Light cardigan or shawl', qty: 1, optional: true },
    ],
    footwear: [
      { item: 'Sandals', qty: 1, optional: false },
      { item: 'Walking shoes', qty: 1, optional: false },
    ],
    gear: [
      { item: 'Sunglasses', qty: 1, optional: false },
      { item: 'Sun hat', qty: 1, optional: true },
      { item: 'Sunscreen SPF 30+', qty: 1, optional: false },
      { item: 'Reusable water bottle', qty: 1, optional: false },
    ],
  },
  cold: {
    tops: [
      { item: 'Long-sleeve base layers', qty: 2, optional: false },
      { item: 'Warm sweaters', qty: 2, optional: false },
      { item: 'Heavy flannel or fleece', qty: 1, optional: true },
    ],
    bottoms: [
      { item: 'Jeans or warm pants', qty: 2, optional: false },
      { item: 'Thermal leggings', qty: 1, optional: true },
    ],
    layers: [
      { item: 'Insulated jacket', qty: 1, optional: false },
      { item: 'Waterproof shell', qty: 1, optional: false },
      { item: 'Warm scarf', qty: 1, optional: true },
      { item: 'Gloves', qty: 1, optional: false },
      { item: 'Beanie hat', qty: 1, optional: true },
    ],
    footwear: [
      { item: 'Waterproof boots', qty: 1, optional: false },
      { item: 'Warm socks (wool)', qty: 3, optional: false },
    ],
    gear: [
      { item: 'Lip balm', qty: 1, optional: true },
      { item: 'Moisturizer', qty: 1, optional: true },
    ],
  },
  wet: {
    tops: [
      { item: 'Quick-dry shirts', qty: 3, optional: false },
      { item: 'Light long-sleeve shirts', qty: 1, optional: true },
    ],
    bottoms: [
      { item: 'Quick-dry pants', qty: 2, optional: false },
      { item: 'Waterproof rain pants', qty: 1, optional: true },
    ],
    layers: [
      { item: 'Waterproof rain jacket', qty: 1, optional: false },
      { item: 'Insulating mid-layer', qty: 1, optional: false },
      { item: 'Umbrella (compact)', qty: 1, optional: true },
    ],
    footwear: [
      { item: 'Waterproof shoes or boots', qty: 1, optional: false },
      { item: 'Sandals (for dry moments)', qty: 1, optional: true },
      { item: 'Extra socks', qty: 3, optional: false },
    ],
    gear: [
      { item: 'Dry bag or ziplock bags', qty: 2, optional: false },
      { item: 'Quick-dry towel', qty: 1, optional: true },
    ],
  },
  mixed: {
    tops: [
      { item: 'T-shirts', qty: 2, optional: false },
      { item: 'Long-sleeve shirts', qty: 2, optional: false },
      { item: 'Light sweater', qty: 1, optional: true },
    ],
    bottoms: [
      { item: 'Jeans', qty: 1, optional: false },
      { item: 'Lightweight pants', qty: 1, optional: false },
      { item: 'Shorts', qty: 1, optional: true },
    ],
    layers: [
      { item: 'Light jacket', qty: 1, optional: false },
      { item: 'Waterproof shell', qty: 1, optional: false },
      { item: 'Scarf (light)', qty: 1, optional: true },
    ],
    footwear: [
      { item: 'Comfortable walking shoes', qty: 1, optional: false },
      { item: 'Sandals or boots (as needed)', qty: 1, optional: true },
    ],
    gear: [
      { item: 'Sunglasses', qty: 1, optional: true },
      { item: 'Compact umbrella', qty: 1, optional: true },
      { item: 'Sunscreen (small)', qty: 1, optional: true },
    ],
  },
}

const ACTIVITY_ADDONS: Record<string, Record<string, { item: string; qty: number; optional: boolean }[]>> = {
  hiking: {
    gear: [
      { item: 'Daypack', qty: 1, optional: false },
      { item: 'Hiking socks', qty: 2, optional: false },
      { item: 'Trail snacks', qty: 3, optional: true },
      { item: 'First-aid mini kit', qty: 1, optional: true },
    ],
    footwear: [
      { item: 'Hiking boots (broken in)', qty: 1, optional: false },
    ],
  },
  city: {
    gear: [
      { item: 'Crossbody bag', qty: 1, optional: false },
      { item: 'Phone charger + power bank', qty: 1, optional: false },
    ],
    footwear: [
      { item: 'Comfortable walking shoes', qty: 1, optional: false },
    ],
  },
  beach: {
    gear: [
      { item: 'Swimwear', qty: 2, optional: false },
      { item: 'Beach towel', qty: 1, optional: false },
      { item: 'Beach bag', qty: 1, optional: true },
      { item: 'Waterproof phone pouch', qty: 1, optional: true },
    ],
    footwear: [
      { item: 'Flip-flops', qty: 1, optional: false },
    ],
  },
}

const CATEGORY_ORDER = ['tops', 'bottoms', 'layers', 'footwear', 'gear']
const CATEGORY_LABELS: Record<string, string> = {
  tops: 'Tops',
  bottoms: 'Bottoms',
  layers: 'Layers',
  footwear: 'Footwear',
  gear: 'Gear',
}

const ENSEMBLE_BY_CLIMATE: Record<string, string> = {
  hot: "Light top + shorts or skirt + sandals. Add a light cardigan for cooler evenings.",
  cold: "Base layer + sweater + insulated jacket. Boots with warm socks. Scarf and hat for extra warmth.",
  wet: "Quick-dry shirt + rain jacket + waterproof pants. Waterproof shoes. Carry an umbrella as backup.",
  mixed: "T-shirt or long-sleeve + light jacket. Jeans or lightweight pants. Walking shoes for all-day comfort.",
}

export function PackingWeatherWardrobeTool() {
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [result, setResult] = useState('')
  const [settings, set] = useToolSettings('packing-weather-wardrobe', DEFAULTS)

  const run = useCallback(() => {
    if (!startDate || !endDate) {
      toast.error('Enter both travel dates.')
      return
    }
    const start = new Date(startDate)
    const end = new Date(endDate)
    if (end < start) {
      toast.error('End date must be after start date.')
      return
    }
    const tripDays = Math.max(1, Math.round((end.getTime() - start.getTime()) / 86400000) + 1)
    const days = Math.max(1, Math.min(30, parseInt(settings.days, 10) || tripDays))

    const items = CLIMATE_ITEMS[settings.climate]
    const addons = ACTIVITY_ADDONS[settings.activity]
    const lines: string[] = []
    lines.push(`# Packing List — ${settings.climate.charAt(0).toUpperCase() + settings.climate.slice(1)} Climate`)
    lines.push(`Trip: ${days} day(s) | Activity: ${settings.activity.charAt(0).toUpperCase() + settings.activity.slice(1)}`)
    lines.push('')

    for (const cat of CATEGORY_ORDER) {
      lines.push(`## ${CATEGORY_LABELS[cat]}`)
      const catItems = [...(items[cat] || []), ...(addons[cat] || [])]
      for (const entry of catItems) {
        if (settings.sanitize && entry.optional) continue
        const mark = entry.optional ? '- [ ] (optional)' : '- [ ]'
        lines.push(`${mark} ${entry.item} × ${entry.qty}`)
      }
      lines.push('')
    }

    lines.push('## Daily Layered Ensemble')
    for (let d = 1; d <= Math.min(days, 7); d++) {
      lines.push(`- Day ${d}: ${ENSEMBLE_BY_CLIMATE[settings.climate]}`)
    }
    if (days > 7) {
      lines.push(`- Days 8-${days}: repeat the rotation, swapping for clean versions.`)
    }

    const output = lines.join('\n')
    setResult(output)
  }, [startDate, endDate, settings])

  const handleDownload = useCallback(() => {
    if (!result) {
      toast.error('Generate the list first.')
      return
    }
    const blob = new Blob([result], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, 'packing-list.txt')
  }, [result])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your trip details never leave your device." />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="start-date">Start date</Label>
          <Input id="start-date" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="end-date">End date</Label>
          <Input id="end-date" type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="min-h-11" />
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="climate-select">Climate</Label>
          <Select value={settings.climate} onValueChange={(v) => set({ climate: v })}>
            <SelectTrigger id="climate-select" className="min-h-11">
              <span>{settings.climate.charAt(0).toUpperCase() + settings.climate.slice(1)}</span>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="hot">Hot</SelectItem>
              <SelectItem value="cold">Cold</SelectItem>
              <SelectItem value="wet">Wet</SelectItem>
              <SelectItem value="mixed">Mixed</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="activity-select">Activity</Label>
          <Select value={settings.activity} onValueChange={(v) => set({ activity: v })}>
            <SelectTrigger id="activity-select" className="min-h-11">
              <span>{settings.activity.charAt(0).toUpperCase() + settings.activity.slice(1)}</span>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="hiking">Hiking</SelectItem>
              <SelectItem value="city">City</SelectItem>
              <SelectItem value="beach">Beach</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="days-input">Trip length (days)</Label>
          <Input id="days-input" type="number" min="1" max="30" value={settings.days} onChange={(e) => set({ days: e.target.value })} className="min-h-11" />
        </div>
      </div>
      <div className="flex items-center justify-between gap-4">
        <Label htmlFor="sanitize-switch" className="flex items-center gap-2 text-sm">
          <Switch id="sanitize-switch" checked={settings.sanitize} onCheckedChange={(v) => set({ sanitize: v })} />
          Hide optional items
        </Label>
        <Button onClick={run} className="min-h-11">Generate list</Button>
      </div>
      {result && (
        <div className="space-y-2">
          <Label>Packing list</Label>
          <pre className="max-h-80 overflow-auto rounded-md border bg-background p-4 text-sm whitespace-pre-wrap">{result}</pre>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" className="min-h-11" onClick={() => copyWithFeedback(result)}>Copy markdown</Button>
            <Button variant="outline" className="min-h-11" onClick={handleDownload}>Download .txt</Button>
          </div>
        </div>
      )}
    </div>
  )
}
