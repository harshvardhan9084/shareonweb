'use client'

// Byte Size Converter — converts between binary (KiB, MiB, GiB) and decimal
// (KB, MB, GB) storage units. All math happens in this tab with plain JS.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { unit: 'MB' }

const UNITS = [
  { label: 'Bytes (B)', value: 'B', base: 1 },
  { label: 'Kilobytes (KB)', value: 'KB', base: 1e3 },
  { label: 'Megabytes (MB)', value: 'MB', base: 1e6 },
  { label: 'Gigabytes (GB)', value: 'GB', base: 1e9 },
  { label: 'Terabytes (TB)', value: 'TB', base: 1e12 },
  { label: 'Kibibytes (KiB)', value: 'KiB', base: 1024 },
  { label: 'Mebibytes (MiB)', value: 'MiB', base: 1024 ** 2 },
  { label: 'Gibibytes (GiB)', value: 'GiB', base: 1024 ** 3 },
  { label: 'Tebibytes (TiB)', value: 'TiB', base: 1024 ** 4 },
]

function formatValue(bytes: number, unitBase: number, precision: number): string {
  const value = bytes / unitBase
  if (value === 0) return '0'
  if (value >= 1000) return value.toFixed(0)
  if (value >= 100) return value.toFixed(1)
  if (value >= 10) return value.toFixed(2)
  return value.toFixed(precision).replace(/\.?0+$/, '')
}

export function ByteSizeConvertTool() {
  const [settings, set] = useToolSettings('byte-size-convert', DEFAULTS)
  const [input, setInput] = useState('')

  const bytes = useMemo(() => {
    const n = parseFloat(input)
    if (isNaN(n) || n < 0) return null
    const unit = UNITS.find((u) => u.value === settings.unit)
    if (!unit) return null
    return n * unit.base
  }, [input, settings.unit])

  const results = useMemo(() => {
    if (bytes === null) return []
    return UNITS.map((unit) => ({
      ...unit,
      display: formatValue(bytes, unit.base, 3),
    }))
  }, [bytes])

  const handleCopy = useCallback((text: string) => {
    copyWithFeedback(text)
  }, [])

  const handleClear = useCallback(() => {
    setInput('')
    toast.success('Cleared')
  }, [])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything runs in this tab. Your numbers never leave your device." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="byte-amount">Value</Label>
          <Input
            id="byte-amount"
            type="number"
            min="0"
            step="any"
            placeholder="e.g. 512"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="byte-unit">Unit</Label>
          <Select
            value={settings.unit}
            onValueChange={(v) => set({ unit: v })}
          >
            <SelectTrigger id="byte-unit" className="min-h-11 w-full">
              {settings.unit}
            </SelectTrigger>
            <SelectContent>
              {UNITS.map((u) => (
                <SelectItem key={u.value} value={u.value}>{u.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <TwoStepClear
        question="Clear all values?"
        onErase={handleClear}
      />

      {input !== '' && bytes === null && (
        <p className="text-sm text-muted-foreground">Enter a positive number to convert.</p>
      )}

      {results.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-sm font-medium">All conversions</h3>
          <div className="rounded-lg border bg-background">
            {results.map((r, i) => (
              <div
                key={r.value}
                className={`flex items-center justify-between gap-4 px-4 py-3 ${i > 0 ? 'border-t' : ''}`}
              >
                <div className="text-sm">
                  <span className="font-medium">{r.label}</span>
                  <span className="ml-2 text-muted-foreground">
                    {r.value.includes('i') ? 'binary' : 'decimal'}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <code className="text-sm tabular-nums">{r.display}</code>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="min-h-11 h-9 px-2"
                    onClick={() => handleCopy(r.display)}
                    aria-label={`Copy ${r.label} value`}
                  >
                    Copy
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
