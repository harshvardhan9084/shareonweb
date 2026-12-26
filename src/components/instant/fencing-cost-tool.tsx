'use client'

// Fence Cost Calculator — estimates fencing material and cost from perimeter inputs.
// Everything runs on-device; no data leaves the browser.

import { useCallback, useMemo, useState } from 'react'
import { Copy, Download } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function FencingCostTool() {
  const [length, setLength] = useState('60')
  const [width, setWidth] = useState('40')
  const [material, setMaterial] = useState('wood')
  const [gates, setGates] = useState('1')
  const [gateWidth, setGateWidth] = useState('4')
  const [settings, setSettings] = useToolSettings('fencing-cost', {
    woodPanel: 45,
    woodPost: 12,
    vinylPanel: 60,
    vinylPost: 18,
    chainPanel: 30,
    chainPost: 10,
    aluminumPanel: 80,
    aluminumPost: 25,
  })

  const materialCosts = useMemo(() => ({
    wood: { panel: settings.woodPanel, post: settings.woodPost },
    vinyl: { panel: settings.vinylPanel, post: settings.vinylPost },
    chain: { panel: settings.chainPanel, post: settings.chainPost },
    aluminum: { panel: settings.aluminumPanel, post: settings.aluminumPost },
  }), [settings])

  const parsePositiveNumber = useCallback((value: string): number | null => {
    const num = parseFloat(value)
    if (isNaN(num) || num <= 0 || !isFinite(num)) return null
    return num
  }, [])

  const parseNonNegativeInt = useCallback((value: string): number | null => {
    const num = parseInt(value, 10)
    if (isNaN(num) || num < 0 || !isFinite(num)) return null
    return num
  }, [])

  const estimate = useMemo(() => {
    const l = parsePositiveNumber(length)
    const w = parsePositiveNumber(width)
    const g = parseNonNegativeInt(gates)
    const gw = parsePositiveNumber(gateWidth)
    if (l === null || w === null || g === null) return null
    const effectiveGateWidth = g === 0 ? 0 : (gw === null ? 0 : gw)
    const perimeter = 2 * (l + w)
    const gateTotal = g * effectiveGateWidth
    const fenceLength = Math.max(0, perimeter - gateTotal)
    const panels = Math.ceil(fenceLength / 8)
    const posts = panels + 1 + g
    const { panel: panelCost, post: postCost } = materialCosts[material]
    const panelTotal = panels * panelCost
    const postTotal = posts * postCost
    const total = panelTotal + postTotal
    return { perimeter, fenceLength, panels, posts, panelTotal, postTotal, total }
  }, [length, width, gates, gateWidth, material, materialCosts, parsePositiveNumber, parseNonNegativeInt])

  const resultText = useCallback(() => {
    if (!estimate) return ''
    return [
      'Fence Cost Estimate',
      `Perimeter: ${estimate.perimeter.toFixed(1)} ft`,
      `Fence length: ${estimate.fenceLength.toFixed(1)} ft`,
      `Panels (8 ft): ${estimate.panels}`,
      `Posts: ${estimate.posts}`,
      `Panels cost: $${estimate.panelTotal.toFixed(2)}`,
      `Posts cost: $${estimate.postTotal.toFixed(2)}`,
      `Total: $${estimate.total.toFixed(2)}`,
    ].join('\n')
  }, [estimate])

  const handleCopy = useCallback(() => {
    const text = resultText()
    if (!text) {
      toast.error('Enter valid yard dimensions first.')
      return
    }
    copyWithFeedback(text)
  }, [resultText])

  const handleDownload = useCallback(() => {
    const text = resultText()
    if (!text) {
      toast.error('Enter valid yard dimensions first.')
      return
    }
    const blob = new Blob([text], { type: 'text/plain' })
    downloadBlob(blob, safeFilename('fence-cost-estimate.txt'))
  }, [resultText])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. No data leaves your device." />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="fence-length">Yard length (ft)</Label>
          <Input id="fence-length" type="number" min="1" step="1" value={length} onChange={(e) => setLength(e.target.value)} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="fence-width">Yard width (ft)</Label>
          <Input id="fence-width" type="number" min="1" step="1" value={width} onChange={(e) => setWidth(e.target.value)} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="fence-material">Material</Label>
          <Select id="fence-material" value={material} onValueChange={setMaterial} className="min-h-11">
            <option value="wood">Wood</option>
            <option value="vinyl">Vinyl</option>
            <option value="chain">Chain link</option>
            <option value="aluminum">Aluminum</option>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="fence-gates">Number of gates</Label>
          <Input id="fence-gates" type="number" min="0" step="1" value={gates} onChange={(e) => setGates(e.target.value)} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="fence-gate-width">Gate width (ft)</Label>
          <Input id="fence-gate-width" type="number" min="1" step="0.5" value={gateWidth} onChange={(e) => setGateWidth(e.target.value)} className="min-h-11" />
        </div>
      </div>

      {!estimate && (
        <p className="text-sm text-muted-foreground">Enter valid positive numbers for length and width to get an estimate.</p>
      )}

      {estimate && (
        <div className="rounded-lg border border-border p-4">
          <h3 className="font-semibold">Estimate</h3>
          <dl className="mt-2 space-y-1 text-sm">
            <div className="flex justify-between"><dt>Perimeter</dt><dd>{estimate.perimeter.toFixed(1)} ft</dd></div>
            <div className="flex justify-between"><dt>Fence length</dt><dd>{estimate.fenceLength.toFixed(1)} ft</dd></div>
            <div className="flex justify-between"><dt>Panels (8 ft)</dt><dd>{estimate.panels}</dd></div>
            <div className="flex justify-between"><dt>Posts</dt><dd>{estimate.posts}</dd></div>
            <div className="flex justify-between"><dt>Panels</dt><dd>${estimate.panelTotal.toFixed(2)}</dd></div>
            <div className="flex justify-between"><dt>Posts</dt><dd>${estimate.postTotal.toFixed(2)}</dd></div>
            <div className="flex justify-between border-t pt-2 font-semibold"><dt>Total</dt><dd>${estimate.total.toFixed(2)}</dd></div>
          </dl>
          <div className="mt-4 flex flex-col gap-2 sm:flex-row">
            <Button variant="outline" className="min-h-11" onClick={handleCopy}>
              <Copy className="mr-2 h-4 w-4" /> Copy
            </Button>
            <Button variant="outline" className="min-h-11" onClick={handleDownload}>
              <Download className="mr-2 h-4 w-4" /> Download
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
