'use client'

// Card Grid Tiler — generates an exact CSS grid layout for print-and-cut cards.
// All math happens in this tab; your page and card settings never leave the device.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger } from '@/components/ui/select'
import { downloadBlob, copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  pageSize: 'a4',
  cardW: 85,
  cardH: 55,
  margin: 10,
  gutter: 5,
  unit: 'mm',
}

const PAGE_SIZES: Record<string, { w: number; h: number; name: string }> = {
  a4: { w: 210, h: 297, name: 'A4' },
  letter: { w: 215.9, h: 279.4, name: 'Letter' },
}

const MM_TO_IN = 1 / 25.4

function mmToPx(mm: number, dpi = 96) {
  return Math.round(mm * MM_TO_IN * dpi)
}

function toInches(mm: number) {
  return (mm * MM_TO_IN).toFixed(2) + ' in'
}

export function DesignCardGridTilerTool() {
  const [settings, set] = useToolSettings('design-card-grid-tiler', DEFAULTS)
  const [showPreview, setShowPreview] = useState(true)

  const page = PAGE_SIZES[settings.pageSize]
  const pageW = settings.unit === 'in' ? page.w / 25.4 : page.w
  const pageH = settings.unit === 'in' ? page.h / 25.4 : page.h
  const cardW = settings.unit === 'in' ? settings.cardW : settings.cardW
  const cardH = settings.unit === 'in' ? settings.cardH : settings.cardH

  const usableW = pageW - settings.margin * 2
  const usableH = pageH - settings.margin * 2

  const cols = Math.max(1, Math.floor((usableW + settings.gutter) / (cardW + settings.gutter)))
  const rows = Math.max(1, Math.floor((usableH + settings.gutter) / (cardH + settings.gutter)))
  const total = cols * rows

  const tooLarge = cardW > usableW || cardH > usableH
  const zeroCards = total === 0

  const cssSnippet = useMemo(() => {
    if (tooLarge || zeroCards) return ''
    return `/* ${cols} × ${rows} card grid */
.grid {
  display: grid;
  grid-template-columns: repeat(${cols}, ${cardW}${settings.unit});
  grid-template-rows: repeat(${rows}, ${cardH}${settings.unit});
  gap: ${settings.gutter}${settings.unit};
  padding: ${settings.margin}${settings.unit};
  width: ${pageW}${settings.unit};
  height: ${pageH}${settings.unit};
  margin: 0 auto;
  box-sizing: border-box;
}`
  }, [cols, rows, cardW, cardH, settings.gutter, settings.margin, settings.unit, pageW, pageH, tooLarge, zeroCards])

  const downloadPng = useCallback(() => {
    if (tooLarge) {
      toast.error('Card is too large for the page. Reduce card size or margin.')
      return
    }
    if (zeroCards) {
      toast.error('No cards fit. Check your measurements.')
      return
    }

    const svg = `
<svg xmlns="http://www.w3.org/2000/svg" width="${pageW}" height="${pageH}" viewBox="0 0 ${pageW} ${pageH}">
  <rect width="100%" height="100%" fill="white"/>
  ${Array.from({ length: rows }, (_, r) =>
    Array.from({ length: cols }, (_, c) => {
      const x = settings.margin + c * (cardW + settings.gutter)
      const y = settings.margin + r * (cardH + settings.gutter)
      return `<rect x="${x}" y="${y}" width="${cardW}" height="${cardH}" fill="none" stroke="#111" stroke-width="0.3"/>`
    }).join('')
  ).join('')}
</svg>`

    const blob = new Blob([svg], { type: 'image/svg+xml' })
    const url = URL.createObjectURL(blob)
    const img = new Image()
    img.onload = () => {
      const canvas = document.createElement('canvas')
      canvas.width = mmToPx(pageW)
      canvas.height = mmToPx(pageH)
      const ctx = canvas.getContext('2d')
      if (!ctx) return
      ctx.fillStyle = '#fff'
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
      canvas.toBlob((pngBlob) => {
        if (pngBlob) downloadBlob(pngBlob, 'card-grid.png')
        URL.revokeObjectURL(url)
      }, 'image/png')
    }
    img.src = url
  }, [cols, rows, cardW, cardH, settings.margin, settings.gutter, pageW, pageH, tooLarge, zeroCards])

  const downloadCss = useCallback(() => {
    if (!cssSnippet) {
      toast.error('No grid to export. Check your settings.')
      return
    }
    const blob = new Blob([cssSnippet], { type: 'text/css' })
    downloadBlob(blob, 'card-grid.css')
  }, [cssSnippet])

  const previewStyle = useMemo(() => {
    if (tooLarge || zeroCards) return {}
    const scale = Math.min(1, 320 / pageW)
    return {
      width: `${pageW * scale}px`,
      height: `${pageH * scale}px`,
      display: 'grid',
      gridTemplateColumns: `repeat(${cols}, ${cardW * scale}px)`,
      gridTemplateRows: `repeat(${rows}, ${cardH * scale}px)`,
      gap: `${settings.gutter * scale}px`,
      padding: `${settings.margin * scale}px`,
      boxSizing: 'border-box' as const,
      border: '1px solid #d4d4d8',
      background: '#fafafa',
    }
  }, [cols, rows, cardW, cardH, settings.gutter, settings.margin, pageW, pageH, tooLarge, zeroCards])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="All calculations and rendering happen in this tab. Nothing is uploaded." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="page-size">Page size</Label>
          <Select value={settings.pageSize} onValueChange={(v) => set({ pageSize: v })}>
            <SelectTrigger id="page-size" className="min-h-11 w-full">
              <span>{PAGE_SIZES[settings.pageSize].name}</span>
            </SelectTrigger>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="unit">Unit</Label>
          <Select value={settings.unit} onValueChange={(v) => set({ unit: v })}>
            <SelectTrigger id="unit" className="min-h-11 w-full">
              <span>{settings.unit === 'mm' ? 'Millimeters' : 'Inches'}</span>
            </SelectTrigger>
          </Select>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="card-w">Card width</Label>
          <Input
            id="card-w"
            type="number"
            min={1}
            value={settings.cardW}
            onChange={(e) => set({ cardW: Math.max(1, Number(e.target.value)) })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="card-h">Card height</Label>
          <Input
            id="card-h"
            type="number"
            min={1}
            value={settings.cardH}
            onChange={(e) => set({ cardH: Math.max(1, Number(e.target.value)) })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="margin">Page margin</Label>
          <Input
            id="margin"
            type="number"
            min={0}
            value={settings.margin}
            onChange={(e) => set({ margin: Math.max(0, Number(e.target.value)) })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="gutter">Gutter</Label>
          <Input
            id="gutter"
            type="number"
            min={0}
            value={settings.gutter}
            onChange={(e) => set({ gutter: Math.max(0, Number(e.target.value)) })}
            className="min-h-11"
          />
        </div>
      </div>

      {tooLarge && (
        <div className="rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-800">
          Card is too large for the page. Reduce card size or margin.
        </div>
      )}
      {zeroCards && !tooLarge && (
        <div className="rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-800">
          No cards fit with these settings. Try a smaller card or larger page.
        </div>
      )}

      <div className="rounded-md border bg-background p-4">
        <div className="mb-2 text-sm font-medium">Results</div>
        <div className="text-lg font-semibold">
          {total} cards fit ({cols} across × {rows} down)
        </div>
        <div className="text-sm text-muted-foreground">
          {settings.unit === 'mm' ? `${pageW} × ${pageH} mm` : toInches(pageW) + ' × ' + toInches(pageH)} page
        </div>
      </div>

      {showPreview && !tooLarge && !zeroCards && (
        <div className="rounded-md border bg-background p-4">
          <div className="mb-3 text-sm font-medium">Preview cut lines</div>
          <div className="overflow-x-auto">
            <div style={previewStyle}>
              {Array.from({ length: total }).map((_, i) => (
                <div
                  key={i}
                  className="rounded-[2px] border border-dashed border-zinc-400 bg-white"
                  style={{ minWidth: 0, minHeight: 0 }}
                />
              ))}
            </div>
          </div>
        </div>
      )}

      <div className="space-y-2">
        <Label htmlFor="css-output">CSS grid snippet</Label>
        <div className="rounded-md border bg-muted/40 p-3">
          <pre className="overflow-x-auto whitespace-pre-wrap text-xs">
            {cssSnippet || 'Adjust settings to generate a snippet.'}
          </pre>
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        <Button onClick={() => copyWithFeedback(cssSnippet)} className="min-h-11" disabled={!cssSnippet}>
          Copy CSS
        </Button>
        <Button variant="outline" onClick={downloadCss} className="min-h-11" disabled={!cssSnippet}>
          Download CSS
        </Button>
        <Button variant="outline" onClick={downloadPng} className="min-h-11">
          Download PNG preview
        </Button>
      </div>
    </div>
  )
}