'use client'

// Blob Background Generator — creates organic CSS clip-path blobs.
// Computes polygon coordinates from a seeded PRNG entirely in the browser.

import { useCallback, useMemo, useState } from 'react'
import { Copy, Download, RefreshCw } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function BlobBgGenTool() {
  const [settings, setSettings] = useToolSettings('blob-bg-gen', {
    seed: 42,
    points: 8,
    smoothness: 0.5,
  })

  const [seed, setSeed] = useState(settings.seed)
  const [points, setPoints] = useState(settings.points)
  const [smoothness, setSmoothness] = useState(settings.smoothness)
  const [preview, setPreview] = useState<string>('')

  const generateBlob = useCallback((seedVal: number, pointCount: number, smoothVal: number): string => {
    const random = (() => {
      let s = seedVal % 2147483647
      if (s <= 0) s = 1
      return () => {
        s = (s * 16807) % 2147483647
        return (s - 1) / 2147483646
      }
    })()

    const n = Math.max(5, Math.min(12, Math.floor(pointCount)))
    const angles: number[] = []
    const radii: number[] = []
    for (let i = 0; i < n; i++) {
      angles.push((i / n) * Math.PI * 2)
      radii.push(0.5 + random() * 0.5)
    }

    const pointsArr: string[] = []
    for (let i = 0; i < n; i++) {
      const a0 = angles[i]
      const a1 = angles[(i + 1) % n]
      const r0 = radii[i]
      const r1 = radii[(i + 1) % n]
      const mid = (a0 + a1) / 2
      const dist = Math.abs(a1 - a0)
      const ctrlR = (r0 + r1) / 2 * (1 + smoothVal * 0.5)
      const ctrlX = 50 + ctrlR * 50 * Math.cos(mid - dist * 0.25)
      const ctrlY = 50 + ctrlR * 50 * Math.sin(mid - dist * 0.25)
      const x = 50 + r1 * 50 * Math.cos(a1)
      const y = 50 + r1 * 50 * Math.sin(a1)
      pointsArr.push(`${ctrlX.toFixed(2)}% ${ctrlY.toFixed(2)}%, ${x.toFixed(2)}% ${y.toFixed(2)}%`)
    }
    return `polygon(${pointsArr.join(', ')})`
  }, [])

  const run = useCallback(() => {
    if (Number.isNaN(seed) || seed <= 0) {
      toast.error('Enter a positive seed number.')
      return
    }
    const result = generateBlob(seed, points, smoothness)
    setPreview(result)
    settings.seed = seed
    settings.points = points
    settings.smoothness = smoothness
  }, [seed, points, smoothness, generateBlob, settings])

  const randomize = useCallback(() => {
    const newSeed = Math.floor(Math.random() * 100000) + 1
    setSeed(newSeed)
    const newPreview = generateBlob(newSeed, points, smoothness)
    setPreview(newPreview)
  }, [points, smoothness, generateBlob])

  const blobCss = useMemo(() => {
    if (!preview) return ''
    return `.blob-bg {\n  clip-path: ${preview};\n}`
  }, [preview])

  const download = useCallback(() => {
    if (!blobCss) {
      toast.error('Generate a blob first.')
      return
    }
    const blob = new Blob([blobCss], { type: 'text/css' })
    downloadBlob(blob, safeFilename('blob-background.css'))
  }, [blobCss])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="This tool runs entirely on your device. No data is sent anywhere." />

      <div className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="seed">Seed</Label>
          <div className="flex gap-2">
            <Input
              id="seed"
              type="number"
              value={seed}
              onChange={(e) => setSeed(Number(e.target.value))}
              className="min-h-11"
              aria-label="Blob seed"
            />
            <Button variant="outline" className="min-h-11" onClick={randomize} aria-label="Randomize blob">
              <RefreshCw className="h-4 w-4" />
            </Button>
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="points">Points: {points}</Label>
          <Slider
            id="points"
            min={5}
            max={12}
            step={1}
            value={[points]}
            onValueChange={(v) => setPoints(v[0])}
            className="min-h-11"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="smoothness">Smoothness: {Math.round(smoothness * 100)}%</Label>
          <Slider
            id="smoothness"
            min={0}
            max={1}
            step={0.05}
            value={[smoothness]}
            onValueChange={(v) => setSmoothness(v[0])}
            className="min-h-11"
          />
        </div>

        <Button onClick={run} className="min-h-11 w-full sm:w-auto">
          Generate Blob
        </Button>
      </div>

      {preview && (
        <div className="space-y-4">
          <div className="flex items-center justify-center rounded-xl border border-border bg-muted p-8">
            <div
              className="h-48 w-48 rounded-xl bg-gradient-to-br from-purple-500 to-pink-500"
              style={{ clipPath: preview }}
              aria-label="Blob preview"
            />
          </div>

          <div className="space-y-2">
            <Label>CSS Output</Label>
            <pre className="max-h-48 overflow-auto rounded-md border bg-background p-3 text-xs">
              {blobCss}
            </pre>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                size="sm"
                className="min-h-11"
                onClick={() => copyWithFeedback(blobCss)}
              >
                <Copy className="mr-2 h-4 w-4" /> Copy CSS
              </Button>
              <Button variant="outline" size="sm" className="min-h-11" onClick={download}>
                <Download className="mr-2 h-4 w-4" /> Download
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
