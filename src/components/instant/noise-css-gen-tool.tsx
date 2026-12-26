'use client'

// CSS Noise Background — generates an SVG data-URI noise texture and wraps it
// in a background-image CSS rule. All randomness comes from Math.random() in
// this tab, so nothing is sent anywhere.

import { useCallback, useMemo, useState } from 'react'
import { Copy, Download } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function NoiseCssGenTool() {
  const settings = useToolSettings('sow-noise-css-gen-settings-v1', {
    opacity: 0.05,
    size: 128,
    seed: 'shareonweb',
  })

  const [opacity, setOpacity] = useState(settings.opacity)
  const [size, setSize] = useState(settings.size)
  const [seed, setSeed] = useState(settings.seed)

  // Deterministic PRNG from a string seed (mulberry32 style, but simpler).
  const hashSeed = useCallback((s: string) => {
    let h = 1779033703 ^ s.length
    for (let i = 0; i < s.length; i++) {
      h = Math.imul(h ^ s.charCodeAt(i), 3432918353)
      h = (h << 13) | (h >>> 19)
    }
    return () => {
      h = Math.imul(h ^ (h >>> 16), 2246822507)
      h = Math.imul(h ^ (h >>> 13), 3266489909)
      h ^= h >>> 16
      return (h >>> 0) / 4294967296
    }
  }, [])

  const noiseSvg = useMemo(() => {
    const rand = hashSeed(seed)
    const total = size * size
    const values: string[] = []
    for (let i = 0; i < total; i++) {
      const v = Math.floor(rand() * 256)
      values.push(v.toString(16).padStart(2, '0'))
    }
    const dataUri =
      'data:image/svg+xml;charset=utf-8,' +
      encodeURIComponent(
        `<svg xmlns='http://www.w3.org/2000/svg' width='${size}' height='${size}'>` +
          `<filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' seed='${seed}' stitchTiles='stitch'/></filter>` +
          `<rect width='100%' height='100%' filter='url(#n)' opacity='${opacity}'/>` +
          '</svg>'
      )
    return dataUri
  }, [size, opacity, seed, hashSeed])

  const cssOutput = useMemo(() => {
    return `background-image: url("${noiseSvg}");`
  }, [noiseSvg])

  const handleCopy = useCallback(() => {
    copyWithFeedback(cssOutput)
  }, [cssOutput])

  const handleDownload = useCallback(() => {
    if (!cssOutput) return
    const blob = new Blob([cssOutput], { type: 'text/css' })
    downloadBlob(blob, safeFilename('noise-background.css'))
  }, [cssOutput])

  const handleSeedChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const v = e.target.value
    setSeed(v)
    if (!v.trim()) {
      toast.error('Seed cannot be empty.')
    }
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="noise-opacity">Opacity</Label>
        <Slider
          id="noise-opacity"
          min={0}
          max={0.5}
          step={0.01}
          value={[opacity]}
          onValueChange={(v) => setOpacity(v[0])}
          className="min-h-11"
        />
        <p className="text-xs text-muted-foreground">{Math.round(opacity * 100)}%</p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="noise-size">Grain Size (px)</Label>
        <Slider
          id="noise-size"
          min={16}
          max={512}
          step={16}
          value={[size]}
          onValueChange={(v) => setSize(v[0])}
          className="min-h-11"
        />
        <p className="text-xs text-muted-foreground">{size}px</p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="noise-seed">Seed</Label>
        <Input
          id="noise-seed"
          type="text"
          value={seed}
          onChange={handleSeedChange}
          className="min-h-11"
        />
      </div>

      <div className="rounded-md border p-4">
        <div
          className="h-24 w-full rounded-md border"
          style={{ backgroundImage: `url("${noiseSvg}")`, backgroundSize: `${size}px` }}
        />
        <p className="mt-2 text-xs text-muted-foreground">Live preview</p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="noise-output">CSS Output</Label>
        <textarea
          id="noise-output"
          readOnly
          value={cssOutput}
          className="min-h-24 w-full rounded-md border bg-background p-3 font-mono text-xs"
        />
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={handleCopy} className="min-h-11 flex-1">
          <Copy className="mr-2 h-4 w-4" /> Copy
        </Button>
        <Button onClick={handleDownload} variant="outline" className="min-h-11 flex-1">
          <Download className="mr-2 h-4 w-4" /> Download .css
        </Button>
      </div>
    </div>
  )
}
