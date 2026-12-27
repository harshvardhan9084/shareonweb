'use client'

// Pace Converter — converts running pace between min/km and min/mile,
// and shows estimated finish times for common race distances.
// All math happens locally in this tab; nothing is sent anywhere.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { unit: 'km' }

const RACES = [
  { name: '5K', meters: 5000 },
  { name: '10K', meters: 10000 },
  { name: 'Half Marathon', meters: 21097.5 },
  { name: 'Marathon', meters: 42195 },
]

function parsePace(text: string): number | null {
  const m = text.trim().match(/^(\d{1,3}):([0-5]\d)$/)
  if (!m) return null
  return parseInt(m[1], 10) * 60 + parseInt(m[2], 10)
}

function formatPace(seconds: number): string {
  const total = Math.round(seconds)
  const min = Math.floor(total / 60)
  const sec = total % 60
  return `${min}:${sec.toString().padStart(2, '0')}`
}

function formatTime(seconds: number): string {
  const total = Math.round(seconds)
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  if (h > 0) return `${h}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`
  return `${m}:${s.toString().padStart(2, '0')}`
}

export function PaceConverterTool() {
  const [paceText, setPaceText] = useState('')
  const [result, setResult] = useState<{ converted: string; races: { name: string; time: string }[] } | null>(null)
  const [settings, set] = useToolSettings('pace-converter', DEFAULTS)

  const run = useCallback(() => {
    const seconds = parsePace(paceText)
    if (!seconds) {
      toast.error('Enter a pace like 5:30 (MM:SS).')
      setResult(null)
      return
    }
    const perMeter = seconds / (settings.unit === 'km' ? 1000 : 1609.344)
    const converted = settings.unit === 'km' ? perMeter * 1609.344 : perMeter * 1000
    const races = RACES.map((r) => ({ name: r.name, time: formatTime(perMeter * r.meters) }))
    setResult({ converted: formatPace(converted), races })
  }, [paceText, settings.unit])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="pace-input">Pace (MM:SS)</Label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Input
            id="pace-input"
            value={paceText}
            onChange={(e) => setPaceText(e.target.value)}
            placeholder="5:30"
            inputMode="numeric"
            className="min-h-11 flex-1"
          />
          <Select value={settings.unit} onValueChange={(v) => set({ unit: v })}>
            <SelectTrigger id="unit-select" className="min-h-11 w-full sm:w-44">
              <SelectValue placeholder="Unit" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="km">per km</SelectItem>
              <SelectItem value="mile">per mile</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
      <Button onClick={run} className="min-h-11 w-full sm:w-auto">
        Convert
      </Button>
      {result && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <code className="flex-1 break-all rounded-md border bg-background p-3 text-sm">
              {settings.unit === 'km' ? '5:30 per km' : '5:30 per mile'} → {result.converted} {settings.unit === 'km' ? 'per mile' : 'per km'}
            </code>
            <Button
              variant="outline"
              size="sm"
              className="min-h-11"
              onClick={() => copyWithFeedback(result.converted)}
            >
              Copy
            </Button>
          </div>
          <div className="rounded-md border bg-background p-3">
            <p className="mb-2 text-sm font-medium">Race finish times</p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {result.races.map((r) => (
                <div key={r.name} className="rounded border p-2 text-center">
                  <p className="text-xs text-muted-foreground">{r.name}</p>
                  <p className="text-sm font-semibold">{r.time}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
