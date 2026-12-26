'use client'

// Travel Checklist — builds a country-aware packing checklist from trip details.
// Everything runs in the browser; no data leaves this tab.

import { useCallback, useMemo, useState } from 'react'
import { Check, Copy, Download, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { copyWithFeedback, downloadBlob, PrivacyStrip, safeFilename } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function TravelChecklistTool() {
  const [country, setCountry] = useState('Japan')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [purpose, setPurpose] = useState('city')
  const [items, setItems] = useState<string[]>([])
  const [checked, setChecked] = useState<Record<string, boolean>>({})
  const [newItem, setNewItem] = useState('')

  const [settings, setSettings] = useToolSettings('travel-checklist', {
    lastCountry: 'Japan',
    lastPurpose: 'city',
  })

  const climate = useMemo(() => {
    const map: Record<string, string[]> = {
      Japan: ['Light layers', 'Comfortable walking shoes', 'Portable umbrella', 'Power adapter (Type A)'],
      Thailand: ['Light cotton clothes', 'Sunscreen SPF 50+', 'Insect repellent', 'Swimwear'],
      France: ['Smart casual outfits', 'Comfortable shoes', 'Scarf or light jacket', 'Universal adapter'],
      Brazil: ['Breathable fabrics', 'Beach towel', 'Sandals', 'Sunscreen'],
      'United States': ['Casual clothes', 'Comfortable shoes', 'Reusable water bottle', 'Power bank'],
      Australia: ['Light layers', 'Hat and sunglasses', 'Sunscreen', 'Comfortable walking shoes'],
      Italy: ['Smart casual outfits', 'Comfortable shoes', 'Light jacket', 'Daypack'],
      Spain: ['Light clothes', 'Sunscreen', 'Comfortable shoes', 'Sun hat'],
      Germany: ['Layered clothing', 'Waterproof jacket', 'Comfortable shoes', 'Umbrella'],
      'United Kingdom': ['Waterproof jacket', 'Layered clothing', 'Comfortable shoes', 'Umbrella'],
      India: ['Light cotton clothes', 'Insect repellent', 'Scarf', 'Hand sanitizer'],
      Canada: ['Warm layers', 'Waterproof jacket', 'Warm hat', 'Gloves'],
      Mexico: ['Light clothes', 'Sunscreen', 'Insect repellent', 'Comfortable shoes'],
      'South Africa': ['Light layers', 'Sunscreen', 'Comfortable shoes', 'Insect repellent'],
      Egypt: ['Light breathable clothes', 'Sunscreen', 'Scarf', 'Comfortable shoes'],
      Turkey: ['Light layers', 'Scarf', 'Comfortable shoes', 'Sunscreen'],
      Portugal: ['Light clothes', 'Comfortable shoes', 'Sunscreen', 'Light jacket'],
      Netherlands: ['Waterproof jacket', 'Layered clothing', 'Comfortable shoes', 'Umbrella'],
      Switzerland: ['Layered clothing', 'Comfortable shoes', 'Waterproof jacket', 'Daypack'],
      'New Zealand': ['Layered clothing', 'Waterproof jacket', 'Comfortable shoes', 'Sunscreen'],
    }
    return map[country] || ['Layered clothing', 'Comfortable shoes', 'Power adapter', 'Personal medications']
  }, [country])

  const purposeItems = useMemo(() => {
    const map: Record<string, string[]> = {
      city: ['Daypack', 'Comfortable walking shoes', 'Portable charger'],
      beach: ['Swimwear', 'Beach towel', 'Flip-flops', 'Waterproof phone case'],
      hiking: ['Hiking boots', 'Moisture-wicking socks', 'Rain shell', 'First-aid kit'],
      business: ['Formal outfits', 'Laptop', 'Business cards', 'Travel iron'],
      family: ['Snacks', 'Entertainment', 'First-aid kit', 'Wipes'],
      adventure: ['Action camera', 'Quick-dry clothes', 'Multi-tool', 'Power bank'],
    }
    return map[purpose] || []
  }, [purpose])

  const buildChecklist = useCallback(() => {
    if (!startDate || !endDate) {
      toast.error('Please pick both your start and end dates.')
      return
    }
    if (new Date(endDate) < new Date(startDate)) {
      toast.error('End date must be after the start date.')
      return
    }
    const days = Math.max(1, Math.ceil((new Date(endDate).getTime() - new Date(startDate).getTime()) / 86400000))
    const base = [
      'Passport and ID',
      'Travel insurance details',
      'Phone and charger',
      ...(days >= 5 ? ['Laundry bag', 'Travel-size detergent'] : []),
      ...climate,
      ...purposeItems,
      'Toiletries',
      'Medications',
      'Cash and cards',
    ]
    const unique = Array.from(new Set(base))
    setItems(unique)
    setChecked({})
    setSettings({ lastCountry: country, lastPurpose: purpose })
    toast.success(`Checklist ready for ${country} — ${days} day${days > 1 ? 's' : ''}.`)
  }, [country, startDate, endDate, purpose, climate, purposeItems, settings])

  const toggleItem = useCallback((item: string) => {
    setChecked((prev) => ({ ...prev, [item]: !prev[item] }))
  }, [])

  const addItem = useCallback(() => {
    const trimmed = newItem.trim()
    if (!trimmed) return
    setItems((prev) => [...prev, trimmed])
    setNewItem('')
  }, [newItem])

  const removeItem = useCallback((item: string) => {
    setItems((prev) => prev.filter((i) => i !== item))
    setChecked((prev) => {
      const next = { ...prev }
      delete next[item]
      return next
    })
  }, [])

  const copyList = useCallback(() => {
    const text = items
      .map((item) => `${checked[item] ? '[x]' : '[ ]'} ${item}`)
      .join('\n')
    copyWithFeedback(text)
  }, [items, checked])

  const downloadList = useCallback(() => {
    const text = `Travel Checklist — ${country}\n` +
      `${startDate} to ${endDate} (${purpose})\n\n` +
      items.map((item) => `${checked[item] ? '[x]' : '[ ]'} ${item}`).join('\n')
    downloadBlob(
      new Blob([text], { type: 'text/plain;charset=utf-8' }),
      safeFilename(`travel-checklist-${country}.txt`)
    )
  }, [items, checked, country, startDate, endDate, purpose])

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="Your trip details stay in this tab. Nothing is sent anywhere." />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="country">Destination country</Label>
          <Select
            id="country"
            value={country}
            onValueChange={(v) => setCountry(v)}
            className="min-h-11 w-full"
          >
            <option value="Japan">Japan</option>
            <option value="Thailand">Thailand</option>
            <option value="France">France</option>
            <option value="Brazil">Brazil</option>
            <option value="United States">United States</option>
            <option value="Australia">Australia</option>
            <option value="Italy">Italy</option>
            <option value="Spain">Spain</option>
            <option value="Germany">Germany</option>
            <option value="United Kingdom">United Kingdom</option>
            <option value="India">India</option>
            <option value="Canada">Canada</option>
            <option value="Mexico">Mexico</option>
            <option value="South Africa">South Africa</option>
            <option value="Egypt">Egypt</option>
            <option value="Turkey">Turkey</option>
            <option value="Portugal">Portugal</option>
            <option value="Netherlands">Netherlands</option>
            <option value="Switzerland">Switzerland</option>
            <option value="New Zealand">New Zealand</option>
            <option value="Other">Other</option>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="purpose">Trip purpose</Label>
          <Select
            id="purpose"
            value={purpose}
            onValueChange={(v) => setPurpose(v)}
            className="min-h-11 w-full"
          >
            <option value="city">City break</option>
            <option value="beach">Beach</option>
            <option value="hiking">Hiking</option>
            <option value="business">Business</option>
            <option value="family">Family</option>
            <option value="adventure">Adventure</option>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="start">Start date</Label>
          <Input
            id="start"
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="end">End date</Label>
          <Input
            id="end"
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="min-h-11"
          />
        </div>
      </div>
      <Button onClick={buildChecklist} className="min-h-11 w-full sm:w-auto">
        Build my checklist
      </Button>
      {items.length > 0 && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-semibold">Your packing list</h2>
            <Button variant="outline" size="sm" className="min-h-11" onClick={copyList}>
              <Copy className="mr-2 h-4 w-4" /> Copy
            </Button>
            <Button variant="outline" size="sm" className="min-h-11" onClick={downloadList}>
              <Download className="mr-2 h-4 w-4" /> Download
            </Button>
          </div>
          <ul className="space-y-2">
            {items.map((item) => (
              <li key={item} className="flex items-center gap-2 rounded-md border p-2">
                <Button
                  variant="ghost"
                  size="sm"
                  className="min-h-11 min-w-11"
                  onClick={() => toggleItem(item)}
                  aria-label={checked[item] ? `Uncheck ${item}` : `Check ${item}`}
                >
                  <Check className={`h-4 w-4 ${checked[item] ? 'text-green-600' : 'text-muted-foreground'}`} />
                </Button>
                <span className={`flex-1 text-sm ${checked[item] ? 'text-muted-foreground line-through' : ''}`}>
                  {item}
                </span>
                <Button
                  variant="ghost"
                  size="sm"
                  className="min-h-11 min-w-11"
                  onClick={() => removeItem(item)}
                  aria-label={`Remove ${item}`}
                >
                  <Trash2 className="h-4 w-4 text-muted-foreground" />
                </Button>
              </li>
            ))}
          </ul>
          <div className="flex gap-2">
            <Input
              value={newItem}
              onChange={(e) => setNewItem(e.target.value)}
              placeholder="Add your own item…"
              className="min-h-11"
              aria-label="Add custom item"
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  addItem()
                }
              }}
            />
            <Button variant="outline" className="min-h-11 min-w-11" onClick={addItem} aria-label="Add item">
              <Plus className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
