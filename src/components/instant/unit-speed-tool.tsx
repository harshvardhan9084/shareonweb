'use client'

// Speed Converter — converts between km/h, mph, m/s, and knots with a live table.
// All math happens locally in the browser; nothing is transmitted.

import { useCallback, useState } from 'react'
import { Copy, Download, Gauge } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const UNITS = [
  { key: 'kmh', label: 'km/h', toBase: (v: number) => v / 3.6, fromBase: (v: number) => v * 3.6 },
  { key: 'mph', label: 'mph', toBase: (v: number) => v * 0.44704, fromBase: (v: number) => v / 0.44704 },
  { key: 'ms', label: 'm/s', toBase: (v: number) => v, fromBase: (v: number) => v },
  { key: 'knots', label: 'knots', toBase: (v: number) => v * 0.514444, fromBase: (v: number) => v / 0.514444 },
]

export function UnitSpeedTool() {
  const [values, setValues] = useState<Record<string, string>>({ kmh: '100', mph: '', ms: '', knots: '' })
  const [settings, setSettings] = useToolSettings('unit-speed', { precision: 2 })

  const handleChange = useCallback((key: string, raw: string) => {
    const clean = raw.replace(',', '.').replace(/[^0-9.\-]/g, '')
    const next = { ...values, [key]: clean }
    const num = parseFloat(clean)
    if (Number.isFinite(num) && clean !== '' && clean !== '-') {
      const base = UNITS.find((u) => u.key === key)!.toBase(num)
      for (const u of UNITS) {
        if (u.key !== key) {
          next[u.key] = String(parseFloat(u.fromBase(base).toFixed(settings.precision)))
        }
      }
    } else {
      for (const u of UNITS) {
        if (u.key !== key) next[u.key] = ''
      }
    }
    setValues(next)
  }, [values, settings.precision])

  const downloadTable = useCallback(() => {
    const rows = UNITS.map((u) => {
      const v = parseFloat(values[u.key])
      return `${u.label}: ${Number.isFinite(v) ? v.toFixed(settings.precision) : '—'}`
    })
    const content = ['Speed Conversion Table', '---------------------', ...rows].join('\n')
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, safeFilename('speed-conversion-table.txt'))
    toast.success('Table downloaded.')
  }, [values, settings.precision])

  const isAnyValue = Object.values(values).some((v) => v.trim() !== '')

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />
      <div className="flex items-center gap-2 text-muted-foreground">
        <Gauge className="h-4 w-4" />
        <span className="text-sm">Type in any unit — all others update live.</span>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {UNITS.map((u) => (
          <div key={u.key} className="space-y-2">
            <Label htmlFor={`speed-${u.key}`}>{u.label}</Label>
            <div className="flex gap-2">
              <Input
                id={`speed-${u.key}`}
                inputMode="decimal"
                placeholder="0.00"
                value={values[u.key]}
                onChange={(e) => handleChange(u.key, e.target.value)}
                className="min-h-11 flex-1"
              />
              <Button
                variant="outline"
                size="icon"
                className="min-h-11 min-w-11"
                onClick={() => {
                  const v = parseFloat(values[u.key])
                  if (!Number.isFinite(v)) {
                    toast.error('Enter a valid number first.')
                    return
                  }
                  copyWithFeedback(`${v.toFixed(settings.precision)} ${u.label}`)
                }}
                aria-label={`Copy ${u.label} value`}
              >
                <Copy className="h-4 w-4" />
              </Button>
            </div>
          </div>
        ))}
      </div>
      {isAnyValue && (
        <div className="rounded-lg border bg-background p-4">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-medium">Live conversion table</h3>
            <Button variant="outline" size="sm" className="min-h-11" onClick={downloadTable}>
              <Download className="mr-2 h-4 w-4" />
              Download table
            </Button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-muted-foreground">
                  <th className="pb-2 pr-4 font-medium">Unit</th>
                  <th className="pb-2 font-medium">Value</th>
                </tr>
              </thead>
              <tbody>
                {UNITS.map((u) => {
                  const v = parseFloat(values[u.key])
                  return (
                    <tr key={u.key} className="border-b last:border-0">
                      <td className="py-2 pr-4">{u.label}</td>
                      <td className="py-2 font-mono">
                        {Number.isFinite(v) ? v.toFixed(settings.precision) : '—'}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
