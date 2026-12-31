'use client'

// PCB Drill Size Converter — converts between number, fraction, millimeter, and
// letter drill sizes, computes pad diameter from annular ring, and checks
// component lead fit. All math happens in this tab.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'

// Number drill sizes (#97–#1) in inches
const NUMBER_DRILLS: Record<number, number> = {
  97: 0.0059, 96: 0.0063, 95: 0.0067, 94: 0.0071, 93: 0.0075,
  92: 0.0079, 91: 0.0083, 90: 0.0087, 89: 0.0091, 88: 0.0095,
  87: 0.0098, 86: 0.0102, 85: 0.0105, 84: 0.0109, 83: 0.0112,
  82: 0.0116, 81: 0.0119, 80: 0.0135, 79: 0.0145, 78: 0.0160,
  77: 0.0180, 76: 0.0200, 75: 0.0210, 74: 0.0225, 73: 0.0240,
  72: 0.0250, 71: 0.0260, 70: 0.0280, 69: 0.0292, 68: 0.0310,
  67: 0.0320, 66: 0.0330, 65: 0.0350, 64: 0.0360, 63: 0.0370,
  62: 0.0380, 61: 0.0390, 60: 0.0400, 59: 0.0410, 58: 0.0420,
  57: 0.0430, 56: 0.0465, 55: 0.0520, 54: 0.0550, 53: 0.0595,
  52: 0.0635, 51: 0.0670, 50: 0.0700, 49: 0.0730, 48: 0.0760,
  47: 0.0785, 46: 0.0810, 45: 0.0820, 44: 0.0860, 43: 0.0890,
  42: 0.0935, 41: 0.0960, 40: 0.0980, 39: 0.0995, 38: 0.1015,
  37: 0.1040, 36: 0.1065, 35: 0.1100, 34: 0.1110, 33: 0.1130,
  32: 0.1160, 31: 0.1200, 30: 0.1285, 29: 0.1360, 28: 0.1405,
  27: 0.1440, 26: 0.1470, 25: 0.1495, 24: 0.1520, 23: 0.1540,
  22: 0.1570, 21: 0.1590, 20: 0.1610, 19: 0.1660, 18: 0.1695,
  17: 0.1730, 16: 0.1770, 15: 0.1800, 14: 0.1820, 13: 0.1850,
  12: 0.1890, 11: 0.1910, 10: 0.1935, 9: 0.1960, 8: 0.1990,
  7: 0.2010, 6: 0.2040, 5: 0.2055, 4: 0.2090, 3: 0.2130,
  2: 0.2210, 1: 0.2280
}

// Letter drill sizes (A–Z) in inches
const LETTER_DRILLS: Record<string, number> = {
  'A': 0.2340, 'B': 0.2380, 'C': 0.2420, 'D': 0.2460, 'E': 0.2500,
  'F': 0.2570, 'G': 0.2610, 'H': 0.2660, 'I': 0.2720, 'J': 0.2770,
  'K': 0.2810, 'L': 0.2900, 'M': 0.2950, 'N': 0.3020, 'O': 0.3160,
  'P': 0.3230, 'Q': 0.3320, 'R': 0.3390, 'S': 0.3480, 'T': 0.3580,
  'U': 0.3680, 'V': 0.3770, 'W': 0.3860, 'X': 0.3970, 'Y': 0.4040,
  'Z': 0.4130
}

const FRACTIONS: { label: string; inches: number }[] = [
  { label: '1/64', inches: 0.015625 },
  { label: '1/32', inches: 0.03125 },
  { label: '3/64', inches: 0.046875 },
  { label: '1/16', inches: 0.0625 },
  { label: '5/64', inches: 0.078125 },
  { label: '3/32', inches: 0.09375 },
  { label: '7/64', inches: 0.109375 },
  { label: '1/8', inches: 0.125 },
  { label: '9/64', inches: 0.140625 },
  { label: '5/32', inches: 0.15625 },
  { label: '11/64', inches: 0.171875 },
  { label: '3/16', inches: 0.1875 },
  { label: '13/64', inches: 0.203125 },
  { label: '7/32', inches: 0.21875 },
  { label: '15/64', inches: 0.234375 },
  { label: '1/4', inches: 0.25 },
  { label: '5/16', inches: 0.3125 },
  { label: '3/8', inches: 0.375 },
  { label: '7/16', inches: 0.4375 },
  { label: '1/2', inches: 0.5 },
  { label: '9/16', inches: 0.5625 },
  { label: '5/8', inches: 0.625 },
  { label: '11/16', inches: 0.6875 },
  { label: '3/4', inches: 0.75 },
  { label: '13/16', inches: 0.8125 },
  { label: '7/8', inches: 0.875 },
  { label: '15/16', inches: 0.9375 },
  { label: '1', inches: 1.0 }
]

function parseDrillSize(input: string): number | null {
  const trimmed = input.trim().toUpperCase()
  if (!trimmed) return null

  // Letter A–Z
  if (/^[A-Z]$/.test(trimmed)) {
    return LETTER_DRILLS[trimmed] ?? null
  }

  // Number #60
  const numMatch = trimmed.match(/^#(\d{1,2})$/)
  if (numMatch) {
    const n = parseInt(numMatch[1], 10)
    return NUMBER_DRILLS[n] ?? null
  }

  // Fraction 1/16
  const fracMatch = trimmed.match(/^(\d+)\/(\d+)(?:"|in)?$/)
  if (fracMatch) {
    const num = parseInt(fracMatch[1], 10)
    const den = parseInt(fracMatch[2], 10)
    if (den === 0) return null
    return num / den
  }

  // Millimeter 0.8 mm
  const mmMatch = trimmed.match(/^([\d.]+)\s*mm$/)
  if (mmMatch) {
    return parseFloat(mmMatch[1]) / 25.4
  }

  // Decimal inches like 0.04 or 0.04"
  const inchMatch = trimmed.match(/^([\d.]+)(?:"|in)?$/)
  if (inchMatch) {
    return parseFloat(inchMatch[1])
  }

  return null
}

function formatMillimeters(inches: number): string {
  return (inches * 25.4).toFixed(3) + ' mm'
}

function findNearestNumber(inches: number): { label: string; diff: number } {
  let best = { label: '—', diff: Infinity }
  for (const [num, size] of Object.entries(NUMBER_DRILLS)) {
    const diff = Math.abs(size - inches)
    if (diff < best.diff) best = { label: '#' + num, diff }
  }
  return best
}

function findNearestFraction(inches: number): { label: string; diff: number } {
  let best = { label: '—', diff: Infinity }
  for (const f of FRACTIONS) {
    const diff = Math.abs(f.inches - inches)
    if (diff < best.diff) best = { label: f.label + '"', diff }
  }
  return best
}

function findNearestLetter(inches: number): { label: string; diff: number } {
  let best = { label: '—', diff: Infinity }
  for (const [letter, size] of Object.entries(LETTER_DRILLS)) {
    const diff = Math.abs(size - inches)
    if (diff < best.diff) best = { label: letter, diff }
  }
  return best
}

const DEFAULTS = { annularRing: '0.3' }

export function PcbHoleSizeConverterTool() {
  const [input, setInput] = useState('')
  const [annularRing, setAnnularRing] = useState(DEFAULTS.annularRing)

  const result = useMemo(() => {
    const inches = parseDrillSize(input)
    if (inches === null) return null

    const nearestNumber = findNearestNumber(inches)
    const nearestFraction = findNearestFraction(inches)
    const nearestLetter = findNearestLetter(inches)

    const ringMm = parseFloat(annularRing)
    const padMm = isNaN(ringMm) ? null : inches * 25.4 + 2 * ringMm

    const leadFit = inches * 25.4 >= 0.5 && inches * 25.4 <= 0.8

    return { inches, nearestNumber, nearestFraction, nearestLetter, padMm, leadFit }
  }, [input, annularRing])

  const copyRow = useCallback(() => {
    if (!result) return
    const row = [
      `Input: ${input}`,
      `Inches: ${result.inches.toFixed(4)}"`,
      `Millimeters: ${formatMillimeters(result.inches)}`,
      `Nearest number: ${result.nearestNumber.label}`,
      `Nearest fraction: ${result.nearestFraction.label}`,
      `Nearest letter: ${result.nearestLetter.label}`,
      `Pad diameter (${annularRing} mm ring): ${result.padMm !== null ? result.padMm.toFixed(3) + ' mm' : '—'}`,
      `Component lead fit: ${result.leadFit ? 'Yes' : 'No'}`
    ].join('\n')
    void copyWithFeedback(row)
  }, [result, input, annularRing])

  const handleConvert = useCallback(() => {
    if (!input.trim()) {
      toast.error('Enter a drill size first.')
      return
    }
    if (!result) {
      toast.error('Could not parse that size. Try #60, 1/16, 0.8 mm, or D.')
    }
  }, [input, result])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab — nothing is sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="drill-input">Drill size</Label>
        <Input
          id="drill-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="e.g. #60, 1/16, 0.8 mm, or D"
          className="min-h-11"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="annular-ring">Annular ring (mm)</Label>
        <Input
          id="annular-ring"
          type="number"
          min="0"
          step="0.05"
          value={annularRing}
          onChange={(e) => setAnnularRing(e.target.value)}
          className="min-h-11"
        />
      </div>

      <Button onClick={handleConvert} className="min-h-11 w-full sm:w-auto">
        Convert
      </Button>

      {result && (
        <div className="space-y-3 rounded-lg border border-border bg-background p-4">
          <div className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-3">
            <div>
              <p className="text-muted-foreground">Inches</p>
              <p className="font-medium">{result.inches.toFixed(4)}"</p>
            </div>
            <div>
              <p className="text-muted-foreground">Millimeters</p>
              <p className="font-medium">{formatMillimeters(result.inches)}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Nearest number</p>
              <p className="font-medium">{result.nearestNumber.label}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Nearest fraction</p>
              <p className="font-medium">{result.nearestFraction.label}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Nearest letter</p>
              <p className="font-medium">{result.nearestLetter.label}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Pad diameter</p>
              <p className="font-medium">{result.padMm !== null ? result.padMm.toFixed(3) + ' mm' : '—'}</p>
            </div>
          </div>

          <div className={`rounded-md px-3 py-2 text-sm ${result.leadFit ? 'bg-green-50 text-green-800' : 'bg-muted text-muted-foreground'}`}>
            {result.leadFit
              ? '✓ This hole fits a typical component lead (0.5–0.8 mm).'
              : 'This hole is outside the typical component lead range (0.5–0.8 mm).'}
          </div>

          <Button variant="outline" size="sm" className="min-h-11" onClick={copyRow}>
            Copy row
          </Button>
        </div>
      )}
    </div>
  )
}
