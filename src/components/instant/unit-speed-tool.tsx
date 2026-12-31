'use client'

// Speed Converter — converts between km/h, mph, m/s, and knots with a live table.
// Everything runs on-device; no data leaves the browser.

import { useState, useCallback } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table'
import { PrivacyStrip, copyWithFeedback } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = { unit: 'kmh' }

const UNITS = [
  { id: 'kmh', label: 'km/h', toKph: (v: number) => v },
  { id: 'mph', label: 'mph', toKph: (v: number) => v * 1.609344 },
  { id: 'ms', label: 'm/s', toKph: (v: number) => v * 3.6 },
  { id: 'knots', label: 'knots', toKph: (v: number) => v * 1.852 },
]

const ROWS = [
  { id: 'kmh', label: 'km/h', fromKph: (v: number) => v },
  { id: 'mph', label: 'mph', fromKph: (v: number) => v / 1.609344 },
  { id: 'ms', label: 'm/s', fromKph: (v: number) => v / 3.6 },
  { id: 'knots', label: 'knots', fromKph: (v: number) => v / 1.852 },
]

export function UnitSpeedTool() {
  const [value, setValue] = useState('')
  const [settings, set] = useToolSettings('unit-speed', DEFAULTS)

  const trimmed = value.trim()
  const num = parseFloat(trimmed)
  const isValid = trimmed !== '' && !Number.isNaN(num) && isFinite(num) && num >= 0
  const kph = isValid ? UNITS.find(u => u.id === settings.unit)!.toKph(num) : 0

  const handleCopy = useCallback((text: string) => {
    copyWithFeedback(text)
  }, [])

  const handleDownload = useCallback(() => {
    if (!isValid) {
      toast.error('Enter a valid non-negative number first.')
      return
    }
    const lines = ROWS.map(r => `${r.label}: ${r.fromKph(kph).toFixed(4)}`)
    const blob = new Blob([lines.join('\n')], { type: 'text/plain' })
    downloadBlob(blob, 'speed-conversion.txt')
  }, [isValid, kph])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All conversions happen in this tab — nothing is sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="speed-value">Speed value</Label>
        <Input
          id="speed-value"
          type="number"
          inputMode="decimal"
          placeholder="e.g. 100"
          value={value}
          onChange={e => setValue(e.target.value)}
          className="min-h-11"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="unit-select">Input unit</Label>
        <select
          id="unit-select"
          className="min-h-11 w-full rounded-md border border-border bg-background px-3 text-sm"
          value={settings.unit}
          onChange={e => set({ unit: e.target.value })}
        >
          {UNITS.map(u => (
            <option key={u.id} value={u.id}>{u.label}</option>
          ))}
        </select>
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Unit</TableHead>
            <TableHead>Value</TableHead>
            <TableHead className="text-right">Action</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {ROWS.map(r => {
            const out = isValid ? r.fromKph(kph) : null
            return (
              <TableRow key={r.id}>
                <TableCell className="font-medium">{r.label}</TableCell>
                <TableCell>
                  {out !== null ? (
                    <code className="rounded bg-muted px-2 py-1 text-sm">{out.toFixed(4)}</code>
                  ) : (
                    <span className="text-muted-foreground">—</span>
                  )}
                </TableCell>
                <TableCell className="text-right">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="min-h-11"
                    disabled={out === null}
                    onClick={() => handleCopy(out!.toFixed(4))}
                  >
                    Copy
                  </Button>
                </TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Button variant="outline" className="min-h-11" onClick={handleDownload}>
          Download table
        </Button>
      </div>
    </div>
  )
}
