'use client'

// Medication Card Builder — creates a printable medication administration card
// with a 24-hour time-row grid. All processing happens in the browser.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { TwoStepClear } from '@/components/instant/two-step-clear'

const DEFAULTS = { drug: '', dose: '', route: 'PO', frequency: 'custom', times: '0900,1700' }

const PRESETS: Record<string, string[]> = {
  q4h: ['0000', '0400', '0800', '1200', '1600', '2000'],
  q6h: ['0600', '1200', '1800', '0000'],
  BID: ['0800', '2000'],
  TID: ['0800', '1400', '2000'],
  custom: []
}

const ROUTES = ['PO', 'IV', 'IM', 'SC', 'SL', 'PR', 'TOP', 'INH']

function parseTimes(input: string): number[] {
  const parts = input.split(/[,\s;]+/).map(p => p.trim()).filter(Boolean)
  const nums = parts.map(p => {
    const n = parseInt(p, 10)
    if (isNaN(n)) return -1
    return Math.max(0, Math.min(23, n))
  }).filter(n => n >= 0)
  return Array.from(new Set(nums)).sort((a, b) => a - b)
}

function formatTime(hour: number): string {
  return `${String(hour).padStart(2, '0')}:00`
}

export function NurseMedicationCardBuilderTool() {
  const [settings, set] = useToolSettings('nurse-medication-card-builder', DEFAULTS)
  const [downloaded, setDownloaded] = useState(false)

  const times = useMemo(() => parseTimes(settings.times), [settings.times])

  const handleFrequencyChange = useCallback((value: string) => {
    set({ frequency: value })
    if (value !== 'custom' && PRESETS[value]) {
      set({ times: PRESETS[value].join(',') })
    }
  }, [set])

  const handleDownload = useCallback(() => {
    if (!settings.drug.trim()) {
      toast.error('Enter a drug name first.')
      return
    }
    if (times.length === 0) {
      toast.error('Add at least one scheduled time.')
      return
    }
    const canvas = document.createElement('canvas')
    canvas.width = 600
    canvas.height = 240 + times.length * 36
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.fillStyle = '#111111'
    ctx.font = 'bold 24px sans-serif'
    ctx.fillText('Medication Administration Card', 24, 40)
    ctx.font = '16px sans-serif'
    ctx.fillText(`Drug: ${settings.drug}  Dose: ${settings.dose}  Route: ${settings.route}`, 24, 72)
    ctx.fillText('Frequency: ' + settings.frequency, 24, 96)
    ctx.strokeStyle = '#111111'
    ctx.lineWidth = 2
    ctx.strokeRect(24, 112, canvas.width - 48, 1)

    ctx.font = 'bold 16px sans-serif'
    ctx.fillText('Time', 24, 140)
    ctx.fillText('Dose', 160, 140)
    ctx.fillText('Administered', 320, 140)

    times.forEach((hour, i) => {
      const y = 168 + i * 36
      ctx.font = '14px sans-serif'
      ctx.fillText(formatTime(hour), 24, y)
      ctx.fillText(settings.dose || '—', 160, y)
      ctx.strokeRect(320, y - 14, 24, 24)
    })

    canvas.toBlob(blob => {
      if (blob) {
        downloadBlob(blob, 'med-card-' + (settings.drug.replace(/\s+/g, '-').toLowerCase() || 'patient') + '.png')
        setDownloaded(true)
      }
    }, 'image/png')
  }, [settings, times])

  const handleCopyText = useCallback(() => {
    if (!settings.drug.trim()) {
      toast.error('Enter a drug name first.')
      return
    }
    const lines = [
      'Medication Administration Card',
      'Drug: ' + settings.drug,
      'Dose: ' + settings.dose,
      'Route: ' + settings.route,
      'Frequency: ' + settings.frequency,
      '',
      'Scheduled times:',
      ...times.map(h => '  ' + formatTime(h) + '  ☐')
    ]
    void copyWithFeedback(lines.join('\n'))
  }, [settings, times])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="The card is built right here in this tab. Nothing is uploaded." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="drug">Drug name</Label>
          <Input
            id="drug"
            value={settings.drug}
            onChange={e => set({ drug: e.target.value })}
            placeholder="e.g. Metformin"
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="dose">Dose</Label>
          <Input
            id="dose"
            value={settings.dose}
            onChange={e => set({ dose: e.target.value })}
            placeholder="e.g. 500 mg"
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="route">Route</Label>
          <Select value={settings.route} onValueChange={v => set({ route: v })}>
            <SelectTrigger id="route" className="min-h-11">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {ROUTES.map(r => (
                <SelectItem key={r} value={r}>{r}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="frequency">Frequency</Label>
          <Select value={settings.frequency} onValueChange={handleFrequencyChange}>
            <SelectTrigger id="frequency" className="min-h-11">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="custom">Custom</SelectItem>
              <SelectItem value="q4h">q4h</SelectItem>
              <SelectItem value="q6h">q6h</SelectItem>
              <SelectItem value="BID">BID</SelectItem>
              <SelectItem value="TID">TID</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="times">Scheduled times (24h, comma-separated)</Label>
        <Input
          id="times"
          value={settings.times}
          onChange={e => set({ times: e.target.value })}
          placeholder="0800,1400,2000"
          className="min-h-11"
        />
        <p className="text-xs text-muted-foreground">
          Hours outside 00–23 are clamped. Duplicates are merged.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={handleDownload} className="min-h-11">Download PNG</Button>
        <Button variant="outline" onClick={handleCopyText} className="min-h-11">Copy as text</Button>
        <TwoStepClear question="Clear all medication card fields?" onErase={() => set(DEFAULTS)} />
      </div>

      {settings.drug.trim() && times.length > 0 && (
        <div className="rounded-lg border border-border bg-background p-4">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-semibold">Medication Administration Card</h3>
            <span className="text-xs text-muted-foreground">{downloaded ? 'Downloaded ✓' : 'Preview'}</span>
          </div>
          <div className="mb-2 text-sm">
            <span className="font-medium">{settings.drug}</span>
            {settings.dose && <span> — {settings.dose}</span>}
            <span className="text-muted-foreground"> ({settings.route}, {settings.frequency})</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th className="py-2 pr-4 text-left font-medium">Time</th>
                  <th className="py-2 pr-4 text-left font-medium">Dose</th>
                  <th className="py-2 text-left font-medium">Given</th>
                </tr>
              </thead>
              <tbody>
                {times.map(hour => (
                  <tr key={hour} className="border-b border-border last:border-0">
                    <td className="py-2 pr-4">{formatTime(hour)}</td>
                    <td className="py-2 pr-4">{settings.dose || '—'}</td>
                    <td className="py-2">
                      <span className="inline-block h-4 w-4 rounded-sm border border-border" aria-label={`${formatTime(hour)} checkbox`} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}