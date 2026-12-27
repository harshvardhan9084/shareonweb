'use client'

// Trading Card Sleeve Fit — compare card dimensions against common sleeve,
// top loader, and one-touch holder sizes, with tolerance guidance and a
// printable measurement template. All math runs locally in this tab.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { preset: 'standard', width: '63', height: '88' }

type ProductType = 'sleeve' | 'toploader' | 'onetouch'

interface Product {
  name: string
  type: ProductType
  w: number
  h: number
  tolerance: number
}

const PRODUCTS: Product[] = [
  { name: 'Standard Card Sleeve (63.5×88mm)', type: 'sleeve', w: 63.5, h: 88, tolerance: 0.5 },
  { name: 'Japanese Size Sleeve (59×86mm)', type: 'sleeve', w: 59, h: 86, tolerance: 0.5 },
  { name: 'Oversized Sleeve (70×100mm)', type: 'sleeve', w: 70, h: 100, tolerance: 1 },
  { name: 'Top Loader Standard (63×89mm)', type: 'toploader', w: 63, h: 89, tolerance: 1 },
  { name: 'Top Loader Japanese (59×87mm)', type: 'toploader', w: 59, h: 87, tolerance: 1 },
  { name: 'Top Loader Oversized (70×101mm)', type: 'toploader', w: 70, h: 101, tolerance: 1.5 },
  { name: 'One-Touch 35pt (64×90mm)', type: 'onetouch', w: 64, h: 90, tolerance: 1.5 },
  { name: 'One-Touch 55pt (64×90mm)', type: 'onetouch', w: 64, h: 90, tolerance: 1.5 },
  { name: 'One-Touch Oversized (71×102mm)', type: 'onetouch', w: 71, h: 102, tolerance: 2 },
]

const PRESETS: Record<string, { label: string; w: number; h: number }> = {
  standard: { label: 'Standard (63×88mm)', w: 63, h: 88 },
  japanese: { label: 'Japanese (59×86mm)', w: 59, h: 86 },
  oversized: { label: 'Oversized (70×100mm)', w: 70, h: 100 },
  custom: { label: 'Custom', w: 0, h: 0 },
}

export function TradingCardSleeveFitTool() {
  const [settings, set] = useToolSettings('trading-card-sleeve-fit', DEFAULTS)
  const [widthInput, setWidthInput] = useState(settings.width)
  const [heightInput, setHeightInput] = useState(settings.height)
  const [showTemplate, setShowTemplate] = useState(false)

  const cardW = parseFloat(widthInput)
  const cardH = parseFloat(heightInput)
  const valid = Number.isFinite(cardW) && Number.isFinite(cardH) && cardW > 0 && cardH > 0

  const results = useMemo(() => {
    if (!valid) return []
    return PRODUCTS.map((p) => {
      const dw = cardW - p.w
      const dh = cardH - p.h
      const fits = dw <= 0 && dh <= 0 && Math.abs(dw) <= p.tolerance + 2 && Math.abs(dh) <= p.tolerance + 2
      const snug = dw <= 0 && dh <= 0 && Math.abs(dw) <= p.tolerance && Math.abs(dh) <= p.tolerance
      return { ...p, dw, dh, fits, snug }
    })
      .filter((r) => r.fits)
      .sort((a, b) => (b.snug ? 1 : 0) - (a.snug ? 1 : 0) || (a.w - b.w) + (a.h - b.h))
  }, [cardW, cardH, valid])

  const handlePreset = useCallback((value: string) => {
    const p = PRESETS[value]
    set({ preset: value })
    if (p && value !== 'custom') {
      setWidthInput(String(p.w))
      setHeightInput(String(p.h))
    }
  }, [set])

  const downloadTemplate = useCallback(() => {
    if (!valid) {
      toast.error('Enter valid card dimensions first.')
      return
    }
    const scale = 3
    const drawW = Math.min(cardW * scale, 320)
    const drawH = Math.min(cardH * scale, 480)
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="600" viewBox="0 0 400 600">
      <rect width="400" height="600" fill="white"/>
      <text x="20" y="30" font-family="Arial" font-size="14" fill="black">Card measurement template</text>
      <text x="20" y="50" font-family="Arial" font-size="12" fill="black">Card: ${cardW} × ${cardH} mm</text>
      <rect x="40" y="80" width="${drawW}" height="${drawH}" fill="none" stroke="black" stroke-width="2"/>
      <text x="40" y="${drawH + 100}" font-family="Arial" font-size="12" fill="black">Cut along the outline to test fit.</text>
      <text x="40" y="${drawH + 120}" font-family="Arial" font-size="12" fill="black">Scale: ${scale}mm = 1mm actual size.</text>
    </svg>`
    const blob = new Blob([svg], { type: 'image/svg+xml' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'card-sleeve-template.svg'
    a.click()
    URL.revokeObjectURL(url)
    toast.success('Template downloaded.')
  }, [cardW, cardH, valid])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. No card data is sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="preset-select">Card size preset</Label>
        <Select value={settings.preset} onValueChange={handlePreset}>
          <SelectTrigger id="preset-select" className="min-h-11 w-full">
            <SelectValue placeholder="Choose a preset" />
          </SelectTrigger>
          <SelectContent>
            {Object.entries(PRESETS).map(([key, p]) => (
              <SelectItem key={key} value={key}>{p.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <Label htmlFor="width-input">Width (mm)</Label>
          <Input id="width-input" type="number" min="1" step="0.5" value={widthInput} onChange={(e) => setWidthInput(e.target.value)} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="height-input">Height (mm)</Label>
          <Input id="height-input" type="number" min="1" step="0.5" value={heightInput} onChange={(e) => setHeightInput(e.target.value)} className="min-h-11" />
        </div>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={() => setShowTemplate(true)} disabled={!valid} className="min-h-11 flex-1">
          Show recommendations
        </Button>
        <Button variant="outline" onClick={downloadTemplate} disabled={!valid} className="min-h-11 flex-1">
          Download template
        </Button>
      </div>

      {showTemplate && valid && (
        <div className="space-y-3">
          {results.length === 0 ? (
            <Card>
              <CardContent className="p-4 text-sm text-muted-foreground">
                No standard product fits this card size. Try a custom sleeve or check oversized options.
              </CardContent>
            </Card>
          ) : (
            results.map((r, i) => (
              <Card key={i}>
                <CardContent className="p-4 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="font-medium text-sm">{r.name}</div>
                    <Badge variant={r.snug ? 'default' : 'secondary'}>{r.snug ? 'Snug fit' : 'Loose fit'}</Badge>
                  </div>
                  <div className="text-xs text-muted-foreground">
                    Card is {Math.abs(r.dw).toFixed(1)}mm {r.dw <= 0 ? 'narrower' : 'wider'} and {Math.abs(r.dh).toFixed(1)}mm {r.dh <= 0 ? 'shorter' : 'taller'} than this product.
                  </div>
                  <div className="text-xs text-muted-foreground">
                    Tolerance: ±{r.tolerance}mm — {r.snug ? 'recommended for standard cards' : 'allows for extra thickness or sleeves'}.
                  </div>
                </CardContent>
              </Card>
            ))
          )}
          <Separator />
          <div className="text-xs text-muted-foreground">
            Tip: for a perfect fit, print the template at 100% scale and place your card inside the cut-out. If it slides around, size down.
          </div>
        </div>
      )}
    </div>
  )
}
