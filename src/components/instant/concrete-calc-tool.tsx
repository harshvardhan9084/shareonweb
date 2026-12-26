'use client'

// Concrete Calculator — estimates concrete volume and bag counts for slabs and
// columns. All math happens on-device; no server round-trips.

import { useState } from 'react'
import { Copy, Download } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function ConcreteCalcTool() {
  const [shape, setShape] = useState('slab')
  const [length, setLength] = useState('10')
  const [width, setWidth] = useState('10')
  const [height, setHeight] = useState('4')
  const [diameter, setDiameter] = useState('12')
  const [settings, setSettings] = useToolSettings('concrete-calc', { shape: 'slab' })

  const parse = (v: string) => {
    const n = parseFloat(v)
    return isFinite(n) && n > 0 ? n : null
  }

  const volumeFt3 = () => {
    if (shape === 'slab') {
      const l = parse(length)
      const w = parse(width)
      const h = parse(height)
      if (!l || !w || !h) return null
      return l * w * h / 12
    }
    const d = parse(diameter)
    const h = parse(height)
    if (!d || !h) return null
    const r = d / 2 / 12
    return Math.PI * r * r * h / 12
  }

  const vol = volumeFt3()
  const cubicYards = vol ? vol / 27 : null
  const cubicFeet = vol ? vol : null
  const bags60 = vol ? Math.ceil(vol / 0.45) : null
  const bags80 = vol ? Math.ceil(vol / 0.6) : null

  const resultText = vol
    ? `Volume: ${cubicYards!.toFixed(2)} cu yd (${cubicFeet!.toFixed(1)} cu ft)\n60 lb bags: ${bags60}\n80 lb bags: ${bags80}`
    : ''

  const copyResult = () => {
    if (!resultText) {
      toast.error('Enter valid dimensions first.')
      return
    }
    copyWithFeedback(resultText)
  }

  const downloadResult = () => {
    if (!resultText) {
      toast.error('Enter valid dimensions first.')
      return
    }
    downloadBlob(new Blob([resultText], { type: 'text/plain' }), safeFilename('concrete-calc.txt'))
  }

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your measurements never leave your device." />
      <div className="space-y-2">
        <Label htmlFor="shape">Shape</Label>
        <Select id="shape" value={shape} onChange={(e) => { setShape(e.target.value); settings.shape = e.target.value }}>
          <option value="slab">Slab</option>
          <option value="column">Column</option>
        </Select>
      </div>
      {shape === 'slab' ? (
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-2">
            <Label htmlFor="length">Length (ft)</Label>
            <Input id="length" type="number" min="0" step="0.1" value={length} onChange={(e) => setLength(e.target.value)} className="min-h-11" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="width">Width (ft)</Label>
            <Input id="width" type="number" min="0" step="0.1" value={width} onChange={(e) => setWidth(e.target.value)} className="min-h-11" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="height">Thickness (in)</Label>
            <Input id="height" type="number" min="0" step="0.5" value={height} onChange={(e) => setHeight(e.target.value)} className="min-h-11" />
          </div>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="diameter">Diameter (in)</Label>
            <Input id="diameter" type="number" min="0" step="0.5" value={diameter} onChange={(e) => setDiameter(e.target.value)} className="min-h-11" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="height">Height (ft)</Label>
            <Input id="height" type="number" min="0" step="0.1" value={height} onChange={(e) => setHeight(e.target.value)} className="min-h-11" />
          </div>
        </div>
      )}
      {vol ? (
        <div className="rounded-md border bg-background p-4 space-y-2">
          <p className="text-sm"><span className="font-medium">Volume:</span> {cubicYards!.toFixed(2)} cu yd ({cubicFeet!.toFixed(1)} cu ft)</p>
          <p className="text-sm"><span className="font-medium">60 lb bags:</span> {bags60}</p>
          <p className="text-sm"><span className="font-medium">80 lb bags:</span> {bags80}</p>
          <div className="flex gap-2 pt-2">
            <Button variant="outline" size="sm" className="min-h-11" onClick={copyResult}><Copy className="mr-2 h-4 w-4" />Copy</Button>
            <Button variant="outline" size="sm" className="min-h-11" onClick={downloadResult}><Download className="mr-2 h-4 w-4" />Download</Button>
          </div>
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">Enter positive dimensions to see results.</p>
      )}
    </div>
  )
}