'use client'

// Compression Test Analyzer — logs per-cylinder compression readings, renders them
// as a bar chart, and flags excessive cylinder-to-cylinder spread (>20%).
// All math runs in the browser; nothing is uploaded.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { downloadBlob, safeFilename } from '@/lib/download'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function ClassicCarCompressionTestAnalyzerTool() {
  const DEFAULTS = { cylinders: 4, condition: 'cold' }
  const [settings, set] = useToolSettings('classic-car-compression-test-analyzer', DEFAULTS)
  const [readings, setReadings] = useState<Record<number, string>>({})
  const [names, setNames] = useState<Record<number, string>>({})

  const cylinderLabel = (i: number) => {
    const side = i % 2 === 0 ? 'L' : 'R'
    const pos = Math.floor(i / 2) + 1
    return `${side}${pos}`
  }

  const setReading = (i: number, v: string) => {
    setReadings((prev) => ({ ...prev, [i]: v }))
  }

  const setCylinderName = (i: number, v: string) => {
    setNames((prev) => ({ ...prev, [i]: v }))
  }

  const numericReadings = useMemo(() => {
    return Array.from({ length: settings.cylinders }, (_, i) => {
      const raw = readings[i] ?? ''
      const n = raw === '' ? NaN : Number(raw)
      return { index: i, label: names[i] || cylinderLabel(i), value: n }
    })
  }, [readings, names, settings.cylinders])

  const filled = numericReadings.filter((r) => !Number.isNaN(r.value))
  const allFilled = filled.length === settings.cylinders

  const avg = filled.length ? filled.reduce((s, r) => s + r.value, 0) / filled.length : 0
  const values = filled.map((r) => r.value)
  const minVal = values.length ? Math.min(...values) : 0
  const maxVal = values.length ? Math.max(...values) : 0
  const diff = maxVal - minVal
  const spreadPct = avg > 0 ? (diff / avg) * 100 : 0
  const over20 = spreadPct > 20 && allFilled
  const hasZero = filled.some((r) => r.value === 0)
  const hasOver250 = filled.some((r) => r.value > 250)
  const pass = allFilled && !over20 && !hasZero && maxVal > 0

  const exportCsv = useCallback(() => {
    if (!allFilled) {
      toast.error('Fill in all cylinder readings first.')
      return
    }
    const header = 'Cylinder,Reading (psi),Condition\n'
    const rows = numericReadings
      .map((r) => `${r.label},${r.value},${settings.condition}`)
      .join('\n')
    const csv = header + rows
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    downloadBlob(blob, safeFilename('compression-test-log.csv'))
    toast.success('CSV exported.')
  }, [allFilled, numericReadings, settings.condition])

  const chartMax = useMemo(() => {
    const max = Math.max(...values, 100)
    return Math.ceil((max * 1.1) / 25) * 25
  }, [values])

  const summaryText = allFilled
    ? `Avg ${avg.toFixed(1)} psi · Δ ${diff} psi (${spreadPct.toFixed(1)}%) · ${pass ? 'Pass' : 'Check'}`
    : `${filled.length}/${settings.cylinders} cylinders entered`

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. No readings are sent anywhere." />

      <div className="flex flex-wrap items-end gap-3">
        <div className="space-y-2">
          <Label htmlFor="cylinders">Cylinders</Label>
          <Select
            value={String(settings.cylinders)}
            onValueChange={(v) => set({ cylinders: Number(v) })}
          >
            <SelectTrigger id="cylinders" className="min-h-11 w-28">
              <SelectValue placeholder="Cylinders" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="4">4</SelectItem>
              <SelectItem value="6">6</SelectItem>
              <SelectItem value="8">8</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="condition">Engine condition</Label>
          <Select
            value={settings.condition}
            onValueChange={(v) => set({ condition: v })}
          >
            <SelectTrigger id="condition" className="min-h-11 w-32">
              <SelectValue placeholder="Condition" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="cold">Cold</SelectItem>
              <SelectItem value="warm">Warm</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {numericReadings.map((r) => (
          <div key={r.index} className="space-y-2 rounded-lg border p-3">
            <div className="flex items-center gap-2">
              <Label htmlFor={`cyl-${r.index}`} className="min-w-12">
                {r.label}
              </Label>
              <Input
                id={`cyl-${r.index}`}
                type="number"
                min="0"
                max="400"
                placeholder="psi"
                value={readings[r.index] ?? ''}
                onChange={(e) => setReading(r.index, e.target.value)}
                className="min-h-11"
              />
              <Input
                aria-label={`${r.label} name`}
                placeholder="Name"
                value={names[r.index] ?? ''}
                onChange={(e) => setCylinderName(r.index, e.target.value)}
                className="min-h-11 w-24"
              />
            </div>
            {!Number.isNaN(r.value) && r.value === 0 && (
              <Badge variant="destructive" className="text-xs">
                Suspect — zero reading
              </Badge>
            )}
            {!Number.isNaN(r.value) && r.value > 250 && (
              <Badge variant="secondary" className="text-xs">
                Note: possible carbon build-up
              </Badge>
            )}
          </div>
        ))}
      </div>

      <div className="rounded-lg border p-4">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold">Spread</h3>
          <span className="text-sm text-muted-foreground">{summaryText}</span>
        </div>
        <div className="flex h-40 items-end gap-1" role="img" aria-label="Cylinder compression bar chart">
          {numericReadings.map((r) => (
            <div key={r.index} className="flex-1 flex flex-col items-center gap-1">
              <div
                className={`w-full rounded-t ${!Number.isNaN(r.value) && r.value === 0 ? 'bg-destructive' : 'bg-primary'}`}
                style={{
                  height: `${Number.isNaN(r.value) ? 0 : (r.value / chartMax) * 100}%`,
                  minHeight: Number.isNaN(r.value) ? '2px' : '4px',
                }}
              />
              <span className="text-[10px] text-muted-foreground">{r.label}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button
          className="min-h-11"
          onClick={() => {
            if (!allFilled) {
              toast.error('Fill in every cylinder reading first.')
              return
            }
            copyWithFeedback(
              `Compression (${settings.condition}): ${numericReadings
                .map((r) => `${r.label}=${r.value}psi`)
                .join(', ')} | Avg ${avg.toFixed(1)} | Δ ${diff} (${spreadPct.toFixed(1)}%) | ${pass ? 'Pass' : 'Check'}`
            )
          }}
        >
          Copy summary
        </Button>
        <Button variant="outline" className="min-h-11" onClick={exportCsv}>
          Export CSV
        </Button>
      </div>

      {pass && (
        <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3">
          <p className="text-sm font-medium text-emerald-600">Pass — spread is within 20%.</p>
        </div>
      )}
      {over20 && !hasZero && (
        <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3">
          <p className="text-sm font-medium text-amber-600">
            Warning: spread exceeds 20%. Check for a weak cylinder.
          </p>
        </div>
      )}
      {hasZero && (
        <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-3">
          <p className="text-sm font-medium text-destructive">
            A zero reading is flagged as suspect — no pass verdict is shown.
          </p>
        </div>
      )}
    </div>
  )
}