'use client'

// Travel Checklist — turn your destination and document needs into a
// country-aware packing and prep checklist. All processing happens in
// this tab with plain browser APIs; nothing is uploaded anywhere.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = {
  destination: '',
  startDate: '',
  endDate: '',
  travelType: 'leisure',
  documents: '' as string,
  adapters: '' as string,
}

const COUNTRY_SUGGESTIONS: Record<string, { docs: string[]; adapters: string[]; notes: string[] }> = {
  japan: {
    docs: ['Passport (valid 6+ months)', 'Visa (if required)', 'Travel insurance'],
    adapters: ['Type A plug adapter', 'Voltage converter (100V)'],
    notes: ['Bring cash — many places are cash-only', 'Download offline maps'],
  },
  thailand: {
    docs: ['Passport (valid 6+ months)', 'Visa on arrival (if applicable)', 'Travel insurance'],
    adapters: ['Type A/B/C plug adapter', 'Voltage converter (220V)'],
    notes: ['Pack light, breathable clothing', 'Carry a photocopy of your passport'],
  },
  uk: {
    docs: ['Passport (valid 6+ months)', 'Visa (if required)', 'Travel insurance'],
    adapters: ['Type G plug adapter', 'Voltage converter (230V)'],
    notes: ['Pack an umbrella — it rains often', 'Get an Oyster card for transport'],
  },
  australia: {
    docs: ['Passport (valid 6+ months)', 'Visa (ETA required)', 'Travel insurance'],
    adapters: ['Type I plug adapter', 'Voltage converter (230V)'],
    notes: ['Pack sunscreen and a hat', 'Be aware of wildlife safety'],
  },
  brazil: {
    docs: ['Passport (valid 6+ months)', 'Visa (if required)', 'Travel insurance'],
    adapters: ['Type N plug adapter', 'Voltage converter (127V/220V)'],
    notes: ['Get yellow fever vaccination', 'Carry a copy of your passport'],
  },
  default: {
    docs: ['Passport (valid 6+ months)', 'Visa (check requirements)', 'Travel insurance'],
    adapters: ['Check plug type for your destination', 'Voltage converter (check local voltage)'],
    notes: ['Check entry requirements', 'Make copies of important documents'],
  },
}

export function TravelChecklistTool() {
  const [settings, set] = useToolSettings('travel-checklist', DEFAULTS)
  const [checklist, setChecklist] = useState<string[]>([])
  const [showChecklist, setShowChecklist] = useState(false)

  const generateChecklist = useCallback(() => {
    if (!settings.destination.trim()) {
      toast.error('Enter a destination first.')
      return
    }

    const dest = settings.destination.trim().toLowerCase()
    const countryKey = Object.keys(COUNTRY_SUGGESTIONS).find((key) =>
      dest.includes(key),
    )
    const suggestions = COUNTRY_SUGGESTIONS[countryKey || 'default']

    const items: string[] = []
    items.push('📋 Trip Overview')
    items.push(`Destination: ${settings.destination.trim()}`)
    if (settings.startDate) items.push(`Start: ${settings.startDate}`)
    if (settings.endDate) items.push(`End: ${settings.endDate}`)
    items.push(`Type: ${settings.travelType === 'business' ? 'Business' : 'Leisure'}`)
    items.push('')
    items.push('🛂 Documents')
    suggestions.docs.forEach((doc) => items.push(`☐ ${doc}`))
    if (settings.documents.trim()) {
      settings.documents.split('\n').filter(Boolean).forEach((doc) =>
        items.push(`☐ ${doc.trim()}`),
      )
    }
    items.push('')
    items.push('🔌 Adapters & Power')
    suggestions.adapters.forEach((adapter) => items.push(`☐ ${adapter}`))
    if (settings.adapters.trim()) {
      settings.adapters.split('\n').filter(Boolean).forEach((adapter) =>
        items.push(`☐ ${adapter.trim()}`),
      )
    }
    items.push('')
    items.push('💡 Tips')
    suggestions.notes.forEach((note) => items.push(`• ${note}`))

    setChecklist(items)
    setShowChecklist(true)
    toast.success('Checklist generated!')
  }, [settings])

  const downloadChecklist = useCallback(() => {
    const text = checklist.join('\n')
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, `travel-checklist-${settings.destination.trim().toLowerCase().replace(/\s+/g, '-') || 'trip'}.txt`)
  }, [checklist, settings.destination])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything runs in this tab. Your trip details never leave your device." />

      <Card className="p-4 space-y-4">
        <div className="space-y-2">
          <Label htmlFor="destination">Destination</Label>
          <Input
            id="destination"
            value={settings.destination}
            onChange={(e) => set({ destination: e.target.value })}
            placeholder="e.g. Japan, Thailand, UK"
            className="min-h-11"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="start-date">Start date</Label>
            <Input
              id="start-date"
              type="date"
              value={settings.startDate}
              onChange={(e) => set({ startDate: e.target.value })}
              className="min-h-11"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="end-date">End date</Label>
            <Input
              id="end-date"
              type="date"
              value={settings.endDate}
              onChange={(e) => set({ endDate: e.target.value })}
              className="min-h-11"
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="travel-type">Trip type</Label>
          <Select value={settings.travelType} onValueChange={(v) => set({ travelType: v })}>
            <SelectTrigger id="travel-type" className="min-h-11 w-full">
              <SelectValue placeholder="Select trip type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="leisure">Leisure</SelectItem>
              <SelectItem value="business">Business</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="documents">Extra documents (one per line)</Label>
          <Textarea
            id="documents"
            value={settings.documents}
            onChange={(e) => set({ documents: e.target.value })}
            placeholder="e.g.\nDriver's license\nInternational vaccination certificate"
            className="min-h-11"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="adapters">Extra adapters (one per line)</Label>
          <Textarea
            id="adapters"
            value={settings.adapters}
            onChange={(e) => set({ adapters: e.target.value })}
            placeholder="e.g.\nUSB-C charger\nPower bank"
            className="min-h-11"
          />
        </div>

        <Button onClick={generateChecklist} className="min-h-11 w-full sm:w-auto">
          Generate checklist
        </Button>
      </Card>

      {showChecklist && checklist.length > 0 && (
        <Card className="p-4 space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <h2 className="text-lg font-semibold">Your travel checklist</h2>
            <Badge variant="secondary">Ready</Badge>
          </div>
          <Separator />
          <div className="space-y-2">
            {checklist.map((line, i) => (
              <p key={i} className="text-sm text-muted-foreground whitespace-pre-wrap">
                {line}
              </p>
            ))}
          </div>
          <Separator />
          <div className="flex flex-col sm:flex-row gap-2">
            <Button variant="outline" className="min-h-11 flex-1" onClick={() => copyWithFeedback(checklist.join('\n'))}>
              Copy checklist
            </Button>
            <Button variant="outline" className="min-h-11 flex-1" onClick={downloadChecklist}>
              Download .txt
            </Button>
          </div>
        </Card>
      )}
    </div>
  )
}
