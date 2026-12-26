'use client'

// Opacity Scale Generator — creates a scale of alpha steps from a brand color
// and emits them as CSS variables. Everything runs locally in the browser.

import { useCallback, useState } from 'react'
import { Check, Copy, Download } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const HEX_RE = /^#?([0-9a-fA-F]{6}|[0-9a-fA-F]{3})$/

export function OpacityScaleGenTool() {
  const [settings, setSettings] = useToolSettings('opacity-scale-gen', {
    color: '#4F46E5',
    steps: 10,
    prefix: 'brand',
  })

  const [color, setColor] = useState(settings.color)
  const [steps, setSteps] = useState(settings.steps)
  const [prefix, setPrefix] = useState(settings.prefix)
  const [result, setResult] = useState('')

  const buildScale = useCallback(() => {
    const trimmed = color.trim()
    if (!HEX_RE.test(trimmed)) {
      toast.error('Enter a valid hex color (e.g. #4F46E5).')
      return
    }

    const hex = trimmed.startsWith('#') ? trimmed.slice(1) : trimmed
    const full =
      hex.length === 3
        ? hex.split('').map((c) => c + c).join('')
        : hex

    const safePrefix = prefix.trim() || 'brand'
    const lines = []
    for (let i = 1; i <= steps; i++) {
      const alpha = Math.round((i / steps) * 100)
      const alphaHex = Math.round((i / steps) * 255)
        .toString(16)
        .padStart(2, '0')
      lines.push(`  --${safePrefix}-${alpha}: #${full}${alphaHex};`)
    }

    const css = `:root {\n${lines.join('\n')}\n}`
    setResult(css)
    toast.success('Opacity scale generated.')
  }, [color, steps, prefix])

  const handleDownload = useCallback(() => {
    if (!result) {
      toast.error('Generate a scale first.')
      return
    }
    const name = safeFilename(`${prefix.trim() || 'brand'}-opacity-scale.css`)
    downloadBlob(new Blob([result], { type: 'text/css' }), name)
  }, [result, prefix])

  const hexColor = HEX_RE.test(color.trim())
    ? color.trim().startsWith('#') ? color.trim() : `#${color.trim()}`
    : '#ffffff'

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="Color processing happens in this tab — nothing leaves your device." />

      <div className="space-y-2">
        <Label htmlFor="color">Brand color (hex)</Label>
        <div className="flex gap-2">
          <Input
            id="color"
            value={color}
            onChange={(e) => setColor(e.target.value)}
            placeholder="#4F46E5"
            className="min-h-11 font-mono"
          />
          <div
            className="h-11 w-14 shrink-0 rounded-md border border-border"
            style={{ backgroundColor: hexColor }}
            aria-hidden="true"
          />
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label htmlFor="steps">Steps: {steps}</Label>
          <span className="text-sm text-muted-foreground">5–20</span>
        </div>
        <Slider
          id="steps"
          min={5}
          max={20}
          step={1}
          value={[steps]}
          onValueChange={(v) => setSteps(v[0])}
          className="min-h-11"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="prefix">Variable prefix</Label>
        <Input
          id="prefix"
          value={prefix}
          onChange={(e) => setPrefix(e.target.value.replace(/[^a-zA-Z0-9-_]/g, ''))}
          placeholder="brand"
          className="min-h-11 font-mono"
        />
      </div>

      <Button onClick={buildScale} className="min-h-11 w-full sm:w-auto">
        Generate scale
      </Button>

      {result && (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-1.5">
            {Array.from({ length: steps }, (_, i) => {
              const alpha = Math.round(((i + 1) / steps) * 100)
              return (
                <div
                  key={alpha}
                  className="h-10 w-10 rounded-md border border-border"
                  style={{ backgroundColor: `${hexColor}${Math.round(((i + 1) / steps) * 255).toString(16).padStart(2, '0')}` }}
                  title={`${alpha}%`}
                />
              )
            })}
          </div>

          <div className="flex items-start gap-2">
            <pre className="max-h-64 flex-1 overflow-auto rounded-md border bg-background p-3 text-xs leading-relaxed">
              <code>{result}</code>
            </pre>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              className="min-h-11"
              onClick={() => copyWithFeedback(result)}
            >
              <Copy className="mr-2 h-4 w-4" />
              Copy CSS
            </Button>
            <Button
              variant="outline"
              className="min-h-11"
              onClick={handleDownload}
            >
              <Download className="mr-2 h-4 w-4" />
              Download .css
            </Button>
            <Button
              variant="outline"
              className="min-h-11"
              onClick={() => { setResult(''); toast.info('Cleared output.') }}
            >
              <Check className="mr-2 h-4 w-4" />
              Clear
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
