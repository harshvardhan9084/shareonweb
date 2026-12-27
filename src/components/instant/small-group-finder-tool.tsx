'use client'

// Small Group Finder — match local small groups by night, interest, childcare,
// and distance from a zip code. Everything runs on-device: the sample groups are
// generated locally and your inputs never leave this tab.

import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { Checkbox } from '@/components/ui/checkbox'
import { PrivacyStrip, copyWithFeedback } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = { night: 'Any', sort: 'name', childcare: false, zip: '' }

const NIGHTS = ['Any', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
const INTERESTS = ['Bible study', 'Parenting', 'Young adults', 'Seniors']

const GROUPS = [
  { name: 'Cornerstone Bible Study', night: 'Monday', time: '7:00 PM', location: '4820 Maple Ave, Austin, TX 78723', contact: 'david@example.org', description: 'Verse-by-verse study with group discussion.', interests: ['Bible study'], childcare: true, zip: 78723 },
  { name: 'New Parents Circle', night: 'Tuesday', time: '10:00 AM', location: '231 Birch Ln, Austin, TX 78704', contact: 'lisa@example.org', description: 'Practical support and conversation for parents of infants and toddlers.', interests: ['Parenting'], childcare: true, zip: 78704 },
  { name: 'Young Adults Hangout', night: 'Wednesday', time: '7:30 PM', location: '901 Elm St, Austin, TX 78702', contact: 'marcus@example.org', description: 'Social night with a short discussion and games.', interests: ['Young adults'], childcare: false, zip: 78702 },
  { name: 'Golden Years Fellowship', night: 'Thursday', time: '2:00 PM', location: '77 Oak Dr, Austin, TX 78745', contact: 'joan@example.org', description: 'Fellowship and shared devotions for seniors.', interests: ['Seniors'], childcare: false, zip: 78745 },
  { name: 'Family Life Group', night: 'Friday', time: '6:30 PM', location: '312 Pine St, Austin, TX 78701', contact: 'sarah@example.org', description: 'Dinner and parenting conversations for families.', interests: ['Parenting', 'Bible study'], childcare: true, zip: 78701 },
  { name: 'College & Career', night: 'Saturday', time: '5:00 PM', location: '450 Cedar Ave, Austin, TX 78703', contact: 'nate@example.org', description: 'Casual gathering for young professionals and students.', interests: ['Young adults'], childcare: false, zip: 78703 },
  { name: 'Sunday Evening Reflections', night: 'Sunday', time: '6:00 PM', location: '88 Willow Way, Austin, TX 78758', contact: 'amy@example.org', description: 'Quiet reflection and guided prayer.', interests: ['Bible study', 'Seniors'], childcare: false, zip: 78758 },
]

function zipDistance(a: number, b: number): number {
  const diff = Math.abs(a - b)
  return diff > 5000 ? 5000 : diff
}

export function SmallGroupFinderTool() {
  const [settings, set] = useToolSettings('small-group-finder', DEFAULTS)
  const [zipInput, setZipInput] = useState('')
  const [activeInterests, setActiveInterests] = useState<string[]>([])

  const validZip = /^\d{5}$/.test(settings.zip)

  const results = useMemo(() => {
    if (!validZip) return []
    const z = parseInt(settings.zip, 10)
    let list = GROUPS.filter(g => settings.night === 'Any' || g.night === settings.night)
    if (activeInterests.length) {
      list = list.filter(g => g.interests.some(i => activeInterests.includes(i)))
    }
    if (settings.childcare) {
      list = list.filter(g => g.childcare)
    }
    if (settings.sort === 'distance') {
      list = [...list].sort((a, b) => zipDistance(a.zip, z) - zipDistance(b.zip, z))
    } else {
      list = [...list].sort((a, b) => a.name.localeCompare(b.name))
    }
    return list.map(g => ({ ...g, distance: zipDistance(g.zip, z) }))
  }, [settings.night, settings.sort, settings.childcare, settings.zip, activeInterests, validZip])

  const applyZip = () => {
    if (!/^\d{5}$/.test(zipInput)) {
      toast.error('Please enter a 5-digit zip code.')
      return
    }
    set({ zip: zipInput })
    toast.success('Zip code applied.')
  }

  const toggleInterest = (i: string) => {
    setActiveInterests(prev =>
      prev.includes(i) ? prev.filter(x => x !== i) : [...prev, i]
    )
  }

  const printDirectory = () => {
    if (!results.length) {
      toast.error('No groups to print.')
      return
    }
    const rows = results.map(g =>
      `<tr><td>${g.name}</td><td>${g.night} ${g.time}</td><td>${g.location}</td><td>${g.contact}</td><td>${g.description}</td></tr>`
    ).join('')
    const html = `<html><head><title>Small Group Directory</title></head><body><h1>Small Group Directory</h1><table border="1" cellpadding="6"><thead><tr><th>Group</th><th>When</th><th>Where</th><th>Contact</th><th>Notes</th></tr></thead><tbody>${rows}</tbody></table></body></html>`
    const blob = new Blob([html], { type: 'text/html' })
    downloadBlob(blob, 'small-group-directory.html')
    toast.success('Directory downloaded.')
  }

  const toggleChildcare = (checked: boolean) => set({ childcare: checked })

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your zip code and filters stay in this tab — nothing is sent anywhere." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="zip">Zip code</Label>
          <div className="flex gap-2">
            <Input
              id="zip"
              inputMode="numeric"
              maxLength={5}
              placeholder="78704"
              value={zipInput}
              onChange={(e) => setZipInput(e.target.value.replace(/\D/g, ''))}
              className="min-h-11"
            />
            <Button onClick={applyZip} className="min-h-11">Apply</Button>
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="night">Meeting night</Label>
          <Select value={settings.night} onValueChange={(v) => set({ night: v })}>
            <SelectTrigger id="night" className="min-h-11">
              <span>{settings.night}</span>
            </SelectTrigger>
          </Select>
        </div>
      </div>

      <div className="space-y-2">
        <Label>Interests</Label>
        <div className="flex flex-wrap gap-2">
          {INTERESTS.map((i) => (
            <Badge
              key={i}
              role="button"
              tabIndex={0}
              onClick={() => toggleInterest(i)}
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggleInterest(i) } }}
              className={`min-h-11 cursor-pointer select-none border px-3 py-2 text-sm ${activeInterests.includes(i) ? 'bg-primary text-primary-foreground' : 'bg-background text-foreground'}`}
            >
              {i}
            </Badge>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <label className="flex items-center gap-2 text-sm">
          <Checkbox checked={settings.childcare} onCheckedChange={toggleChildcare} className="h-5 w-5" />
          Childcare available
        </label>
        <div className="space-y-1">
          <Label htmlFor="sort">Sort by</Label>
          <Select value={settings.sort} onValueChange={(v) => set({ sort: v })}>
            <SelectTrigger id="sort" className="min-h-11 w-40">
              <span>{settings.sort === 'distance' ? 'Distance' : 'Name'}</span>
            </SelectTrigger>
          </Select>
        </div>
      </div>

      <Separator />

      {!validZip ? (
        <div className="rounded-lg border bg-background p-6 text-center">
          <p className="text-sm text-muted-foreground">Enter a 5-digit zip code to see groups near you.</p>
        </div>
      ) : results.length === 0 ? (
        <div className="rounded-lg border bg-background p-6 text-center space-y-2">
          <p className="font-medium">No groups match those filters.</p>
          <p className="text-sm text-muted-foreground">Try choosing a different night, clearing some interests, or turning off the childcare filter.</p>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" className="min-h-11" onClick={printDirectory}>
              Download printable directory
            </Button>
          </div>
          {results.map((g) => (
            <Card key={g.name} className="p-4 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-semibold">{g.name}</h3>
                  <p className="text-sm text-muted-foreground">{g.night} • {g.time}</p>
                </div>
                <Badge variant="outline">{g.distance.toLocaleString()} mi</Badge>
              </div>
              <p className="text-sm">{g.location}</p>
              <p className="text-sm text-muted-foreground">{g.description}</p>
              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(g.contact)}>
                  Copy contact
                </Button>
                {g.childcare && <Badge>Childcare</Badge>}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}