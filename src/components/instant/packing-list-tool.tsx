'use client'

// Packing List Builder — builds a packing list from a trip template with
// live checkbox progress. Everything runs in this tab; no data is sent anywhere.

import { useCallback, useMemo, useState } from 'react'
import { Check, Copy, Download, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Progress } from '@/components/ui/progress'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const TEMPLATES: Record<string, string[]> = {
  beach: ['Swimsuit', 'Sunscreen', 'Sunglasses', 'Beach towel', 'Flip-flops', 'Hat', 'Cover-up', 'Waterproof phone pouch'],
  city: ['Comfortable walking shoes', 'Day backpack', 'Reusable water bottle', 'Umbrella', 'Camera', 'Power bank', 'City map or app'],
  business: ['Suit or formal outfit', 'Dress shirts', 'Leather shoes', 'Laptop', 'Charger', 'Notebook and pen', 'Business cards'],
  camping: ['Tent', 'Sleeping bag', 'Camp stove', 'Flashlight', 'First-aid kit', 'Insect repellent', 'Multi-tool'],
  ski: ['Ski jacket', 'Ski pants', 'Base layers', 'Gloves', 'Beanie', 'Goggles', 'Ski socks'],
  weekend: ['Casual outfits', 'Toiletry bag', 'Phone charger', 'Wallet', 'Snacks', 'Book or e-reader'],
}

const CLOTHES_BY_DAY: Record<string, number> = { beach: 1, city: 1, business: 2, camping: 1, ski: 2, weekend: 1 }

function buildBaseList(type: string, days: number): string[] {
  const base = TEMPLATES[type] ?? []
  const perDay = CLOTHES_BY_DAY[type] ?? 1
  const safeDays = Math.min(14, Math.max(1, days))
  const clothes = Array.from({ length: safeDays }, (_, i) => `Day ${i + 1} outfit`)
  const extras = [] as string[]
  if (safeDays > 3) extras.push('Laundry bag')
  if (safeDays > 5) extras.push('Travel-size detergent')
  return [...base, ...clothes, ...extras]
}

export function PackingListTool() {
  const [tripType, setTripType] = useState('weekend')
  const [days, setDays] = useState(3)
  const [customItem, setCustomItem] = useState('')
  const [items, setItems] = useState<string[]>(() => buildBaseList('weekend', 3))
  const [checked, setChecked] = useState<Set<number>>(new Set())
  const [settings, setSettings] = useToolSettings('packing-list', { lastType: 'weekend', lastDays: 3 })

  const regenerate = useCallback((type: string, d: number) => {
    const list = buildBaseList(type, d)
    setItems(list)
    setChecked(new Set())
    settings.lastType = type
    settings.lastDays = d
  }, [settings])

  const handleTypeChange = useCallback((value: string) => {
    setTripType(value)
    regenerate(value, days)
  }, [days, regenerate])

  const handleDaysChange = useCallback((value: string) => {
    const parsed = Number(value)
    if (Number.isNaN(parsed) || parsed < 1) {
      toast.error('Days must be at least 1.')
      return
    }
    const d = Math.min(14, Math.floor(parsed))
    setDays(d)
    regenerate(tripType, d)
  }, [tripType, regenerate])

  const toggleItem = useCallback((index: number) => {
    setChecked((prev) => {
      const next = new Set(prev)
      if (next.has(index)) next.delete(index)
      else next.add(index)
      return next
    })
  }, [])

  const addCustomItem = useCallback(() => {
    const trimmed = customItem.trim()
    if (!trimmed) {
      toast.error('Enter an item name first.')
      return
    }
    if (trimmed.length > 100) {
      toast.error('Keep item names under 100 characters.')
      return
    }
    setItems((prev) => [...prev, trimmed])
    setCustomItem('')
    toast.success('Item added to your list.')
  }, [customItem])

  const removeItem = useCallback((index: number) => {
    setItems((prev) => prev.filter((_, i) => i !== index))
    setChecked((prev) => {
      const next = new Set<number>()
      prev.forEach((i) => {
        if (i < index) next.add(i)
        else if (i > index) next.add(i - 1)
      })
      return next
    })
  }, [])

  const resetAll = useCallback(() => {
    regenerate(tripType, days)
    toast.success('List reset.')
  }, [regenerate, tripType, days])

  const progress = useMemo(() => {
    if (!items.length) return 0
    return Math.round((checked.size / items.length) * 100)
  }, [items.length, checked.size])

  const buildText = useCallback(() => {
    const lines = items.map((item, i) => `${checked.has(i) ? '[x]' : '[ ]'} ${item}`)
    return `Packing List — ${tripType} trip, ${days} day${days > 1 ? 's' : ''}\n\n${lines.join('\n')}\n\nProgress: ${progress}%`
  }, [items, checked, tripType, days, progress])

  const handleCopy = useCallback(() => {
    const text = buildText()
    if (!text) {
      toast.error('Nothing to copy yet.')
      return
    }
    copyWithFeedback(text)
  }, [buildText])

  const handleDownload = useCallback(() => {
    const text = buildText()
    if (!text) {
      toast.error('Nothing to download yet.')
      return
    }
    downloadBlob(new Blob([text], { type: 'text/plain' }), safeFilename(`packing-list-${tripType}-${days}days.txt`))
  }, [buildText, tripType, days])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your list never leaves your device." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="trip-type">Trip type</Label>
          <Select value={tripType} onValueChange={handleTypeChange}>
            <SelectTrigger id="trip-type" className="min-h-11">
              <SelectValue placeholder="Select trip type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="weekend">Weekend</SelectItem>
              <SelectItem value="beach">Beach</SelectItem>
              <SelectItem value="city">City</SelectItem>
              <SelectItem value="business">Business</SelectItem>
              <SelectItem value="camping">Camping</SelectItem>
              <SelectItem value="ski">Ski</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="days">Days</Label>
          <Input
            id="days"
            type="number"
            min={1}
            max={14}
            value={days}
            onChange={(e) => handleDaysChange(e.target.value)}
            className="min-h-11"
          />
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label>Progress</Label>
          <Badge variant="secondary" className="font-mono">{progress}%</Badge>
        </div>
        <Progress value={progress} className="h-2" />
      </div>

      <Card>
        <CardContent className="space-y-2 p-4">
          <div className="flex items-center justify-between">
            <Label>Your items</Label>
            <Button variant="ghost" size="sm" className="min-h-11" onClick={resetAll}>
              <Trash2 className="mr-2 h-4 w-4" /> Reset
            </Button>
          </div>

          <ul className="space-y-1" aria-label="Packing list items">
            {items.map((item, i) => (
              <li key={`${item}-${i}`} className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => toggleItem(i)}
                  className={`flex min-h-11 flex-1 items-center gap-2 rounded-md border px-3 text-left text-sm transition-colors ${
                    checked.has(i)
                      ? 'border-primary bg-primary/5 text-muted-foreground line-through'
                      : 'border-border hover:bg-muted'
                  }`}
                  aria-pressed={checked.has(i)}
                >
                  <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-sm border ${checked.has(i) ? 'border-primary bg-primary text-primary-foreground' : 'border-border'}`}>
                    {checked.has(i) && <Check className="h-3 w-3" />}
                  </span>
                  <span className="break-all">{item}</span>
                </button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="min-h-11 shrink-0"
                  onClick={() => removeItem(i)}
                  aria-label={`Remove ${item}`}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </li>
            ))}
          </ul>

          <div className="flex gap-2 pt-2">
            <Input
              value={customItem}
              onChange={(e) => setCustomItem(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') addCustomItem()
              }}
              placeholder="Add your own item…"
              className="min-h-11"
              aria-label="Add custom item"
            />
            <Button onClick={addCustomItem} className="min-h-11 shrink-0" aria-label="Add item">
              <Plus className="h-4 w-4" />
            </Button>
          </div>
        </CardContent>
      </Card>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Button variant="outline" onClick={handleCopy} className="min-h-11 flex-1">
          <Copy className="mr-2 h-4 w-4" /> Copy list
        </Button>
        <Button onClick={handleDownload} className="min-h-11 flex-1">
          <Download className="mr-2 h-4 w-4" /> Download .txt
        </Button>
      </div>
    </div>
  )
}
