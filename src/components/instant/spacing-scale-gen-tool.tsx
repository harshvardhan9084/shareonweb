'use client'

// Spacing Scale Generator — builds a 4/8-base spacing token scale as CSS
// custom properties. All math happens locally in this tab; nothing is sent
// anywhere.

import { useCallback, useMemo, useState } from 'react'
import { Copy, Download, Ruler } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, downloadBlob, PrivacyStrip, safeFilename } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function SpacingScaleGenTool() {
  const [settings, setSettings] = useToolSettings('spacing-scale-gen', {
    base: '4',
    factor: '1.5',
    steps: '8',
  })

  const [base, setBase] = useState(settings.base)
  const [factor, setFactor] = useState(settings.factor)
  const [steps, setSteps] = useState(settings.steps)

  const parsedBase = parseInt(base, 10) || 0
  const parsedFactor = parseFloat(factor) || 1
  const parsedSteps = Math.min(Math.max(parseInt(steps, 10) || 1, 1), 12)

  const tokens = useMemo(() => {
    if (parsedBase <= 0 || parsedFactor <= 1) return []
    const out: { name: string; value: string }[] = []
    let value = parsedBase
    for (let i = 1; i <= parsedSteps; i++) {
      out.push({ name: `space-${i}`, value: `${Math.round(value)}px` })
      value *= parsedFactor
    }
    return out
  }, [parsedBase, parsedFactor, parsedSteps])

  const cssOutput = useMemo(() => {
    if (tokens.length === 0) return ''
    const lines = tokens.map((t) => `  --${t.name}: ${t.value};`)
    return `:root {\n${lines.join('\n')}\n}`
  }, [tokens])

  const handleGenerate = useCallback(() => {
    if (parsedBase <= 0) {
      toast.error('Base must be a positive number.')
      return
    }
    if (parsedFactor <= 1) {
      toast.error('Scale factor must be greater than 1.')
      return
    }
    settings.base = base
    settings.factor = factor
    settings.steps = steps
    if (tokens.length === 0) {
      toast.error('Could not generate tokens — check your inputs.')
      return
    }
    toast.success(`Generated ${tokens.length} spacing tokens.`)
  }, [base, factor, steps, parsedBase, parsedFactor, tokens.length, settings])

  const handleDownload = useCallback(() => {
    if (!cssOutput) return
    const blob = new Blob([cssOutput], { type: 'text/css' })
    downloadBlob(blob, safeFilename('spacing-scale.css'))
  }, [cssOutput])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="base">Base (px)</Label>
          <Input
            id="base"
            type="number"
            min="1"
            value={base}
            onChange={(e) => setBase(e.target.value)}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="factor">Scale factor</Label>
          <Input
            id="factor"
            type="number"
            min="1.1"
            step="0.1"
            value={factor}
            onChange={(e) => setFactor(e.target.value)}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="steps">Steps</Label>
          <Select value={String(parsedSteps)} onValueChange={(v) => setSteps(v)}>
            <SelectTrigger id="steps" className="min-h-11 w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {[4, 6, 8, 10, 12].map((n) => (
                <SelectItem key={n} value={String(n)}>
                  {n}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <Button onClick={handleGenerate} className="min-h-11 w-full sm:w-auto">
        <Ruler className="mr-2 h-4 w-4" />
        Generate scale
      </Button>

      {cssOutput && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <code className="max-h-64 flex-1 overflow-auto break-all rounded-md border bg-background p-3 text-xs leading-relaxed">
              {cssOutput}
            </code>
            <div className="flex flex-col gap-2">
              <Button
                variant="outline"
                size="sm"
                className="min-h-11"
                onClick={() => copyWithFeedback(cssOutput)}
              >
                <Copy className="mr-2 h-4 w-4" />
                Copy
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="min-h-11"
                onClick={handleDownload}
              >
                <Download className="mr-2 h-4 w-4" />
                Download
              </Button>
            </div>
          </div>
          <div className="rounded-md border p-3">
            <p className="mb-2 text-sm font-medium">Preview</p>
            <div className="flex flex-wrap gap-2">
              {tokens.map((t) => (
                <div key={t.name} className="flex items-center gap-1 rounded bg-muted px-2 py-1 text-xs">
                  <span className="font-mono">{t.name}</span>
                  <span className="text-muted-foreground">{t.value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
