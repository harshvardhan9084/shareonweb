'use client'

// Delay Time Calculator — converts BPM and note divisions into millisecond
// delay/reverb times. All math happens locally in the browser.

import { useCallback, useMemo, useState } from 'react'
import { Copy, Download } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DIVISIONS = [
  { label: '1/4 note', value: 1 },
  { label: '1/8 note', value: 0.5 },
  { label: '1/16 note', value: 0.25 },
  { label: '1/8 dotted', value: 0.75 },
  { label: '1/16 dotted', value: 0.375 },
  { label: '1/8 triplet', value: 1 / 3 },
  { label: '1/16 triplet', value: 1 / 6 },
]

export function DelayTimeCalcTool() {
  const [bpm, setBpm] = useState('120')
  const [division, setDivision] = useState('0.5')
  const [settings, setSettings] = useToolSettings('delay-time-calc', { noteDiv: '0.5' })

  const bpmNum = parseFloat(bpm)
  const isValid = Number.isFinite(bpmNum) && bpmNum > 0 && bpmNum < 400

  const resultMs = useMemo(() => {
    if (!isValid) return null
    return (60000 / bpmNum) * parseFloat(division)
  }, [bpmNum, division, isValid])

  const quarterMs = useMemo(() => {
    if (!isValid) return null
    return 60000 / bpmNum
  }, [bpmNum, isValid])

  const formatted = resultMs !== null ? resultMs.toFixed(2) : ''
  const quarterFormatted = quarterMs !== null ? quarterMs.toFixed(2) : ''

  const handleBpmChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setBpm(e.target.value)
  }, [])

  const handleDivisionChange = useCallback((value: string) => {
    setDivision(value)
    setSettings({ noteDiv: value })
  }, [settings])

  const handleCopy = useCallback(() => {
    if (!formatted || !isValid) {
      toast.error('Enter a valid BPM between 1 and 399.')
      return
    }
    copyWithFeedback(`${formatted} ms`)
  }, [formatted, isValid])

  const handleDownload = useCallback(() => {
    if (!formatted || !isValid) {
      toast.error('Enter a valid BPM between 1 and 399.')
      return
    }
    const divLabel = DIVISIONS.find((d) => d.value === parseFloat(division))?.label ?? division
    const content = `Delay Time Calculator\nBPM: ${bpmNum}\nDivision: ${divLabel}\nDelay time: ${formatted} ms\nReference 1/4 note: ${quarterFormatted} ms\n`
    downloadBlob(new Blob([content], { type: 'text/plain' }), safeFilename('delay-time-calc.txt'))
  }, [formatted, isValid, bpmNum, division, quarterFormatted])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. No audio or tempo data is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="bpm">Tempo (BPM)</Label>
        <Input
          id="bpm"
          type="number"
          min="1"
          max="399"
          step="1"
          value={bpm}
          onChange={handleBpmChange}
          className="min-h-11"
          placeholder="e.g. 120"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="division">Note division</Label>
        <Select value={settings.noteDiv} onValueChange={handleDivisionChange}>
          <SelectTrigger id="division" className="min-h-11 w-full">
            <SelectValue placeholder="Select a division" />
          </SelectTrigger>
          <SelectContent>
            {DIVISIONS.map((d) => (
              <SelectItem key={d.value} value={String(d.value)}>
                {d.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      {isValid && formatted && (
        <div className="rounded-lg border bg-background p-4 space-y-2">
          <p className="text-sm text-muted-foreground">Delay time</p>
          <p className="text-3xl font-semibold tabular-nums">{formatted} ms</p>
          <p className="text-xs text-muted-foreground">Reference 1/4 note: {quarterFormatted} ms</p>
        </div>
      )}
      {!isValid && bpm.trim() !== '' && (
        <p className="text-sm text-destructive">Enter a BPM between 1 and 399.</p>
      )}
      <div className="flex flex-col sm:flex-row gap-2">
        <Button onClick={handleCopy} className="min-h-11 flex-1">
          <Copy className="mr-2 h-4 w-4" /> Copy
        </Button>
        <Button onClick={handleDownload} variant="outline" className="min-h-11 flex-1">
          <Download className="mr-2 h-4 w-4" /> Download
        </Button>
      </div>
    </div>
  )
}
