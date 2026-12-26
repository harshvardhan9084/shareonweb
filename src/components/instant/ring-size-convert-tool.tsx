'use client'

// Ring Size Converter — converts ring sizes across US, UK, EU, and Japanese
// standards from a circumference or an existing size. All math happens here in
// this tab; nothing is sent anywhere.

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
import {
  copyWithFeedback,
  downloadBlob,
  safeFilename,
  PrivacyStrip,
} from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

type Standard = 'US' | 'UK' | 'EU' | 'JP'

// Ring size tables (index = size label, value = inner circumference in mm)
const US_SIZES = [
  '0000', '000', '00', '0', '1', '2', '3', '4', '5', '6', '7', '8', '9',
  '10', '11', '12', '13', '14', '15', '16', '17', '18', '19', '20', '21',
  '22', '23', '24', '25', '26', '27', '28', '29', '30', '31', '32', '33',
  '34', '35', '36', '37', '38', '39', '40', '41', '42', '43', '44', '45',
  '46', '47', '48', '49', '50',
]

const US_CIRC = [
  36.5, 37.8, 39.1, 40.4, 41.7, 43.0, 44.3, 45.6, 46.9, 48.2, 49.5,
  50.8, 52.1, 53.4, 54.7, 56.0, 57.3, 58.6, 59.9, 61.2, 62.5, 63.8,
  65.1, 66.4, 67.7, 69.0, 70.3, 71.6, 72.9, 74.2, 75.5, 76.8, 78.1,
  79.4, 80.7, 82.0, 83.3, 84.6, 85.9, 87.2, 88.5, 89.8, 91.1, 92.4,
  93.7, 95.0, 96.3, 97.6, 98.9, 100.2, 101.5, 102.8, 104.1, 105.4,
  106.7,
]

const UK_SIZES = [
  'A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M', 'N',
  'O', 'P', 'Q', 'R', 'S', 'T', 'U', 'V', 'W', 'X', 'Y', 'Z',
]

const UK_CIRC = [
  37.8, 39.1, 40.4, 41.7, 43.0, 44.3, 45.6, 46.9, 48.2, 49.5, 50.8,
  52.1, 53.4, 54.7, 56.0, 57.3, 58.6, 59.9, 61.2, 62.5, 63.8, 65.1,
  66.4, 67.7, 69.0, 70.3,
]

const EU_SIZES = [
  '40', '41', '42', '43', '44', '45', '46', '47', '48', '49', '50', '51',
  '52', '53', '54', '55', '56', '57', '58', '59', '60', '61', '62', '63',
  '64', '65', '66', '67', '68', '69', '70', '71', '72', '73', '74', '75',
  '76', '77', '78', '79', '80', '81', '82', '83', '84', '85', '86', '87',
  '88', '89', '90', '91', '92', '93', '94', '95', '96', '97', '98', '99',
  '100', '101', '102', '103', '104', '105',
]

const EU_CIRC = [
  40.4, 41.4, 42.4, 43.4, 44.4, 45.4, 46.4, 47.4, 48.4, 49.4, 50.4,
  51.4, 52.4, 53.4, 54.4, 55.4, 56.4, 57.4, 58.4, 59.4, 60.4, 61.4,
  62.4, 63.4, 64.4, 65.4, 66.4, 67.4, 68.4, 69.4, 70.4, 71.4, 72.4,
  73.4, 74.4, 75.4, 76.4, 77.4, 78.4, 79.4, 80.4, 81.4, 82.4, 83.4,
  84.4, 85.4, 86.4, 87.4, 88.4, 89.4, 90.4, 91.4, 92.4, 93.4, 94.4,
  95.4, 96.4, 97.4, 98.4, 99.4, 100.4, 101.4, 102.4, 103.4, 104.4,
  105.4,
]

const JP_SIZES = [
  '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12', '13',
  '14', '15', '16', '17', '18', '19', '20', '21', '22', '23', '24', '25',
  '26', '27', '28', '29', '30', '31', '32', '33', '34', '35', '36', '37',
  '38', '39', '40', '41', '42', '43', '44', '45', '46', '47', '48', '49',
  '50',
]

const JP_CIRC = [
  37.8, 39.1, 40.4, 41.7, 43.0, 44.3, 45.6, 46.9, 48.2, 49.5, 50.8,
  52.1, 53.4, 54.7, 56.0, 57.3, 58.6, 59.9, 61.2, 62.5, 63.8, 65.1,
  66.4, 67.7, 69.0, 70.3, 71.6, 72.9, 74.2, 75.5, 76.8, 78.1, 79.4,
  80.7, 82.0, 83.3, 84.6, 85.9, 87.2, 88.5, 89.8, 91.1, 92.4, 93.7,
  95.0, 96.3, 97.6, 98.9, 100.2, 101.5,
]

const STANDARDS: Record<Standard, { sizes: string[]; circ: number[] }> = {
  US: { sizes: US_SIZES, circ: US_CIRC },
  UK: { sizes: UK_SIZES, circ: UK_CIRC },
  EU: { sizes: EU_SIZES, circ: EU_CIRC },
  JP: { sizes: JP_SIZES, circ: JP_CIRC },
}

function findClosest(circ: number, std: Standard): string {
  const arr = STANDARDS[std].circ
  let best = 0
  let diff = Math.abs(arr[0] - circ)
  for (let i = 1; i < arr.length; i++) {
    const d = Math.abs(arr[i] - circ)
    if (d < diff) {
      diff = d
      best = i
    }
  }
  return STANDARDS[std].sizes[best]
}

function convertFromCircumference(circ: number): Record<Standard, string> {
  return {
    US: findClosest(circ, 'US'),
    UK: findClosest(circ, 'UK'),
    EU: findClosest(circ, 'EU'),
    JP: findClosest(circ, 'JP'),
  }
}

function convertFromSize(size: string, std: Standard): Record<Standard, string> {
  const idx = STANDARDS[std].sizes.indexOf(size.toUpperCase())
  if (idx === -1) {
    const circ = parseFloat(size)
    if (isNaN(circ) || circ <= 0) {
      return { US: '—', UK: '—', EU: '—', JP: '—' }
    }
    return convertFromCircumference(circ)
  }
  return convertFromCircumference(STANDARDS[std].circ[idx])
}

export function RingSizeConvertTool() {
  const [input, setInput] = useState('')
  const [std, setStd] = useState<Standard>('US')
  const [results, setResults] = useState<Record<Standard, string> | null>(null)
  const [settings, setSettings] = useToolSettings('ring-size-convert', {
    inputMode: 'circumference' as 'circumference' | 'size',
  })

  const handleConvert = useCallback(() => {
    const trimmed = input.trim()
    if (!trimmed) {
      toast.error('Enter a circumference or a ring size first.')
      return
    }
    if (settings.inputMode === 'circumference') {
      const circ = parseFloat(trimmed)
      if (isNaN(circ) || circ <= 0 || circ > 1000) {
        toast.error('Please enter a positive number between 0 and 1000 mm.')
        return
      }
      setResults(convertFromCircumference(circ))
    } else {
      const res = convertFromSize(trimmed, std)
      if (res.US === '—') {
        toast.error('That size is not recognized in the selected standard.')
        return
      }
      setResults(res)
    }
  }, [input, settings.inputMode, std])

  const downloadText = useMemo(() => {
    if (!results) return ''
    return `Ring Size Conversion\nCircumference: ${input} mm\n\nUS: ${results.US}\nUK: ${results.UK}\nEU: ${results.EU}\nJP: ${results.JP}\n`
  }, [results, input])

  const handleDownload = useCallback(() => {
    if (!downloadText) return
    const blob = new Blob([downloadText], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, safeFilename('ring-size-conversion.txt'))
  }, [downloadText])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. No data is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="ring-input">
          {settings.inputMode === 'circumference' ? 'Finger circumference (mm)' : `Ring size (${std})`}
        </Label>
        <Input
          id="ring-input"
          type="text"
          inputMode={settings.inputMode === 'circumference' ? 'decimal' : 'text'}
          placeholder={settings.inputMode === 'circumference' ? 'e.g. 51.5' : 'e.g. 7'}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          className="min-h-11"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="ring-mode">Input mode</Label>
        <Select
          value={settings.inputMode}
          onValueChange={(v) => setSettings({ inputMode: v as 'circumference' | 'size' })}
        >
          <SelectTrigger id="ring-mode" className="min-h-11 w-full">
            <SelectValue placeholder="Select mode" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="circumference">Circumference</SelectItem>
            <SelectItem value="size">Known ring size</SelectItem>
          </SelectContent>
        </Select>
      </div>
      {settings.inputMode === 'size' && (
        <div className="space-y-2">
          <Label htmlFor="ring-std">Standard</Label>
          <Select value={std} onValueChange={(v) => setStd(v as Standard)}>
            <SelectTrigger id="ring-std" className="min-h-11 w-full">
              <SelectValue placeholder="Select standard" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="US">US</SelectItem>
              <SelectItem value="UK">UK</SelectItem>
              <SelectItem value="EU">EU</SelectItem>
              <SelectItem value="JP">JP</SelectItem>
            </SelectContent>
          </Select>
        </div>
      )}
      <Button onClick={handleConvert} className="min-h-11 w-full sm:w-auto">
        Convert
      </Button>
      {results && (
        <div className="space-y-2 rounded-lg border bg-background p-4">
          <div className="grid grid-cols-2 gap-2 text-sm">
            {(['US', 'UK', 'EU', 'JP'] as Standard[]).map((s) => (
              <div key={s} className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground">{s}</span>
                <span className="font-medium">{results[s]}</span>
              </div>
            ))}
          </div>
          <div className="flex gap-2 pt-2">
            <Button
              variant="outline"
              size="sm"
              className="min-h-11 flex-1"
              onClick={() => copyWithFeedback(`US: ${results.US}, UK: ${results.UK}, EU: ${results.EU}, JP: ${results.JP}`)}
            >
              <Copy className="mr-2 h-4 w-4" />
              Copy all
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="min-h-11 flex-1"
              onClick={handleDownload}
            >
              <Download className="mr-2 h-4 w-4" />
              Download
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}