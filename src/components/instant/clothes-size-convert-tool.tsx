'use client'

// Clothing Size Converter — converts clothing sizes across US, UK, EU, and
// international standards for tops, bottoms, and dresses. All computations
// happen locally in the browser; no data is ever sent anywhere.

import { useCallback, useMemo, useState } from 'react'
import { ArrowRightLeft, Copy, Download } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

// Size lookup tables: each standard maps to body measurements (chest/bust,
// waist, hip in inches) and equivalent sizes in other standards.
const TOP_SIZES = [
  { us: 'XS', uk: '6', eu: '34', intl: 'XS', chest: 32, waist: 25, hip: 35 },
  { us: 'S', uk: '8', eu: '36', intl: 'S', chest: 34, waist: 27, hip: 37 },
  { us: 'M', uk: '10', eu: '38', intl: 'M', chest: 36, waist: 29, hip: 39 },
  { us: 'L', uk: '12', eu: '40', intl: 'L', chest: 38, waist: 31, hip: 41 },
  { us: 'XL', uk: '14', eu: '42', intl: 'XL', chest: 40, waist: 33, hip: 43 },
  { us: 'XXL', uk: '16', eu: '44', intl: 'XXL', chest: 42, waist: 35, hip: 45 },
]

const BOTTOM_SIZES = [
  { us: '24', uk: '6', eu: '34', intl: 'XXS', waist: 24, hip: 34 },
  { us: '26', uk: '8', eu: '36', intl: 'XS', waist: 26, hip: 36 },
  { us: '28', uk: '10', eu: '38', intl: 'S', waist: 28, hip: 38 },
  { us: '30', uk: '12', eu: '40', intl: 'M', waist: 30, hip: 40 },
  { us: '32', uk: '14', eu: '42', intl: 'L', waist: 32, hip: 42 },
  { us: '34', uk: '16', eu: '44', intl: 'XL', waist: 34, hip: 44 },
]

const DRESS_SIZES = [
  { us: '2', uk: '6', eu: '34', intl: 'XS', bust: 32, waist: 25, hip: 35 },
  { us: '4', uk: '8', eu: '36', intl: 'S', bust: 34, waist: 27, hip: 37 },
  { us: '6', uk: '10', eu: '38', intl: 'M', bust: 36, waist: 29, hip: 39 },
  { us: '8', uk: '12', eu: '40', intl: 'L', bust: 38, waist: 31, hip: 41 },
  { us: '10', uk: '14', eu: '42', intl: 'XL', bust: 40, waist: 33, hip: 43 },
]

export function ClothesSizeConvertTool() {
  const [settings, setSettings] = useToolSettings('clothes-size-convert', {
    garment: 'top',
    standard: 'us',
    size: '',
  })

  const [garment, setGarment] = useState(settings.garment)
  const [standard, setStandard] = useState(settings.standard)
  const [size, setSize] = useState(settings.size)

  const sizeTable = useMemo(() => {
    if (garment === 'bottom') return BOTTOM_SIZES
    if (garment === 'dress') return DRESS_SIZES
    return TOP_SIZES
  }, [garment])

  const standards = ['us', 'uk', 'eu', 'intl'] as const

  const findMatch = useCallback(() => {
    const trimmed = size.trim()
    if (!trimmed) {
      toast.error('Enter a size first.')
      return null
    }
    const normalized = trimmed.toUpperCase().replace(/\s+/g, '')
    const match = sizeTable.find(
      (row) => row[standard as keyof typeof row].toString().toUpperCase().replace(/\s+/g, '') === normalized
    )
    if (!match) {
      toast.error('No matching size found for that standard.')
      return null
    }
    return match
  }, [size, standard, sizeTable])

  const result = findMatch()

  const downloadCsv = useCallback(() => {
    if (!result) return
    const header = 'Standard,Size,Chest/Bust (in),Waist (in),Hip (in)\n'
    const rows = standards
      .map((s) => `${s.toUpperCase()},${result[s as keyof typeof result]},${result.chest ?? result.bust ?? '—'},${result.waist},${result.hip}`)
      .join('\n')
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8' })
    downloadBlob(blob, safeFilename('clothing-size-conversion.csv'))
  }, [result])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your sizes never leave your device." />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="garment">Garment type</Label>
          <Select
            id="garment"
            value={garment}
            onChange={(e) => {
              setGarment(e.target.value)
              setSize('')
            }}
            className="min-h-11"
          >
            <option value="top">Top</option>
            <option value="bottom">Bottom</option>
            <option value="dress">Dress</option>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="standard">Your size system</Label>
          <Select
            id="standard"
            value={standard}
            onChange={(e) => setStandard(e.target.value)}
            className="min-h-11"
          >
            <option value="us">US</option>
            <option value="uk">UK</option>
            <option value="eu">EU</option>
            <option value="intl">International</option>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="size">Your size</Label>
          <Input
            id="size"
            value={size}
            onChange={(e) => setSize(e.target.value)}
            placeholder="e.g. M, 10, 38"
            className="min-h-11"
          />
        </div>
      </div>

      {result && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              className="min-h-11"
              onClick={() =>
                copyWithFeedback(
                  standards
                    .map((s) => `${s.toUpperCase()}: ${result[s as keyof typeof result]}`)
                    .join(', ')
                )
              }
            >
              <Copy className="mr-2 h-4 w-4" /> Copy all
            </Button>
            <Button variant="outline" size="sm" className="min-h-11" onClick={downloadCsv}>
              <Download className="mr-2 h-4 w-4" /> Download CSV
            </Button>
          </div>

          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>System</TableHead>
                <TableHead>Size</TableHead>
                <TableHead>Chest/Bust (in)</TableHead>
                <TableHead>Waist (in)</TableHead>
                <TableHead>Hip (in)</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {standards.map((s) => (
                <TableRow key={s}>
                  <TableCell className="font-medium">{s.toUpperCase()}</TableCell>
                  <TableCell>{result[s as keyof typeof result]}</TableCell>
                  <TableCell>{result.chest ?? result.bust ?? '—'}</TableCell>
                  <TableCell>{result.waist}</TableCell>
                  <TableCell>{result.hip}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      {!result && (
        <div className="flex items-center gap-2 rounded-md border border-dashed p-4 text-sm text-muted-foreground">
          <ArrowRightLeft className="h-4 w-4 shrink-0" />
          <span>Enter a size to see its equivalents across all systems.</span>
        </div>
      )}
    </div>
  )
}
