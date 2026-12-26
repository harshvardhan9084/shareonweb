'use client'

// Shoe Size Converter — converts shoe sizes between India, UK, US, and EU
// systems for men, women, and children. All conversions are done locally
// using static conversion tables; nothing leaves this device.

import { useMemo, useState } from 'react'
import { Check, Copy } from 'lucide-react'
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
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

type Category = 'men' | 'women' | 'kids'
type System = 'IN' | 'UK' | 'US' | 'EU'

// Conversion tables: each row is [IN, UK, US, EU]
const MEN_SIZES: [number, number, number, number][] = [
  [5, 4.5, 5, 37.5],
  [5.5, 5, 5.5, 38],
  [6, 5.5, 6, 38.5],
  [6.5, 6, 6.5, 39],
  [7, 6.5, 7, 40],
  [7.5, 7, 7.5, 40.5],
  [8, 7.5, 8, 41],
  [8.5, 8, 8.5, 42],
  [9, 8.5, 9, 42.5],
  [9.5, 9, 9.5, 43],
  [10, 9.5, 10, 44],
  [10.5, 10, 10.5, 44.5],
  [11, 10.5, 11, 45],
  [11.5, 11, 11.5, 45.5],
  [12, 11.5, 12, 46],
]

const WOMEN_SIZES: [number, number, number, number][] = [
  [3, 2.5, 5, 35],
  [3.5, 3, 5.5, 35.5],
  [4, 3.5, 6, 36],
  [4.5, 4, 6.5, 36.5],
  [5, 4.5, 7, 37],
  [5.5, 5, 7.5, 37.5],
  [6, 5.5, 8, 38],
  [6.5, 6, 8.5, 38.5],
  [7, 6.5, 9, 39],
  [7.5, 7, 9.5, 39.5],
  [8, 7.5, 10, 40],
  [8.5, 8, 10.5, 40.5],
  [9, 8.5, 11, 41],
  [9.5, 9, 11.5, 41.5],
  [10, 9.5, 12, 42],
]

const KIDS_SIZES: [number, number, number, number][] = [
  [4, 3.5, 4, 20],
  [5, 4.5, 5, 21],
  [6, 5.5, 6, 22],
  [7, 6.5, 7, 23],
  [8, 7.5, 8, 24],
  [9, 8.5, 9, 25],
  [10, 9.5, 10, 26],
  [11, 10.5, 11, 27],
  [12, 11.5, 12, 28],
]

const SYSTEM_LABELS: Record<System, string> = {
  IN: 'India',
  UK: 'UK',
  US: 'US',
  EU: 'EU',
}

const CATEGORY_LABELS: Record<Category, string> = {
  men: 'Men',
  women: 'Women',
  kids: 'Kids',
}

function formatSize(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(1)
}

export function ShoeSizeConvertTool() {
  const [settings, setSettings] = useToolSettings('shoe-size-convert', {
    category: 'men' as Category,
    system: 'US' as System,
  })

  const [input, setInput] = useState('')
  const [copiedKey, setCopiedKey] = useState<string | null>(null)

  const sizes = useMemo(() => {
    if (settings.category === 'men') return MEN_SIZES
    if (settings.category === 'women') return WOMEN_SIZES
    return KIDS_SIZES
  }, [settings.category])

  const results = useMemo(() => {
    const trimmed = input.trim()
    if (trimmed === '') return null

    const num = Number(trimmed)
    if (isNaN(num) || num < 0) {
      toast.error('Please enter a valid positive shoe size.')
      return null
    }

    // Find the closest matching row for the input size
    const idx = ['IN', 'UK', 'US', 'EU'].indexOf(settings.system)
    const row = sizes.find((s) => s[idx] === num)

    if (!row) {
      toast.error(`No ${SYSTEM_LABELS[settings.system]} size ${trimmed} found for ${CATEGORY_LABELS[settings.category]}.`)
      return null
    }

    return {
      IN: row[0],
      UK: row[1],
      US: row[2],
      EU: row[3],
    }
  }, [input, sizes, settings.system, settings.category])

  const handleCopy = (system: System) => {
    if (!results) return
    const value = formatSize(results[system])
    copyWithFeedback(`${value} ${SYSTEM_LABELS[system]}`)
    setCopiedKey(system)
    setTimeout(() => setCopiedKey(null), 1500)
  }

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All conversions happen locally in your browser. Nothing is uploaded." />

      <div className="space-y-2">
        <Label>Category</Label>
        <Select
          value={settings.category}
          onValueChange={(v) => setSettings({ category: v as Category })}
        >
          <SelectTrigger className="min-h-11 w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {(Object.keys(CATEGORY_LABELS) as Category[]).map((cat) => (
              <SelectItem key={cat} value={cat}>
                {CATEGORY_LABELS[cat]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label>System</Label>
          <Select
            value={settings.system}
            onValueChange={(v) => setSettings({ system: v as System })}
          >
            <SelectTrigger className="min-h-11 w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {(Object.keys(SYSTEM_LABELS) as System[]).map((sys) => (
                <SelectItem key={sys} value={sys}>
                  {SYSTEM_LABELS[sys]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="shoe-size-input">Your size</Label>
          <Input
            id="shoe-size-input"
            type="number"
            step="0.5"
            min="0"
            placeholder="e.g. 9"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            className="min-h-11"
          />
        </div>
      </div>

      {results && (
        <div className="rounded-lg border border-border p-4 space-y-3">
          <p className="text-sm font-medium text-muted-foreground">
            Equivalent sizes for {CATEGORY_LABELS[settings.category]}&apos;s {input} {SYSTEM_LABELS[settings.system]}:
          </p>
          {(Object.keys(SYSTEM_LABELS) as System[]).map((sys) => (
            <div
              key={sys}
              className="flex items-center justify-between gap-2"
            >
              <div>
                <p className="text-sm font-medium">{SYSTEM_LABELS[sys]}</p>
                <p className="text-2xl font-bold">{formatSize(results[sys])}</p>
              </div>
              <Button
                variant="outline"
                size="sm"
                className="min-h-11"
                onClick={() => handleCopy(sys)}
              >
                {copiedKey === sys ? (
                  <Check className="h-4 w-4" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
                <span className="ml-2">{copiedKey === sys ? 'Copied' : 'Copy'}</span>
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
