'use client'

// Solder Joint Inspector — classifies a PCB solder joint photo as shiny, dull, or
// grainy using on-device canvas pixel analysis. No uploads; everything stays here.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Separator } from '@/components/ui/separator'
import { downloadBlob, PrivacyStrip, DropZone, useFilePick, formatBytes, safeFilename } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { minConfidence: 60 }

type Classification = { label: string; confidence: number; detail: string }

type Result = {
  classification: Classification
  histogram: number[]
  lumaMean: number
  lumaVariance: number
  colorVariance: number
  gradientScore: number
  isDark: boolean
  isBlurry: boolean
  width: number
  height: number
}

export function SolderJointInspectorTool() {
  const [result, setResult] = useState<Result | null>(null)
  const [fileName, setFileName] = useState('')
  const [fileSize, setFileSize] = useState(0)
  const [settings, set] = useToolSettings('solder-joint-inspector', DEFAULTS)

  const analyze = useCallback((file: File) => {
    const reader = new FileReader()
    reader.onload = () => {
      const img = new Image()
      img.onload = () => {
        const canvas = document.createElement('canvas')
        canvas.width = img.width
        canvas.height = img.height
        const ctx = canvas.getContext('2d')
        if (!ctx) { toast.error('Could not read the image.'); return }
        ctx.drawImage(img, 0, 0)
        const { data } = ctx.getImageData(0, 0, img.width, img.height)
        const n = img.width * img.height
        const luma = new Float32Array(n)
        let lumaSum = 0, colorSum = 0
        const histogram = new Array(16).fill(0)
        for (let i = 0; i < n; i++) {
          const r = data[i * 4], g = data[i * 4 + 1], b = data[i * 4 + 2]
          const y = 0.299 * r + 0.587 * g + 0.114 * b
          luma[i] = y
          lumaSum += y
          const max = Math.max(r, g, b), min = Math.min(r, g, b)
          colorSum += (max - min) / 255
          const bin = Math.min(15, Math.floor(y / 256 * 16))
          histogram[bin]++
        }
        const lumaMean = lumaSum / n
        const colorVariance = colorSum / n
        let lumaVar = 0, gradSum = 0
        for (let i = 0; i < n; i++) {
          const d = luma[i] - lumaMean
          lumaVar += d * d
          const x = i % img.width, y = Math.floor(i / img.width)
          if (x < img.width - 1 && y < img.height - 1) {
            const dx = luma[i + 1] - luma[i]
            const dy = luma[i + img.width] - luma[i]
            gradSum += Math.sqrt(dx * dx + dy * dy)
          }
        }
        const lumaVariance = lumaVar / n
        const gradientScore = gradSum / ((img.width - 1) * (img.height - 1)) / 255
        const isDark = lumaMean < 40
        const isBlurry = lumaVariance < 300 && gradientScore < 0.02
        let label = 'dull', confidence = 50, detail = ''
        if (isDark || isBlurry) {
          label = 'unclear'
          confidence = Math.round(Math.min(95, Math.max(55, 100 - lumaMean + gradientScore * 2000)))
          detail = isDark ? 'Image is too dark.' : 'Image appears unfocused.'
        } else if (gradientScore > 0.05 && lumaVariance > 900 && colorVariance > 0.15) {
          label = 'grainy'
          confidence = Math.round(Math.min(98, 55 + gradientScore * 800 + colorVariance * 100))
          detail = 'High surface texture and color variation detected.'
        } else if (lumaVariance > 600 && gradientScore < 0.05) {
          label = 'shiny'
          confidence = Math.round(Math.min(98, 60 + (lumaVariance - 600) / 30))
          detail = 'Smooth bright surface with strong highlights.'
        } else {
          label = 'dull'
          confidence = Math.round(55 + (lumaVariance / 600) * 30)
          detail = 'Moderate reflectance and even tone.'
        }
        const c = Math.max(0, Math.min(100, confidence))
        if (c < settings.minConfidence) {
          label = 'unclear'
          detail = 'Confidence below threshold — consider a clearer photo.'
        }
        setResult({ classification: { label, confidence: c, detail }, histogram, lumaMean, lumaVariance, colorVariance, gradientScore, isDark, isBlurry, width: img.width, height: img.height })
        setFileName(file.name)
        setFileSize(file.size)
      }
      img.onerror = () => toast.error('Could not load that image.')
      img.src = reader.result as string
    }
    reader.onerror = () => toast.error('Could not read that file.')
    reader.readAsDataURL(file)
  }, [settings.minConfidence])

  const { pick, input } = useFilePick('image/*', false, false, (files) => {
    if (files[0]) analyze(files[0])
  })

  const downloadOverlay = useCallback(() => {
    if (!result) return
    const { width, height, classification } = result
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <rect x="0" y="0" width="${width}" height="${height}" fill="none" stroke="#f59e0b" stroke-width="4"/>
  <rect x="0" y="0" width="${width}" height="48" fill="rgba(0,0,0,0.6)"/>
  <text x="12" y="30" font-family="monospace" font-size="18" fill="#fbbf24">${classification.label.toUpperCase()} — ${classification.confidence}%</text>
</svg>`
    const blob = new Blob([svg], { type: 'image/svg+xml' })
    downloadBlob(blob, safeFilename(fileName.replace(/\.[^.]+$/, '') + '-overlay.svg', 'solder-overlay.svg'))
  }, [result, fileName])

  const maxHist = result ? Math.max(...result.histogram) : 1

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Pixel analysis happens in this tab; your photo never leaves this device." />
      {input}
      <DropZone onFiles={(files) => files[0] && analyze(files[0])} title="Drop a solder joint photo" hint="Close-up of a single joint, ideally well-lit" accept="image/*" multiple={false} />
      <Button onClick={pick} variant="outline" className="min-h-11 w-full sm:w-auto">Choose photo</Button>
      {result && (
        <Card>
          <CardContent className="space-y-4 pt-6">
            <div className="flex flex-wrap items-center gap-3">
              <Badge variant={result.classification.label === 'shiny' ? 'default' : result.classification.label === 'grainy' ? 'secondary' : 'outline'} className="min-h-7 text-sm">
                {result.classification.label}
              </Badge>
              <span className="text-sm text-muted-foreground">{result.classification.confidence}% confidence</span>
              <span className="text-xs text-muted-foreground">{fileName} · {formatBytes(fileSize)}</span>
            </div>
            <p className="text-sm">{result.classification.detail}</p>
            {(result.isDark || result.isBlurry) && (
              <p className="text-sm text-amber-600 dark:text-amber-400">
                Warning: {result.isDark ? 'this photo is too dark' : 'this photo looks unfocused'} — try a brighter, sharper image for a reliable classification.
              </p>
            )}
            <Separator />
            <div>
              <p className="mb-2 text-sm font-medium">Luma distribution</p>
              <div className="flex h-24 items-end gap-1">
                {result.histogram.map((v, i) => (
                  <div key={i} className="flex-1 rounded-t bg-primary/70" style={{ height: `${(v / maxHist) * 100}%` }} title={`Bin ${i}: ${v}px`} />
                ))}
              </div>
              <div className="mt-1 flex justify-between text-xs text-muted-foreground"><span>Dark</span><span>Bright</span></div>
            </div>
            <div className="space-y-2">
              <div className="flex justify-between text-xs"><span>Luma variance</span><span>{Math.round(result.lumaVariance)}</span></div>
              <Progress value={Math.min(100, result.lumaVariance / 20)} className="h-2" />
              <div className="flex justify-between text-xs"><span>Surface gradient</span><span>{result.gradientScore.toFixed(3)}</span></div>
              <Progress value={Math.min(100, result.gradientScore * 1000)} className="h-2" />
              <div className="flex justify-between text-xs"><span>Color variance</span><span>{result.colorVariance.toFixed(3)}</span></div>
              <Progress value={Math.min(100, result.colorVariance * 300)} className="h-2" />
            </div>
            <div className="flex flex-wrap gap-2">
              <Button onClick={downloadOverlay} variant="outline" className="min-h-11">Download SVG overlay</Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
