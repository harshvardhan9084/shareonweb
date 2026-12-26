'use client'

// Pace Converter — converts running pace between min/km and min/mile,
// and projects race times for common distances. All math happens locally.

import { useCallback, useState } from 'react'
import { Copy, Download, Timer } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const KM_PER_MILE = 1.609344
const RACES = [
  { label: '5K', meters: 5000 },
  { label: '10K', meters: 10000 },
  { label: 'Half Marathon', meters: 21097.5 },
  { label: 'Marathon', meters: 42195 },
]

function parsePace(input: string): number | null {
  const m = input.trim().match(/^(\d{1,3}):(\d{2})$/)
  if (!m) return null
  const min = parseInt(m[1], 10)
  const sec = parseInt(m[2], 10)
  if (sec > 59 || (min === 0 && sec === 0)) return null
  return min * 60 + sec
}

function parseRaceTime(input: string): number | null {
  const m = input.trim().match(/^(\d{1,3}):(\d{2}):(\d{2})$/)
  if (!m) return null
  const h = parseInt(m[1], 10)
  const min = parseInt(m[2], 10)
  const sec = parseInt(m[3], 10)
  if (min > 59 || sec > 59 || (h === 0 && min === 0 && sec === 0)) return null
  return h * 3600 + min * 60 + sec
}

function formatPace(seconds: number): string {
  const total = Math.round(seconds)
  const min = Math.floor(total / 60)
  const sec = total % 60
  return `${min}:${sec.toString().padStart(2, '0')}`
}

function formatRaceTime(seconds: number): string {
  const total = Math.round(seconds)
  const h = Math.floor(total / 3600)
  const min = Math.floor((total % 3600) / 60)
  const sec = total % 60
  if (h > 0) return `${h}:${min.toString().padStart(2, '0')}:${sec.toString().padStart(2, '0')}`
  return `${min}:${sec.toString().padStart(2, '0')}`
}

export function PaceConverterTool() {
  const settings = useToolSettings('sow-pace-converter-settings-v1', { unit: 'km' })
  const [paceInput, setPaceInput] = useState('')
  const [raceTimeInput, setRaceTimeInput] = useState('')
  const [raceDistance, setRaceDistance] = useState('5000')
  const [paceResult, setPaceResult] = useState<{ km: string; mile: string } | null>(null)
  const [raceResults, setRaceResults] = useState<{ label: string; time: string }[] | null>(null)

  const convertPace = useCallback(() => {
    const seconds = parsePace(paceInput)
    if (!seconds) {
      toast.error('Enter a pace like 5:30 or 8:45.')
      setPaceResult(null)
      return
    }
    const km = formatPace(seconds)
    const mile = formatPace(seconds * KM_PER_MILE)
    setPaceResult({ km, mile })
    setRaceResults(null)
  }, [paceInput])

  const convertRaceTime = useCallback(() => {
    const seconds = parseRaceTime(raceTimeInput)
    if (!seconds) {
      toast.error('Enter a race time like 1:45:30.')
      setRaceResults(null)
      return
    }
    const distance = parseFloat(raceDistance)
    const pacePerMeter = seconds / distance
    const km = formatPace(pacePerMeter * 1000)
    const mile = formatPace(pacePerMeter * 1609.344)
    setPaceResult({ km, mile })
    setRaceResults(RACES.map((race) => ({
      label: race.label,
      time: formatRaceTime(pacePerMeter * race.meters),
    })))
  }, [raceTimeInput, raceDistance])

  const downloadResults = useCallback(() => {
    if (!paceResult) return
    const lines = [
      'Pace Converter Results',
      `Pace: ${paceResult.km} /km = ${paceResult.mile} /mile`,
      '',
    ]
    if (raceResults) {
      lines.push('Race time projections:')
      raceResults.forEach((r) => lines.push(`${r.label}: ${r.time}`))
    }
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, safeFilename('pace-converter-results.txt'))
  }, [paceResult, raceResults])

  const copyResults = useCallback(() => {
    if (!paceResult) return
    const text = `${paceResult.km} /km = ${paceResult.mile} /mile`
    copyWithFeedback(text)
  }, [paceResult])

  const hasResults = !!paceResult

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="pace-input">Pace (mm:ss)</Label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Input
            id="pace-input"
            placeholder="5:30"
            value={paceInput}
            onChange={(e) => setPaceInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') convertPace() }}
            className="min-h-11 font-mono"
          />
          <Button onClick={convertPace} className="min-h-11 w-full sm:w-auto">
            <Timer className="mr-2 h-4 w-4" /> Convert Pace
          </Button>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="race-time-input">Race time (h:mm:ss)</Label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Input
            id="race-time-input"
            placeholder="1:45:30"
            value={raceTimeInput}
            onChange={(e) => setRaceTimeInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') convertRaceTime() }}
            className="min-h-11 font-mono"
          />
          <select
            aria-label="Race distance"
            value={raceDistance}
            onChange={(e) => setRaceDistance(e.target.value)}
            className="min-h-11 rounded-md border border-border bg-background px-3 text-sm"
          >
            <option value="5000">5K</option>
            <option value="10000">10K</option>
            <option value="21097.5">Half Marathon</option>
            <option value="42195">Marathon</option>
          </select>
          <Button onClick={convertRaceTime} className="min-h-11 w-full sm:w-auto">
            <Timer className="mr-2 h-4 w-4" /> Race Pace
          </Button>
        </div>
      </div>

      {hasResults && (
        <div className="space-y-3 rounded-lg border border-border bg-background p-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-md bg-muted p-3 text-center">
              <div className="text-xs text-muted-foreground">per km</div>
              <div className="font-mono text-lg font-semibold">{paceResult?.km}</div>
            </div>
            <div className="rounded-md bg-muted p-3 text-center">
              <div className="text-xs text-muted-foreground">per mile</div>
              <div className="font-mono text-lg font-semibold">{paceResult?.mile}</div>
            </div>
          </div>

          {raceResults && (
            <div className="space-y-1 pt-2">
              <div className="text-xs font-medium text-muted-foreground">Race projections</div>
              {raceResults.map((r) => (
                <div key={r.label} className="flex items-center justify-between text-sm">
                  <span>{r.label}</span>
                  <span className="font-mono">{r.time}</span>
                </div>
              ))}
            </div>
          )}

          <div className="flex flex-col gap-2 pt-2 sm:flex-row">
            <Button variant="outline" size="sm" onClick={copyResults} className="min-h-11 flex-1">
              <Copy className="mr-2 h-4 w-4" /> Copy
            </Button>
            <Button variant="outline" size="sm" onClick={downloadResults} className="min-h-11 flex-1">
              <Download className="mr-2 h-4 w-4" /> Download
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}