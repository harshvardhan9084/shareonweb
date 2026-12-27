'use client'

// Timezone Abbreviation Resolver — resolves common abbreviations like EST or
// IST to IANA timezone names, UTC offsets, and DST status. The abbreviation
// database and all matching logic live in this tab, so nothing is sent
// anywhere.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'

interface ZoneEntry {
  zone: string
  abbr: string
  weight: number
}

const ZONES: ZoneEntry[] = [
  { zone: 'America/New_York', abbr: 'EST', weight: 100 },
  { zone: 'America/New_York', abbr: 'EDT', weight: 100 },
  { zone: 'America/Chicago', abbr: 'CST', weight: 90 },
  { zone: 'America/Chicago', abbr: 'CDT', weight: 90 },
  { zone: 'America/Denver', abbr: 'MST', weight: 80 },
  { zone: 'America/Denver', abbr: 'MDT', weight: 80 },
  { zone: 'America/Los_Angeles', abbr: 'PST', weight: 95 },
  { zone: 'America/Los_Angeles', abbr: 'PDT', weight: 95 },
  { zone: 'America/Anchorage', abbr: 'AKST', weight: 60 },
  { zone: 'America/Anchorage', abbr: 'AKDT', weight: 60 },
  { zone: 'Pacific/Honolulu', abbr: 'HST', weight: 50 },
  { zone: 'Europe/London', abbr: 'GMT', weight: 85 },
  { zone: 'Europe/London', abbr: 'BST', weight: 85 },
  { zone: 'Europe/Paris', abbr: 'CET', weight: 90 },
  { zone: 'Europe/Paris', abbr: 'CEST', weight: 90 },
  { zone: 'Europe/Berlin', abbr: 'CET', weight: 90 },
  { zone: 'Europe/Berlin', abbr: 'CEST', weight: 90 },
  { zone: 'Europe/Rome', abbr: 'CET', weight: 70 },
  { zone: 'Europe/Rome', abbr: 'CEST', weight: 70 },
  { zone: 'Europe/Madrid', abbr: 'CET', weight: 70 },
  { zone: 'Europe/Madrid', abbr: 'CEST', weight: 70 },
  { zone: 'Europe/Athens', abbr: 'EET', weight: 60 },
  { zone: 'Europe/Athens', abbr: 'EEST', weight: 60 },
  { zone: 'Europe/Helsinki', abbr: 'EET', weight: 50 },
  { zone: 'Europe/Helsinki', abbr: 'EEST', weight: 50 },
  { zone: 'Asia/Kolkata', abbr: 'IST', weight: 100 },
  { zone: 'Asia/Tokyo', abbr: 'JST', weight: 90 },
  { zone: 'Asia/Shanghai', abbr: 'CST', weight: 85 },
  { zone: 'Asia/Singapore', abbr: 'SGT', weight: 70 },
  { zone: 'Asia/Dubai', abbr: 'GST', weight: 60 },
  { zone: 'Australia/Sydney', abbr: 'AEST', weight: 80 },
  { zone: 'Australia/Sydney', abbr: 'AEDT', weight: 80 },
  { zone: 'Australia/Perth', abbr: 'AWST', weight: 50 },
  { zone: 'Pacific/Auckland', abbr: 'NZST', weight: 60 },
  { zone: 'Pacific/Auckland', abbr: 'NZDT', weight: 60 },
]

function getOffset(zone: string): string {
  try {
    const now = new Date()
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: zone,
      timeZoneName: 'shortOffset',
    }).formatToParts(now)
    const offsetPart = parts.find((p) => p.type === 'timeZoneName')
    return offsetPart?.value ?? ''
  } catch {
    return ''
  }
}

function isDST(zone: string): boolean {
  try {
    const jan = new Date(2024, 0, 1)
    const jul = new Date(2024, 6, 1)
    const janOff = getOffsetByDate(zone, jan)
    const julOff = getOffsetByDate(zone, jul)
    return janOff !== julOff
  } catch {
    return false
  }
}

function getOffsetByDate(zone: string, date: Date): number {
  const dtf = new Intl.DateTimeFormat('en-US', {
    timeZone: zone,
    timeZoneName: 'shortOffset',
  })
  const parts = dtf.formatToParts(date)
  const offset = parts.find((p) => p.type === 'timeZoneName')?.value ?? ''
  const match = offset.match(/UTC([+-])(\d{1,2}):?(\d{2})?/)
  if (!match) return 0
  const hours = parseInt(match[2], 10)
  const minutes = match[3] ? parseInt(match[3], 10) : 0
  const sign = match[1] === '-' ? -1 : 1
  return sign * (hours * 60 + minutes)
}

export function TimezoneAbbrResolverTool() {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<{
    zone: string
    abbr: string
    offset: string
    dst: boolean
  }[]>([])
  const [resolved, setResolved] = useState(false)

  const run = useCallback(() => {
    const clean = query.trim().toUpperCase()
    if (!clean) {
      toast.error('Enter a timezone abbreviation first.')
      setResults([])
      setResolved(false)
      return
    }
    const matches = ZONES.filter((z) => z.abbr === clean)
      .sort((a, b) => b.weight - a.weight)
      .map((z) => ({
        zone: z.zone,
        abbr: z.abbr,
        offset: getOffset(z.zone),
        dst: isDST(z.zone),
      }))
    if (matches.length === 0) {
      toast.error(`No zones found for "${clean}".`)
      setResults([])
      setResolved(true)
      return
    }
    setResults(matches)
    setResolved(true)
  }, [query])

  const copyList = useCallback(() => {
    if (results.length === 0) return
    const text = results
      .map((r) => `${r.zone} (${r.abbr}) ${r.offset}${r.dst ? ' DST' : ''}`)
      .join('\n')
    copyWithFeedback(text)
  }, [results])

  const copyZone = useCallback((text: string) => {
    copyWithFeedback(text)
  }, [])

  const summary = useMemo(() => {
    if (results.length === 0) return ''
    const uniqueZones = [...new Set(results.map((r) => r.zone))]
    return `${uniqueZones.length} zone${uniqueZones.length === 1 ? '' : 's'} matched`
  }, [results])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="The abbreviation database and matching logic all run in this tab. Nothing is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="tz-abbr">Timezone abbreviation</Label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Input
            id="tz-abbr"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') run()
            }}
            placeholder="e.g. EST, IST, CEST"
            className="min-h-11 flex-1"
            maxLength={6}
          />
          <Button onClick={run} className="min-h-11">
            Resolve
          </Button>
        </div>
      </div>
      {resolved && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Badge variant="secondary" className="text-xs">
              {summary}
            </Badge>
            {results.length > 0 && (
              <Button variant="outline" size="sm" className="min-h-11" onClick={copyList}>
                Copy all
              </Button>
            )}
          </div>
          {results.length > 0 ? (
            <ScrollArea className="h-64 rounded-md border">
              <div className="space-y-2 p-3">
                {results.map((r, i) => (
                  <div
                    key={`${r.zone}-${i}`}
                    className="flex flex-col gap-2 rounded-md border p-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <div className="truncate font-medium">{r.zone}</div>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                        <span>{r.abbr}</span>
                        <span>•</span>
                        <span>{r.offset}</span>
                        {r.dst && (
                          <>
                            <span>•</span>
                            <span>Observes DST</span>
                          </>
                        )}
                      </div>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      className="min-h-11 shrink-0 sm:min-h-9"
                      onClick={() => copyZone(`${r.zone} (${r.abbr}) ${r.offset}`)}
                    >
                      Copy
                    </Button>
                  </div>
                ))}
              </div>
            </ScrollArea>
          ) : (
            <p className="text-sm text-muted-foreground">No matches found.</p>
          )}
        </div>
      )}
    </div>
  )
}
