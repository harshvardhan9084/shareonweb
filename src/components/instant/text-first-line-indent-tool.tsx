'use client'

// First Line Indenter — paste a paragraph, pick an indent size in inches,
// points, or centimeters, and see a live preview with a visible indent guide.
// Everything happens in this tab; no text leaves the device.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  unit: 'in',
  size: 0.5,
}

const UNIT_TO_PX: Record<string, number> = {
  in: 96,
  pt: 96 / 72,
  cm: 96 / 2.54,
}

const UNIT_LABELS: Record<string, string> = {
  in: 'Inches',
  pt: 'Points',
  cm: 'Centimeters',
}

export function TextFirstLineIndentTool() {
  const [text, setText] = useState('')
  const [settings, set] = useToolSettings('text-first-line-indent', DEFAULTS)

  const unit = settings.unit
  const size = settings.size
  const indentPx = size * UNIT_TO_PX[unit]
  const cssIndent = `${size}${unit}`

  const css = `p {
  text-indent: ${cssIndent};
}`

  const handleCopy = useCallback(() => {
    if (!text.trim()) {
      toast.error('Paste a paragraph first.')
      return
    }
    copyWithFeedback(css)
  }, [css, text])

  const handleClear = useCallback(() => {
    setText('')
    toast('Cleared')
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your text is processed only in this tab and never leaves your device." />

      <div className="space-y-2">
        <Label htmlFor="paragraph-input">Paragraph</Label>
        <Textarea
          id="paragraph-input"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Paste your paragraph here…"
          className="min-h-32"
        />
        <TwoStepClear
          question="Clear the paragraph?"
          onErase={handleClear}
          trigger={<Button variant="ghost" size="sm" disabled={!text}>Clear</Button>}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="unit-select">Unit</Label>
          <Select
            value={unit}
            onValueChange={(v) => set({ unit: v })}
          >
            <SelectTrigger id="unit-select" className="min-h-11">
              <span>{UNIT_LABELS[unit]}</span>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="in">Inches</SelectItem>
              <SelectItem value="pt">Points</SelectItem>
              <SelectItem value="cm">Centimeters</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="indent-slider">Indent Size</Label>
          <Slider
            id="indent-slider"
            value={[size]}
            onValueChange={(v) => set({ size: v[0] })}
            min={0.1}
            max={unit === 'pt' ? 72 : 3}
            step={unit === 'pt' ? 1 : 0.1}
          />
          <p className="text-sm text-muted-foreground">
            {size} {UNIT_LABELS[unit].toLowerCase()}
          </p>
        </div>
      </div>

      <div className="space-y-2">
        <Label>Preview</Label>
        <div className="rounded-md border border-border bg-muted p-4">
          {text.trim() ? (
            <div className="relative">
              <div
                className="absolute inset-y-0 left-0 w-px bg-primary/60"
                style={{ left: `${indentPx}px` }}
              />
              <p
                style={{ textIndent: `${indentPx}px` }}
                className="text-sm leading-relaxed"
              >
                {text}
              </p>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              Paste a paragraph above to see the preview.
            </p>
          )}
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="css-output">CSS</Label>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-start">
          <pre
            id="css-output"
            className="flex-1 select-all overflow-x-auto rounded-md border border-border bg-background p-3 text-sm"
          >
            {css}
          </pre>
          <Button
            variant="outline"
            onClick={handleCopy}
            className="min-h-11 w-full sm:w-auto"
          >
            Copy CSS
          </Button>
        </div>
      </div>
    </div>
  )
}