'use client'

// Kraft Paper Weight Guide — converts between lb, gsm, and pt for paper grades
// and generates a printable reference card. All math runs in the browser.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip, downloadBlob } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { grade: 'cardstock' }

const GRADES = {
  cardstock: { name: 'Cardstock', factors: { lb: 1.48, gsm: 1, pt: 0.024 } },
  corrugated: { name: 'Corrugated', factors: { lb: 1.9, gsm: 1, pt: 0.04 } },
  kraft: { name: 'Kraft', factors: { lb: 1.7, gsm: 1, pt: 0.032 } },
  copy: { name: 'Copy paper', factors: { lb: 1.2, gsm: 1, pt: 0.006 } },
}

function convert(value: number, from: 'lb' | 'gsm' | 'pt', grade: string) {
  const f = GRADES[grade as keyof typeof GRADES].factors
  let gsm = from === 'lb' ? value * f.lb : from === 'pt' ? value / f.pt : value
  gsm = Math.max(0, gsm)
  return {
    lb: Math.round(gsm / f.lb * 10) / 10,
    gsm: Math.round(gsm),
    pt: Math.round(gsm * f.pt * 100) / 100,
  }
}

function weightLabel(gsm: number) {
  if (gsm < 100) return 'Light — flyers, thin wrapping'
  if (gsm < 200) return 'Medium — boxes, envelopes'
  return 'Heavy — shipping, rigid boards'
}

export function PaperKraftWeightGuideTool() {
  const [value, setValue] = useState('')
  const [unit, setUnit] = useState<'lb' | 'gsm' | 'pt'>('lb')
  const [result, setResult] = useState<{ lb: number; gsm: number; pt: number } | null>(null)
  const [settings, set] = useToolSettings('paper-kraft-weight-guide', DEFAULTS)

  const run = useCallback(() => {
    const num = parseFloat(value)
    if (!value.trim() || isNaN(num) || num <= 0) {
      toast.error('Enter a positive number first.')
      return
    }
    setResult(convert(num, unit, settings.grade))
  }, [value, unit, settings.grade])

  const downloadPng = useCallback(() => {
    if (!result) return
    const canvas = document.createElement('canvas')
    canvas.width = 600
    canvas.height = 420
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.fillStyle = '#111111'
    ctx.font = 'bold 24px sans-serif'
    ctx.fillText('Kraft Paper Weight Reference', 24, 40)
    ctx.font = '16px sans-serif'
    ctx.fillText(`Grade: ${GRADES[settings.grade as keyof typeof GRADES].name}`, 24, 72)
    ctx.fillText(`lb: ${result.lb}`, 24, 110)
    ctx.fillText(`gsm: ${result.gsm}`, 24, 140)
    ctx.fillText(`pt: ${result.pt}`, 24, 170)
    ctx.fillText(`Use: ${weightLabel(result.gsm)}`, 24, 210)
    ctx.fillText('Generated on this device.', 24, 380)
    canvas.toBlob((blob) => {
      if (blob) downloadBlob(blob, 'kraft-paper-weight-reference.png')
    }, 'image/png')
  }, [result, settings.grade])

  const copyResult = useCallback(() => {
    if (!result) return
    const text = `Kraft Paper Weight (${GRADES[settings.grade as keyof typeof GRADES].name})\nlb: ${result.lb}\ngsm: ${result.gsm}\npt: ${result.pt}\nUse: ${weightLabel(result.gsm)}`
    copyWithFeedback(text)
  }, [result, settings.grade])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="All conversions run in this tab. No value is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="grade">Paper grade</Label>
        <Select value={settings.grade} onValueChange={(v) => set({ grade: v })}>
          <SelectTrigger id="grade" className="min-h-11 w-full">
            <SelectValue placeholder="Select grade" />
          </SelectTrigger>
          <SelectContent>
            {Object.entries(GRADES).map(([key, g]) => (
              <SelectItem key={key} value={key}>{g.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-2">
        <Label htmlFor="weight">Weight</Label>
        <div className="flex gap-2">
          <Input
            id="weight"
            type="number"
            min="0"
            placeholder="e.g. 80"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            className="min-h-11"
          />
          <Select value={unit} onValueChange={(v) => setUnit(v as 'lb' | 'gsm' | 'pt')}>
            <SelectTrigger className="min-h-11 w-28">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="lb">lb</SelectItem>
              <SelectItem value="gsm">gsm</SelectItem>
              <SelectItem value="pt">pt</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
      <Button onClick={run} className="min-h-11 w-full sm:w-auto">Convert</Button>
      {result && (
        <div className="space-y-4 rounded-lg border p-4">
          <div className="grid grid-cols-3 gap-2 text-center">
            <div><div className="text-sm text-muted-foreground">lb</div><div className="text-lg font-semibold">{result.lb}</div></div>
            <div><div className="text-sm text-muted-foreground">gsm</div><div className="text-lg font-semibold">{result.gsm}</div></div>
            <div><div className="text-sm text-muted-foreground">pt</div><div className="text-lg font-semibold">{result.pt}</div></div>
          </div>
          <div className="rounded-md bg-muted p-3 text-sm">{weightLabel(result.gsm)}</div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" className="min-h-11" onClick={copyResult}>Copy</Button>
            <Button variant="outline" size="sm" className="min-h-11" onClick={downloadPng}>Download PNG</Button>
          </div>
        </div>
      )}
    </div>
  )
}
