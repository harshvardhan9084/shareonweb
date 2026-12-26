'use client'

// PPI Calculator — computes pixels per inch from resolution and diagonal size.
// Pure client-side geometry; nothing is uploaded or processed remotely.

import { useCallback, useMemo, useState } from 'react'
import { Check, Copy, Download } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { PrivacyStrip, copyWithFeedback, downloadBlob, safeFilename } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

interface PpiResult {
  ppi: number
  aspect: string
  megapixels: number
}

function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b)
}

function computePpi(width: number, height: number, diagonal: number): PpiResult | null {
  if (!Number.isFinite(width) || !Number.isFinite(height) || !Number.isFinite(diagonal)) return null
  if (width <= 0 || height <= 0 || diagonal <= 0) return null
  const pixels = Math.sqrt(width * width + height * height)
  const ppi = pixels / diagonal
  const divisor = gcd(width, height)
  const aspect = `${width / divisor}:${height / divisor}`
  const megapixels = (width * height) / 1_000_000
  return { ppi: Math.round(ppi * 100) / 100, aspect, megapixels: Math.round(megapixels * 100) / 100 }
}

export function ScreenDpiTool() {
  const [width, setWidth] = useState('1920')
  const [height, setHeight] = useState('1080')
  const [diagonal, setDiagonal] = useState('27')
  const [copied, setCopied] = useState(false)
  const [settings, setSettings] = useToolSettings('screen-dpi', { decimals: 2 })

  const widthNum = Number(width)
  const heightNum = Number(height)
  const diagonalNum = Number(diagonal)

  const result = useMemo(
    () => computePpi(widthNum, heightNum, diagonalNum),
    [widthNum, heightNum, diagonalNum],
  )

  const outputText = useMemo(() => {
    if (!result) return ''
    return `PPI: ${result.ppi}\nAspect ratio: ${result.aspect}\nMegapixels: ${result.megapixels}`
  }, [result])

  const handleCopy = useCallback(() => {
    if (!outputText) {
      toast.error('Enter valid positive numbers for all fields.')
      return
    }
    copyWithFeedback(outputText)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }, [outputText])

  const handleDownload = useCallback(() => {
    if (!outputText) {
      toast.error('Enter valid positive numbers for all fields.')
      return
    }
    const blob = new Blob([outputText], { type: 'text/plain' })
    downloadBlob(blob, safeFilename('ppi-calculator.txt'))
  }, [outputText])

  const handleWidth = (e: React.ChangeEvent<HTMLInputElement>) => setWidth(e.target.value)
  const handleHeight = (e: React.ChangeEvent<HTMLInputElement>) => setHeight(e.target.value)
  const handleDiagonal = (e: React.ChangeEvent<HTMLInputElement>) => setDiagonal(e.target.value)

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="res-width">Resolution width (px)</Label>
          <Input
            id="res-width"
            type="number"
            min="1"
            inputMode="numeric"
            value={width}
            onChange={handleWidth}
            className="min-h-11"
            placeholder="e.g. 1920"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="res-height">Resolution height (px)</Label>
          <Input
            id="res-height"
            type="number"
            min="1"
            inputMode="numeric"
            value={height}
            onChange={handleHeight}
            className="min-h-11"
            placeholder="e.g. 1080"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="diagonal">Diagonal (inches)</Label>
          <Input
            id="diagonal"
            type="number"
            min="0.1"
            step="0.1"
            inputMode="decimal"
            value={diagonal}
            onChange={handleDiagonal}
            className="min-h-11"
            placeholder="e.g. 27"
          />
        </div>
      </div>

      {result ? (
        <div className="rounded-lg border bg-background p-4 space-y-3">
          <div className="flex items-baseline justify-between gap-4">
            <span className="text-sm text-muted-foreground">Pixel density</span>
            <span className="text-2xl font-semibold tabular-nums">{result.ppi} PPI</span>
          </div>
          <div className="flex items-baseline justify-between gap-4">
            <span className="text-sm text-muted-foreground">Aspect ratio</span>
            <span className="font-medium tabular-nums">{result.aspect}</span>
          </div>
          <div className="flex items-baseline justify-between gap-4">
            <span className="text-sm text-muted-foreground">Megapixels</span>
            <span className="font-medium tabular-nums">{result.megapixels}</span>
          </div>
          <div className="flex gap-2 pt-2">
            <Button variant="outline" className="min-h-11 flex-1" onClick={handleCopy}>
              {copied ? <Check className="mr-2 h-4 w-4" /> : <Copy className="mr-2 h-4 w-4" />}
              {copied ? 'Copied' : 'Copy results'}
            </Button>
            <Button variant="outline" className="min-h-11 flex-1" onClick={handleDownload}>
              <Download className="mr-2 h-4 w-4" />
              Download
            </Button>
          </div>
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">Enter positive numbers for width, height, and diagonal to see results.</p>
      )}
    </div>
  )
}
