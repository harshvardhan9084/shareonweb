'use client'

// Fuel Mix Calculator — computes exact 2-stroke oil amounts from fuel volume
// and ratio. All math happens locally in the browser; no server involved.

import { useCallback, useMemo, useState } from 'react'
import { Copy, Download, Fuel } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, downloadBlob, PrivacyStrip, safeFilename } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const PRESETS = [
  { label: '25:1', ratio: 25 },
  { label: '40:1', ratio: 40 },
  { label: '50:1', ratio: 50 },
  { label: '100:1', ratio: 100 },
]

export function FuelMixTool() {
  const [settings, setSettings] = useToolSettings('fuel-mix', {
    unit: 'L',
    preset: '50',
    customRatio: '',
  })

  const [volume, setVolume] = useState('')
  const [customRatio, setCustomRatio] = useState(settings.customRatio)
  const [preset, setPreset] = useState(settings.preset)
  const [unit, setUnit] = useState(settings.unit)

  const ratio = useMemo(() => {
    if (preset === 'custom') {
      const parsed = parseFloat(customRatio)
      return parsed > 0 ? parsed : 0
    }
    const p = PRESETS.find((x) => x.label === preset)
    return p ? p.ratio : 50
  }, [preset, customRatio])

  const oilAmount = useMemo(() => {
    const vol = parseFloat(volume)
    if (!vol || vol <= 0 || ratio <= 0) return 0
    const liters = unit === 'L' ? vol : vol * 3.78541
    const ml = (liters * 1000) / ratio
    return unit === 'L' ? ml : ml / 29.5735
  }, [volume, ratio, unit])

  const perLiter = useMemo(() => {
    if (ratio <= 0) return 0
    return 1000 / ratio
  }, [ratio])

  const handleCopy = useCallback(() => {
    if (!oilAmount) {
      toast.error('Enter a fuel volume first.')
      return
    }
    const text = `2-Stroke Mix: ${volume} ${unit} fuel at ${ratio}:1 → ${oilAmount.toFixed(1)} ${unit === 'L' ? 'ml' : 'oz'} oil`
    copyWithFeedback(text)
  }, [oilAmount, volume, ratio, unit])

  const handleDownload = useCallback(() => {
    if (!oilAmount) {
      toast.error('Enter a fuel volume first.')
      return
    }
    const text = `Fuel Mix Calculator\n${'='.repeat(30)}\nFuel: ${volume} ${unit}\nRatio: ${ratio}:1\nOil needed: ${oilAmount.toFixed(1)} ${unit === 'L' ? 'ml' : 'oz'}\nPer ${unit === 'L' ? 'liter' : 'gallon'}: ${perLiter.toFixed(1)} ${unit === 'L' ? 'ml' : 'oz'}`
    downloadBlob(text, safeFilename('fuel-mix') + '.txt', 'text/plain')
  }, [oilAmount, volume, ratio, unit, perLiter])

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="All calculations happen on this device. No fuel data leaves your browser." />

      <div className="space-y-2">
        <Label htmlFor="volume">Fuel volume</Label>
        <div className="flex gap-2">
          <Input
            id="volume"
            type="number"
            min="0"
            step="0.1"
            placeholder="e.g. 5"
            value={volume}
            onChange={(e) => setVolume(e.target.value)}
            className="min-h-11"
          />
          <Select value={unit} onValueChange={(v) => { setUnit(v); settings.unit = v }}>
            <SelectTrigger className="min-h-11 w-28">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="L">Liters</SelectItem>
              <SelectItem value="gal">Gallons</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="ratio-select">Oil ratio</Label>
        <Select value={preset} onValueChange={(v) => { setPreset(v); settings.preset = v }}>
          <SelectTrigger id="ratio-select" className="min-h-11">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {PRESETS.map((p) => (
              <SelectItem key={p.label} value={p.label}>{p.label}</SelectItem>
            ))}
            <SelectItem value="custom">Custom…</SelectItem>
          </SelectContent>
        </Select>
        {preset === 'custom' && (
          <Input
            type="number"
            min="1"
            step="1"
            placeholder="e.g. 32"
            value={customRatio}
            onChange={(e) => { setCustomRatio(e.target.value); settings.customRatio = e.target.value }}
            className="min-h-11"
            aria-label="Custom ratio"
          />
        )}
      </div>

      {(oilAmount > 0) && (
        <div className="rounded-lg border bg-background p-4 space-y-3">
          <div className="flex items-center gap-2">
            <Fuel className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm font-medium">Oil needed</span>
          </div>
          <p className="text-2xl font-bold">
            {oilAmount.toFixed(1)} <span className="text-base font-normal text-muted-foreground">{unit === 'L' ? 'ml' : 'oz'}</span>
          </p>
          <p className="text-xs text-muted-foreground">
            {perLiter.toFixed(1)} {unit === 'L' ? 'ml per liter' : 'oz per gallon'} at {ratio}:1
          </p>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" className="min-h-11 flex-1" onClick={handleCopy}>
              <Copy className="mr-2 h-4 w-4" /> Copy
            </Button>
            <Button variant="outline" size="sm" className="min-h-11 flex-1" onClick={handleDownload}>
              <Download className="mr-2 h-4 w-4" /> Save
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}