'use client'

// Book Spine Labels — creates a printable sheet of spine labels with
// auto-fitting text. Everything is drawn on a canvas in this tab.

import { useCallback, useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Switch } from '@/components/ui/switch'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { cn } from '@/lib/utils'

const DEFAULTS = {
  fontSize: 10,
  borderColor: '#000000',
  showMargin: true,
  labelSize: 'standard' as 'standard' | 'custom',
  customWidth: 1,
  customHeight: 1.5,
}

const LABEL_SIZES = {
  standard: { width: 1, height: 1.5 },
  custom: { width: 1, height: 1.5 },
}

const SHEET_DPI = 300
const SHEET_WIDTH_IN = 8.5
const SHEET_HEIGHT_IN = 11
const MARGIN_IN = 0.5
const GAP_IN = 0.125

export function BookSpineLabelGeneratorTool() {
  const [settings, set] = useToolSettings('book-spine-label-generator', DEFAULTS)
  const [title, setTitle] = useState('')
  const [author, setAuthor] = useState('')
  const [callNumber, setCallNumber] = useState('')
  const canvasRef = useRef<HTMLCanvasElement>(null)

  const labelSize = useMemo(() => {
    if (settings.labelSize === 'custom') {
      return { width: settings.customWidth, height: settings.customHeight }
    }
    return LABEL_SIZES.standard
  }, [settings.labelSize, settings.customWidth, settings.customHeight])

  const renderLabels = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const sheetW = SHEET_WIDTH_IN * SHEET_DPI
    const sheetH = SHEET_HEIGHT_IN * SHEET_DPI
    canvas.width = sheetW
    canvas.height = sheetH
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, sheetW, sheetH)

    const labelW = labelSize.width * SHEET_DPI
    const labelH = labelSize.height * SHEET_DPI
    const margin = (settings.showMargin ? MARGIN_IN : 0) * SHEET_DPI
    const gap = GAP_IN * SHEET_DPI

    const cols = Math.max(1, Math.floor((sheetW - margin * 2 + gap) / (labelW + gap)))
    const rows = Math.max(1, Math.floor((sheetH - margin * 2 + gap) / (labelH + gap)))

    const lines = [title, author, callNumber].filter(Boolean)
    if (lines.length === 0) {
      toast.error('Enter a title, author, or call number first.')
      return
    }

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = margin + c * (labelW + gap)
        const y = margin + r * (labelH + gap)

        ctx.strokeStyle = settings.borderColor
        ctx.lineWidth = 2
        ctx.strokeRect(x, y, labelW, labelH)

        const padding = 8 * (SHEET_DPI / 96)
        const textW = labelW - padding * 2
        const textH = labelH - padding * 2

        let fontSize = settings.fontSize * (SHEET_DPI / 96)
        const maxLines = 6
        let currentLines: string[] = []

        while (fontSize > 6 * (SHEET_DPI / 96)) {
          currentLines = []
          for (const line of lines) {
            const words = line.split(/\s+/)
            let currentLine = ''
            for (const word of words) {
              const testLine = currentLine ? currentLine + ' ' + word : word
              ctx.font = `bold ${fontSize}px Arial, sans-serif`
              const width = ctx.measureText(testLine).width
              if (width > textW && currentLine) {
                currentLines.push(currentLine)
                currentLine = word
              } else {
                currentLine = testLine
              }
            }
            if (currentLine) currentLines.push(currentLine)
          }

          const lineHeight = fontSize * 1.2
          if (currentLines.length <= maxLines && currentLines.length * lineHeight <= textH) {
            break
          }
          fontSize -= 0.5 * (SHEET_DPI / 96)
        }

        if (currentLines.length === 0) {
          currentLines = lines
        }

        const lineHeight = fontSize * 1.2
        const totalTextH = currentLines.length * lineHeight
        let textY = y + (labelH - totalTextH) / 2 + lineHeight * 0.8
        ctx.fillStyle = '#000000'
        ctx.font = `bold ${fontSize}px Arial, sans-serif`
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'

        for (const line of currentLines) {
          ctx.fillText(line, x + labelW / 2, textY)
          textY += lineHeight
        }
      }
    }
  }, [title, author, callNumber, settings, labelSize])

  const download = useCallback(() => {
    renderLabels()
    const canvas = canvasRef.current
    if (!canvas) return
    canvas.toBlob((blob) => {
      if (blob) {
        downloadBlob(blob, 'book-spine-labels.png')
      }
    }, 'image/png')
  }, [renderLabels])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="All labels are drawn on a canvas in this tab — nothing is uploaded." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="spine-title">Book title</Label>
          <Input
            id="spine-title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="The Great Gatsby"
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="spine-author">Author</Label>
          <Input
            id="spine-author"
            value={author}
            onChange={(e) => setAuthor(e.target.value)}
            placeholder="F. Scott Fitzgerald"
            className="min-h-11"
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="spine-call">Call number (optional)</Label>
        <Input
          id="spine-call"
          value={callNumber}
          onChange={(e) => setCallNumber(e.target.value)}
          placeholder="813.54"
          className="min-h-11"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="spine-size">Label size</Label>
          <Select value={settings.labelSize} onValueChange={(v) => set({ labelSize: v as 'standard' | 'custom' })}>
            <SelectTrigger id="spine-size" className="min-h-11">
              <SelectValue placeholder="Select size" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="standard">Standard (1 × 1.5 in)</SelectItem>
              <SelectItem value="custom">Custom</SelectItem>
            </SelectContent>
          </Select>
        </div>
        {settings.labelSize === 'custom' && (
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-2">
              <Label htmlFor="spine-width">Width (in)</Label>
              <Input
                id="spine-width"
                type="number"
                min={0.5}
                max={4}
                step={0.1}
                value={settings.customWidth}
                onChange={(e) => set({ customWidth: parseFloat(e.target.value) || 1 })}
                className="min-h-11"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="spine-height">Height (in)</Label>
              <Input
                id="spine-height"
                type="number"
                min={0.5}
                max={6}
                step={0.1}
                value={settings.customHeight}
                onChange={(e) => set({ customHeight: parseFloat(e.target.value) || 1.5 })}
                className="min-h-11"
              />
            </div>
          </div>
        )}
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label htmlFor="spine-font">Font size: {settings.fontSize}pt</Label>
        </div>
        <Slider
          id="spine-font"
          min={6}
          max={18}
          step={0.5}
          value={[settings.fontSize]}
          onValueChange={(v) => set({ fontSize: v[0] })}
          className="py-2"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="spine-border">Border color</Label>
          <div className="flex items-center gap-2">
            <Input
              id="spine-border"
              type="color"
              value={settings.borderColor}
              onChange={(e) => set({ borderColor: e.target.value })}
              className="min-h-11 w-20"
            />
            <span className="text-sm text-muted-foreground">{settings.borderColor}</span>
          </div>
        </div>
        <div className="flex items-center justify-between gap-2 rounded-md border p-3">
          <div>
            <Label htmlFor="spine-margin" className="text-sm font-medium">Show page margins</Label>
            <p className="text-xs text-muted-foreground">Add 0.5 in padding around the sheet</p>
          </div>
          <Switch
            id="spine-margin"
            checked={settings.showMargin}
            onCheckedChange={(v) => set({ showMargin: v })}
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={renderLabels} className="min-h-11">
          Preview
        </Button>
        <Button onClick={download} variant="default" className="min-h-11">
          Download PNG
        </Button>
      </div>

      <div className="rounded-md border bg-background p-2">
        <canvas
          ref={canvasRef}
          className={cn(
            'w-full rounded-sm',
            title || author || callNumber ? 'block' : 'hidden'
          )}
          aria-label="Preview of your book spine labels"
        />
        {!title && !author && !callNumber && (
          <p className="py-8 text-center text-sm text-muted-foreground">
            Enter book details above to preview your labels.
          </p>
        )}
      </div>
    </div>
  )
}
