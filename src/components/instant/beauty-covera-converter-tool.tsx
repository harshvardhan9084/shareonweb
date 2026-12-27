'use client'

// Foundation Shade Converter — maps a foundation shade across 20+ brands
// using undertone and depth matching. Runs entirely on-device.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { finish: 'all' }

const BRANDS = [
  'MAC', 'Fenty Beauty', 'NARS', 'Estée Lauder', 'Maybelline',
  'L’Oréal Paris', 'Clinique', 'Too Faced', 'Urban Decay', 'Tarte',
  'Make Up For Ever', 'Dior', 'Chanel', 'Giorgio Armani', 'IT Cosmetics',
  'Huda Beauty', 'Rare Beauty', 'Charlotte Tilbury', 'Pat McGrath', 'Bobbi Brown'
]

const SHADES = [
  { brand: 'MAC', name: 'NC15', undertone: 'warm', depth: 2 },
  { brand: 'MAC', name: 'NC25', undertone: 'warm', depth: 4 },
  { brand: 'MAC', name: 'NC35', undertone: 'warm', depth: 6 },
  { brand: 'MAC', name: 'NC42', undertone: 'warm', depth: 7 },
  { brand: 'MAC', name: 'NW15', undertone: 'cool', depth: 2 },
  { brand: 'MAC', name: 'NW25', undertone: 'cool', depth: 4 },
  { brand: 'MAC', name: 'NW35', undertone: 'cool', depth: 6 },
  { brand: 'MAC', name: 'NW43', undertone: 'cool', depth: 8 },
  { brand: 'MAC', name: 'C30', undertone: 'neutral', depth: 5 },
  { brand: 'MAC', name: 'C40', undertone: 'neutral', depth: 7 },
  { brand: 'Fenty Beauty', name: '100', undertone: 'cool', depth: 1 },
  { brand: 'Fenty Beauty', name: '150', undertone: 'warm', depth: 2 },
  { brand: 'Fenty Beauty', name: '220', undertone: 'neutral', depth: 4 },
  { brand: 'Fenty Beauty', name: '310', undertone: 'warm', depth: 6 },
  { brand: 'Fenty Beauty', name: '420', undertone: 'neutral', depth: 8 },
  { brand: 'NARS', name: 'Mont Blanc', undertone: 'cool', depth: 2 },
  { brand: 'NARS', name: 'Santa Fe', undertone: 'warm', depth: 4 },
  { brand: 'NARS', name: 'Syracuse', undertone: 'neutral', depth: 6 },
  { brand: 'NARS', name: 'Macao', undertone: 'warm', depth: 8 },
  { brand: 'Estée Lauder', name: '1N1 Ivory Nude', undertone: 'neutral', depth: 2 },
  { brand: 'Estée Lauder', name: '2W1 Warm Sand', undertone: 'warm', depth: 3 },
  { brand: 'Estée Lauder', name: '3N2 Wheat', undertone: 'neutral', depth: 5 },
  { brand: 'Estée Lauder', name: '4W3 Toffee', undertone: 'warm', depth: 7 },
  { brand: 'Maybelline', name: '110 Porcelain', undertone: 'cool', depth: 1 },
  { brand: 'Maybelline', name: '128 Warm Nude', undertone: 'warm', depth: 3 },
  { brand: 'Maybelline', name: '220 Natural Beige', undertone: 'neutral', depth: 5 },
  { brand: 'Maybelline', name: '330 Toffee', undertone: 'warm', depth: 7 },
  { brand: 'L’Oréal Paris', name: 'W1 Ivory', undertone: 'warm', depth: 1 },
  { brand: 'L’Oréal Paris', name: 'N2 Nude', undertone: 'neutral', depth: 2 },
  { brand: 'L’Oréal Paris', name: 'W4 Golden Beige', undertone: 'warm', depth: 4 },
  { brand: 'L’Oréal Paris', name: 'C5 Cocoa', undertone: 'cool', depth: 7 },
  { brand: 'Clinique', name: '01 Ivory', undertone: 'cool', depth: 1 },
  { brand: 'Clinique', name: '04 Cream Chamois', undertone: 'neutral', depth: 3 },
  { brand: 'Clinique', name: '07 Golden Neutral', undertone: 'warm', depth: 5 },
  { brand: 'Clinique', name: '10 Amber', undertone: 'warm', depth: 7 },
  { brand: 'Too Faced', name: 'Swan', undertone: 'cool', depth: 1 },
  { brand: 'Too Faced', name: 'Warm Nude', undertone: 'warm', depth: 3 },
  { brand: 'Too Faced', name: 'Golden Beige', undertone: 'neutral', depth: 5 },
  { brand: 'Too Faced', name: 'Caramel', undertone: 'warm', depth: 7 },
  { brand: 'Urban Decay', name: '10.0', undertone: 'cool', depth: 1 },
  { brand: 'Urban Decay', name: '20.0', undertone: 'neutral', depth: 3 },
  { brand: 'Urban Decay', name: '30.0', undertone: 'warm', depth: 5 },
  { brand: 'Urban Decay', name: '40.0', undertone: 'neutral', depth: 7 },
  { brand: 'Tarte', name: 'Fair Beige', undertone: 'neutral', depth: 2 },
  { brand: 'Tarte', name: 'Light Sand', undertone: 'warm', depth: 3 },
  { brand: 'Tarte', name: 'Medium Honey', undertone: 'warm', depth: 5 },
  { brand: 'Tarte', name: 'Deep', undertone: 'cool', depth: 8 },
  { brand: 'Make Up For Ever', name: 'Y215', undertone: 'warm', depth: 2 },
  { brand: 'Make Up For Ever', name: 'R230', undertone: 'cool', depth: 4 },
  { brand: 'Make Up For Ever', name: 'Y355', undertone: 'warm', depth: 6 },
  { brand: 'Make Up For Ever', name: 'R420', undertone: 'cool', depth: 8 },
  { brand: 'Dior', name: '0N Neutral', undertone: 'neutral', depth: 1 },
  { brand: 'Dior', name: '1W Warm', undertone: 'warm', depth: 2 },
  { brand: 'Dior', name: '2N Neutral', undertone: 'neutral', depth: 4 },
  { brand: 'Dior', name: '4W Warm', undertone: 'warm', depth: 7 },
  { brand: 'Chanel', name: '10 Beige', undertone: 'neutral', depth: 2 },
  { brand: 'Chanel', name: '20 Clair', undertone: 'cool', depth: 3 },
  { brand: 'Chanel', name: '30 Sable', undertone: 'warm', depth: 5 },
  { brand: 'Chanel', name: '50 Ambre', undertone: 'warm', depth: 8 },
  { brand: 'Giorgio Armani', name: '2 Ivory', undertone: 'neutral', depth: 2 },
  { brand: 'Giorgio Armani', name: '4 Warm Beige', undertone: 'warm', depth: 4 },
  { brand: 'Giorgio Armani', name: '6 Sand', undertone: 'neutral', depth: 6 },
  { brand: 'Giorgio Armani', name: '8 Amber', undertone: 'warm', depth: 8 },
  { brand: 'IT Cosmetics', name: 'Fair', undertone: 'cool', depth: 1 },
  { brand: 'IT Cosmetics', name: 'Light Warm', undertone: 'warm', depth: 3 },
  { brand: 'IT Cosmetics', name: 'Medium Neutral', undertone: 'neutral', depth: 5 },
  { brand: 'IT Cosmetics', name: 'Tan', undertone: 'warm', depth: 7 },
  { brand: 'Huda Beauty', name: '100B', undertone: 'warm', depth: 1 },
  { brand: 'Huda Beauty', name: '210N', undertone: 'neutral', depth: 4 },
  { brand: 'Huda Beauty', name: '320W', undertone: 'warm', depth: 6 },
  { brand: 'Huda Beauty', name: '450C', undertone: 'cool', depth: 8 },
  { brand: 'Rare Beauty', name: '100W', undertone: 'warm', depth: 1 },
  { brand: 'Rare Beauty', name: '200N', undertone: 'neutral', depth: 3 },
  { brand: 'Rare Beauty', name: '300W', undertone: 'warm', depth: 5 },
  { brand: 'Rare Beauty', name: '400C', undertone: 'cool', depth: 7 },
  { brand: 'Charlotte Tilbury', name: '1 Fair', undertone: 'cool', depth: 1 },
  { brand: 'Charlotte Tilbury', name: '2 Light', undertone: 'neutral', depth: 2 },
  { brand: 'Charlotte Tilbury', name: '5 Medium', undertone: 'warm', depth: 5 },
  { brand: 'Charlotte Tilbury', name: '8 Deep', undertone: 'neutral', depth: 8 },
  { brand: 'Pat McGrath', name: 'Light 1', undertone: 'cool', depth: 1 },
  { brand: 'Pat McGrath', name: 'Light Medium 3', undertone: 'warm', depth: 3 },
  { brand: 'Pat McGrath', name: 'Medium Deep 6', undertone: 'neutral', depth: 6 },
  { brand: 'Pat McGrath', name: 'Deep 9', undertone: 'warm', depth: 9 },
  { brand: 'Bobbi Brown', name: 'Porcelain', undertone: 'cool', depth: 1 },
  { brand: 'Bobbi Brown', name: 'Warm Ivory', undertone: 'warm', depth: 2 },
  { brand: 'Bobbi Brown', name: 'Natural', undertone: 'neutral', depth: 4 },
  { brand: 'Bobbi Brown', name: 'Golden', undertone: 'warm', depth: 6 },
  { brand: 'Bobbi Brown', name: 'Mahogany', undertone: 'neutral', depth: 9 }
]

const FINISHES = ['all', 'matte', 'dewy', 'natural']

const FINISH_MAP: Record<string, string[]> = {
  'MAC': ['matte', 'natural'],
  'Fenty Beauty': ['matte', 'dewy'],
  'NARS': ['natural', 'dewy'],
  'Estée Lauder': ['matte', 'natural'],
  'Maybelline': ['matte', 'dewy'],
  'L’Oréal Paris': ['natural', 'dewy'],
  'Clinique': ['natural', 'matte'],
  'Too Faced': ['dewy', 'natural'],
  'Urban Decay': ['matte', 'natural'],
  'Tarte': ['matte', 'dewy'],
  'Make Up For Ever': ['matte', 'natural'],
  'Dior': ['natural', 'dewy'],
  'Chanel': ['natural', 'matte'],
  'Giorgio Armani': ['matte', 'dewy'],
  'IT Cosmetics': ['natural', 'matte'],
  'Huda Beauty': ['matte', 'dewy'],
  'Rare Beauty': ['dewy', 'natural'],
  'Charlotte Tilbury': ['natural', 'dewy'],
  'Pat McGrath': ['matte', 'natural'],
  'Bobbi Brown': ['natural', 'matte']
}

function findShade(input: string, brand: string) {
  const normalized = input.trim().toLowerCase()
  const brandShades = SHADES.filter((s) => s.brand === brand)
  const exact = brandShades.find((s) => s.name.toLowerCase() === normalized)
  if (exact) return exact
  const partial = brandShades.find((s) => s.name.toLowerCase().includes(normalized) || normalized.includes(s.name.toLowerCase()))
  if (partial) return partial
  return null
}

function matchShades(source: { undertone: string; depth: number }) {
  return SHADES
    .filter((s) => s.undertone === source.undertone)
    .map((s) => ({
      ...s,
      confidence: Math.max(0, Math.round(100 - Math.abs(s.depth - source.depth) * 12))
    }))
    .sort((a, b) => b.confidence - a.confidence)
    .slice(0, 3)
}

export function BeautyCoveraConverterTool() {
  const [brand, setBrand] = useState('MAC')
  const [input, setInput] = useState('')
  const [sourceShade, setSourceShade] = useState<{ undertone: string; depth: number; name: string } | null>(null)
  const [results, setResults] = useState<Record<string, { name: string; confidence: number }[]>>({})
  const [settings, set] = useToolSettings('beauty-covera-converter', DEFAULTS)

  const run = useCallback(() => {
    if (!input.trim()) {
      toast.error('Enter a shade name first.')
      return
    }
    const shade = findShade(input, brand)
    if (!shade) {
      toast.error('Could not find that shade in the selected brand. Try another name.')
      setSourceShade(null)
      setResults({})
      return
    }
    setSourceShade(shade)
    const matches = matchShades(shade)
    const grouped: Record<string, { name: string; confidence: number }[]> = {}
    for (const m of matches) {
      if (!grouped[m.brand]) grouped[m.brand] = []
      grouped[m.brand].push({ name: m.name, confidence: m.confidence })
    }
    setResults(grouped)
  }, [input, brand])

  const filteredResults = useMemo(() => {
    if (settings.finish === 'all') return results
    const filtered: Record<string, { name: string; confidence: number }[]> = {}
    for (const [b, shades] of Object.entries(results)) {
      if (FINISH_MAP[b]?.includes(settings.finish)) {
        filtered[b] = shades
      }
    }
    return filtered
  }, [results, settings.finish])

  const copySummary = useCallback(() => {
    if (!sourceShade || Object.keys(filteredResults).length === 0) return
    const lines = [`Foundation shade match for ${sourceShade.name} (${brand})`]
    for (const [b, shades] of Object.entries(filteredResults)) {
      const best = shades[0]
      if (best) lines.push(`${b}: ${best.name} (${best.confidence}% confidence)`)
    }
    copyWithFeedback(lines.join('\n'))
  }, [sourceShade, filteredResults, brand])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Your shade data stays on this device — nothing is uploaded." />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="brand-select">Current brand</Label>
          <Select value={brand} onValueChange={setBrand}>
            <SelectTrigger id="brand-select" className="min-h-11">
              <SelectValue placeholder="Select brand" />
            </SelectTrigger>
            <SelectContent>
              {BRANDS.map((b) => (
                <SelectItem key={b} value={b}>{b}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="shade-input">Current shade</Label>
          <Input
            id="shade-input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="e.g. NC25 or Ivory Nude"
            className="min-h-11"
          />
        </div>
      </div>
      <div className="flex flex-wrap gap-3">
        <Button onClick={run} className="min-h-11">Find matches</Button>
        {sourceShade && Object.keys(filteredResults).length > 0 && (
          <Button variant="outline" onClick={copySummary} className="min-h-11">Copy summary</Button>
        )}
      </div>
      <div className="space-y-2">
        <Label htmlFor="finish-select">Finish filter</Label>
        <Select value={settings.finish} onValueChange={(v) => set({ finish: v })}>
          <SelectTrigger id="finish-select" className="min-h-11 w-full sm:w-48">
            <SelectValue placeholder="All finishes" />
          </SelectTrigger>
          <SelectContent>
            {FINISHES.map((f) => (
              <SelectItem key={f} value={f}>{f === 'all' ? 'All finishes' : f}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      {sourceShade && (
        <div className="rounded-lg border bg-background p-4">
          <p className="text-sm text-muted-foreground">You entered</p>
          <p className="font-medium">{sourceShade.name} <span className="text-muted-foreground">({brand})</span></p>
          <div className="mt-2 flex gap-2">
            <Badge variant="secondary" className="capitalize">{sourceShade.undertone} undertone</Badge>
            <Badge variant="secondary">Depth {sourceShade.depth}/10</Badge>
          </div>
        </div>
      )}
      {Object.keys(filteredResults).length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-left">
                <th className="pb-2 pr-4 font-medium">Brand</th>
                <th className="pb-2 pr-4 font-medium">Closest shade</th>
                <th className="pb-2 font-medium">Confidence</th>
              </tr>
            </thead>
            <tbody>
              {Object.entries(filteredResults).map(([b, shades]) => (
                <tr key={b} className="border-b last:border-0">
                  <td className="py-2 pr-4 font-medium">{b}</td>
                  <td className="py-2 pr-4">{shades[0]?.name}</td>
                  <td className="py-2">
                    <Badge variant="outline">{shades[0]?.confidence}%</Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
