'use client'

// Rental Ad Copywriter — generates three rental listing description variations
// from property highlights, amenities, rent, and location. All processing
// happens locally in the browser via plain string manipulation.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { safeFilename, downloadBlob } from '@/lib/download'

const DEFAULTS = { locale: 'en-US' }

const LOCALES = [
  { value: 'en-US', label: 'US Dollar ($)' },
  { value: 'en-GB', label: 'British Pound (£)' },
  { value: 'en-AU', label: 'Australian Dollar (A$)' },
  { value: 'en-CA', label: 'Canadian Dollar (C$)' },
  { value: 'de-DE', label: 'Euro (€)' },
  { value: 'ja-JP', label: 'Japanese Yen (¥)' },
]

export function RentalAdCopywriterTool() {
  const [highlights, setHighlights] = useState('')
  const [amenities, setAmenities] = useState('')
  const [rent, setRent] = useState('')
  const [location, setLocation] = useState('')
  const [results, setResults] = useState<{ headline: string; body: string }[]>([])
  const [settings, set] = useToolSettings('rental-ad-copywriter', DEFAULTS)

  const formatRent = useCallback(() => {
    const num = parseFloat(rent)
    if (isNaN(num) || rent.trim() === '') return ''
    try {
      return new Intl.NumberFormat(settings.locale, { style: 'currency', currency: settings.locale === 'ja-JP' ? 'JPY' : settings.locale === 'de-DE' ? 'EUR' : settings.locale === 'en-GB' ? 'GBP' : settings.locale === 'en-AU' ? 'AUD' : settings.locale === 'en-CA' ? 'CAD' : 'USD' }).format(num)
    } catch {
      return `$${num}`
    }
  }, [rent, settings.locale])

  const splitLines = useCallback((text: string) => {
    return text.split('\n').map((l) => l.trim()).filter(Boolean)
  }, [])

  const generate = useCallback(() => {
    const hl = splitLines(highlights)
    const am = splitLines(amenities)
    const rentStr = formatRent()

    if (hl.length === 0 && am.length === 0) {
      toast.error('Add at least one highlight or amenity to get started.')
      return
    }

    const loc = location.trim() || 'this desirable area'
    const rentPhrase = rentStr ? ` for ${rentStr}/month` : ''

    const allPoints = [...hl, ...am]
    const bullets = allPoints.map((p) => `• ${p}`).join('\n')

    const variations = [
      {
        headline: `Charming Rental in ${loc}`,
        body: `Discover a wonderful place to call home in ${loc}${rentPhrase}. This property offers:\n${bullets}\n\nSchedule a viewing today!`,
      },
      {
        headline: `Your Next Home Awaits in ${loc}`,
        body: `Looking for the perfect rental? This property in ${loc}${rentPhrase} has everything you need:\n${bullets}\n\nContact us now to book a tour.`,
      },
      {
        headline: `Prime Location — ${loc}`,
        body: `Don't miss this incredible opportunity in ${loc}${rentPhrase}. Key features include:\n${bullets}\n\nReach out today to make it yours.`,
      },
    ]

    setResults(variations)
  }, [highlights, amenities, rent, location, formatRent, splitLines])

  const exportAll = useCallback(() => {
    if (results.length === 0) return
    const content = results.map((r, i) => `Variation ${i + 1}\nHeadline: ${r.headline}\n\n${r.body}`).join('\n\n---\n\n')
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, safeFilename(`rental-ad-${location.trim() || 'listing'}.txt`, 'rental-ad.txt'))
  }, [results, location])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your property details never leave your device." />

      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="highlights">Property Highlights</Label>
          <Textarea
            id="highlights"
            value={highlights}
            onChange={(e) => setHighlights(e.target.value)}
            placeholder="One per line, e.g.\nBright, spacious living room\nUpdated kitchen with stainless steel appliances"
            className="min-h-32"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="amenities">Amenities</Label>
          <Textarea
            id="amenities"
            value={amenities}
            onChange={(e) => setAmenities(e.target.value)}
            placeholder="One per line, e.g.\nIn-unit laundry\nGym access\nPet friendly"
            className="min-h-32"
          />
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="rent">Monthly Rent</Label>
          <Input
            id="rent"
            type="number"
            min="0"
            value={rent}
            onChange={(e) => setRent(e.target.value)}
            placeholder="1850"
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="location">Location</Label>
          <Input
            id="location"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="Downtown Austin"
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="currency">Currency</Label>
          <Select value={settings.locale} onValueChange={(v) => set({ locale: v })}>
            <SelectTrigger id="currency" className="min-h-11">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {LOCALES.map((l) => (
                <SelectItem key={l.value} value={l.value}>{l.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <Button onClick={generate} className="min-h-11 w-full sm:w-auto">Generate Descriptions</Button>

      {results.length > 0 && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" className="min-h-11" onClick={exportAll}>Download All</Button>
          </div>
          {results.map((r, i) => (
            <div key={i} className="rounded-lg border border-border p-4 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Variation {i + 1}</p>
                  <h3 className="text-base font-semibold">{r.headline}</h3>
                </div>
                <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(`${r.headline}\n\n${r.body}`)}>
                  Copy
                </Button>
              </div>
              <pre className="whitespace-pre-wrap rounded-md bg-muted p-3 text-sm font-sans">{r.body}</pre>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
