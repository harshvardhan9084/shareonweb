'use client'

// Fence Cost Calculator — estimates fencing material cost from perimeter, height,
// and material choice. All math happens in this tab; nothing is uploaded.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip, DownloadAllButton } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  height: '6',
  material: 'wood'
}

const MATERIALS: Record<string, { label: string; perFoot: number }> = {
  wood: { label: 'Wood', perFoot: 12 },
  chainlink: { label: 'Chain Link', perFoot: 8 },
  vinyl: { label: 'Vinyl', perFoot: 18 },
  aluminum: { label: 'Aluminum', perFoot: 22 }
}

const HEIGHTS = ['4', '5', '6']

export function FencingCostTool() {
  const [settings, set] = useToolSettings('fencing-cost', DEFAULTS)
  const [perimeter, setPerimeter] = useState('100')

  const feet = parseFloat(perimeter)
  const valid = Number.isFinite(feet) && feet > 0

  const material = MATERIALS[settings.material]
  const heightMultiplier = parseFloat(settings.height) / 6
  const costPerFoot = valid ? material.perFoot * heightMultiplier : 0
  const totalCost = valid ? costPerFoot * feet : 0

  const estimateText = useMemo(() => {
    if (!valid) return ''
    return [
      'Fence Cost Estimate',
      '====================',
      `Perimeter: ${feet} ft`,
      `Height: ${settings.height} ft`,
      `Material: ${material.label}`,
      `Cost per foot: $${costPerFoot.toFixed(2)}`,
      `Total: $${totalCost.toFixed(2)}`
    ].join('\n')
  }, [valid, feet, settings.height, material, costPerFoot, totalCost])

  const download = useCallback(() => {
    if (!valid) {
      toast.error('Enter a valid perimeter first.')
      return
    }
    const blob = new Blob([estimateText], { type: 'text/plain' })
    const file = { name: 'fence-estimate.txt', blob }
    DownloadAllButton({ files: [file], archiveName: 'fence-estimate.zip' })
    toast.success('Estimate downloaded.')
  }, [valid, estimateText])

  const copy = useCallback(() => {
    if (!valid) {
      toast.error('Enter a valid perimeter first.')
      return
    }
    copyWithFeedback(estimateText)
  }, [valid, estimateText])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="perimeter">Perimeter (feet)</Label>
        <Input
          id="perimeter"
          type="number"
          min="1"
          step="1"
          value={perimeter}
          onChange={(e) => setPerimeter(e.target.value)}
          placeholder="e.g. 200"
          className="min-h-11"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="height">Height</Label>
        <Select value={settings.height} onValueChange={(v) => set({ height: v })}>
          <SelectTrigger id="height" className="min-h-11 w-full">
            <SelectValue placeholder="Select height" />
          </SelectTrigger>
          <SelectContent>
            {HEIGHTS.map((h) => (
              <SelectItem key={h} value={h}>{h} ft</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-2">
        <Label htmlFor="material">Material</Label>
        <Select value={settings.material} onValueChange={(v) => set({ material: v })}>
          <SelectTrigger id="material" className="min-h-11 w-full">
            <SelectValue placeholder="Select material" />
          </SelectTrigger>
          <SelectContent>
            {Object.entries(MATERIALS).map(([key, m]) => (
              <SelectItem key={key} value={key}>{m.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      {valid && (
        <div className="rounded-lg border border-border bg-background p-4 space-y-1">
          <p className="text-sm text-muted-foreground">Cost per foot: <span className="font-medium text-foreground">${costPerFoot.toFixed(2)}</span></p>
          <p className="text-sm text-muted-foreground">Total: <span className="font-medium text-foreground">${totalCost.toFixed(2)}</span></p>
        </div>
      )}
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={copy} className="min-h-11 flex-1">Copy estimate</Button>
        <Button onClick={download} variant="outline" className="min-h-11 flex-1">Download</Button>
      </div>
    </div>
  )
}
