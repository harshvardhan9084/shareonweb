'use client'

// Ring Size Converter — converts ring sizes between US, UK, EU, JP and AU
// standards from any known size or a raw circumference in millimeters.
// Everything runs locally in the browser with a static reference table.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

// Reference table: each entry maps a standard size to its circumference in mm.
// Sizes are listed in ascending circumference order per system.
const US_SIZES: [string, number][] = [
  ['3', 44.2], ['3.5', 45.5], ['4', 46.8], ['4.5', 48.0], ['5', 49.3],
  ['5.5', 50.6], ['6', 51.9], ['6.5', 53.1], ['7', 54.4], ['7.5', 55.7],
  ['8', 57.0], ['8.5', 58.3], ['9', 59.5], ['9.5', 60.8], ['10', 62.1],
  ['10.5', 63.4], ['11', 64.6], ['11.5', 65.9], ['12', 67.2], ['12.5', 68.5],
  ['13', 69.7], ['13.5', 71.0], ['14', 72.3], ['14.5', 73.6], ['15', 74.8],
]

const UK_SIZES: [string, number][] = [
  ['F', 44.2], ['G', 46.8], ['H', 48.0], ['I', 49.3], ['J', 50.6],
  ['K', 51.9], ['L', 53.1], ['M', 54.4], ['N', 55.7], ['O', 57.0],
  ['P', 58.3], ['Q', 59.5], ['R', 60.8], ['S', 62.1], ['T', 63.4],
  ['U', 64.6], ['V', 65.9], ['W', 67.2], ['X', 68.5], ['Y', 69.7],
  ['Z', 71.0],
]

const EU_SIZES: [string, number][] = [
  ['44', 44.2], ['45', 45.5], ['46', 46.8], ['47', 48.0], ['48', 49.3],
  ['49', 50.6], ['50', 51.9], ['51', 53.1], ['52', 54.4], ['53', 55.7],
  ['54', 57.0], ['55', 58.3], ['56', 59.5], ['57', 60.8], ['58', 62.1],
  ['59', 63.4], ['60', 64.6], ['61', 65.9], ['62', 67.2], ['63', 68.5],
  ['64', 69.7], ['65', 71.0], ['66', 72.3], ['67', 73.6], ['68', 74.8],
]

const JP_SIZES: [string, number][] = [
  ['1', 44.2], ['2', 45.5], ['3', 46.8], ['4', 48.0], ['5', 49.3],
  ['6', 50.6], ['7', 51.9], ['8', 53.1], ['9', 54.4], ['10', 55.7],
  ['11', 57.0], ['12', 58.3], ['13', 59.5], ['14', 60.8], ['15', 62.1],
  ['16', 63.4], ['17', 64.6], ['18', 65.9], ['19', 67.2], ['20', 68.5],
  ['21', 69.7], ['22', 71.0], ['23', 72.3], ['24', 73.6], ['25', 74.8],
]

const AU_SIZES: [string, number][] = [
  ['A', 44.2], ['B', 45.5], ['C', 46.8], ['D', 48.0], ['E', 49.3],
  ['F', 50.6], ['G', 51.9], ['H', 53.1], ['I', 54.4], ['J', 55.7],
  ['K', 57.0], ['L', 58.3], ['M', 59.5], ['N', 60.8], ['O', 62.1],
  ['P', 63.4], ['Q', 64.6], ['R', 65.9], ['S', 67.2], ['T', 68.5],
  ['U', 69.7], ['V', 71.0], ['W', 72.3], ['X', 73.6], ['Y', 74.8],
]

const SYSTEMS: Record<string, [string, number][]> = {
  US: US_SIZES,
  UK: UK_SIZES,
  EU: EU_SIZES,
  JP: JP_SIZES,
  AU: AU_SIZES,
}

const DEFAULTS = { system: 'US' }

function findNearestSize(circumference: number, system: [string, number][]): [string, number] {
  let best: [string, number] = system[0]
  let bestDiff = Infinity
  for (const entry of system) {
    const diff = Math.abs(entry[1] - circumference)
    if (diff < bestDiff) {
      bestDiff = diff
      best = entry
    }
  }
  return best
}

export function RingSizeConvertTool() {
  const [input, setInput] = useState('')
  const [settings, set] = useToolSettings('ring-size-convert', DEFAULTS)

  const inputCirc = useMemo(() => {
    const trimmed = input.trim()
    if (!trimmed) return null
    const num = parseFloat(trimmed)
    if (Number.isNaN(num) || num < 30 || num > 90) return null
    return num
  }, [input])

  const results = useMemo(() => {
    if (inputCirc === null) return null
    let circ = inputCirc
    if (settings.system !== 'mm') {
      const table = SYSTEMS[settings.system]
      const match = table.find(([size]) => size.toLowerCase() === input.trim().toLowerCase())
      if (!match) return null
      circ = match[1]
    }
    const out: Record<string, string> = {}
    for (const [name, table] of Object.entries(SYSTEMS)) {
      const [size] = findNearestSize(circ, table)
      out[name] = size
    }
    out.mm = circ.toFixed(1)
    return out
  }, [input, inputCirc, settings.system])

  const handleConvert = useCallback(() => {
    if (!input.trim()) {
      toast.error('Enter a ring size or circumference first.')
      return
    }
    if (inputCirc === null) {
      toast.error('Please enter a valid size or a circumference between 30 and 90 mm.')
      return
    }
    if (settings.system !== 'mm' && results === null) {
      toast.error('That size is not in the selected system. Try another standard or use mm.')
      return
    }
    if (results) {
      toast.success('Conversion complete — sizes shown below.')
    }
  }, [input, inputCirc, results, settings.system])

  const clear = useCallback(() => {
    setInput('')
    toast.success('Cleared.')
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All conversions happen locally in your browser. Nothing is sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="ring-input">Your size or circumference</Label>
        <Input
          id="ring-input"
          type="text"
          inputMode="decimal"
          placeholder="e.g. 7 or 54.4"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          className="min-h-11"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="ring-system">Input standard</Label>
        <Select value={settings.system} onValueChange={(v) => set({ system: v })}>
          <SelectTrigger id="ring-system" className="min-h-11 w-full sm:w-48">
            <SelectValue placeholder="Select system" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="US">US</SelectItem>
            <SelectItem value="UK">UK</SelectItem>
            <SelectItem value="EU">EU</SelectItem>
            <SelectItem value="JP">Japan</SelectItem>
            <SelectItem value="AU">Australia</SelectItem>
            <SelectItem value="mm">Circumference (mm)</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <Button onClick={handleConvert} className="min-h-11 w-full sm:w-auto">
        Convert
      </Button>

      {results && (
        <div className="grid gap-2 sm:grid-cols-2">
          {Object.entries(results).map(([system, size]) => (
            <div key={system} className="flex items-center gap-2 rounded-md border bg-background p-3">
              <span className="text-sm text-muted-foreground w-16">{system}</span>
              <code className="flex-1 text-base font-semibold">{size}</code>
              <Button
                variant="outline"
                size="sm"
                className="min-h-11"
                onClick={() => copyWithFeedback(`${system}: ${size}`)}
              >
                Copy
              </Button>
            </div>
          ))}
        </div>
      )}

      <TwoStepClear
        question="Clear input?"
        onErase={clear}
        trigger={<Button variant="outline">Clear input</Button>}
      />
    </div>
  )
}