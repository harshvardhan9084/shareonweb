'use client'

// Shoe Size Converter — converts shoe sizes between India, UK, US and EU
// systems for men's, women's and kids' sizing. All conversions happen
// locally in this tab using static lookup tables; nothing is uploaded.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  gender: 'men',
  fromSystem: 'IN',
}

// Conversion tables: index 0 = EU, 1 = UK, 2 = US, 3 = IN
// Each row represents a matching set of sizes across systems.
const MEN_TABLE: [number, number, number, number][] = [
  [38, 5, 5.5, 7],
  [38.5, 5.5, 6, 7.5],
  [39, 6, 6.5, 8],
  [40, 6.5, 7, 8.5],
  [40.5, 7, 7.5, 9],
  [41, 7.5, 8, 9.5],
  [42, 8, 8.5, 10],
  [42.5, 8.5, 9, 10.5],
  [43, 9, 9.5, 11],
  [44, 9.5, 10, 11.5],
  [44.5, 10, 10.5, 12],
  [45, 10.5, 11, 12.5],
  [46, 11, 11.5, 13],
  [47, 11.5, 12, 13.5],
  [48, 12, 12.5, 14],
]

const WOMEN_TABLE: [number, number, number, number][] = [
  [35, 2.5, 4, 5],
  [35.5, 3, 4.5, 5.5],
  [36, 3.5, 5, 6],
  [37, 4, 5.5, 6.5],
  [37.5, 4.5, 6, 7],
  [38, 5, 6.5, 7.5],
  [38.5, 5.5, 7, 8],
  [39, 6, 7.5, 8.5],
  [40, 6.5, 8, 9],
  [40.5, 7, 8.5, 9.5],
  [41, 7.5, 9, 10],
  [42, 8, 9.5, 10.5],
  [42.5, 8.5, 10, 11],
  [43, 9, 10.5, 11.5],
]

const KIDS_TABLE: [number, number, number, number][] = [
  [16, 0, 0.5, 0.5],
  [17, 1, 1.5, 1.5],
  [18, 2, 2.5, 2.5],
  [19, 3, 3.5, 3.5],
  [20, 4, 4.5, 4.5],
  [21, 5, 5.5, 5.5],
  [22, 6, 6.5, 6.5],
  [23, 7, 7.5, 7.5],
  [24, 8, 8.5, 8.5],
  [25, 9, 9.5, 9.5],
  [26, 10, 10.5, 10.5],
  [27, 11, 11.5, 11.5],
  [28, 12, 12.5, 12.5],
  [29, 13, 13.5, 13.5],
]

const SYSTEM_LABELS: Record<string, string> = {
  EU: 'EU',
  UK: 'UK',
  US: 'US',
  IN: 'India',
}

function formatSize(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(1)
}

export function ShoeSizeConvertTool() {
  const [settings, set] = useToolSettings('shoe-size-convert', DEFAULTS)
  const [input, setInput] = useState('')
  const [result, setResult] = useState<Record<string, string> | null>(null)

  const table = useMemo(() => {
    if (settings.gender === 'women') return WOMEN_TABLE
    if (settings.gender === 'kids') return KIDS_TABLE
    return MEN_TABLE
  }, [settings.gender])

  const convert = useCallback(() => {
    const value = parseFloat(input)
    if (input.trim() === '' || isNaN(value) || value <= 0 || value > 60) {
      toast.error('Enter a valid shoe size between 0 and 60.')
      setResult(null)
      return
    }

    const fromIndex = ['EU', 'UK', 'US', 'IN'].indexOf(settings.fromSystem)
    const row = table.find((entry) => {
      const target = entry[fromIndex]
      return Math.abs(target - value) < 0.01
    })

    if (!row) {
      toast.error('No exact match found for that size.')
      setResult(null)
      return
    }

    const labels = ['EU', 'UK', 'US', 'IN']
    const converted: Record<string, string> = {}
    labels.forEach((label, i) => {
      converted[label] = formatSize(row[i])
    })
    setResult(converted)
  }, [input, settings.fromSystem, table])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All conversions happen in this tab. Your size never leaves your device." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="gender">Gender</Label>
          <Select
            value={settings.gender}
            onValueChange={(v) => set({ gender: v })}
          >
            <SelectTrigger id="gender" className="min-h-11">
              <span>{settings.gender === 'men' ? 'Men' : settings.gender === 'women' ? 'Women' : 'Kids'}</span>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="men">Men</SelectItem>
              <SelectItem value="women">Women</SelectItem>
              <SelectItem value="kids">Kids</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="from-system">From system</Label>
          <Select
            value={settings.fromSystem}
            onValueChange={(v) => set({ fromSystem: v })}
          >
            <SelectTrigger id="from-system" className="min-h-11">
              <span>{SYSTEM_LABELS[settings.fromSystem]}</span>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="EU">EU</SelectItem>
              <SelectItem value="UK">UK</SelectItem>
              <SelectItem value="US">US</SelectItem>
              <SelectItem value="IN">India</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="shoe-size">Shoe size</Label>
        <Input
          id="shoe-size"
          type="number"
          step="0.5"
          min="0"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={`e.g. ${settings.fromSystem === 'EU' ? '42' : settings.fromSystem === 'UK' ? '8' : settings.fromSystem === 'US' ? '9' : '10'}`}
          className="min-h-11"
        />
      </div>

      <Button onClick={convert} className="min-h-11 w-full sm:w-auto">
        Convert
      </Button>

      {result && (
        <div className="rounded-lg border bg-background p-4 space-y-2">
          {Object.entries(result).map(([system, size]) => (
            <div key={system} className="flex items-center gap-3">
              <span className="w-16 text-sm font-medium text-muted-foreground">{SYSTEM_LABELS[system]}</span>
              <code className="flex-1 rounded-md border bg-muted px-3 py-2 text-sm">{size}</code>
              <Button
                variant="outline"
                size="sm"
                className="min-h-11"
                onClick={() => copyWithFeedback(`${SYSTEM_LABELS[system]} ${size}`)}
              >
                Copy
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
