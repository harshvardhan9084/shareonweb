'use client'

// Spacing Layout Composer — compose a vertical stack of blocks with per-block
// spacing, alignment, and background. Live ruler shows total height and gaps.
// Exports CSS flexbox snippet or SVG blueprint. All on-device.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Plus, Trash2, RotateCcw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger, SelectContent, SelectItem } from '@/components/ui/select'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { copyWithFeedback, PrivacyStrip, downloadBlob } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'

const DEFAULTS = {
  unit: 'px' as 'px' | 'rem',
  blocks: [
    { id: 1, height: 80, gap: 16, align: 'left' as const, bg: '#e2e8f0' },
    { id: 2, height: 120, gap: 24, align: 'center' as const, bg: '#cbd5e1' },
    { id: 3, height: 60, gap: 12, align: 'right' as const, bg: '#94a3b8' },
    { id: 4, height: 100, gap: 20, align: 'left' as const, bg: '#64748b' },
  ],
}

const ALIGN_OPTIONS = [
  { value: 'left', label: 'Left' },
  { value: 'center', label: 'Center' },
  { value: 'right', label: 'Right' },
]

type Block = {
  id: number
  height: number
  gap: number
  align: 'left' | 'center' | 'right'
  bg: string
}

export function SpacingLayoutComposerTool() {
  const [settings, set] = useToolSettings('spacing-layout-composer', DEFAULTS)

  const totalHeight = useMemo(() => {
    const sum = settings.blocks.reduce((acc, b) => acc + b.height, 0)
    const gaps = settings.blocks.slice(1).reduce((acc, b) => acc + b.gap, 0)
    return sum + gaps
  }, [settings.blocks])

  const updateBlock = useCallback((
    id: number,
    patch: Partial<{ height: number; gap: number; align: string; bg: string }>
  ) => {
    set({ blocks: settings.blocks.map(b => b.id === id ? { ...b, ...patch } as Block : b) })
  }, [settings.blocks, set])

  const addBlock = useCallback(() => {
    const newId = Date.now()
    const newBlock: Block = { id: newId, height: 80, gap: 16, align: 'left', bg: '#e2e8f0' }
    set({ blocks: [...settings.blocks, newBlock] })
  }, [settings.blocks, set])

  const removeBlock = useCallback((id: number) => {
    if (settings.blocks.length <= 1) {
      toast.error('Keep at least one block.')
      return
    }
    set({ blocks: settings.blocks.filter(b => b.id !== id) })
  }, [settings.blocks, set])

  const generateCSS = useCallback(() => {
    const unit = settings.unit
    const lines = [
      '/* Spacing Layout Composer export */',
      '.layout {',
      '  display: flex;',
      '  flex-direction: column;',
      '  width: 100%;',
      '}',
      '',
    ]
    settings.blocks.forEach((b, i) => {
      lines.push(`.block-${i + 1} {`)
      lines.push(`  height: ${b.height}${unit};`)
      lines.push(`  background: ${b.bg};`)
      lines.push(`  align-self: ${b.align};`)
      lines.push(`  margin-bottom: ${i < settings.blocks.length - 1 ? b.gap : 0}${unit};`)
      lines.push('}')
      lines.push('')
    })
    return lines.join('\n')
  }, [settings])

  const downloadSVG = useCallback(() => {
    const unit = settings.unit
    const width = 400
    const padding = 20
    const rulerWidth = 40
    const contentWidth = width - padding * 2 - rulerWidth
    let y = padding
    const blockRects: string[] = []
    const gapRects: string[] = []
    const labels: string[] = []

    settings.blocks.forEach((b, i) => {
      const blockX = padding + (b.align === 'center' ? (contentWidth - b.height) / 2 : b.align === 'right' ? contentWidth - b.height : 0)
      blockRects.push(`<rect x="${blockX}" y="${y}" width="${b.height}" height="${b.height}" fill="${b.bg}" stroke="#000" stroke-width="1"/>`)
      labels.push(`<text x="${padding}" y="${y + b.height / 2}" font-size="10" text-anchor="middle">${b.height}${unit}</text>`)
      y += b.height
      if (i < settings.blocks.length - 1) {
        const gapY = y
        gapRects.push(`<line x1="${padding}" y1="${gapY}" x2="${width - padding}" y2="${gapY}" stroke="#999" stroke-dasharray="4 4"/>`)
        gapRects.push(`<text x="${width / 2}" y="${gapY - 4}" font-size="10" fill="#666" text-anchor="middle">${b.gap}${unit}</text>`)
        y += b.gap
      }
    })

    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${y + padding}">` +
      `<rect width="100%" height="100%" fill="white"/>` +
      `<line x1="${padding + rulerWidth}" y1="${padding}" x2="${padding + rulerWidth}" y2="${y}" stroke="#ccc" stroke-width="1"/>` +
      blockRects.join('') + gapRects.join('') + labels.join('') +
      `<text x="${width - padding}" y="${y + 10}" font-size="10" fill="#333" text-anchor="end">Total: ${totalHeight}${unit}</text>` +
      `</svg>`

    const blob = new Blob([svg], { type: 'image/svg+xml' })
    downloadBlob(blob, 'layout-blueprint.svg')
  }, [settings, totalHeight])

  const handleCopyCSS = useCallback(() => {
    if (settings.blocks.length === 0) {
      toast.error('Add at least one block first.')
      return
    }
    const css = generateCSS()
    copyWithFeedback(css)
  }, [generateCSS, settings.blocks.length])

  const reset = useCallback(() => {
    set({ ...DEFAULTS })
    toast.success('Layout reset to default.')
  }, [set])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />

      <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
        <div className="space-y-2">
          <Label htmlFor="unit-select">Unit</Label>
          <Select value={settings.unit} onValueChange={(v) => set({ unit: v as 'px' | 'rem' })}>
            <SelectTrigger id="unit-select" className="min-h-11 w-24">
              <span>{settings.unit}</span>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="px">px</SelectItem>
              <SelectItem value="rem">rem</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <Button onClick={addBlock} className="min-h-11">
          <Plus className="mr-2 h-4 w-4" /> Add Block
        </Button>
        <Button variant="outline" onClick={reset} className="min-h-11">
          <RotateCcw className="mr-2 h-4 w-4" /> Reset
        </Button>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_260px]">
        <div className="space-y-3 rounded-lg border bg-background p-4">
          {settings.blocks.map((block, i) => (
            <div key={block.id} className="flex flex-col gap-2 rounded-md border p-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Block {i + 1}</span>
                <Button variant="ghost" size="icon" className="h-11 w-11" onClick={() => removeBlock(block.id)}>
                  <Trash2 className="h-4 w-4" />
                  <span className="sr-only">Remove block {i + 1}</span>
                </Button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <Label htmlFor={`height-${block.id}`}>Height</Label>
                  <Input
                    id={`height-${block.id}`}
                    type="number"
                    min={8}
                    max={1000}
                    value={block.height}
                    onChange={(e) => updateBlock(block.id, { height: Math.min(1000, Math.max(8, Number(e.target.value) || 8)) })}
                    className="min-h-11"
                  />
                </div>
                {i < settings.blocks.length - 1 && (
                  <div className="space-y-1">
                    <Label htmlFor={`gap-${block.id}`}>Gap below</Label>
                    <Input
                      id={`gap-${block.id}`}
                      type="number"
                      min={0}
                      max={500}
                      value={block.gap}
                      onChange={(e) => updateBlock(block.id, { gap: Math.min(500, Math.max(0, Number(e.target.value) || 0)) })}
                      className="min-h-11"
                    />
                  </div>
                )}
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <Label htmlFor={`align-${block.id}`}>Alignment</Label>
                  <Select
                    value={block.align}
                    onValueChange={(v) => updateBlock(block.id, { align: v })}
                  >
                    <SelectTrigger id={`align-${block.id}`} className="min-h-11">
                      <span>{ALIGN_OPTIONS.find(o => o.value === block.align)?.label}</span>
                    </SelectTrigger>
                    <SelectContent>
                      {ALIGN_OPTIONS.map(o => (
                        <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label htmlFor={`bg-${block.id}`}>Background</Label>
                  <Input
                    id={`bg-${block.id}`}
                    type="color"
                    value={block.bg}
                    onChange={(e) => updateBlock(block.id, { bg: e.target.value })}
                    className="min-h-11 h-11"
                  />
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="space-y-4">
          <div className="rounded-lg border bg-background p-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Ruler</span>
              <span className="text-sm text-muted-foreground">Total: {totalHeight}{settings.unit}</span>
            </div>
            <div className="mt-3 flex gap-2">
              <div className="relative w-2 rounded bg-border" style={{ height: 160 }}>
                <div className="absolute inset-x-0 top-0 h-px bg-foreground" />
                <div className="absolute inset-x-0 bottom-0 h-px bg-foreground" />
                <div className="absolute left-0 top-1/2 h-px w-full bg-foreground" />
              </div>
              <div className="flex-1 space-y-1">
                {settings.blocks.map((block, i) => (
                  <div key={block.id} className="space-y-1">
                    <div
                      className="rounded-sm border"
                      style={{ height: Math.max(8, (block.height / totalHeight) * 140), background: block.bg }}
                    />
                    {i < settings.blocks.length - 1 && (
                      <div className="text-center text-xs text-muted-foreground">
                        {block.gap}{settings.unit}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <Button onClick={handleCopyCSS} className="min-h-11">Copy CSS flexbox</Button>
            <Button variant="outline" onClick={downloadSVG} className="min-h-11">Download SVG blueprint</Button>
            <TwoStepClear
              question="Clear all blocks?"
              onErase={() => set({ blocks: [] })}
            />
          </div>
        </div>
      </div>
    </div>
  )
}