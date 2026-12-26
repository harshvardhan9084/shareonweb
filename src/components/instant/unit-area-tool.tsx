'use client'

// Area Converter — converts between square meters, square feet, acres, bigha,
// and hectares entirely in the browser. No server, no network calls.

import { useCallback, useMemo, useState } from 'react'
import { Copy, Download } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const UNITS = [
  { key: 'sqm', label: 'Square meters', toSqm: 1 },
  { key: 'sqft', label: 'Square feet', toSqm: 0.092903 },
  { key: 'acre', label: 'Acres', toSqm: 4046.8564224 },
  { key: 'bigha', label: 'Bigha', toSqm: 1337.803776 },
  { key: 'ha', label: 'Hectares', toSqm: 10000 },
] as const

export function UnitAreaTool() {
  const [value, setValue] = useState('')
  const [source, setSource] = useState('sqm')
  const settings = useToolSettings('sow-unit-area-settings-v1', { source: 'sqm' })

  const sourceUnit = useMemo(
    () => UNITS.find((u) => u.key === source) ?? UNITS[0],
    [source]
  )

  const numericValue = useMemo(() => {
    const trimmed = value.trim()
    if (!trimmed) return null
    const n = Number(trimmed)
    if (!Number.isFinite(n) || n < 0) return null
    return n
  }, [value])

  const results = useMemo(() => {
    if (numericValue === null) return null
    const sqm = numericValue * sourceUnit.toSqm
    return UNITS.map((u) => ({
      unit: u,
      amount: sqm / u.toSqm,
    }))
  }, [numericValue, sourceUnit])

  const handleCopy = useCallback(
    (text: string) => {
      copyWithFeedback(text)
    },
    []
  )

  const handleDownload = useCallback(() => {
    if (!results || numericValue === null) {
      toast.error('Enter a valid number first.')
      return
    }
    const header = `source_value,source_unit,target_unit,target_value`
    const rows = results
      .map(
        (r) =>
          `${numericValue},${sourceUnit.label},${r.unit.label},${r.amount.toFixed(6)}`
      )
      .join('\n')
    const csv = `${header}\n${rows}\n`
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
    downloadBlob(blob, safeFilename('area-conversion.csv'))
  }, [results, numericValue, sourceUnit])

  const handleSourceChange = useCallback(
    (next: string) => {
      setSource(next)
      settings.set({ source: next })
    },
    [settings]
  )

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="area-source-unit">Source unit</Label>
          <Select value={source} onValueChange={handleSourceChange}>
            <SelectTrigger id="area-source-unit" className="min-h-11">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {UNITS.map((u) => (
                <SelectItem key={u.key} value={u.key}>
                  {u.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="area-value">Value</Label>
          <Input
            id="area-value"
            type="number"
            min="0"
            step="any"
            inputMode="decimal"
            placeholder="0"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            className="min-h-11"
          />
        </div>
      </div>

      {results && numericValue !== null ? (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-muted-foreground">
              {numericValue} {sourceUnit.label} equals:
            </p>
            <Button
              variant="outline"
              size="sm"
              className="min-h-11"
              onClick={handleDownload}
            >
              <Download className="mr-2 h-4 w-4" />
              CSV
            </Button>
          </div>
          <div className="divide-y rounded-lg border">
            {results.map((r) => (
              <div
                key={r.unit.key}
                className="flex items-center gap-2 p-3"
              >
                <div className="flex-1">
                  <p className="text-sm font-medium">{r.unit.label}</p>
                  <p className="text-lg font-semibold text-primary">
                    {r.amount.toLocaleString(undefined, {
                      maximumFractionDigits: 6,
                    })}
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  className="min-h-11 min-w-11"
                  onClick={() => handleCopy(r.amount.toString())}
                  aria-label={`Copy ${r.unit.label} result`}
                >
                  <Copy className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
          Enter a positive number to see conversions.
        </div>
      )}
    </div>
  )
}
