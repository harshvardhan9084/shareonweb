'use client'

// SMD Resistor Decoder — decodes 3-digit, 4-digit, and EIA-96 SMD resistor
// codes into ohms with tolerance, draws color bands, and shows nearest E-series
// values. Everything runs on-device with plain browser math.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { Copy, Trash2 } from 'lucide-react'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { format: '3digit' as '3digit' | '4digit' | 'eia96' }

const EIA96: Record<string, number> = {
  '01': 100, '02': 102, '03': 105, '04': 107, '05': 110, '06': 113, '07': 115,
  '08': 118, '09': 121, '10': 124, '11': 127, '12': 130, '13': 133, '14': 137,
  '15': 140, '16': 143, '17': 147, '18': 150, '19': 154, '20': 158, '21': 162,
  '22': 165, '23': 169, '24': 174, '25': 178, '26': 182, '27': 187, '28': 191,
  '29': 196, '30': 200, '31': 205, '32': 210, '33': 215, '34': 221, '35': 226,
  '36': 232, '37': 237, '38': 243, '39': 249, '40': 255, '41': 261, '42': 267,
  '43': 274, '44': 280, '45': 287, '46': 294, '47': 301, '48': 309, '49': 316,
  '50': 324, '51': 332, '52': 340, '53': 348, '54': 357, '55': 365, '56': 374,
  '57': 383, '58': 392, '59': 402, '60': 412, '61': 422, '62': 432, '63': 442,
  '64': 453, '65': 464, '66': 475, '67': 487, '68': 499, '69': 511, '70': 523,
  '71': 536, '72': 549, '73': 562, '74': 576, '75': 590, '76': 604, '77': 619,
  '78': 634, '79': 649, '80': 665, '81': 681, '82': 698, '83': 715, '84': 732,
  '85': 750, '86': 768, '87': 787, '88': 806, '89': 825, '90': 845, '91': 866,
  '92': 887, '93': 909, '94': 931, '95': 953, '96': 976
}

const EIA96_MULT: Record<string, number> = { A: 1, B: 10, C: 100, D: 1000, E: 10000, F: 100000 }
const EIA96_TOL: Record<string, string> = { A: '±1%', B: '±1%', C: '±1%', D: '±1%', E: '±1%', F: '±1%' }

const E12 = [1.0, 1.2, 1.5, 1.8, 2.2, 2.7, 3.3, 3.9, 4.7, 5.6, 6.8, 8.2]
const E24 = [1.0, 1.1, 1.2, 1.3, 1.5, 1.6, 1.8, 2.0, 2.2, 2.4, 2.7, 3.0, 3.3, 3.6, 3.9, 4.3, 4.7, 5.1, 5.6, 6.2, 6.8, 7.5, 8.2, 9.1]
const E96 = [1.00, 1.02, 1.05, 1.07, 1.10, 1.13, 1.15, 1.18, 1.21, 1.24, 1.27, 1.30, 1.33, 1.37, 1.40, 1.43, 1.47, 1.50, 1.54, 1.58, 1.62, 1.65, 1.69, 1.74, 1.78, 1.82, 1.87, 1.91, 1.96, 2.00, 2.05, 2.10, 2.15, 2.21, 2.26, 2.32, 2.37, 2.43, 2.49, 2.55, 2.61, 2.67, 2.74, 2.80, 2.87, 2.94, 3.01, 3.09, 3.16, 3.24, 3.32, 3.40, 3.48, 3.57, 3.65, 3.74, 3.83, 3.92, 4.02, 4.12, 4.22, 4.32, 4.42, 4.53, 4.64, 4.75, 4.87, 4.99, 5.11, 5.23, 5.36, 5.49, 5.62, 5.76, 5.90, 6.04, 6.19, 6.34, 6.49, 6.65, 6.81, 6.98, 7.15, 7.32, 7.50, 7.68, 7.87, 8.06, 8.25, 8.45, 8.66, 8.87, 9.09, 9.31, 9.53, 9.76]

const BAND_COLORS: Record<string, string> = {
  '0': 'black', '1': 'brown', '2': 'red', '3': 'orange', '4': 'yellow',
  '5': 'green', '6': 'blue', '7': 'violet', '8': 'gray', '9': 'white'
}

function formatOhms(ohms: number): string {
  if (ohms >= 1_000_000) return `${(ohms / 1_000_000).toFixed(2).replace(/\.?0+$/, '')} MΩ`
  if (ohms >= 1_000) return `${(ohms / 1_000).toFixed(2).replace(/\.?0+$/, '')} kΩ`
  return `${ohms} Ω`
}

function nearestE(value: number, series: number[]): string {
  const logValue = Math.log10(value)
  const exponent = Math.floor(logValue)
  const mantissa = value / Math.pow(10, exponent)
  const closest = series.reduce((best, cur) =>
    Math.abs(Math.log10(cur) - Math.log10(mantissa)) < Math.abs(Math.log10(best) - Math.log10(mantissa)) ? cur : best
  )
  return formatOhms(closest * Math.pow(10, exponent))
}

function decodeCode(code: string, format: string): { ohms: number; tolerance: string; bands: string[]; error?: string; suggestion?: string } | null {
  const c = code.trim().toUpperCase()
  if (!c) return null

  if (format === '3digit') {
    if (!/^\d{3}$/.test(c)) {
      const suggestion = c.length === 4 && /^\d{4}$/.test(c) ? 'Try 4-digit format.' : undefined
      return { ohms: 0, tolerance: '', bands: [], error: 'Needs exactly 3 digits (e.g. 472).', suggestion }
    }
    const digits = c.split('')
    const ohms = parseInt(digits[0] + digits[1], 10) * Math.pow(10, parseInt(digits[2], 10))
    return { ohms, tolerance: '±5%', bands: [digits[0], digits[1], digits[2], 'gold'] }
  }

  if (format === '4digit') {
    if (!/^\d{4}$/.test(c)) {
      const suggestion = c.length === 3 && /^\d{3}$/.test(c) ? 'Try 3-digit format.' : undefined
      return { ohms: 0, tolerance: '', bands: [], error: 'Needs exactly 4 digits (e.g. 4701).', suggestion }
    }
    const digits = c.split('')
    const ohms = parseInt(digits[0] + digits[1] + digits[2], 10) * Math.pow(10, parseInt(digits[3], 10))
    return { ohms, tolerance: '±1%', bands: [digits[0], digits[1], digits[2], digits[3], 'brown'] }
  }

  // EIA-96
  if (!/^\d{2}[A-F]$/.test(c)) {
    const suggestion = /^\d{3}$/.test(c) ? 'Try 3-digit format.' : /^\d{4}$/.test(c) ? 'Try 4-digit format.' : undefined
    return { ohms: 0, tolerance: '', bands: [], error: 'Needs 2 digits + 1 letter (e.g. 01A).', suggestion }
  }
  const num = c.slice(0, 2)
  const letter = c[2]
  if (!(num in EIA96)) {
    return { ohms: 0, tolerance: '', bands: [], error: `Unknown EIA-96 code ${num}.`, suggestion: undefined }
  }
  const ohms = EIA96[num] * EIA96_MULT[letter]
  const digits = String(ohms).split('')
  const bands = digits.slice(0, 3).map(d => BAND_COLORS[d])
  while (bands.length < 4) bands.push('black')
  bands.push('green')
  return { ohms, tolerance: EIA96_TOL[letter], bands }
}

function ColorBand({ color }: { color: string }) {
  const map: Record<string, string> = {
    black: 'bg-black', brown: 'bg-[#8B4513]', red: 'bg-red-600', orange: 'bg-orange-500',
    yellow: 'bg-yellow-400', green: 'bg-green-600', blue: 'bg-blue-600',
    violet: 'bg-purple-600', gray: 'bg-gray-400', white: 'bg-white border border-border',
    gold: 'bg-yellow-500', silver: 'bg-gray-300'
  }
  return <div className={`h-8 w-3 rounded-sm ${map[color] || 'bg-gray-200'}`} title={color} />
}

export function SmdResistorValueDecoderTool() {
  const [input, setInput] = useState('')
  const [results, setResults] = useState<Array<{ code: string; ohms: number; tolerance: string; bands: string[]; error?: string; suggestion?: string }>>([])
  const [settings, set] = useToolSettings('smd-resistor-value-decoder', DEFAULTS)

  const decode = useCallback(() => {
    const codes = input.split('\n').filter(s => s.trim())
    if (codes.length === 0) {
      toast.error('Paste or type at least one SMD code.')
      return
    }
    const decoded = codes.map(code => {
      const r = decodeCode(code, settings.format)
      return { code: code.trim(), ohms: r?.ohms ?? 0, tolerance: r?.tolerance ?? '', bands: r?.bands ?? [], error: r?.error, suggestion: r?.suggestion }
    })
    setResults(decoded)
  }, [input, settings.format])

  const clear = useCallback(() => {
    setInput('')
    setResults([])
  }, [])

  const copyResult = useCallback((code: string, ohms: number, tolerance: string) => {
    copyWithFeedback(`${code} = ${formatOhms(ohms)} ${tolerance}`)
  }, [])

  const sampleCodes = useMemo(() => ['472', '1001', '01A', '10C', '332'], [])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="All decoding happens in this tab — your codes never leave your device." />

      <div className="space-y-2">
        <Label htmlFor="format">Code format</Label>
        <Select value={settings.format} onValueChange={(v: string) => set({ format: v as '3digit' | '4digit' | 'eia96' })}>
          <SelectTrigger id="format" className="min-h-11 w-full sm:w-64">
            <span>{settings.format === '3digit' ? '3-digit (e.g. 472)' : settings.format === '4digit' ? '4-digit (e.g. 1001)' : 'EIA-96 (e.g. 01A)'}</span>
          </SelectTrigger>
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="codes">SMD codes (one per line)</Label>
        <Input
          id="codes"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="472\n1001\n01A"
          className="min-h-11 font-mono"
        />
        <div className="flex flex-wrap gap-2">
          {sampleCodes.map(c => (
            <Button key={c} variant="outline" size="sm" className="min-h-11 font-mono" onClick={() => setInput(prev => prev ? prev + '\n' + c : c)}>
              {c}
            </Button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={decode} className="min-h-11">Decode</Button>
        <Button variant="outline" onClick={clear} className="min-h-11">
          <Trash2 className="mr-2 h-4 w-4" /> Clear
        </Button>
      </div>

      {results.length > 0 && (
        <div className="space-y-4">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Code</TableHead>
                  <TableHead>Value</TableHead>
                  <TableHead>Tolerance</TableHead>
                  <TableHead>Bands</TableHead>
                  <TableHead>E12</TableHead>
                  <TableHead>E24</TableHead>
                  <TableHead>E96</TableHead>
                  <TableHead className="text-right">Copy</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {results.map((r, i) => (
                  <TableRow key={i}>
                    <TableCell className="font-mono font-medium">{r.code}</TableCell>
                    {r.error ? (
                      <TableCell colSpan={7}>
                        <div className="flex flex-col gap-1">
                          <Badge variant="destructive" className="w-fit">{r.error}</Badge>
                          {r.suggestion && <span className="text-sm text-muted-foreground">Suggested: {r.suggestion}</span>}
                        </div>
                      </TableCell>
                    ) : (
                      <>
                        <TableCell className="font-mono">{formatOhms(r.ohms)}</TableCell>
                        <TableCell>{r.tolerance}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-0.5">
                            <div className="h-8 w-10 rounded-sm bg-[#D2B48C] flex items-center justify-center gap-0.5 px-1">
                              {r.bands.map((b, j) => <ColorBand key={j} color={b} />)}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>{nearestE(r.ohms, E12)}</TableCell>
                        <TableCell>{nearestE(r.ohms, E24)}</TableCell>
                        <TableCell>{nearestE(r.ohms, E96)}</TableCell>
                        <TableCell className="text-right">
                          <Button variant="ghost" size="sm" className="min-h-11" onClick={() => copyResult(r.code, r.ohms, r.tolerance)}>
                            <Copy className="h-4 w-4" />
                          </Button>
                        </TableCell>
                      </>
                    )}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>
      )}
    </div>
  )
}
